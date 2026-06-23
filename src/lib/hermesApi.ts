import { HermesContentPart } from './attachments';
import { SseStreamParser, HermesSseEvent } from './sse';

type NativeInvoke = (command: string, args?: Record<string, unknown>) => Promise<any>;
type NativeListen = (event: string, callback: (event: { payload: any }) => void) => Promise<() => void>;

export type HermesRole = 'user' | 'assistant' | 'system' | 'tool';

export type HermesSession = {
  id: string;
  title?: string | null;
  source?: string;
  model?: string | null;
  created_at?: number | string;
  updated_at?: number | string;
  last_active_at?: number | string;
  message_count?: number;
  parent_session_id?: string | null;
};

export type HermesMessage = {
  id: string;
  role: HermesRole;
  content: string;
  timestamp?: number | string;
};

export type ToolEvent = {
  id: string;
  event: string;
  toolName?: string;
  preview?: string;
  status: 'running' | 'complete' | 'failed' | 'info';
};

export type HermesApiOptions = {
  baseUrl?: string;
  apiKey?: string;
  sessionKey?: string;
  fetchImpl?: typeof fetch;
  nativeInvoke?: NativeInvoke;
  nativeListen?: NativeListen;
};

export type StreamHandlers = {
  onEvent?: (event: HermesSseEvent) => void;
  onDelta?: (delta: string) => void;
  onToolEvent?: (event: ToolEvent) => void;
  onComplete?: (content: string) => void;
  onError?: (message: string) => void;
};

function joinUrl(baseUrl: string, path: string): string {
  const base = baseUrl.replace(/\/$/, '');
  return `${base}${path}`;
}

async function parseJsonResponse(response: Response): Promise<any> {
  const text = await response.text();
  let body: any = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }

  if (!response.ok) {
    const message = body?.error?.message || body?.message || text || `${response.status} ${response.statusText}`;
    throw new Error(`Hermes API ${response.status}: ${message}`);
  }

  return body;
}

function contentToText(content: any): string {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.map((part) => {
      if (typeof part === 'string') return part;
      if (part?.type === 'text') return part.text || '';
      if (part?.type === 'image_url') return '[image]';
      return part?.text || part?.content || '';
    }).filter(Boolean).join('\n');
  }
  if (content && typeof content === 'object') return content.text || content.content || JSON.stringify(content);
  return '';
}

export function normalizeHermesMessages(payload: any): HermesMessage[] {
  const rows = Array.isArray(payload) ? payload : payload?.data || [];
  return rows
    .filter((row: any) => row?.role && row.role !== 'system')
    .map((row: any, index: number) => ({
      id: String(row.id ?? `message-${index}`),
      role: row.role,
      content: contentToText(row.content),
      timestamp: row.timestamp,
    }));
}

export function extractAssistantText(payload: any): string {
  return contentToText(payload?.message?.content ?? payload?.content ?? payload?.final_response ?? '');
}

function eventToToolEvent(event: HermesSseEvent): ToolEvent | null {
  if (!event.event.startsWith('tool.') && event.event !== 'tool.progress') return null;
  const data = event.data || {};
  const status: ToolEvent['status'] = event.event.endsWith('completed')
    ? 'complete'
    : event.event.endsWith('failed')
      ? 'failed'
      : event.event === 'tool.progress'
        ? 'info'
        : 'running';

  return {
    id: `${data.run_id || 'run'}-${data.seq || crypto.randomUUID()}`,
    event: event.event,
    toolName: data.tool_name,
    preview: data.preview || data.delta || '',
    status,
  };
}

export function createHermesApi(options: HermesApiOptions = {}) {
  const baseUrl = options.baseUrl ?? import.meta.env.VITE_HERMES_API_BASE ?? '/hermes-api';
  const apiKey = options.apiKey ?? import.meta.env.VITE_HERMES_API_KEY ?? '';
  const sessionKey = options.sessionKey ?? '';
  const fetchImpl = options.fetchImpl ?? fetch;
  const nativeInvoke = options.nativeInvoke;
  const nativeListen = options.nativeListen;

  async function invokeNative(command: string, args?: Record<string, unknown>): Promise<any> {
    if (nativeInvoke) return nativeInvoke(command, args);
    if (typeof window === 'undefined' || !(window as any).__TAURI_INTERNALS__) return null;
    const { invoke } = await import('@tauri-apps/api/core');
    return invoke(command, args);
  }

  async function listenNative(event: string, callback: (event: { payload: any }) => void): Promise<() => void> {
    if (nativeListen) return nativeListen(event, callback);
    const { listen } = await import('@tauri-apps/api/event');
    return listen(event, callback);
  }

  function shouldUseNativeProxy(): boolean {
    return Boolean(nativeInvoke || (typeof window !== 'undefined' && (window as any).__TAURI_INTERNALS__));
  }

  function headers(extra?: HeadersInit): Record<string, string> {
    const out: Record<string, string> = { 'Content-Type': 'application/json' };
    if (apiKey) out.Authorization = `Bearer ${apiKey}`;
    if (sessionKey) out['X-Hermes-Session-Key'] = sessionKey;
    if (extra) Object.assign(out, extra);
    return out;
  }

  async function request(path: string, init: RequestInit = {}): Promise<any> {
    if (shouldUseNativeProxy()) {
      const method = init.method || 'GET';
      const body = typeof init.body === 'string' && init.body.length > 0 ? JSON.parse(init.body) : null;
      return invokeNative('hermes_request', { path, method, body });
    }

    const response = await fetchImpl(joinUrl(baseUrl, path), {
      ...init,
      headers: headers(init.headers),
    });
    return parseJsonResponse(response);
  }

  return {
    request,

    async health() {
      if (shouldUseNativeProxy()) return invokeNative('hermes_request', { path: '/health', method: 'GET', body: null });
      const response = await fetchImpl(joinUrl(baseUrl, '/health'));
      return parseJsonResponse(response);
    },

    async capabilities() {
      return request('/v1/capabilities');
    },

    async toolsets() {
      return request('/v1/toolsets');
    },

    async skills() {
      return request('/v1/skills');
    },

    async listSessions(): Promise<HermesSession[]> {
      const payload = await request('/api/sessions?source=api_server&limit=80&include_children=true');
      return payload?.data || [];
    },

    async createSession(title = 'New chat'): Promise<HermesSession> {
      const payload = await request('/api/sessions', {
        method: 'POST',
        body: JSON.stringify({ title }),
      });
      return payload.session;
    },

    async renameSession(sessionId: string, title: string): Promise<HermesSession> {
      const payload = await request(`/api/sessions/${encodeURIComponent(sessionId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ title }),
      });
      return payload.session;
    },

    async deleteSession(sessionId: string): Promise<void> {
      await request(`/api/sessions/${encodeURIComponent(sessionId)}`, { method: 'DELETE' });
    },

    async forkSession(sessionId: string): Promise<HermesSession> {
      const payload = await request(`/api/sessions/${encodeURIComponent(sessionId)}/fork`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      return payload.session;
    },

    async getMessages(sessionId: string): Promise<HermesMessage[]> {
      const payload = await request(`/api/sessions/${encodeURIComponent(sessionId)}/messages`);
      return normalizeHermesMessages(payload);
    },

    async sendMessageStream(sessionId: string, message: string | HermesContentPart[], handlers: StreamHandlers = {}, signal?: AbortSignal): Promise<string> {
      if (shouldUseNativeProxy()) {
        const streamId = crypto.randomUUID();
        const parser = new SseStreamParser();
        let assistantText = '';
        let unlisten: (() => void) | undefined;

        function handle(event: HermesSseEvent) {
          handlers.onEvent?.(event);
          const data = event.data || {};
          if (event.event === 'assistant.delta') {
            assistantText += data.delta || '';
            handlers.onDelta?.(data.delta || '');
          } else if (event.event === 'assistant.completed') {
            assistantText = data.content ?? assistantText;
            handlers.onComplete?.(assistantText);
          } else if (event.event === 'error') {
            handlers.onError?.(data.message || 'Hermes stream error');
          }

          const toolEvent = eventToToolEvent(event);
          if (toolEvent) handlers.onToolEvent?.(toolEvent);
        }

        try {
          unlisten = await listenNative(`hermes-stream-${streamId}`, (event) => {
            const payload = event.payload || {};
            if (payload.chunk) {
              for (const parsed of parser.push(String(payload.chunk))) handle(parsed);
            }
            if (payload.error) handlers.onError?.(String(payload.error));
          });
          await invokeNative('hermes_chat_stream', { sessionId, message, streamId });
          for (const event of parser.flush()) handle(event);
          if (assistantText) handlers.onComplete?.(assistantText);
          return assistantText;
        } finally {
          unlisten?.();
        }
      }

      const response = await fetchImpl(joinUrl(baseUrl, `/api/sessions/${encodeURIComponent(sessionId)}/chat/stream`), {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ message }),
        signal,
      });

      if (!response.ok || !response.body) {
        await parseJsonResponse(response);
        return '';
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      const parser = new SseStreamParser();
      let assistantText = '';

      function handle(event: HermesSseEvent) {
        handlers.onEvent?.(event);
        const data = event.data || {};
        if (event.event === 'assistant.delta') {
          assistantText += data.delta || '';
          handlers.onDelta?.(data.delta || '');
        } else if (event.event === 'assistant.completed') {
          assistantText = data.content ?? assistantText;
          handlers.onComplete?.(assistantText);
        } else if (event.event === 'error') {
          handlers.onError?.(data.message || 'Hermes stream error');
        }

        const toolEvent = eventToToolEvent(event);
        if (toolEvent) handlers.onToolEvent?.(toolEvent);
      }

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        for (const event of parser.push(decoder.decode(value, { stream: true }))) handle(event);
      }
      for (const event of parser.flush()) handle(event);
      return assistantText;
    },
  };
}

export type HermesApi = ReturnType<typeof createHermesApi>;
