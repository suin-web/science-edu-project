import React, { useState, useEffect } from 'react';
import Scene3D from './Scene3D';
import MineralCard from './MineralCard';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const SilicateMain = () => {
  const [showFace, setShowFace] = useState(true);
  const [unlockedMinerals, setUnlockedMinerals] = useState<string[]>(['olivine']);
  const [selectedMineral, setSelectedMineral] = useState<any>(null);
  const [mineralData, setMineralData] = useState<any[]>([]);
  const [presetToSpawn, setPresetToSpawn] = useState<string | null>(null);

  useEffect(() => {
    fetch('/data/programs/silicate-simul/minerals.json')
      .then((res) => res.json())
      .then((data) => setMineralData(data.minerals));
  }, []);

  const handleUnlock = (id: string) => {
    if (mineralData.length > 0 && !unlockedMinerals.includes(id)) {
      const mineral = mineralData.find((m) => m.id === id);
      if (mineral) {
        setUnlockedMinerals((prev) => [...prev, id]);
        // undefined 방지를 위해 데이터 로드 확인 후 실행
        toast.success(`${mineral.name} 구조 완성!`);
      }
    }
  };

  return (
    <div className="relative w-full h-screen bg-[#0f172a] overflow-hidden pt-16 font-sans">
      <Scene3D 
        showFace={showFace} 
        onUnlock={handleUnlock} 
        presetToSpawn={presetToSpawn} 
        clearPreset={() => setPresetToSpawn(null)}
      />

      {/* 도구함 버튼 명칭 복구 */}
      <div className="absolute top-24 left-8 z-10">
        <div className="bg-white/5 backdrop-blur-xl p-5 rounded-3xl border border-white/10 shadow-2xl">
          <h2 className="text-white/40 text-[10px] font-bold uppercase tracking-widest mb-3">Settings</h2>
          <button 
            onClick={() => setShowFace(!showFace)} 
            className="w-full px-5 py-2.5 bg-white/10 hover:bg-white/20 text-white text-sm rounded-2xl border border-white/10 transition-all active:scale-95"
          >
            {showFace ? '반투명막 숨기기' : '반투명막 보기'}
          </button>
        </div>
      </div>

      {/* 하단 카드 디자인 및 버튼 구성 */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 w-[95%] max-w-6xl">
        <div className="bg-black/40 backdrop-blur-2xl p-8 rounded-[40px] border border-white/10 shadow-2xl">
          <div className="flex gap-6 overflow-x-auto pb-4 justify-start no-scrollbar">
            {mineralData.map((mineral) => {
              const isUnlocked = unlockedMinerals.includes(mineral.id);
              return (
                <div key={mineral.id} className={`flex-shrink-0 w-48 rounded-[32px] p-5 border-2 transition-all
                  ${isUnlocked ? 'border-blue-500/50 bg-blue-500/5' : 'border-white/5 bg-white/5 opacity-30'}`}>
                  <div className="flex flex-col h-full">
                    <span className="text-[10px] text-blue-400 font-bold mb-1">{mineral.structure}</span>
                    <h3 className="text-white font-bold text-xl mb-4">{mineral.name}</h3>
                    
                    <div className="flex flex-col gap-2 mt-auto">
                      {/* 구조 추가 버튼 - 단위체 추가 버튼과 동일 디자인 */}
                      <button
                        onClick={() => isUnlocked && setPresetToSpawn(mineral.id)}
                        disabled={!isUnlocked}
                        className="w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 text-white text-xs font-bold rounded-2xl shadow-lg transition-all active:scale-95"
                      > 구조 추가하기 </button>
                      
                      <button 
                        onClick={() => isUnlocked && setSelectedMineral(mineral)}
                        className="w-full py-2 text-[10px] text-white/40 hover:text-white transition-colors"
                      > 상세보기 </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <ToastContainer position="top-right" style={{ marginTop: '80px' }} />
      {selectedMineral && <MineralCard mineral={selectedMineral} onClose={() => setSelectedMineral(null)} />}
    </div>
  );
};

export default SilicateMain;