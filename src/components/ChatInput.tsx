import React, { useRef, useState, useEffect } from 'react';
import { Paperclip, Send, X, FileText, Square } from 'lucide-react';

interface ChatInputProps {
  onSend: (text: string, files: File[]) => void;
  onStop: () => void;
  isSending: boolean;
}

export function ChatInput({ onSend, onStop, isSending }: ChatInputProps) {
  const [draft, setDraft] = useState('');
  const [attachments, setAttachments] = useState<File[]>([]);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const canSend = (draft.trim().length > 0 || attachments.length > 0) && !isSending;

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
      inputRef.current.style.height = `${Math.min(inputRef.current.scrollHeight, 200)}px`;
    }
  }, [draft]);

  function handleAttach(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files || []);
    if (!files.length) return;
    setAttachments((prev) => {
      const seen = new Set(prev.map((file) => `${file.name}:${file.size}:${file.lastModified}`));
      const fresh = files.filter((file) => !seen.has(`${file.name}:${file.size}:${file.lastModified}`));
      return [...prev, ...fresh];
    });
    event.currentTarget.value = '';
  }

  function removeAttachment(file: File) {
    setAttachments((prev) => prev.filter((item) => item !== file));
  }

  function handleSend() {
    if (!canSend) return;
    onSend(draft.trim(), attachments);
    setDraft('');
    setAttachments([]);
    if (inputRef.current) inputRef.current.style.height = 'auto';
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
    if (event.key === 'Escape' && isSending) {
      event.preventDefault();
      onStop();
    }
  }

  return (
    <div className="chat-input-wrapper">
      {attachments.length > 0 && (
        <div className="attachments-bar">
          {attachments.map((file) => (
            <div key={`${file.name}:${file.size}:${file.lastModified}`} className="attachment-chip">
              <FileText size={14} className="text-accent" />
              <span className="attachment-name" title={`${file.name} (${file.type || 'unknown'}, ${file.size} bytes)`}>{file.name}</span>
              <button onClick={() => removeAttachment(file)} className="remove-btn" title="Remove attachment">
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="chat-input-container">
        <input ref={fileRef} type="file" multiple hidden onChange={handleAttach} />
        <button className="attach-btn" onClick={() => fileRef.current?.click()} disabled={isSending} title="Attach images or text/code files">
          <Paperclip size={20} />
        </button>

        <textarea
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Ask Amos... attach images/text, Shift+Enter newline, Esc stop"
          disabled={isSending}
          rows={1}
        />

        {isSending ? (
          <button className="send-btn active stop" onClick={onStop} title="Stop response">
            <Square size={16} />
          </button>
        ) : (
          <button className={`send-btn ${canSend ? 'active' : ''}`} onClick={handleSend} disabled={!canSend} title="Send message">
            <Send size={18} />
          </button>
        )}
      </div>
    </div>
  );
}
