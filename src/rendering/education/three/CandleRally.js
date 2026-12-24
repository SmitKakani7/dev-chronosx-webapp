import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei/core/RoundedBox';
import { CatmullRomCurve3, TubeGeometry, Vector3 } from 'three';
import GlossMaterial from './GlossMaterial';

// [centre, body height, wick above, wick below, falling]
const CANDLES = [
  [-0.95, 0.62, 0.2, 0.24],
  [-0.5, 0.86, 0.24, 0.2],
  [-0.42, 0.5, 0.2, 0.26, true],
  [0.12, 1.0, 0.22, 0.22],
  [0.3, 0.52, 0.26, 0.2, true],
  [0.86, 1.14, 0.26, 0.24],
];
const SPACING = 0.68;
const WIDTH = 0.44;
const ARROW_PATH = [[-2.25, -0.78], [-1.5, -0.2], [-0.75, 0.42], [0, 0.5], [0.75, 1.0], [1.5, 1.82], [1.86, 2.2]]
  .map(([x, y]) => new Vector3(x, y, -0.5));

function Arrow() {
  const { tube, tip, angle } = useMemo(() => {
    const curve = new CatmullRomCurve3(ARROW_PATH);
    const end = curve.getPoint(1);
    const heading = curve.getTangent(1);
    return { tube: new TubeGeometry(curve, 140, 0.085, 20), tip: end, angle: Math.atan2(heading.y, heading.x) };
  }, []);
  useEffect(() => () => tube.dispose(), [tube]);
  return (
    <>
      <mesh geometry={tube}><GlossMaterial tone="pale" /></mesh>
      <mesh position={ARROW_PATH[0]}>
        <sphereGeometry args={[0.085, 24, 18]} />
        <GlossMaterial tone="pale" />
      </mesh>
      <group position={tip} rotation-z={angle - Math.PI / 2}>
        <mesh position-y={0.16}>
          <coneGeometry args={[0.25, 0.48, 48]} />
          <GlossMaterial tone="pale" />
        </mesh>
      </group>
    </>
  );
}

/** Forex: a market leg in heavy glass candles, with the trend rising behind it. */
export default function CandleRally({ still }) {
  const candles = useRef([]);

  useFrame(({ clock }) => {
    if (still) return;
    candles.current.forEach((candle, i) => {
      candle.position.y = CANDLES[i][0] + Math.sin(clock.elapsedTime * 1.1 + i * 0.75) * 0.04;
    });
  });

  return (
    <group scale={0.8} position-y={-0.34}>
      {CANDLES.map(([centre, height, above, below, isFalling], i) => {
        const tone = isFalling ? 'pale' : 'blue';
        return (
          <group key={centre} ref={(node) => { if (node) candles.current[i] = node; }} position={[(i - (CANDLES.length - 1) / 2) * SPACING, centre, 0]}>
            <RoundedBox args={[WIDTH, height, WIDTH]} radius={0.11} smoothness={8}><GlossMaterial tone={tone} /></RoundedBox>
            <mesh position-y={(above - below) / 2}>
              <capsuleGeometry args={[0.035, height + above + below, 8, 18]} />
              <GlossMaterial tone={isFalling ? 'deep' : 'pale'} />
            </mesh>
          </group>
        );
      })}
      <Arrow />
    </group>
  );
}
