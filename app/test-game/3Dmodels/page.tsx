'use client'

import React, { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, useGLTF, Stage, ContactShadows, PerspectiveCamera } from '@react-three/drei'

function ScienceModel() {
  // public/models/scene.gltf 경로 확인
  const { scene } = useGLTF('/models/scene.gltf')
  return <primitive object={scene} />
}

export default function Page() {
  return (
    <div style={{ width: '100%', height: '100vh', backgroundColor: '#111827' }}>
      <Canvas shadows>
        <Suspense fallback={null}>
          <PerspectiveCamera makeDefault position={[0, 0, 5]} />
          
          {/* Stage의 shadows 속성을 사용하세요 */}
          <Stage environment="city" intensity={0.5} shadows="contact">
            <ScienceModel />
          </Stage>
          
          {/* 더 정교한 그림자가 필요하다면 Stage 밖에 별도로 추가할 수 있습니다 */}
          <ContactShadows 
            opacity={0.4} 
            scale={10} 
            blur={2} 
            far={4.5} 
            color="#000000" 
          />
          
          <OrbitControls makeDefault />
        </Suspense>
      </Canvas>
    </div>
  )
}