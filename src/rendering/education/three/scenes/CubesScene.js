import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei/core/RoundedBox';
import { MathUtils } from 'three';
import usePointerTilt from '../usePointerTilt';

const CUBES = [
  { position: [1.35, 1.75, -0.4], rotation: [0.5, 0.5, 0.35], size: 0.92 },
  { position: [-0.35, 0.8, 0], rotation: [0.4, 0.75, -0.2], size: 1.05 },
  { position: [1.3, 0.35, -0.6], rotation: [0.8, 0.3, 0.6], size: 1 },
  { position: [-1.3, -0.15, -1], rotation: [0.2, 0.9, 0.1], size: 0.85 },
  { position: [0.15, -0.65, 0.2], rotation: [0.6, 0.4, 0.25], size: 1 },
  { position: [1.5, -1.1, 0], rotation: [0.35, 0.65, -0.1], size: 1.05 },
  { position: [-0.7, -1.75, -0.3], rotation: [0.5, 0.2, 0.4], size: 0.9 },
];

/** Dark glass cubes adrift. Each change of `turn` rolls them a little further. */
export default function CubesScene({ quality, still, light, turn = 0 }) {
  const rig = useRef(null);
  const cubes = useRef([]);
  const roll = useRef(0);
  const pointer = usePointerTilt(!still && quality === 'high');
  const viewport = useThree((state) => state.viewport);

  useFrame(({ clock }, delta) => {
    const time = still ? 0 : clock.elapsedTime;
    const step = still ? 1 : 1 - Math.exp(-3 * Math.min(delta, 0.05));
    roll.current = MathUtils.lerp(roll.current, still ? 0 : turn * 0.45, step);
    cubes.current.forEach((cube, i) => {
      const { position, rotation } = CUBES[i];
      const way = i % 2 ? -1 : 1;
      cube.position.y = position[1] + Math.sin(time * 0.5 + i * 1.3) * 0.07;
      cube.rotation.x = rotation[0] + Math.sin(time * 0.22 + i) * 0.12;
      cube.rotation.y = rotation[1] + way * (time * 0.06 + roll.current);
    });
    rig.current.rotation.y = MathUtils.lerp(rig.current.rotation.y, pointer.current.x * 0.12, step);
    rig.current.rotation.x = MathUtils.lerp(rig.current.rotation.x, pointer.current.y * 0.08, step);
  });

  return (
    <>
      {/* Plain, low lights: the review text sits in front, so nothing here may flare. */}
      <ambientLight intensity={light ? 2.2 : 0.35} />
      <directionalLight position={[-3, 6, 4]} intensity={light ? 1.4 : 2.8} color="#9fb4ff" />
      <directionalLight position={[5, -1, 3]} intensity={light ? 0.5 : 1.2} color="#4f8dff" />
      <group ref={rig} scale={Math.min(viewport.width / 4.6, viewport.height / 5)}>
        {CUBES.map(({ position, rotation, size }, i) => (
          <group key={position.join()} ref={(node) => { if (node) cubes.current[i] = node; }} position={position} rotation={rotation}>
            <RoundedBox args={[size, size, size]} radius={0.05} smoothness={4}>
              <meshPhysicalMaterial
                color={light ? '#dfebf5' : '#1b2342'}
                roughness={0.5}
                metalness={0.1}
                clearcoat={0.4}
                clearcoatRoughness={0.35}
              />
            </RoundedBox>
          </group>
        ))}
      </group>
    </>
  );
}
