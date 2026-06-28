import { useState, useRef, useEffect } from 'react';
import { Send, MessageSquare } from 'lucide-react';

interface Message {
  id: string;
  userId: string;
  userName: string;
  text: string;
  timestamp: Date;
}

export function ChatPanel() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = () => {
    if (!input.trim()) return;
    const msg: Message = {
      id: `msg-${Date.now()}`,
      userId: 'current-user',
      userName: 'You',
      text: input.trim(),
      timestamp: new Date(),
    };
    setMessages([...messages, msg]);
    setInput('');
  };

  return (
    <div className="w-72 bg-surface-900 border-l border-surface-700 flex flex-col">
      <div className="px-4 py-3 border-b border-surface-700">
        <h3 className="text-sm font-semibold text-surface-200 flex items-center gap-2">
          <MessageSquare size={16} />
          Chat
        </h3>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.length === 0 ? (
          <div className="text-center py-8 text-surface-500 text-sm">
            <MessageSquare size={24} className="mx-auto mb-2 opacity-50" />
            <p>No messages yet</p>
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className="bg-surface-800 rounded-lg p-2.5">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-primary-400">{msg.userName}</span>
                <span className="text-xs text-surface-500">
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <p className="text-sm text-surface-200">{msg.text}</p>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>
      <div className="p-3 border-t border-surface-700">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
            className="input text-sm flex-1"
            placeholder="Type a message..."
          />
          <button onClick={sendMessage} className="btn-primary p-2">
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
