import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei/core/RoundedBox';
import { ExtrudeGeometry, Path, Shape } from 'three';
import GlossMaterial from './GlossMaterial';

// Gears only mesh when they share one tooth size: radius = teeth * TOOTH / 2.
const TOOTH = 0.18;
const DEPTH = 0.34;
const BEVEL = 0.035;
const getRadius = (teeth) => (teeth * TOOTH) / 2;

const MAIN = { teeth: 12, hole: 0.66 };
// `angle` is where each follower sits around the main gear.
const FOLLOWERS = [
  { teeth: 8, hole: 0.3, angle: 0.66, tone: 'pale', ring: 'blue' },
  { teeth: 6, hole: 0.2, angle: Math.PI * 1.13, tone: 'deep', ring: 'pale' },
];

// The chart the machine is working on: [x, centre, body height, falling].
const CHART = [[-0.33, -0.18, 0.3], [-0.11, 0.0, 0.34], [0.11, -0.02, 0.2, true], [0.33, 0.2, 0.36]];

function createGear({ teeth, hole }) {
  const radius = getRadius(teeth);
  const root = radius - TOOTH * 0.62;
  const tip = radius + TOOTH * 0.5;
  const pitch = (Math.PI * 2) / teeth;
  const shape = new Shape();
  for (let i = 0; i < teeth; i += 1) {
    [[-0.3, root], [-0.15, tip], [0.15, tip], [0.3, root]].forEach(([offset, distance], corner) => {
      const angle = (i + offset) * pitch;
      const x = Math.cos(angle) * distance;
      const y = Math.sin(angle) * distance;
      if (i === 0 && corner === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    });
  }
  shape.closePath();
  shape.holes.push(new Path().absarc(0, 0, hole, 0, Math.PI * 2, true));
  const geometry = new ExtrudeGeometry(shape, {
    depth: DEPTH, curveSegments: 64, bevelEnabled: true, bevelSize: BEVEL, bevelOffset: -BEVEL, bevelThickness: BEVEL, bevelSegments: 5,
  });
  geometry.translate(0, 0, -DEPTH / 2);
  return geometry;
}

/** Turns a follower so its gap meets the main gear's tooth at the point of contact. */
function getFollowerTurn(turn, { teeth, angle }) {
  return -(turn - angle) * (MAIN.teeth / teeth) + angle + Math.PI + Math.PI / teeth;
}

function Gear({ gear, tone, ring, innerRef, turn = 0 }) {
  const geometry = useMemo(() => createGear(gear), [gear]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <group ref={innerRef} rotation-z={turn}>
      {/* Broad flat faces: softer than the rest, or one lamp burns a white spot into them. */}
      <mesh geometry={geometry}><GlossMaterial tone={tone} roughness={0.34} clearcoat={0.3} /></mesh>
      <mesh position-z={DEPTH / 2 + 0.02}>
        <torusGeometry args={[gear.hole + 0.04, 0.055, 20, 90]} />
        <GlossMaterial tone={ring} />
      </mesh>
    </group>
  );
}

/** Algo trading: a machine of meshing gears, each trade following from the rule before it. */
export default function GearTrain({ still }) {
  const main = useRef(null);
  const followers = useRef([]);

  useFrame(({ clock }) => {
    if (still) return;
    const turn = clock.elapsedTime * 0.22;
    main.current.rotation.z = turn;
    followers.current.forEach((node, i) => { node.rotation.z = getFollowerTurn(turn, FOLLOWERS[i]); });
  });

  return (
    <group scale={0.92} position={[-0.05, -0.28, 0]}>
      <Gear gear={MAIN} tone="blue" ring="pale" innerRef={main} />
      <mesh rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[MAIN.hole + 0.01, MAIN.hole + 0.01, 0.12, 72]} />
        <meshPhysicalMaterial color="#04101d" metalness={0.4} roughness={0.25} clearcoat={1} />
      </mesh>
      {CHART.map(([x, y, height, isFalling]) => (
        <group key={x} position={[x * 1.15, y * 1.25, 0.2]} scale={1.35}>
          <RoundedBox args={[0.16, height, 0.16]} radius={0.045} smoothness={6}>
            <GlossMaterial tone={isFalling ? 'pale' : 'blue'} />
          </RoundedBox>
          <mesh>
            <capsuleGeometry args={[0.016, height + 0.14, 6, 14]} />
            <GlossMaterial tone="pale" />
          </mesh>
        </group>
      ))}
      {FOLLOWERS.map((gear, i) => {
        const distance = getRadius(MAIN.teeth) + getRadius(gear.teeth);
        return (
          <group key={gear.teeth} position={[Math.cos(gear.angle) * distance, Math.sin(gear.angle) * distance, 0]}>
            <Gear
              gear={gear}
              tone={gear.tone}
              ring={gear.ring}
              turn={getFollowerTurn(0, gear)}
              innerRef={(node) => { if (node) followers.current[i] = node; }}
            />
          </group>
        );
      })}
    </group>
  );
}
