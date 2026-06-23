import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkBreaks from 'remark-breaks';
import rehypeKatex from 'rehype-katex';
import rehypeHighlight from 'rehype-highlight';
import { Copy, Check, Wrench, Loader2 } from 'lucide-react';
import type { HermesMessage, ToolEvent } from '../lib/hermesApi';
import { normalizeMathDelimiters } from '../lib/markdown';

export type { HermesMessage as Message } from '../lib/hermesApi';

async function copyText(text: string) {
  await navigator.clipboard.writeText(text);
  return true;
}

function CopyButton({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function onCopy() {
    await copyText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button className="copy-btn" onClick={onCopy} title={label || 'Copy to clipboard'}>
      {copied ? <Check size={14} className="text-success" /> : <Copy size={14} />}
      {label && <span>{copied ? 'Copied' : label}</span>}
    </button>
  );
}

function extractText(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return extractText(node.props.children);
  return '';
}

function paragraphClassName(text: string): string | undefined {
  const trimmed = text.trim();
  if (/^Phase\s+\d+:/i.test(trimmed)) return 'stream-card stream-phase';
  if (/^Progress:\s*\d+%/i.test(trimmed)) return 'stream-card stream-progress';
  if (/^Subagent\s+[A-Z](?:\s+result)?:/i.test(trimmed)) return 'stream-card stream-subagent';
  if (/^Coordinator synthesis:/i.test(trimmed)) return 'stream-card stream-coordinator';
  if (/^Simulated (tool call|output|final report):/i.test(trimmed)) return 'stream-card stream-tool';
  if (/^\[\d{2}:\d{2}\]/.test(trimmed)) return 'stream-log';
  if (/^Heartbeat\s+\d+:/i.test(trimmed)) return 'stream-heartbeat';
  if (/^(Final heartbeat|Final line):/i.test(trimmed)) return 'stream-card stream-final';
  if (/^Checkpoint:/i.test(trimmed)) return 'stream-card stream-checkpoint';
  return undefined;
}

function MarkdownMessage({ content }: { content: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath, remarkBreaks]}
      rehypePlugins={[rehypeKatex, rehypeHighlight]}
      components={{
        p({ children }) {
          const text = extractText(children);
          const className = paragraphClassName(text);
          return <p className={className}>{children}</p>;
        },
        pre({ children }) {
          const raw = extractText(children);
          return (
            <div className="code-shell">
              <div className="code-bar">
                <span className="code-label">code</span>
                <CopyButton text={raw} label="Copy" />
              </div>
              <pre>{children}</pre>
            </div>
          );
        },
      }}
    >
      {normalizeMathDelimiters(content || '')}
    </ReactMarkdown>
  );
}

function MessageBubble({ message, streaming }: { message: HermesMessage; streaming?: boolean }) {
  const isUser = message.role === 'user';
  return (
    <article className={`message ${message.role}`}>
      <div className="message-meta">
        <span className="sender-name">
          {isUser ? 'You' : message.role === 'system' ? 'System' : 'Amos'}
          {streaming && <Loader2 size={13} className="spin-inline" />}
        </span>
        {!isUser && <CopyButton text={message.content} />}
      </div>
      <div className="message-body">
        {message.content ? <MarkdownMessage content={message.content} /> : <span className="muted">Amos is working...</span>}
      </div>
    </article>
  );
}

function ToolEvents({ events }: { events: ToolEvent[] }) {
  if (!events.length) return null;
  return (
    <div className="tool-events-stack">
      {events.slice(-8).map((event) => (
        <details key={event.id} className={`tool-event ${event.status}`} open={event.status === 'running'}>
          <summary>
            <Wrench size={14} />
            <span>{event.toolName || event.event}</span>
            <small>{event.status}</small>
          </summary>
          {event.preview && <pre>{event.preview}</pre>}
        </details>
      ))}
    </div>
  );
}

export function ChatArea({ messages, toolEvents, isSending }: { messages: HermesMessage[]; toolEvents: ToolEvent[]; isSending: boolean }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const shouldStickToBottomRef = useRef(true);
  const previousMessageCountRef = useRef(0);

  function updateStickiness() {
    const scrollNode = scrollRef.current;
    if (!scrollNode) return;
    const distanceFromBottom = scrollNode.scrollHeight - scrollNode.scrollTop - scrollNode.clientHeight;
    shouldStickToBottomRef.current = distanceFromBottom < 96;
  }

  useLayoutEffect(() => {
    const scrollNode = scrollRef.current;
    if (!scrollNode) return;

    const messageCountChanged = messages.length !== previousMessageCountRef.current;
    previousMessageCountRef.current = messages.length;

    if (messageCountChanged || shouldStickToBottomRef.current) {
      scrollNode.scrollTop = scrollNode.scrollHeight;
      shouldStickToBottomRef.current = true;
    }
  }, [messages, toolEvents]);

  useEffect(() => {
    updateStickiness();
  }, []);

  return (
    <div className="chat-area-scroll" ref={scrollRef} onScroll={updateStickiness}>
      <div className="messages-container">
        {messages.length === 0 ? (
          <div className="empty-state">
            <div className="empty-orb">⚕</div>
            <h1>Amos Native Chat</h1>
            <p>Web-debuggable first. Real sessions, streaming, tool events, images, and text attachments through the Hermes API server.</p>
          </div>
        ) : (
          messages.map((message, index) => (
            <MessageBubble key={message.id} message={message} streaming={isSending && index === messages.length - 1 && message.role === 'assistant'} />
          ))
        )}
        <ToolEvents events={toolEvents} />
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
