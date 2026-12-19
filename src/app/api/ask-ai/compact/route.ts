import { generateText } from 'ai';
import { createOpenAI } from '@ai-sdk/openai';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { checkRateLimit, getClientId } from '@/lib/rate-limit';
import { buildFreeModelPool, ModelPoolError } from '@/features/ask-ai/lib/model-pool';
import { emitAskAiEvent, messageOf } from '@/features/ask-ai/lib/telemetry';
import { MAX_COMPACTED_SUMMARY_CHARS } from '@/features/ask-ai/lib/memory/compaction';
import { reportRouteError } from '@/lib/observability/route-errors';

/**
 * History compaction for the copilot.
 *
 * `POST /api/ask-ai/compact` receives the oldest, still-unfolded messages of a
 * conversation (plus the previous summary, if any) and returns a model-written
 * summary. The client keeps the last messages verbatim and uploads the summary
 * instead of the folded turns. The prompt requires the model to preserve
 * source names, CVE/KEV ids, IOCs and figures verbatim — the sources are what
 * makes the compacted history citable later.
 *
 * Free-only: the models come from `buildFreeModelPool()`, the same invariant
 * that keeps the chat route from ever spending money.
 */
export const maxDuration = 20;

/** Bounds the transcript so a long chunk cannot blow the prompt budget. */
const MAX_TRANSCRIPT_CHARS = 12_000;

/** Free endpoints are flaky; try a few before failing the whole compaction. */
const MAX_MODEL_ATTEMPTS = 3;

const PartSchema = z
  .object({
    type: z.string().min(1).max(64),
    text: z.string().max(4000).optional(),
  })
  .passthrough();

const MessageSchema = z
  .object({
    role: z.enum(['system', 'user', 'assistant']),
    parts: z.array(PartSchema).max(60),
  })
  .passthrough();

const RequestSchema = z.object({
  language: z.enum(['es', 'en']).optional().default('es'),
  // The client sends its previous summary so the model folds instead of
  // dropping the earlier context.
  previousSummary: z.string().trim().max(MAX_COMPACTED_SUMMARY_CHARS).optional(),
  messages: z.array(MessageSchema).min(1).max(40),
});

type CompactMessage = z.infer<typeof MessageSchema>;

/** Render the chunk as a plain transcript, keeping the most recent part. */
function transcriptOf(messages: CompactMessage[]): string {
  const lines: string[] = [];
  for (const message of messages) {
    const text = message.parts
      .filter((part) => part.type === 'text')
      .map((part) => part.text?.trim())
      .filter((value): value is string => Boolean(value))
      .join(' ');
    const tools = message.parts
      .filter((part) => part.type.startsWith('tool-'))
      .map((part) => part.type);
    if (!text && tools.length === 0) continue;

    const label =
      message.role === 'user' ? 'USER' : message.role === 'assistant' ? 'ASSISTANT' : 'SYSTEM';
    lines.push(`${label}: ${text}${tools.length > 0 ? ` [tools: ${tools.join(', ')}]` : ''}`.trim());
  }

  const transcript = lines.join('\n');
  if (transcript.length <= MAX_TRANSCRIPT_CHARS) return transcript;
  return `…${transcript.slice(-MAX_TRANSCRIPT_CHARS)}`;
}

function buildCompactionSystemPrompt(language: 'es' | 'en'): string {
  return language === 'en'
    ? `You compress the history of a cybersecurity copilot conversation. Write a faithful summary of the transcript in English, in at most 180 words of plain prose (no markdown headings, no lists, no new advice).
Preserve, verbatim where possible: the user's questions and intent, the conclusions and recommendations given, every number, every CVE/KEV id, every IOC (IP, port, hash, domain) and the exact names of the sources cited (for example "DShield (SANS ISC)", "CISA KEV", "IEC 62443-4-2").
Never invent facts, sources or figures that are not in the transcript or the previous summary. If a previous summary is provided, fold it into the new one, keeping its source names. Return only the summary.`
    : `Comprimís el historial de una conversación con un copilot de ciberseguridad. Escribí un resumen fiel del transcript en español, en un máximo de 180 palabras de prosa plana (sin títulos markdown, sin listas, sin recomendaciones nuevas).
Conservá, literalmente cuando sea posible: las preguntas e intención del usuario, las conclusiones y recomendaciones dadas, cada número, cada id CVE/KEV, cada IOC (IP, puerto, hash, dominio) y los nombres exactos de las fuentes citadas (por ejemplo "DShield (SANS ISC)", "CISA KEV", "IEC 62443-4-2").
Nunca inventes datos, fuentes ni cifras que no estén en el transcript o en el resumen previo. Si hay un resumen previo, integralo en el nuevo conservando sus nombres de fuentes. Devolvé solo el resumen.`;
}

const MAX_BODY_BYTES = 32 * 1024;

export async function POST(req: Request) {
  try {
    // Content-Type validation (rum pattern).
    const mediaType = req.headers
      .get('content-type')
      ?.split(';', 1)[0]
      ?.trim()
      .toLowerCase();
    if (mediaType !== 'application/json') {
      return NextResponse.json({ error: 'Invalid content type' }, { status: 415 });
    }

    const declaredLength = req.headers.get('content-length');
    if (declaredLength !== null && Number(declaredLength) > MAX_BODY_BYTES) {
      return NextResponse.json({ error: 'Payload too large' }, { status: 413 });
    }

    const rawBody = await req.text();
    if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
      return NextResponse.json({ error: 'Payload too large' }, { status: 413 });
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: 'Invalid request format' }, { status: 400 });
    }

    let parsedBody: z.infer<typeof RequestSchema>;
    try {
      parsedBody = RequestSchema.parse(parsedJson);
    } catch {
      return NextResponse.json({ error: 'Invalid request format' }, { status: 400 });
    }

    const language = parsedBody.language;
    const messages = parsedBody.messages;

    const clientId = getClientId(req);
    const rateLimit = await checkRateLimit(`ask-ai-compact:${clientId}`, 6, 60_000);
        if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error:
            language === 'en'
              ? 'Too many requests. Try again in a minute.'
              : 'Demasiadas solicitudes. Intenta de nuevo en un minuto.',
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(Math.ceil(rateLimit.resetIn / 1000)),
            'X-RateLimit-Remaining': '0',
          },
        },
      );
    }

    // F-08: per-IP daily cap for compaction.
    const dailyLimit = await checkRateLimit(`ask-ai-compact-daily:${clientId}`, 100, 86_400_000);
    if (!dailyLimit.allowed) {
      return NextResponse.json(
        {
          error:
            language === 'en'
              ? 'Daily limit reached. Try again tomorrow.'
              : 'Limite diario alcanzado. Intenta manana.',
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(Math.ceil(dailyLimit.resetIn / 1000)),
            'X-RateLimit-Remaining': '0',
          },
        },
      );
    }

    if (!process.env.OPENROUTER_API_KEY) {
      console.error('CRITICAL: OPENROUTER_API_KEY missing (compaction)');
      return NextResponse.json(
        {
          error:
            language === 'en'
              ? 'AI service is not configured'
              : 'El servicio de IA no está configurado',
        },
        { status: 500 },
      );
    }

    const transcript = transcriptOf(messages);
    if (!transcript.trim()) {
      return NextResponse.json({ error: 'Nothing to compact' }, { status: 400 });
    }

    const provider = createOpenAI({
      baseURL: 'https://openrouter.ai/api/v1',
      apiKey: process.env.OPENROUTER_API_KEY,
    });

    let pool: string[];
    try {
      pool = buildFreeModelPool(process.env.OPENROUTER_MODEL_POOL).slice(0, MAX_MODEL_ATTEMPTS);
    } catch (error) {
      if (error instanceof ModelPoolError) {
        emitAskAiEvent('ask_ai_error', {
          stage: 'compaction',
          status: 503,
          providerError: messageOf(error.cause),
          locale: language,
        });
        return NextResponse.json({ error: 'AI service unavailable' }, { status: 503 });
      }
      throw error;
    }

    const prompt = [
      parsedBody.previousSummary
        ? `${language === 'en' ? 'Previous summary (fold it in)' : 'Resumen previo (integralo)'}:\n${parsedBody.previousSummary}`
        : '',
      `${language === 'en' ? 'Conversation to compact' : 'Conversación a compactar'}:\n${transcript}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const system = buildCompactionSystemPrompt(language);
    let lastError: unknown;

    for (const modelId of pool) {
      const startedAt = Date.now();
      try {
        const { text } = await generateText({
          model: provider(modelId),
          system,
          prompt,
          maxOutputTokens: 500,
        });
        const trimmed = text.trim();
        const truncated = trimmed.length > MAX_COMPACTED_SUMMARY_CHARS;
        const summary = trimmed.slice(0, MAX_COMPACTED_SUMMARY_CHARS);
        if (!summary) {
          lastError = new Error('Model returned an empty summary');
          continue;
        }

        emitAskAiEvent('ask_ai_history_compacted', {
          modelId,
          messages: messages.length,
          summaryChars: summary.length,
          truncated,
          hadPreviousSummary: Boolean(parsedBody.previousSummary),
          latencyMs: Date.now() - startedAt,
          locale: language,
        });
        return NextResponse.json({ summary, modelId });
      } catch (error) {
        lastError = error;
        console.warn(`[AskAI] Compaction model ${modelId} failed: ${messageOf(error)}`);
      }
    }

    emitAskAiEvent('ask_ai_error', {
      stage: 'compaction',
      status: 503,
      providerError: messageOf(lastError),
      locale: language,
    });
    return NextResponse.json(
      {
        error:
          language === 'en'
            ? 'AI service unavailable. Try again later.'
            : 'Servicio de IA no disponible. Intenta de nuevo más tarde.',
      },
      { status: 503 },
    );
  } catch (error) {
    console.error('Ask AI compaction error:', error);
    reportRouteError('/api/ask-ai/compact', error, { status: 500, stage: 'compaction' });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
