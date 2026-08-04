import React, { useState, useRef, useEffect } from 'react';
import { sendAiCommand } from '../services/api';
import { Send, Bot, Sparkles, Terminal, ChevronRight, HelpCircle } from 'lucide-react';

const AiAssistant = ({ showToast }) => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 'msg-initial',
      sender: 'assistant',
      text: "Hello! I am your office seating AI administrator. You can type commands in plain English to manage seat allocations. For example, try:\n\n• \"Move Rahul from A2 to B4\"\n• \"Assign Priya to seat C3\"\n• \"Swap seats of Rahul and Anjali\"\n• \"Remove Amit from his seat\"\n• \"Allocate the next available seat to John\""
    }
  ]);
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const suggestions = [
    "Move Rahul from A2 to B4",
    "Assign Priya to seat C3",
    "Swap seats of Rahul and Anjali",
    "Remove Amit from his seat",
    "Allocate the next available seat to John"
  ];

  const handleSend = async (textToSend) => {
    const prompt = textToSend || input;
    if (!prompt.trim()) return;

    // Add user message
    const userMsg = {
      id: `msg-${Date.now()}-user`,
      sender: 'user',
      text: prompt
    };
    setMessages(prev => [...prev, userMsg]);
    
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      const res = await sendAiCommand(prompt);
      const data = res.data;

      // Add assistant message
      const botMsg = {
        id: `msg-${Date.now()}-bot`,
        sender: 'assistant',
        text: data.message,
        actionDetails: data.parsedAction
      };
      setMessages(prev => [...prev, botMsg]);
      showToast(data.message);
    } catch (err) {
      const errorMsg = err.response?.data?.error || 'Failed to process AI command.';
      const botMsg = {
        id: `msg-${Date.now()}-bot`,
        sender: 'assistant',
        text: `❌ Command failed: ${errorMsg}`
      };
      setMessages(prev => [...prev, botMsg]);
      showToast(errorMsg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 h-[calc(100vh-160px)] animate-fade-in">
      {/* Chat Terminal (Cols 1 & 2) */}
      <div className="lg:col-span-2 glass-panel flex flex-col overflow-hidden h-full">
        {/* Chat Header */}
        <div className="p-4 border-b border-slate-900 bg-slate-950/20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-blue-500 animate-pulse" />
            <span className="font-bold text-sm text-slate-200">AI Command Console</span>
          </div>
          <span className="text-[10px] text-slate-500 font-mono">Gemini-2.5-Flash</span>
        </div>

        {/* Chat History */}
        <div className="flex-1 p-6 overflow-y-auto space-y-4 font-sans text-xs">
          {messages.map(msg => (
            <div
              key={msg.id}
              className={`flex flex-col max-w-[85%] ${
                msg.sender === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'
              }`}
            >
              <div
                className={`p-4 rounded-2xl leading-relaxed whitespace-pre-line shadow-md border ${
                  msg.sender === 'user'
                    ? 'bg-blue-600 border-blue-500 text-white rounded-tr-sm'
                    : 'bg-slate-900/60 border-slate-800 text-slate-300 rounded-tl-sm'
                }`}
              >
                {msg.text}

                {/* Structured Action Details */}
                {msg.actionDetails && (
                  <div className="mt-3 pt-3 border-t border-slate-800/80 text-[10px] text-slate-400 space-y-1.5">
                    <div className="flex gap-1.5 items-center text-blue-400 font-semibold mb-1">
                      <Terminal size={10} />
                      <span>Action Details</span>
                    </div>
                    <div className="bg-slate-950 p-3 rounded-lg border border-slate-905 flex flex-wrap gap-x-4 gap-y-1.5">
                      <div className="flex gap-1"><span className="text-slate-500 font-medium">Operation:</span> <span className="text-slate-300 font-mono font-bold uppercase">{msg.actionDetails.action}</span></div>
                      <div className="flex gap-1"><span className="text-slate-500 font-medium">Target Staff:</span> <span className="text-slate-300 font-bold">{msg.actionDetails.employee}</span></div>
                      {msg.actionDetails.employee2 && (
                        <div className="flex gap-1"><span className="text-slate-500 font-medium">Partner Staff:</span> <span className="text-slate-300 font-bold">{msg.actionDetails.employee2}</span></div>
                      )}
                      {msg.actionDetails.from && (
                        <div className="flex gap-1"><span className="text-slate-500 font-medium">From:</span> <span className="text-slate-300 font-mono font-bold">{msg.actionDetails.from}</span></div>
                      )}
                      {msg.actionDetails.to && (
                        <div className="flex gap-1"><span className="text-slate-500 font-medium">To:</span> <span className="text-slate-300 font-mono font-bold">{msg.actionDetails.to}</span></div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex flex-col mr-auto max-w-[85%] items-start">
              <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-2xl rounded-tl-sm text-slate-300">
                <div className="flex items-center gap-1.5">
                  <div className="typing-dot w-2 h-2 rounded-full bg-slate-500"></div>
                  <div className="typing-dot w-2 h-2 rounded-full bg-slate-500"></div>
                  <div className="typing-dot w-2 h-2 rounded-full bg-slate-500"></div>
                </div>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-4 border-t border-slate-900 bg-slate-950/20">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex gap-3"
          >
            <input
              type="text"
              disabled={loading}
              placeholder="E.g., Move Rahul from A2 to B4..."
              className="flex-1 bg-slate-900 border border-slate-800 focus:border-blue-600 focus:outline-none rounded-xl px-4 py-3 text-xs text-slate-300 disabled:opacity-50"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="px-4 py-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-xl text-white shadow-lg shadow-blue-600/10 flex items-center justify-center transition-all"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      </div>

      {/* Suggested commands */}
      <div className="glass-panel p-6 h-fit space-y-5">
        <h4 className="text-sm font-bold text-slate-200 flex items-center gap-2 pb-3 border-b border-slate-900">
          <HelpCircle size={16} className="text-indigo-500" /> Predefined Prompts
        </h4>
        <p className="text-xs text-slate-400 leading-relaxed">
          Click any command suggestion to test the AI assistant parsing logic:
        </p>
        <div className="flex flex-col gap-2">
          {suggestions.map((s, i) => (
            <button
              key={i}
              onClick={() => handleSend(s)}
              disabled={loading}
              className="flex items-center justify-between text-left p-3 bg-slate-900/40 border border-slate-800 hover:border-slate-700/80 rounded-xl text-xs text-slate-300 hover:text-white transition-all disabled:opacity-50 group"
            >
              <span>{s}</span>
              <ChevronRight size={14} className="text-slate-500 group-hover:translate-x-0.5 transition-transform" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AiAssistant;
