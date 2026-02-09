import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, useGLTF, Stage } from '@react-three/drei';

const MineralPreview = ({ modelPath }: { modelPath: string }) => {
  const { scene } = useGLTF(modelPath);
  return <primitive object={scene} scale={1.5} />;
};

const MineralCard = ({ mineral, onClose }: { mineral: any, onClose: () => void }) => {
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 p-10">
      <div className="bg-gray-800 rounded-3xl w-full max-w-5xl h-[80vh] flex overflow-hidden border border-gray-600">
        
        {/* 왼쪽: 3D 뷰어 (애니메이션 광물) */}
        <div className="flex-1 bg-gradient-to-b from-gray-700 to-gray-900 relative">
          <Canvas camera={{ position: [0, 0, 5], fov: 40 }}> {/* shadows 속성 삭제 */}
            <Suspense fallback={null}>
              {/* Stage에서 contactShadow={false} 설정 */}
              <Stage environment="city" intensity={0.6} shadows={false}>
                <MineralPreview modelPath={mineral.modelPath} />
              </Stage>
            </Suspense>
            <OrbitControls autoRotate />
          </Canvas>
          <div className="absolute bottom-5 left-5 text-gray-400 text-sm">
            * 마우스로 돌려가며 구조를 관찰해보세요.
          </div>
        </div>

        {/* 오른쪽: 상세 설명 */}
        <div className="w-1/3 p-8 flex flex-col justify-between border-l border-gray-700">
          <div>
            <span className="text-blue-400 font-bold uppercase tracking-widest">{mineral.structure}</span>
            <h2 className="text-white text-4xl font-black mt-2 mb-6">{mineral.name}</h2>
            <p className="text-gray-300 leading-relaxed text-lg">
              {mineral.description}
            </p>
          </div>

          <button
            onClick={onClose}
            className="w-full py-4 bg-white text-black font-bold rounded-xl hover:bg-gray-200 transition"
          >
            돌아가기
          </button>
        </div>
      </div>
    </div>
  );
};

export default MineralCard;