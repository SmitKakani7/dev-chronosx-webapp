import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CatmullRomCurve3, TubeGeometry, Vector3 } from 'three';
import GlossMaterial from './GlossMaterial';

const DOLLAR = [[0.26, 0.24], [0.12, 0.36], [-0.12, 0.36], [-0.27, 0.22], [-0.2, 0.07], [0, 0], [0.2, -0.07], [0.27, -0.22], [0.12, -0.36], [-0.12, -0.36], [-0.26, -0.24]];
const SWAP_RADIUS = 1.62;
const SWAP_ARC = Math.PI * 0.62;

function Dollar() {
  const curve = useMemo(
    () => new TubeGeometry(new CatmullRomCurve3(DOLLAR.map(([x, y]) => new Vector3(x, y, 0))), 90, 0.06, 14),
    [],
  );
  useEffect(() => () => curve.dispose(), [curve]);
  return (
    <>
      <mesh geometry={curve}><GlossMaterial tone="pale" /></mesh>
      <mesh>
        <capsuleGeometry args={[0.042, 0.98, 8, 16]} />
        <GlossMaterial tone="pale" />
      </mesh>
    </>
  );
}

function Euro() {
  return (
    <>
      <mesh position-x={0.06} rotation-z={Math.PI * 0.27}>
        <torusGeometry args={[0.36, 0.06, 14, 70, Math.PI * 1.46]} />
        <GlossMaterial tone="deep" />
      </mesh>
      {[0.09, -0.09].map((y) => (
        <mesh key={y} position={[-0.17, y, 0]} rotation-z={Math.PI / 2}>
          <capsuleGeometry args={[0.042, 0.42, 8, 16]} />
          <GlossMaterial tone="deep" />
        </mesh>
      ))}
    </>
  );
}

/** A thick coin with a raised rim, its sign on both faces. */
function Coin({ tone, rim, children }) {
  return (
    <group>
      <mesh rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.86, 0.86, 0.17, 96]} />
        <GlossMaterial tone={tone} />
      </mesh>
      <mesh>
        <torusGeometry args={[0.86, 0.12, 24, 110]} />
        <GlossMaterial tone={rim} />
      </mesh>
      {[0, Math.PI].map((turn) => (
        <group key={turn} rotation-y={turn}><group position-z={0.11}>{children}</group></group>
      ))}
    </group>
  );
}

function SwapArrow({ turn }) {
  return (
    <group rotation-z={turn}>
      <mesh>
        <torusGeometry args={[SWAP_RADIUS, 0.06, 16, 90, SWAP_ARC]} />
        <GlossMaterial />
      </mesh>
      <group rotation-z={SWAP_ARC}>
        <mesh position={[SWAP_RADIUS, 0.16, 0]}>
          <coneGeometry args={[0.19, 0.4, 40]} />
          <GlossMaterial tone="pale" />
        </mesh>
      </group>
    </group>
  );
}

/** Arbitrage: the same money on two venues, one price lower than the other, traded in a loop. */
export default function CoinSwap({ still }) {
  const low = useRef(null);
  const high = useRef(null);
  const loop = useRef(null);

  useFrame(({ clock }, delta) => {
    if (still) return;
    const time = clock.elapsedTime;
    low.current.rotation.y = 0.3 + Math.sin(time * 0.8) * 0.4;
    high.current.rotation.y = 0.3 + Math.sin(time * 0.8 + 1.4) * 0.4;
    low.current.position.y = -0.48 + Math.sin(time * 1.1) * 0.05;
    high.current.position.y = 0.48 - Math.sin(time * 1.1) * 0.05;
    loop.current.rotation.z += Math.min(delta, 0.05) * 0.35;
  });

  return (
    <group scale={0.82}>
      <group ref={low} position={[-0.8, -0.48, 0.3]} rotation-y={0.3} scale={0.82}>
        <Coin tone="blue" rim="deep"><Dollar /></Coin>
      </group>
      <group ref={high} position={[0.8, 0.48, -0.1]} rotation-y={0.3} scale={0.82}>
        <Coin tone="pale" rim="blue"><Euro /></Coin>
      </group>
      <group ref={loop} position-z={-0.1}>
        <SwapArrow turn={0.2} />
        <SwapArrow turn={0.2 + Math.PI} />
      </group>
    </group>
  );
}
