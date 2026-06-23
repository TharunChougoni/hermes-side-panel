import React from 'react';
import { Settings, X, MessageSquarePlus, Bot, GitFork, Trash2 } from 'lucide-react';
import type { HermesSession } from '../lib/hermesApi';

interface SidebarProps {
  sessions: HermesSession[];
  activeSessionId?: string;
  status: 'checking' | 'online' | 'offline';
  model?: string;
  onNewSession: () => void;
  onSelectSession: (sessionId: string) => void;
  onDeleteSession: (sessionId: string) => void;
  onForkSession: (sessionId: string) => void;
  onClose?: () => void;
}

function sessionTitle(session: HermesSession): string {
  return session.title || session.id.replace(/^api_/, '');
}

export function Sidebar({
  sessions,
  activeSessionId,
  status,
  model,
  onNewSession,
  onSelectSession,
  onDeleteSession,
  onForkSession,
  onClose,
}: SidebarProps) {
  const displayModel = model?.toLowerCase().includes('hermes') ? 'Amos Core' : (model || 'Connected');
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="logo-area">
          <Bot size={24} className="text-accent" />
          <span className="logo-text">Amos</span>
        </div>
        {onClose && <button onClick={onClose} className="icon-button" title="Hide Panel"><X size={18} /></button>}
      </div>

      <div className="sidebar-actions">
        <button className="new-chat-btn" onClick={onNewSession}>
          <MessageSquarePlus size={17} />
          <span>New chat</span>
        </button>
      </div>

      <div className="sidebar-nav session-list">
        {sessions.map((session) => (
          <button
            key={session.id}
            className={`nav-item session-item ${session.id === activeSessionId ? 'active' : ''}`}
            onClick={() => onSelectSession(session.id)}
            title={sessionTitle(session)}
          >
            <span className="session-title">{sessionTitle(session)}</span>
            <span className="session-actions" onClick={(event) => event.stopPropagation()}>
              <button className="mini-icon-button" onClick={() => onForkSession(session.id)} title="Fork session"><GitFork size={13} /></button>
              <button className="mini-icon-button danger" onClick={() => onDeleteSession(session.id)} title="Delete session"><Trash2 size={13} /></button>
            </span>
          </button>
        ))}
      </div>

      <div className="sidebar-footer">
        <div className="status-indicator">
          <span className={`status-dot ${status}`}></span>
          <div className="status-text">
            <strong>Amos Core</strong>
            <span>{status === 'online' ? displayModel : status === 'checking' ? 'Checking...' : 'Offline'}</span>
          </div>
        </div>
        <button className="icon-button" title="Capabilities panel is in the header">
          <Settings size={18} />
        </button>
      </div>
    </aside>
  );
}
