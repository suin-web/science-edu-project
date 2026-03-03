import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface Player {
  name: string;
  score: number;
  isMe: boolean;
}

interface LeaderboardProps {
  players: Player[];
}

export const Leaderboard: React.FC<LeaderboardProps> = ({ players }) => {
  return (
    <div className="bg-white/80 backdrop-blur-md rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden flex flex-col p-7">
      {/* 헤더 영역 */}
      <div className="flex items-center justify-between mb-8 px-1">
        <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">
          Live Battle
        </h3>
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
          <span className="text-[10px] font-bold text-emerald-600 uppercase">Live</span>
        </div>
      </div>

      {/* 랭킹 리스트 */}
      <div className="flex flex-col gap-4">
        <AnimatePresence mode="popLayout">
          {players.map((player, index) => (
            <motion.div
              key={player.name}
              layout
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ delay: index * 0.1 }}
              className={`
                flex items-center justify-between p-4 rounded-2xl transition-all
                ${player.isMe 
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100 ring-4 ring-indigo-50' 
                  : 'bg-slate-50 text-slate-600 border border-slate-100'}
              `}
            >
              <div className="flex items-center gap-4">
                {/* 순위 아이콘 */}
                <span className={`
                  text-[10px] font-black w-6 h-6 rounded-full flex items-center justify-center
                  ${player.isMe ? 'bg-indigo-400 text-white' : 'bg-white text-slate-400 border border-slate-200'}
                `}>
                  {index + 1}
                </span>
                <span className="font-bold text-sm tracking-tight">{player.name}</span>
              </div>

              {/* 점수 표시 */}
              <div className="flex items-center gap-1">
                <span className={`font-black text-lg ${player.isMe ? 'text-white' : 'text-indigo-600'}`}>
                  {player.score}
                </span>
                <span className={`text-[10px] font-bold opacity-60`}>pt</span>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* 하단 팁 (교육적 요소) */}
      <div className="mt-8 pt-6 border-t border-slate-50">
        <p className="text-[10px] text-slate-300 font-medium leading-relaxed italic">
          Tip: 고차 화합물을 합성할수록 <br />더 높은 보너스 점수를 획득합니다!
        </p>
      </div>
    </div>
  );
};