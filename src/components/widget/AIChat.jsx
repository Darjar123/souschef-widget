import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader2, AlertCircle } from 'lucide-react';
import clsx from 'clsx';

const QUICK_PROMPTS = [
  'Where can I find this ingredient?',
  'What can I substitute for butter?',
  'Can I make this dairy-free?',
  'How do I store leftovers?',
];

const MOCK_RESPONSES = [
  "Great question! Most well-stocked grocery stores carry that in their baking aisle. You can also find it at specialty food stores or order online from Amazon Fresh or Walmart Grocery.",
  "You can substitute it with an equal amount of coconut oil or vegan butter for a dairy-free option. The texture will be very similar!",
  "Absolutely! Swap the butter for coconut oil and use a plant-based milk instead of regular milk. The results are delicious.",
  "Store any leftovers in an airtight container at room temperature for up to 3 days, or freeze for up to 3 months.",
];

export default function AIChat({ recipe, proxyUrl, primaryColor, isDark }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: `Hi! I'm your ingredient assistant for ${recipe?.name || 'this recipe'}. Ask me where to find ingredients, substitutions, or any cooking questions!`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async (text) => {
    const question = text.trim();
    if (!question || loading) return;

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: question }]);
    setLoading(true);

    try {
      let answer;

      if (!proxyUrl) {
        // Demo mode: return a mock response.
        await new Promise((r) => setTimeout(r, 900));
        answer = MOCK_RESPONSES[Math.floor(Math.random() * MOCK_RESPONSES.length)];
        answer += '\n\n*(Demo mode — add a proxy URL in the builder to enable real AI responses.)*';
      } else {
        const res = await fetch(proxyUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question,
            recipeName: recipe?.name || 'this recipe',
            ingredients: recipe?.ingredients || [],
          }),
        });

        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        answer = data.answer || 'Sorry, I could not get a response.';
      }

      setMessages((prev) => [...prev, { role: 'assistant', text: answer }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'error', text: 'Could not reach the AI. Please check your proxy URL.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const textColor = isDark ? 'text-gray-200' : 'text-gray-800';
  const mutedColor = isDark ? 'text-gray-500' : 'text-gray-400';
  const inputBg = isDark ? 'bg-white/5 border-white/10 text-white placeholder-gray-600' : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400';
  const assistantBg = isDark ? 'bg-white/8' : 'bg-gray-100';
  const userBg = 'text-white';

  return (
    <div className="flex flex-col h-full" style={{ minHeight: 300 }}>
      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 scrollbar-hide">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={clsx('flex gap-2 items-start', msg.role === 'user' ? 'flex-row-reverse' : '')}
          >
            {/* Avatar */}
            <div
              className={clsx(
                'w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5',
                msg.role === 'user'
                  ? 'text-white'
                  : msg.role === 'error'
                  ? 'bg-red-500/20'
                  : isDark ? 'bg-white/10' : 'bg-gray-200'
              )}
              style={msg.role === 'user' ? { backgroundColor: primaryColor } : {}}
            >
              {msg.role === 'user' ? (
                <User size={12} />
              ) : msg.role === 'error' ? (
                <AlertCircle size={12} className="text-red-400" />
              ) : (
                <Bot size={12} className={isDark ? 'text-gray-300' : 'text-gray-600'} />
              )}
            </div>

            {/* Bubble */}
            <div
              className={clsx(
                'px-3 py-2 rounded-2xl text-xs leading-relaxed max-w-[85%] whitespace-pre-line',
                msg.role === 'user'
                  ? `${userBg} rounded-tr-sm`
                  : msg.role === 'error'
                  ? 'bg-red-500/15 text-red-400 rounded-tl-sm'
                  : `${assistantBg} ${textColor} rounded-tl-sm`
              )}
              style={msg.role === 'user' ? { backgroundColor: primaryColor } : {}}
            >
              {msg.text}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex gap-2 items-start">
            <div className={clsx('w-6 h-6 rounded-full flex items-center justify-center', isDark ? 'bg-white/10' : 'bg-gray-200')}>
              <Bot size={12} className={isDark ? 'text-gray-300' : 'text-gray-600'} />
            </div>
            <div className={clsx('px-3 py-2 rounded-2xl rounded-tl-sm', assistantBg)}>
              <Loader2 size={14} className={clsx('animate-spin', mutedColor)} />
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Quick prompts */}
      {messages.length < 3 && (
        <div className="px-4 pb-2 flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((p) => (
            <button
              key={p}
              onClick={() => send(p)}
              className={clsx(
                'text-[10px] px-2.5 py-1.5 rounded-full border transition-colors',
                isDark
                  ? 'border-white/10 text-gray-400 hover:border-white/25 hover:text-white'
                  : 'border-gray-200 text-gray-500 hover:border-gray-300 hover:text-gray-700'
              )}
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className={clsx('px-3 pb-3 pt-1 border-t shrink-0', isDark ? 'border-white/5' : 'border-gray-100')}>
        <form
          onSubmit={(e) => { e.preventDefault(); send(input); }}
          className="flex gap-2 items-center"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about ingredients…"
            className={clsx(
              'flex-1 text-xs px-3 py-2.5 rounded-xl border focus:outline-none transition-colors',
              inputBg
            )}
            disabled={loading}
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            style={{ backgroundColor: input.trim() && !loading ? primaryColor : undefined }}
            className={clsx(
              'w-9 h-9 rounded-xl flex items-center justify-center transition-all text-white shrink-0',
              input.trim() && !loading
                ? 'hover:opacity-90 active:scale-95'
                : isDark ? 'bg-white/10 text-gray-600 cursor-not-allowed' : 'bg-gray-100 text-gray-400 cursor-not-allowed'
            )}
          >
            <Send size={14} />
          </button>
        </form>
      </div>
    </div>
  );
}
