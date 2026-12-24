import React from 'react';
import { Environment } from '@react-three/drei/core/Environment';
import { Lightformer } from '@react-three/drei/core/Lightformer';
import { SCENE_COLORS } from './palette';

/**
 * A photographic light rig: one large softbox, two strip lights and a low
 * cyan fill. Rendered once into a small cube map, so no HDR file is fetched.
 */
export default function StudioLights({ quality, light }) {
  return (
    <>
      <ambientLight intensity={light ? 0.9 : 0.35} />
      <directionalLight position={[4, 6, 5]} intensity={light ? 2.2 : 1.6} color="#ffffff" />
      <pointLight position={[-5, -2, 3]} intensity={26} color={SCENE_COLORS.cyan} distance={14} />
      <Environment resolution={quality === 'high' ? 256 : 128} frames={1}>
        <Lightformer form="rect" intensity={3.4} color="#ffffff" position={[0, 5, -3]} scale={[9, 3, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={5} color="#d8f1ff" position={[-5, 1.4, 2]} scale={[0.5, 6, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={4} color={SCENE_COLORS.cyan} position={[5, 0.4, 1]} scale={[0.9, 7, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={2.2} color="#ffffff" position={[-1.6, 1.2, 7]} rotation-z={0.5} scale={[0.7, 7, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.5} color={SCENE_COLORS.cyan} position={[2.4, -0.4, 7]} rotation-z={0.5} scale={[1.6, 7, 1]} target={[0, 0, 0]} />
        <Lightformer form="ring" intensity={1.6} color={SCENE_COLORS.ice} position={[2, -4, 4]} scale={2.4} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.7} color={SCENE_COLORS.deep} position={[0, -5, 0]} scale={[12, 12, 1]} target={[0, 0, 0]} />
      </Environment>
    </>
  );
}
