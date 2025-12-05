import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { chatApi } from '../services/api';
import { Bot, User, ArrowLeft, Trash2 } from 'lucide-react';

interface Message {
  role: 'ai' | 'user';
  content: string;
}

interface ConversationHistory {
  id: string;
  roomId: number;
  messages: Message[];
  createdAt: number;
}

function ChatRoom() {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isGameStarted, setIsGameStarted] = useState(false);
  const [isGameEnded, setIsGameEnded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [conversationHistory, setConversationHistory] = useState<ConversationHistory[]>([]);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    loadConversationHistory();
  }, []);

  useEffect(() => {
    if (roomId && currentConversationId === null) {
      const newConversationId = `conv_${roomId}_${Date.now()}`;
      setCurrentConversationId(newConversationId);
    }
  }, [roomId]);

  useEffect(() => {
    if (currentConversationId && messages.length > 0) {
      saveConversationToLocalStorage();
    }
  }, [messages, currentConversationId]);

  const loadConversationHistory = () => {
    try {
      const stored = localStorage.getItem('conversationHistory');
      if (stored) {
        const parsed = JSON.parse(stored);
        setConversationHistory(parsed);
      }
    } catch (error) {
      console.error('Failed to load conversation history:', error);
    }
  };

  const saveConversationToLocalStorage = () => {
    if (!currentConversationId) return;

    try {
      const updatedHistory = conversationHistory.map((conv) =>
        conv.id === currentConversationId
          ? { ...conv, messages, updatedAt: Date.now() }
          : conv
      );

      if (!updatedHistory.find((conv) => conv.id === currentConversationId)) {
        updatedHistory.push({
          id: currentConversationId,
          roomId: Number(roomId),
          messages,
          createdAt: Date.now(),
        });
      }

      setConversationHistory(updatedHistory);
      localStorage.setItem('conversationHistory', JSON.stringify(updatedHistory));
    } catch (error) {
      console.error('Failed to save conversation:', error);
    }
  };

  const loadConversation = (conversationId: string) => {
    const conversation = conversationHistory.find((conv) => conv.id === conversationId);
    if (conversation) {
      setMessages(conversation.messages);
      setCurrentConversationId(conversationId);
      const hasGameEnded = conversation.messages.some(
        (msg) => msg.role === 'ai' && msg.content.includes('游戏已结束')
      );
      setIsGameEnded(hasGameEnded);
      const hasStarted = conversation.messages.some((msg) => msg.content === '开始');
      setIsGameStarted(hasStarted);
    }
  };

  const deleteConversation = (conversationId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = conversationHistory.filter((conv) => conv.id !== conversationId);
    setConversationHistory(updated);
    localStorage.setItem('conversationHistory', JSON.stringify(updated));

    if (currentConversationId === conversationId) {
      setMessages([]);
      setIsGameStarted(false);
      setIsGameEnded(false);
      setCurrentConversationId(null);
    }
  };

  const handleSendMessage = async (message: string) => {
    if (!message.trim() || !roomId || isLoading) return;

    const userMessage: Message = { role: 'user', content: message };
    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      const aiResponse = await chatApi.sendMessage(Number(roomId), message);
      const aiMessage: Message = { role: 'ai', content: aiResponse };
      setMessages((prev) => [...prev, aiMessage]);

      if (aiResponse.includes('游戏已结束')) {
        setIsGameEnded(true);
      }
    } catch (error) {
      console.error('Failed to send message:', error);
      const errorMessage: Message = {
        role: 'ai',
        content: '抱歉，发送消息失败，请稍后重试。'
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartGame = async () => {
    if (isGameStarted) return;

    setIsGameStarted(true);
    await handleSendMessage('开始');
  };

  const handleEndGame = async () => {
    if (isGameEnded) return;
    await handleSendMessage('结束');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSendMessage(inputValue);
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="h-screen flex flex-col lg:flex-row">
        <div className="bg-white border-r border-slate-200 w-full lg:w-64 flex-shrink-0 flex flex-col max-h-screen">
          <div className="p-4 border-b border-slate-200">
            <h2 className="text-lg font-bold text-slate-800">历史对话</h2>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {conversationHistory.length === 0 ? (
              <p className="text-slate-400 text-sm text-center py-8">暂无对话记录</p>
            ) : (
              conversationHistory.map((conv, index) => (
                <button
                  key={conv.id}
                  onClick={() => loadConversation(conv.id)}
                  className={`w-full text-left px-3 py-3 rounded-lg transition-all flex items-center justify-between group ${
                    currentConversationId === conv.id
                      ? 'bg-blue-100 text-blue-800 shadow-sm'
                      : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">对话 {index + 1}</p>
                    <p className="text-xs text-slate-500">{formatDate(conv.createdAt)}</p>
                  </div>
                  <button
                    onClick={(e) => deleteConversation(conv.id, e)}
                    className="ml-2 p-1 opacity-0 group-hover:opacity-100 hover:bg-red-100 rounded transition-all"
                    title="删除对话"
                  >
                    <Trash2 size={16} className="text-red-600" />
                  </button>
                </button>
              ))
            )}
          </div>

          <div className="p-3 border-t border-slate-200">
            <button
              onClick={() => navigate('/')}
              className="w-full px-4 py-2 bg-slate-200 text-slate-800 rounded-lg hover:bg-slate-300 transition-colors text-sm font-medium flex items-center justify-center gap-2"
            >
              <ArrowLeft size={16} />
              返回主页
            </button>
          </div>
        </div>

        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="bg-white shadow-md px-6 py-4 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-800">AI 脑筋急转弯</h1>
              <span className="text-sm text-slate-500">房间号: {roomId}</span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.length === 0 && (
              <div className="flex items-center justify-center h-full">
                <p className="text-slate-400 text-lg">点击"开始游戏"开始对话...</p>
              </div>
            )}

            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex items-start gap-3 ${
                  message.role === 'user' ? 'flex-row-reverse' : ''
                }`}
              >
                <div
                  className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
                    message.role === 'ai'
                      ? 'bg-blue-500 text-white'
                      : 'bg-slate-500 text-white'
                  }`}
                >
                  {message.role === 'ai' ? <Bot size={20} /> : <User size={20} />}
                </div>

                <div
                  className={`max-w-[70%] px-4 py-3 rounded-2xl shadow-sm ${
                    message.role === 'ai'
                      ? 'bg-white text-slate-800 rounded-tl-none'
                      : 'bg-slate-700 text-white rounded-tr-none'
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words">{message.content}</p>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-500 text-white flex items-center justify-center">
                  <Bot size={20} />
                </div>
                <div className="bg-white px-4 py-3 rounded-2xl rounded-tl-none shadow-sm">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className="bg-white border-t border-slate-200 p-6 flex-shrink-0">
            <div className="space-y-4">
              <div className="flex gap-3">
                <button
                  onClick={handleStartGame}
                  disabled={isGameStarted || isLoading}
                  className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:bg-slate-300 disabled:cursor-not-allowed font-medium"
                >
                  开始游戏
                </button>
                <button
                  onClick={handleEndGame}
                  disabled={isGameEnded || !isGameStarted || isLoading}
                  className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:bg-slate-300 disabled:cursor-not-allowed font-medium"
                >
                  结束游戏
                </button>
              </div>

              <form onSubmit={handleSubmit} className="flex gap-3">
                <input
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="请输入内容"
                  disabled={isLoading}
                  className="flex-1 px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-slate-100"
                />
                <button
                  type="submit"
                  disabled={!inputValue.trim() || isLoading}
                  className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-slate-300 disabled:cursor-not-allowed font-medium"
                >
                  发送
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ChatRoom;
