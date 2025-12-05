import { useNavigate } from 'react-router-dom';
import { History } from 'lucide-react';

function HomePage() {
  const navigate = useNavigate();

  const handleStartGame = () => {
    const roomId = Math.floor(Math.random() * 1000000);
    navigate(`/chat/${roomId}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
      <button
        onClick={() => navigate('/rooms')}
        className="absolute top-6 right-6 flex items-center gap-2 px-4 py-2 text-slate-600 hover:text-slate-800 hover:bg-white/50 rounded-lg transition-all"
      >
        <History size={20} />
        <span>历史对话</span>
      </button>
      <div className="text-center">
        <h1 className="text-5xl md:text-6xl font-bold text-slate-800 mb-16">
          AI 脑筋急转弯
        </h1>
        <button
          onClick={handleStartGame}
          className="px-16 py-6 text-2xl font-medium text-slate-700 bg-white border-4 border-slate-400 rounded-full hover:bg-slate-50 hover:border-slate-500 transition-all duration-200 shadow-lg hover:shadow-xl"
        >
          开始游戏
        </button>
      </div>
    </div>
  );
}

export default HomePage;
