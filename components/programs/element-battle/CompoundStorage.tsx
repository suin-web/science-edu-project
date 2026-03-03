// components/programs/element-battle/CompoundStorage.tsx

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DiscoveredCompound } from './types';

interface Props {
  collection: DiscoveredCompound[];
}

const CompoundStorage: React.FC<Props> = ({ collection }) => {
  return (
    <div className="bg-white rounded-3xl p-6 shadow-xl border border-indigo-50 flex flex-col h-[500px] w-full">
      <h3 className="text-xl font-black text-indigo-900 mb-6 flex items-center gap-2">
        <span>🧪</span> 저장소
      </h3>
      
      <div className="flex-1 overflow-y-auto space-y-4 pr-2">
        <AnimatePresence>
          {collection.length === 0 ? (
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-slate-400 text-center mt-20 text-sm leading-relaxed"
            >
              화합물을 완성하면<br/>여기에 저장됩니다!
            </motion.p>
          ) : (
            collection.map((c, i) => (
              <motion.div 
                key={`${c.formula}-${i}`}
                initial={{ x: 30, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 flex items-center justify-between"
              >
                <div>
                  <div className="text-[10px] font-bold text-indigo-400 uppercase mb-1">Compound</div>
                  <div className="text-xl font-black text-slate-700">{c.formula}</div>
                </div>
                <div className="flex -space-x-2">
                  {[...new Set(c.atoms)].map((atom, idx) => (
                    <div key={idx} className="w-8 h-8 rounded-full bg-white border-2 border-indigo-100 flex items-center justify-center text-xs font-black shadow-sm text-indigo-600">
                      {atom}
                    </div>
                  ))}
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default CompoundStorage;