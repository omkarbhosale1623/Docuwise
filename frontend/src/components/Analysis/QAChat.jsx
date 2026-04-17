import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User } from 'lucide-react';
import { analysisService } from '../../services/analysisService';
import toast from 'react-hot-toast';

const DEFAULT_GREETING =
  "Hello! I've analysed your document. Ask me anything about it, key metrics, specific sections, or anything you're curious about.";

const QUICK_QUESTIONS = [
  'What are the main takeaways?',
  'Which entities stand out most?',
  'What risks or concerns are mentioned?',
];

export default function QAChat({ analysisId, initialHistory = [] }) {
  const [messages, setMessages] = useState(() => buildMessages(initialHistory));
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    setMessages(buildMessages(initialHistory));
  }, [analysisId, initialHistory]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async (prefilledQuestion) => {
    const question = (prefilledQuestion ?? input).trim();
    if (!question || loading) return;

    setMessages((prev) => [...prev, { role: 'user', text: question }]);
    setInput('');
    setLoading(true);

    try {
      const res = await analysisService.askQA(analysisId, question);
      const answer = res.data.data.answer;
      setMessages((prev) => [...prev, { role: 'ai', text: answer }]);
    } catch {
      toast.error('Failed to get answer. Please try again.');
      setMessages((prev) => [
        ...prev,
        { role: 'ai', text: "Sorry, I couldn't process that question. Please try again." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card p-5 md:p-6">
      <h4 className="text-[14px] font-semibold flex items-center gap-2 mb-4">
        <Bot size={16} className="text-accent" />
        Ask a question about this document
      </h4>

      <div className="flex flex-wrap gap-2 mb-4">
        {QUICK_QUESTIONS.map((question) => (
          <button
            key={question}
            type="button"
            onClick={() => send(question)}
            disabled={loading}
            className="px-3 py-1.5 rounded-full border border-black/10 bg-surface2 text-[12px] text-muted hover:text-ink hover:bg-surface3 transition-all disabled:opacity-50"
          >
            {question}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3 max-h-80 overflow-y-auto pr-1 mb-4">
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs ${
                msg.role === 'user' ? 'bg-ink text-bg' : 'bg-accent-light text-accent'
              }`}
            >
              {msg.role === 'user' ? <User size={13} /> : <Bot size={13} />}
            </div>
            <div
              className={`max-w-[85%] px-3.5 py-2.5 rounded-xl text-[13px] leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-accent text-white rounded-tr-sm'
                  : 'bg-surface2 text-ink rounded-tl-sm border border-black/[0.05]'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex gap-2">
            <div className="w-7 h-7 rounded-full bg-accent-light flex items-center justify-center">
              <Bot size={13} className="text-accent" />
            </div>
            <div className="bg-surface2 rounded-xl rounded-tl-sm px-4 py-3 border border-black/[0.05]">
              <div className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="w-1.5 h-1.5 bg-muted rounded-full animate-bounce"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="flex gap-2">
        <input
          className="input flex-1"
          placeholder="Ask anything about this document..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
          disabled={loading}
        />
        <button
          onClick={() => send()}
          disabled={loading || !input.trim()}
          className="btn-accent px-3.5 py-2 rounded-lg disabled:opacity-50"
        >
          <Send size={15} />
        </button>
      </div>
    </div>
  );
}

function buildMessages(history) {
  const seeded = history.flatMap((item) => [
    { role: 'user', text: item.question },
    { role: 'ai', text: item.answer },
  ]);

  return seeded.length > 0 ? seeded : [{ role: 'ai', text: DEFAULT_GREETING }];
}
