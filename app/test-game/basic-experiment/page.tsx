"use client";
import ExperimentMain from '@/components/programs/basic-experiment/ExperimentMain';

export default function Page() {
  return (
    <div className="min-h-screen bg-slate-200 p-4 md:p-12">
      <div className="max-w-4xl mx-auto shadow-2xl rounded-2xl overflow-hidden">
        <ExperimentMain />
      </div>
    </div>
  );
}