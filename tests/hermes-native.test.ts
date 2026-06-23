import { describe, expect, it } from 'vitest';
import { parseSseEvents } from '../src/lib/sse';
import { fileToHermesContentParts, textWithAttachments } from '../src/lib/attachments';
import { createHermesApi, extractAssistantText, normalizeHermesMessages } from '../src/lib/hermesApi';
import { normalizeMathDelimiters } from '../src/lib/markdown';

describe('Hermes native client utilities', () => {
  it('parses Hermes SSE assistant and completion events', () => {
    const events = parseSseEvents([
      ': keepalive\n\n',
      'event: assistant.delta\n',
      'data: {"delta":"Hel"}\n\n',
      'event: assistant.completed\ndata: {"content":"Hello"}\n\n',
    ]);
    expect(events).toEqual([
      { event: 'assistant.delta', data: { delta: 'Hel' } },
      { event: 'assistant.completed', data: { content: 'Hello' } },
    ]);
  });

  it('converts image and text files into Hermes-compatible content parts', async () => {
    const textFile = new File(['sentinel text'], 'note.txt', { type: 'text/plain' });
    const imageFile = new File([new Uint8Array([1, 2, 3])], 'pixel.png', { type: 'image/png' });

    await expect(fileToHermesContentParts(textFile)).resolves.toEqual([
      { type: 'text', text: '[Attached File: note.txt | text/plain | 13 bytes]\n\nsentinel text\n\n[End Attached File: note.txt]' },
    ]);

    const imageParts = await fileToHermesContentParts(imageFile);
    expect(imageParts).toHaveLength(1);
    expect(imageParts[0].type).toBe('image_url');
    expect((imageParts[0] as any).image_url.url).toMatch(/^data:image\/png;base64,/);

    await expect(textWithAttachments('describe this', [textFile])).resolves.toBe(
      '[{"type":"text","text":"describe this"},{"type":"text","text":"[Attached File: note.txt | text/plain | 13 bytes]\\n\\nsentinel text\\n\\n[End Attached File: note.txt]"}]'
    );
  });

  it('normalizes common ChatGPT math delimiters before markdown rendering', () => {
    expect(normalizeMathDelimiters('inline \\(a^2 + b^2 = c^2\\) ok')).toBe('inline $a^2 + b^2 = c^2$ ok');
    expect(normalizeMathDelimiters('block:\n\\[\nx = \\frac{-b}{2a}\n\\]')).toBe('block:\n\n$$\nx = \\frac{-b}{2a}\n$$\n');
  });

  it('builds authorized Hermes session requests and normalizes responses', async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const fakeFetch: typeof fetch = async (input, init) => {
      calls.push({ url: String(input), init });
      return new Response(JSON.stringify({ object: 'list', data: [{ id: 's1', title: 'First' }] }), { status: 200 });
    };

    const api = createHermesApi({ baseUrl: '/hermes-api', apiKey: 'secret', fetchImpl: fakeFetch });
    const sessions = await api.listSessions();
    expect(sessions[0].id).toBe('s1');
    expect(calls[0].url).toBe('/hermes-api/api/sessions?source=api_server&limit=80&include_children=true');
    expect((calls[0].init?.headers as Record<string, string>).Authorization).toBe('Bearer secret');

    expect(extractAssistantText({ message: { content: 'ok' } })).toBe('ok');
    expect(normalizeHermesMessages({ data: [{ id: 7, role: 'assistant', content: [{ type: 'text', text: 'hi' }] }] })).toEqual([
      { id: '7', role: 'assistant', content: 'hi' },
    ]);
  });

  it('routes release-binary API calls through the Tauri Rust proxy instead of Vite /hermes-api', async () => {
    const calls: Array<{ command: string; args: any }> = [];
    const listeners = new Map<string, (event: { payload: any }) => void>();
    const nativeListen = async (event: string, callback: (event: { payload: any }) => void) => {
      listeners.set(event, callback);
      return () => listeners.delete(event);
    };
    const nativeInvoke = async (command: string, args?: any) => {
      calls.push({ command, args });
      if (command === 'hermes_request') return { object: 'list', data: [{ id: 'native-session' }] };
      if (command === 'hermes_chat_stream') {
        const callback = listeners.get(`hermes-stream-${args.streamId}`);
        callback?.({ payload: { chunk: 'event: assistant.delta\ndata: {"delta":"native "}\n\n' } });
        callback?.({ payload: { chunk: 'event: assistant.delta\ndata: {"delta":"ok"}\n\n' } });
        callback?.({ payload: { chunk: 'event: assistant.completed\ndata: {"content":"native ok"}\n\n' } });
        callback?.({ payload: { done: true } });
        return null;
      }
      throw new Error(`unexpected command ${command}`);
    };

    const api = createHermesApi({ nativeInvoke, nativeListen });
    await expect(api.listSessions()).resolves.toEqual([{ id: 'native-session' }]);

    const deltas: string[] = [];
    await expect(api.sendMessageStream('native-session', 'ping', { onDelta: (delta) => deltas.push(delta) })).resolves.toBe('native ok');
    expect(deltas).toEqual(['native ', 'ok']);
    expect(calls).toEqual([
      {
        command: 'hermes_request',
        args: {
          path: '/api/sessions?source=api_server&limit=80&include_children=true',
          method: 'GET',
          body: null,
        },
      },
      {
        command: 'hermes_chat_stream',
        args: {
          sessionId: 'native-session',
          message: 'ping',
          streamId: expect.any(String),
        },
      },
    ]);
  });
});
