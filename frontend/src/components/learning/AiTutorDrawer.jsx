import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage } from '../../lib/api';

const STARTER_PROMPTS = [
  'Explain this concept simply',
  'Give me a small hint without the full answer',
  'How do I debug my code step by step?',
];

function BotIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="8" width="18" height="12" rx="3" />
      <path d="M12 2v6" />
      <circle cx="12" cy="2" r="1" />
      <circle cx="9" cy="14" r="1" fill="currentColor" />
      <circle cx="15" cy="14" r="1" fill="currentColor" />
    </svg>
  );
}

function MessageBody({ text }) {
  const parts = String(text || '').split(/(```[\s\(\S\)]*?```)/g);
  return (
    <div className="space-y-2 text-sm leading-relaxed">
      {parts.map((part, idx) => {
        if (part.startsWith('```') && part.endsWith('```')) {
          const code = part.replace(/^```[^\n]*\n?/, '').replace(/```$/, '');
          return (
            <pre
              key={idx}
              className="overflow-x-auto rounded-xl border border-line bg-ink p-3 font-mono text-xs text-lime"
            >
              <code>{code}</code>
            </pre>
          );
        }
        return (
          <p key={idx} className="whitespace-pre-line">
            {part}
          </p>
        );
      })}
    </div>
  );
}

export default function AiTutorDrawer({ context = {} }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, open]);

  const isKids = user?.audienceTrack === 'kids';

  async function sendMessage(textToSend) {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const nextMessages = [...messages, { role: 'user', content: trimmed }];
    setMessages(nextMessages);
    setInput('');
    setError('');
    setLoading(true);

    try {
      const res = await api.post('/ai/tutor', {
        message: trimmed,
        history: messages.slice(-8),
        context: {
          ...context,
          audienceTrack: user?.audienceTrack || 'adults',
        },
      });
      setMessages([...nextMessages, { role: 'assistant', content: res.data.reply }]);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open HoheBot"
        className="fixed bottom-7 right-6 z-40 inline-flex items-center gap-2.5 rounded-full bg-lime px-5 py-3 text-sm font-semibold text-ink ring-1 ring-white/25 shadow-[0_10px_30px_-5px_rgba(190,242,100,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:brightness-105 hover:shadow-[0_14px_34px_-4px_rgba(190,242,100,0.65)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
      >
        <span className="inline-flex size-6 items-center justify-center rounded-full bg-ink/10">
          <BotIcon />
        </span>
        <span>HoheBot</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="HoheBot"
            className="flex h-full w-full max-w-md flex-col border-l border-line bg-ink-2 text-fg shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-block h-2 w-2 rounded-full bg-lime shadow-[0_0_8px_rgba(190,242,100,0.9)]" />
                  <h2 className="font-display text-lg font-semibold text-white">HoheBot</h2>
                </div>
                <p className="mt-0.5 text-xs text-white/60">
                  {context.lessonTitle ? `Context: ${context.lessonTitle}` : 'Hints & concept explanations'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setMessages([]);
                      setError('');
                    }}
                    className="rounded-lg border border-line px-2.5 py-1 text-xs text-white/70 hover:border-lime hover:text-lime"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close HoheBot"
                  className="rounded-lg border border-line px-2.5 py-1 text-xs text-white/70 hover:border-lime hover:text-lime"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {messages.length === 0 && (
                <div className="space-y-4 rounded-2xl border border-line bg-ink p-4">
                  <p className="text-sm text-white/80">
                    {isKids
                      ? 'Hi Explorer! I am HoheBot. Ask me for a clue, an explanation, or help if your code gets stuck.'
                      : 'Hi, I am HoheBot. Ask a question about this lesson or your code, and I will guide you with hints without spoiling solutions.'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => sendMessage(prompt)}
                        className="rounded-full border border-line bg-ink-2 px-3 py-1.5 text-left text-xs text-white/80 transition hover:border-lime hover:text-lime"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg, i) => (
                <div
                  key={i}
                  className={
                    msg.role === 'user'
                      ? 'ml-8 rounded-2xl bg-lime px-4 py-3 text-ink'
                      : 'mr-4 rounded-2xl border border-line bg-ink px-4 py-3 text-white/90'
                  }
                >
                  <MessageBody text={msg.content} />
                </div>
              ))}

              {loading && (
                <div className="mr-12 rounded-2xl border border-line bg-ink px-4 py-3 text-xs text-white/60">
                  HoheBot is thinking…
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-200">
                  {error}
                </div>
              )}
              <div ref={endRef} />
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="border-t border-line p-4"
            >
              <div className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  maxLength={2000}
                  placeholder={isKids ? 'Ask HoheBot for a clue...' : 'Ask HoheBot a question...'}
                  className="flex-1 rounded-xl border border-line bg-ink px-3.5 py-2.5 text-sm text-white placeholder:text-white/40 focus:border-lime focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  className="rounded-xl bg-lime px-4 py-2.5 text-sm font-semibold text-ink transition hover:brightness-105 disabled:opacity-40"
                >
                  Send
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}