import { afterEach, describe, expect, it, vi } from 'vitest'
import { collectToolCommands, type ToolCommandMessageLike } from './ui-command'
import { createUiCommandChannel } from './ui-command-channel'

interface DemoCommand {
  action: 'focus'
  target: string
}

function isDemoCommand(value: unknown): value is DemoCommand {
  if (!value || typeof value !== 'object') return false
  const candidate = value as { action?: unknown; target?: unknown }
  return candidate.action === 'focus' && typeof candidate.target === 'string'
}

const options = { toolName: 'controlDemo', isCommand: isDemoCommand }

function assistantMessage(part: Record<string, unknown>): ToolCommandMessageLike {
  return { role: 'assistant', parts: [part] }
}

describe('collectToolCommands', () => {
  it('collects valid output-available commands from assistant messages', () => {
    const messages = [
      assistantMessage({
        type: 'tool-controlDemo',
        toolCallId: 'call-1',
        state: 'output-available',
        output: { command: { action: 'focus', target: 'core' } },
      }),
    ]
    expect(collectToolCommands(messages, options)).toEqual([
      { toolCallId: 'call-1', command: { action: 'focus', target: 'core' } },
    ])
  })

  it('ignores invalid commands, incomplete states, other tools and non-assistant messages', () => {
    const messages: ToolCommandMessageLike[] = [
      assistantMessage({
        type: 'tool-controlDemo',
        toolCallId: 'invalid',
        state: 'output-available',
        output: { command: { action: 'focus' } },
      }),
      assistantMessage({
        type: 'tool-controlDemo',
        toolCallId: 'pending',
        state: 'input-available',
        output: { command: { action: 'focus', target: 'core' } },
      }),
      assistantMessage({
        type: 'tool-otherTool',
        toolCallId: 'other',
        state: 'output-available',
        output: { command: { action: 'focus', target: 'core' } },
      }),
      {
        role: 'user',
        parts: [
          {
            type: 'tool-controlDemo',
            toolCallId: 'user',
            state: 'output-available',
            output: { command: { action: 'focus', target: 'core' } },
          },
        ],
      },
      { role: 'assistant', parts: [{ type: 'text', text: 'hola' }] },
    ]
    expect(collectToolCommands(messages, options)).toEqual([])
  })

  it('supports the legacy tool-invocation shape', () => {
    const messages = [
      assistantMessage({
        type: 'tool-invocation',
        toolInvocation: {
          toolName: 'controlDemo',
          toolCallId: 'legacy-1',
          state: 'result',
          result: { command: { action: 'focus', target: 'edge' } },
        },
      }),
    ]
    expect(collectToolCommands(messages, options)).toEqual([
      { toolCallId: 'legacy-1', command: { action: 'focus', target: 'edge' } },
    ])
  })
})

describe('createUiCommandChannel', () => {
  const eventName = 'test-demo-command'
  const listeners: Array<() => void> = []

  afterEach(() => {
    for (const remove of listeners.splice(0)) remove()
  })

  function listen() {
    const handler = vi.fn()
    window.addEventListener(eventName, handler)
    listeners.push(() => window.removeEventListener(eventName, handler))
    return handler
  }

  it('validates commands, dispatches events and remembers the last one', () => {
    const handler = listen()
    const channel = createUiCommandChannel<DemoCommand>({
      eventName,
      toolName: 'controlDemo',
      isCommand: isDemoCommand,
    })

    expect(channel.dispatch({ action: 'focus', target: 'core' })).toBe(true)
    expect(channel.getLast()).toEqual({ action: 'focus', target: 'core' })
    expect(handler).toHaveBeenCalledTimes(1)
    expect((handler.mock.calls[0][0] as CustomEvent).detail).toEqual({
      action: 'focus',
      target: 'core',
    })

    expect(channel.dispatch({ action: 'nope' })).toBe(false)
    expect(channel.getLast()).toEqual({ action: 'focus', target: 'core' })
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('delivers each toolCallId once and shares the processed set', () => {
    const handler = listen()
    const channel = createUiCommandChannel<DemoCommand>({
      eventName,
      toolName: 'controlDemo',
      isCommand: isDemoCommand,
    })
    const messages = [
      assistantMessage({
        type: 'tool-controlDemo',
        toolCallId: 'call-1',
        state: 'output-available',
        output: { command: { action: 'focus', target: 'core' } },
      }),
      assistantMessage({
        type: 'tool-controlDemo',
        toolCallId: 'call-2',
        state: 'output-available',
        output: { command: { action: 'focus', target: 'edge' } },
      }),
    ]
    const processed = new Set<string>()

    expect(channel.deliver(messages, processed)).toEqual([
      { action: 'focus', target: 'core' },
      { action: 'focus', target: 'edge' },
    ])
    expect(channel.deliver(messages, processed)).toEqual([])
    expect(processed).toEqual(new Set(['call-1', 'call-2']))
    expect(handler).toHaveBeenCalledTimes(2)
    expect(channel.getLast()).toEqual({ action: 'focus', target: 'edge' })
  })

  it('reset clears the remembered command', () => {
    const channel = createUiCommandChannel<DemoCommand>({
      eventName,
      toolName: 'controlDemo',
      isCommand: isDemoCommand,
    })
    channel.dispatch({ action: 'focus', target: 'core' })
    expect(channel.getLast()).not.toBeNull()
    channel.reset()
    expect(channel.getLast()).toBeNull()
  })
})
