import React from 'react'
import { useGLTF } from '@react-three/drei'

export function Model({ onOrganelleClick, ...props }) {
  const { nodes, materials } = useGLTF('/models/cell-explorer/animal/scene.gltf')

  // 클릭 이벤트 핸들러
  const handleClick = (e, name) => {
    e.stopPropagation();
    if (onOrganelleClick) onOrganelleClick(name);
  };

  return (
    <group {...props} dispose={null}>
      <group rotation={[-Math.PI / 2, 0, 0]}>
        {/* 세포막 (겉면) */}
        <mesh geometry={nodes.Sphere001_0.geometry} material={materials['Material.004']} position={[0.197, 0.288, 0]} scale={[1.191, 1.266, 1.266]} 
              onClick={(e) => handleClick(e, 'membrane')} />
        
        {/* 미토콘드리아 추정 */}
        <mesh geometry={nodes.Sphere002_0.geometry} material={materials['Material.008']} position={[-0.38, -3.265, 0.024]} rotation={[-0.001, -0.056, 3.059]} scale={[0.052, 0.045, 0.045]} 
              onClick={(e) => handleClick(e, 'mitochondria')} />
        
        {/* 핵 (가운데 구체) */}
        <mesh geometry={nodes.Icosphere_0.geometry} material={materials['Material.001']} position={[-0.389, 0.611, -0.005]} scale={1.144} 
              onClick={(e) => handleClick(e, 'nucleus')} />
        
        {/* 소포체 (핵 주변 곡선) */}
        <mesh geometry={nodes.BezierCurve_0.geometry} material={materials['Material.005']} position={[-0.389, 0.611, -0.005]} scale={1.144} 
              onClick={(e) => handleClick(e, 'er')} />
        
        {/* 골지체 (납작한 층) */}
        <mesh geometry={nodes.BezierCurve002_0.geometry} material={materials['Material.006']} position={[1.149, -2.199, -0.365]} rotation={[0, 0, 0.757]} scale={0.415} 
              onClick={(e) => handleClick(e, 'golgi')} />

        {/* 라이보솜 (작은 점들) */}
        <mesh geometry={nodes.Roundcube000_0.geometry} material={materials['Material.011']} position={[1.92, 0.201, -0.209]} rotation={[0.012, -0.039, 1.65]} scale={0.193} 
              onClick={(e) => handleClick(e, 'ribosome')} />

        {/* 기타 메쉬들 (기존 유지) */}
        <mesh geometry={nodes.Sphere_0.geometry} material={materials.Material} position={[0.197, 0.202, -0.127]} scale={[1.129, 1.201, 1.201]} />
        <mesh geometry={nodes.Roundcube001_0.geometry} material={materials['Material.009']} position={[-0.379, 0.554, 0.199]} scale={0.258} />
        <mesh geometry={nodes.Roundcube_0.geometry} material={materials['Material.010']} position={[-0.384, 0.619, -0.004]} scale={0.975} />
        <mesh geometry={nodes.Icosphere002_0.geometry} material={materials['Material.003']} position={[-0.389, 0.611, -0.005]} scale={1.144} />
        <mesh geometry={nodes.Sphere005_0.geometry} material={materials['Material.007']} position={[-0.38, -3.265, 0.024]} rotation={[-0.001, -0.056, 3.059]} scale={[0.052, 0.045, 0.045]} />
      </group>
    </group>
  )
}

useGLTF.preload('/models/cell-explorer/animal/scene.gltf')