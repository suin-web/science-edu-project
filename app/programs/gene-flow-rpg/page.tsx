"use client";

import React from 'react';
import GeneFlowMain from '@/components/programs/gene-flow-rpg/GeneFlowMain';

export default function GeneFlowPage() {
  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      {/* 게임 컴포넌트 실행 */}
      <GeneFlowMain />
    </div>
  );
}