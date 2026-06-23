import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { Activity, BadgeCheck, PanelLeftClose, PanelLeftOpen, RefreshCw, TriangleAlert } from 'lucide-react';
import { ChatArea } from './components/ChatArea';
import { ChatInput } from './components/ChatInput';
import { Sidebar } from './components/Sidebar';
import { buildHermesContentParts } from './lib/attachments';
import { createHermesApi, HermesMessage, HermesSession, ToolEvent } from './lib/hermesApi';
import './styles.css';
import 'katex/dist/katex.min.css';
import 'highlight.js/styles/github-dark.css';

const api = createHermesApi();

type ApiStatus = 'checking' | 'online' | 'offline';

type CapabilityState = {
  model?: string;
  toolsets: number;
  enabledToolsets: number;
  skills: number;
  error?: string;
};

function makeUserMessage(content: string): HermesMessage {
  return { id: `local-user-${crypto.randomUUID()}`, role: 'user', content };
}

function makeAssistantMessage(content = ''): HermesMessage {
  return { id: `local-assistant-${crypto.randomUUID()}`, role: 'assistant', content };
}

function stringifyComposerMessage(text: string, files: File[]) {
  const fileSummary = files.map((file) => `\n[attached: ${file.name} | ${file.type || 'unknown'} | ${file.size} bytes]`).join('');
  return `${text}${fileSummary}`.trim();
}

function HeaderBar({
  caps,
  onRefresh,
  sidebarOpen,
  onToggleSidebar,
}: {
  caps: CapabilityState;
  onRefresh: () => void;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
}) {
  const displayModel = caps.model?.toLowerCase().includes('hermes') ? 'Amos Core' : (caps.model || 'Amos Core');
  return (
    <header className="header-bar">
      <div className="header-title-group">
        <button
          className="icon-button sidebar-toggle"
          onClick={onToggleSidebar}
          title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
          aria-label={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
        >
          {sidebarOpen ? <PanelLeftClose size={17} /> : <PanelLeftOpen size={17} />}
        </button>
        <div>
          <strong>Amos Native Client</strong>
          <span>Sessions + streaming via API server</span>
        </div>
      </div>
      <div className="capability-pills">
        {caps.error ? (
          <span className="pill error"><TriangleAlert size={14} />{caps.error}</span>
        ) : (
          <>
            <span className="pill"><BadgeCheck size={14} />{displayModel}</span>
            <span className="pill"><Activity size={14} />{caps.enabledToolsets}/{caps.toolsets} toolsets</span>
            <span className="pill">{caps.skills} skills</span>
          </>
        )}
        <button className="icon-button" onClick={onRefresh} title="Refresh sessions/capabilities"><RefreshCw size={15} /></button>
      </div>
    </header>
  );
}

function App() {
  const [status, setStatus] = useState<ApiStatus>('checking');
  const [sessions, setSessions] = useState<HermesSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>();
  const [messages, setMessages] = useState<HermesMessage[]>([]);
  const [toolEvents, setToolEvents] = useState<ToolEvent[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [caps, setCaps] = useState<CapabilityState>({ toolsets: 0, enabledToolsets: 0, skills: 0 });
  const abortRef = useRef<AbortController | null>(null);

  const activeSession = useMemo(() => sessions.find((session) => session.id === activeSessionId), [sessions, activeSessionId]);

  const refreshCapabilities = useCallback(async () => {
    try {
      setStatus('checking');
      const [capabilities, toolsets, skills] = await Promise.all([
        api.capabilities(),
        api.toolsets(),
        api.skills(),
      ]);
      const toolsetRows = toolsets?.data || [];
      setCaps({
        model: capabilities?.model,
        toolsets: toolsetRows.length,
        enabledToolsets: toolsetRows.filter((row: any) => row.enabled).length,
        skills: (skills?.data || []).length,
      });
      setStatus('online');
    } catch (error) {
      setStatus('offline');
      setCaps((prev) => ({ ...prev, error: error instanceof Error ? error.message : String(error) }));
    }
  }, []);

  const loadSessions = useCallback(async () => {
    const rows = await api.listSessions();
    setSessions(rows);
    return rows;
  }, []);

  const loadMessages = useCallback(async (sessionId: string) => {
    const rows = await api.getMessages(sessionId);
    setMessages(rows);
    setToolEvents([]);
  }, []);

  const selectSession = useCallback(async (sessionId: string) => {
    setActiveSessionId(sessionId);
    await loadMessages(sessionId);
  }, [loadMessages]);

  const newSession = useCallback(async () => {
    const session = await api.createSession('New chat');
    const rows = await loadSessions();
    setSessions(rows.some((row) => row.id === session.id) ? rows : [session, ...rows]);
    setActiveSessionId(session.id);
    setMessages([]);
    setToolEvents([]);
  }, [loadSessions]);

  const refreshAll = useCallback(async () => {
    await refreshCapabilities();
    const rows = await loadSessions();
    if (!activeSessionId) {
      if (rows[0]) await selectSession(rows[0].id);
      else await newSession();
    } else {
      await loadMessages(activeSessionId);
    }
  }, [activeSessionId, loadMessages, loadSessions, newSession, refreshCapabilities, selectSession]);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      await refreshCapabilities();
      const rows = await api.listSessions();
      if (cancelled) return;
      setSessions(rows);
      if (rows[0]) {
        setActiveSessionId(rows[0].id);
        await loadMessages(rows[0].id);
      } else {
        await newSession();
      }
    }
    init().catch((error) => {
      if (cancelled) return;
      setStatus('offline');
      setCaps((prev) => ({ ...prev, error: error instanceof Error ? error.message : String(error) }));
    });
    return () => { cancelled = true; };
  }, [loadMessages, newSession, refreshCapabilities]);

  async function deleteSession(sessionId: string) {
    if (!window.confirm('Delete this Amos session?')) return;
    await api.deleteSession(sessionId);
    const rows = await loadSessions();
    if (activeSessionId === sessionId) {
      if (rows[0]) await selectSession(rows[0].id);
      else await newSession();
    }
  }

  async function forkSession(sessionId: string) {
    const fork = await api.forkSession(sessionId);
    await loadSessions();
    await selectSession(fork.id);
  }

  function stopCurrentRun() {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsSending(false);
  }

  async function sendMessage(text: string, files: File[]) {
    let sessionId = activeSessionId;
    if (!sessionId) {
      const session = await api.createSession('New chat');
      sessionId = session.id;
      setActiveSessionId(session.id);
      await loadSessions();
    }

    const contentParts = await buildHermesContentParts(text, files);
    const userPreview = stringifyComposerMessage(text, files);
    const assistant = makeAssistantMessage();
    setMessages((prev) => [...prev, makeUserMessage(userPreview), assistant]);
    setToolEvents([]);
    setIsSending(true);

    const controller = new AbortController();
    abortRef.current = controller;
    let streamed = '';

    try {
      await api.sendMessageStream(sessionId, contentParts.length === 1 && contentParts[0].type === 'text' ? contentParts[0].text : contentParts, {
        onDelta(delta) {
          streamed += delta;
          setMessages((prev) => prev.map((message) => message.id === assistant.id ? { ...message, content: streamed } : message));
        },
        onToolEvent(event) {
          setToolEvents((prev) => [...prev, event]);
        },
        onComplete(content) {
          streamed = content || streamed;
          setMessages((prev) => prev.map((message) => message.id === assistant.id ? { ...message, content: streamed } : message));
        },
        onError(message) {
          setMessages((prev) => prev.map((row) => row.id === assistant.id ? { ...row, content: `Amos error: ${message}` } : row));
        },
      }, controller.signal);
      await loadSessions();
      await loadMessages(sessionId);
    } catch (error) {
      if (!controller.signal.aborted) {
        setMessages((prev) => prev.map((message) => message.id === assistant.id ? { ...message, content: `Amos request failed: ${error instanceof Error ? error.message : String(error)}` } : message));
      }
    } finally {
      setIsSending(false);
      abortRef.current = null;
    }
  }

  return (
    <div className={`dashboard-layout ${sidebarOpen ? '' : 'sidebar-collapsed'}`}>
      {sidebarOpen && (
        <Sidebar
          sessions={sessions}
          activeSessionId={activeSessionId}
          status={status}
          model={caps.model}
          onNewSession={newSession}
          onSelectSession={selectSession}
          onDeleteSession={deleteSession}
          onForkSession={forkSession}
          onClose={() => setSidebarOpen(false)}
        />
      )}
      <main className="chat-main">
        <HeaderBar
          caps={caps}
          onRefresh={refreshAll}
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((open) => !open)}
        />
        {activeSession && <div className="active-session-banner">{activeSession.title || activeSession.id}</div>}
        <ChatArea messages={messages} toolEvents={toolEvents} isSending={isSending} />
        <section className="chat-input-section">
          <ChatInput onSend={sendMessage} onStop={stopCurrentRun} isSending={isSending} />
        </section>
      </main>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(<App />);
