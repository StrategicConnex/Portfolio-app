import { type UIMessage, convertToModelMessages, stepCountIs } from 'ai';
import { createOpenAI } from '@ai-sdk/openai';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { checkRateLimit, getClientId } from '@/lib/rate-limit'
import { incrementCounter } from '@/features/stats/site-counters';
import { recordChatUsage } from '@/features/stats/chat-usage-stats';
import { buildRagContext } from '@/features/ask-ai/lib/rag/retriever';
import { createAskAiTools } from '@/features/ask-ai/lib/tools/registry';
import { buildSystemPrompt } from '@/features/ask-ai/lib/prompt/system-prompt';
import { DEFAULT_PERSONA, isCopilotPersona } from '@/features/ask-ai/lib/prompt/persona';
import {
  MAX_COMPACTED_SOURCES,
  MAX_COMPACTED_SUMMARY_CHARS,
} from '@/features/ask-ai/lib/memory/compaction';
import { streamWithFallback, ModelPoolError, buildFreeModelPool } from '@/features/ask-ai/lib/model-pool';
import { emitAskAiEvent, withToolTelemetry, hashQuery, messageOf } from '@/features/ask-ai/lib/telemetry';
import { reportRouteError } from '@/lib/observability/route-errors';

export const maxDuration = 30;

const MAX_BODY_BYTES = 32 * 1024;

function byteLength(value: string): number {
  return new TextEncoder().encode(value).byteLength;
}

// ─── Model Pool Configuration ───────────────────────────────────────────────
// FREE-ONLY: the pool contains exclusively OpenRouter `:free` endpoints (and
// the `openrouter/free` router as last resort) — enforced by
// `buildFreeModelPool()`, which drops any non-free entry from
// `OPENROUTER_MODEL_POOL` and throws `ModelPoolError` (→ 503) if nothing
// survives. There is intentionally NO paid fallback: the copilot never
// spends money on inference. The pool is tried in order; a model only
// counts as failed when its stream errors before producing data.

// OpenRouter provider factory — reuses API key, creates provider per model attempt
function createProvider(apiKey?: string) {
  return createOpenAI({
    baseURL: 'https://openrouter.ai/api/v1',
    apiKey: apiKey || process.env.OPENROUTER_API_KEY,
  });
}

// Query params are validated against the real client contracts: `lang` is the
// UI locale and `mode` is the copilot mode from the Zustand store. Anything
// else is rejected before any model work happens.
const ALLOWED_LANGS: readonly string[] = ['es', 'en'];
const ALLOWED_MODES: readonly string[] = ['ask', 'analyze', 'osint', 'services', 'contact'];

// UIMessage parts are owned by the AI SDK (text, tool-*, reasoning, …), so the
// envelope and sizes are bounded without freezing the part union.
const MessagePartSchema = z
  .object({
    type: z.string().min(1).max(64),
    // Cap text parts to limit token/cost abuse via oversized messages.
    text: z.string().max(8000).optional(),
  })
  .passthrough();
const MessageSchema = z
  .object({
    id: z.string().max(128).optional(),
    role: z.enum(['system', 'user', 'assistant']),
    parts: z.array(MessagePartSchema).max(200),
    metadata: z.unknown().optional(),
  })
  .passthrough();

const RequestSchema = z.object({
  messages: z.array(MessageSchema).min(1).max(50),
  // Pre-formatted past-conversation block from the client memory seam.
  // Capped: it is embedded into the system prompt verbatim.
  memoryContext: z.string().trim().max(3000).optional(),
  // History compaction: the client strips the folded messages from `messages`
  // and sends their model summary plus the sources they cited instead.
  historySummary: z.string().trim().max(MAX_COMPACTED_SUMMARY_CHARS).optional(),
  historySources: z
    .array(
      z.object({
        title: z
          .string()
          .trim()
          .min(1)
          .max(200)
          .refine((v) => !/[\r\n]/.test(v), 'Invalid characters'),
      }),
    )
    .max(MAX_COMPACTED_SOURCES)
    .optional()
    .default([]),
  // Free models that failed mid-stream this session — excluded from the
  // pool so a client auto-retry lands on a different model.
  skipModels: z
    .array(z.string().max(200).refine((v) => !/[\r\n]/.test(v), 'Invalid characters'))
    .max(5)
    .optional()
    .default([]),
});

export async function POST(req: Request) {
  try {
    const url = new URL(req.url);
    const langParam = url.searchParams.get('lang');
    const modeParam = url.searchParams.get('mode');
    const personaParam = url.searchParams.get('persona');

    // P0: reject unknown locales/modes instead of forwarding them verbatim to
    // the system prompt and telemetry.
    if (langParam !== null && !ALLOWED_LANGS.includes(langParam)) {
      return NextResponse.json({ error: 'Invalid lang parameter' }, { status: 400 });
    }
    if (modeParam !== null && !ALLOWED_MODES.includes(modeParam)) {
      return NextResponse.json({ error: 'Invalid mode parameter' }, { status: 400 });
    }
    // Persona vocabulary lives in the persona seam (single source of truth).
    if (personaParam !== null && !isCopilotPersona(personaParam)) {
      return NextResponse.json({ error: 'Invalid persona parameter' }, { status: 400 });
    }

    const language = langParam ?? 'es';
    const mode = modeParam ?? 'ask';
    const persona = personaParam ?? DEFAULT_PERSONA;

    // Content-Type validation (rum pattern).
    const mediaType = req.headers
      .get('content-type')
      ?.split(';', 1)[0]
      ?.trim()
      .toLowerCase();
    if (mediaType !== 'application/json') {
      return NextResponse.json(
        { error: language === 'en' ? 'Invalid content type' : 'Tipo de contenido inválido' },
        { status: 415 },
      );
    }

    const declaredLength = req.headers.get('content-length');
    if (declaredLength !== null && Number(declaredLength) > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: language === 'en' ? 'Payload too large' : 'Carga demasiado grande' },
        { status: 413 },
      );
    }

    const rawBody = await req.text();
    if (byteLength(rawBody) > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: language === 'en' ? 'Payload too large' : 'Carga demasiado grande' },
        { status: 413 },
      );
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawBody);
    } catch {
      return NextResponse.json(
        { error: language === 'en' ? 'Invalid request format' : 'Formato de solicitud inválido' },
        { status: 400 },
      );
    }

    // Input validation
    let parsedBody: {
      messages: UIMessage[];
      memoryContext?: string;
      historySummary?: string;
      historySources: { title: string }[];
      skipModels: string[];
    };
    try {
      parsedBody = RequestSchema.parse(parsedJson) as {
        messages: UIMessage[];
        memoryContext?: string;
        historySummary?: string;
        historySources: { title: string }[];
        skipModels: string[];
      };
    } catch {
      return NextResponse.json(
        { error: language === 'en' ? 'Invalid request format' : 'Formato de solicitud inválido' },
        { status: 400 },
      );
    }

    const messages: UIMessage[] = parsedBody.messages;

    // F-09: only honor skipModels entries that exist in the configured pool.
    const configuredPool = (process.env.OPENROUTER_MODEL_POOL || '')
      .split(',')
      .map((m) => m.trim())
      .filter(Boolean);
    const allowedSkip = new Set([...configuredPool, 'openrouter/free']);
    const sanitizedSkipModels = parsedBody.skipModels.filter((m) => allowedSkip.has(m));

    // Rate limiting via the unified seam (Upstash Redis with in-memory fallback)
    const clientId = getClientId(req);
    const rateLimit = await checkRateLimit(`ask-ai:${clientId}`, 10, 60_000);

    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: language === 'en' ? 'Too many requests. Try again in a minute.' : 'Demasiadas solicitudes. Intenta de nuevo en un minuto.' },
        {
          status: 429,
          headers: {
            'Retry-After': String(Math.ceil(rateLimit.resetIn / 1000)),
            'X-RateLimit-Remaining': '0',
          },
        },
      );
    }

    // F-08: per-IP daily cap (anonymous access kept, abuse bounded).
    const dailyLimit = await checkRateLimit(`ask-ai-daily:${clientId}`, 200, 86_400_000);
    if (!dailyLimit.allowed) {
      return NextResponse.json(
        { error: language === 'en' ? 'Daily limit reached. Try again tomorrow.' : 'Limite diario alcanzado. Intenta manana.' },
        {
          status: 429,
          headers: {
            'Retry-After': String(Math.ceil(dailyLimit.resetIn / 1000)),
            'X-RateLimit-Remaining': '0',
          },
        },
      );
    }

    // Count this chatbot use (fire-and-forget).
    void incrementCounter('chat').catch(() => {})
    const chatCountry =
      req.headers.get('x-vercel-ip-country') ||
      req.headers.get('cf-ipcountry') ||
      undefined
    void recordChatUsage({
      ts: new Date().toISOString(),
      ip: clientId,
      country: chatCountry,
      ua: req.headers.get('user-agent')?.slice(0, 200) || undefined,
    }).catch(() => {})

    if (!process.env.OPENROUTER_API_KEY) {
      console.error('CRITICAL: OPENROUTER_API_KEY missing');
      return NextResponse.json(
        { error: language === 'en' ? 'AI service is not configured' : 'El servicio de IA no está configurado' },
        { status: 500 },
      );
    }

    // Extract last user message for RAG
    const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user');
    const queryText = lastUserMessage
      ? lastUserMessage.parts.filter((p): p is { type: 'text'; text: string } => p.type === 'text').map((p) => p.text).join(' ')
      : '';

    // Retrieve relevant portfolio context via the unified RAG seam
    // (keywords + TF-IDF semantic fused in one pass). Context and the
    // source list come from the same retrieval, so they never diverge.
    const ragTopK = 5;
    const retrievalStartedAt = Date.now();
    const { context: ragContext, sources, sourceTypes } = buildRagContext(queryText, language as 'es' | 'en', ragTopK);
    emitAskAiEvent('ask_ai_rag_retrieved', {
      queryHash: hashQuery(queryText),
      topK: ragTopK,
      matched: sources.length,
      sourceTypes,
      latencyMs: Date.now() - retrievalStartedAt,
      locale: language,
      mode,
      persona,
    });

    const modelMessages = await convertToModelMessages(messages);

    // System prompt assembled by the prompt-builder seam (testable per
    // language/mode without hitting the network).
    const systemPrompt = buildSystemPrompt({
      language: language as 'es' | 'en',
      mode,
      ragContext,
      sources,
      memoryContext: parsedBody.memoryContext,
      historySummary: parsedBody.historySummary,
      historySources: parsedBody.historySources,
      persona,
    });

    // ─── Model pool (free-only, via the model-pool seam) ────────────────────
    // `buildFreeModelPool` enforces the free-only invariant (drops non-`:free`
    // entries) and throws `ModelPoolError` if nothing survives → 503, never
    // a paid fallback. The pool commits to the first model whose stream
    // starts cleanly; mid-stream errors surface to the client as usual. The
    // winning model id travels to the client as stream metadata for the
    // panel's model badge.

    // Locale-bound tool registry: searchLibrary/generateReport answer in the
    // request language (the 7 passive tools are locale-independent).
    const tools = createAskAiTools({ locale: language as 'es' | 'en' });

    const provider = createProvider();

    try {
      const { response, modelId, attemptIndex } = await streamWithFallback(
        buildFreeModelPool(process.env.OPENROUTER_MODEL_POOL, {
          skip: sanitizedSkipModels,
        }),
        {
          model: (modelId) => provider(modelId),
          messages: modelMessages,
          // Tools wrapped for telemetry: every execution emits
          // `ask_ai_tool_called` with latency and status.
          tools: withToolTelemetry(tools),
          // Tool loop: up to 4 steps so tool results can feed the answer.
          stopWhen: stepCountIs(4),
          maxOutputTokens: 4096,
          system: systemPrompt,
          messageMetadata: (modelId, attemptIndex) => ({
            modelId,
            // The client shows a fallback indicator when the first pool
            // model failed and a later one answered.
            fellBack: attemptIndex > 1,
            // Real RAG sources for this turn — the sources sidebar renders them.
            sources,
          }),
          // `stream_completed` fires when the committed stream ends, with
          // the token usage/finish data only the pool can observe.
          onFinish: (info) => {
            emitAskAiEvent('ask_ai_stream_completed', {
              modelId: info.modelId,
              attemptIndex: info.attemptIndex,
              totalMs: info.totalMs,
              tokensIn: info.usage?.promptTokens,
              tokensOut: info.usage?.completionTokens,
              totalTokens: info.usage?.totalTokens,
              finishReason: info.finishReason,
              locale: language,
              mode,
              persona,
            });
          },
        },
      );
      emitAskAiEvent('ask_ai_stream_started', {
        modelId,
        attemptIndex,
        retrievalMs: Date.now() - retrievalStartedAt,
        locale: language,
        mode,
        persona,
      });
      return response;
    } catch (error) {
      if (error instanceof ModelPoolError) {
        // All models failed to start their stream
        console.error('[AskAI] All models in pool failed:', error.cause);
        emitAskAiEvent('ask_ai_error', {
          stage: 'model-pool',
          status: 503,
          providerError: messageOf(error.cause),
          locale: language,
          mode,
          persona,
        });
        return NextResponse.json(
          { error: language === 'en' ? 'AI service unavailable. Try again later.' : 'Servicio de IA no disponible. Intenta de nuevo más tarde.' },
          { status: 503 },
        );
      }
      emitAskAiEvent('ask_ai_error', {
        stage: 'route',
        status: 500,
        providerError: messageOf(error),
        locale: language,
        mode,
        persona,
      });
      throw error;
    }
  } catch (error) {
    console.error('Ask AI error:', error);
    // `language`/`mode` are scoped to the try block — re-derive from the URL.
    const fallbackUrl = new URL(req.url);
    const fallbackPersonaParam = fallbackUrl.searchParams.get('persona');
    const fallbackPersona =
      fallbackPersonaParam && isCopilotPersona(fallbackPersonaParam)
        ? fallbackPersonaParam
        : DEFAULT_PERSONA;
    emitAskAiEvent('ask_ai_error', {
      stage: 'route',
      status: 500,
      providerError: messageOf(error),
      locale: fallbackUrl.searchParams.get('lang') || 'es',
      mode: fallbackUrl.searchParams.get('mode') || 'ask',
      persona: fallbackPersona,
    });
    reportRouteError('/api/ask-ai', error, {
      status: 500,
      stage: 'route',
      locale: fallbackUrl.searchParams.get('lang') || 'es',
      mode: fallbackUrl.searchParams.get('mode') || 'ask',
      persona: fallbackPersona,
    });
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
