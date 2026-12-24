import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { AdditiveBlending, MathUtils } from 'three';
import StudioLights from '../StudioLights';
import CoinSwap from '../CoinSwap';
import { AiObject } from '../subjectObjects';
import { createGlowTexture } from '../textures';
import CandleRally from '../CandleRally';
import GearTrain from '../GearTrain';
import usePointerTilt from '../usePointerTilt';

const OBJECTS = { forex: CandleRally, algo: GearTrain, arbitrage: CoinSwap, ai: AiObject };

// The room each object needs, in its own units and with space to sway, and what it takes to centre it.
const LARGE_FIT = {
  forex: { width: 3.75, height: 3.15, x: -0.12, y: -0.2 },
  algo: { width: 4.2, height: 3, x: -0.1, y: -0.08 },
  arbitrage: { width: 3.3, height: 3.15 },
  ai: { width: 3.25, height: 3.12 },
};

/** As large as the frame allows for this object. */
function getLargeFit(viewport, { width, height, x = 0, y = 0 }) {
  const scale = Math.min(viewport.width / width, viewport.height / height);
  return { scale, position: [x * scale, y * scale, 0] };
}

/** Swaps objects by scale, so the outgoing one folds away as the next arrives. */
function Holder({ active, still, children }) {
  const group = useRef(null);
  useFrame((_, delta) => {
    const node = group.current;
    const step = still ? 1 : 1 - Math.exp(-(active ? 5 : 11) * Math.min(delta, 0.05));
    const scale = MathUtils.lerp(node.scale.x, active ? 1 : 0.001, step);
    node.scale.setScalar(scale);
    node.rotation.y = MathUtils.lerp(node.rotation.y, active ? 0 : -1.1, step);
    node.visible = scale > 0.02;
  });
  return <group ref={group} scale={0.001}>{children}</group>;
}

/** `large` fills the frame; without it the object keeps clear of whatever overlaps the edges. */
export default function SubjectScene({ quality, still, light, subject, large = false }) {
  const rig = useRef(null);
  const pointer = usePointerTilt(!still && quality === 'high');
  const viewport = useThree((state) => state.viewport);
  const camera = useThree((state) => state.camera);
  const scale = large ? 1 : Math.min(1, viewport.width / 5.1, viewport.height / 3.9);
  const glow = useMemo(() => createGlowTexture(), []);
  useEffect(() => () => glow.dispose(), [glow]);
  useEffect(() => { camera.lookAt(0, 0, 0); }, [camera, viewport]);

  useFrame(({ clock }, delta) => {
    const step = still ? 1 : 1 - Math.exp(-4 * Math.min(delta, 0.05));
    const sway = still ? -0.35 : -0.35 + Math.sin(clock.elapsedTime * 0.35) * 0.16;
    rig.current.rotation.y = MathUtils.lerp(rig.current.rotation.y, sway + pointer.current.x * 0.22, step);
    rig.current.rotation.x = MathUtils.lerp(rig.current.rotation.x, pointer.current.y * 0.1, step);
  });

  return (
    <>
      <StudioLights quality={quality} light={light} />
      {!light && (
        <sprite scale={[4.8, 4.8, 1]} position={[0, 0, -2.6]}>
          <spriteMaterial map={glow} color="#12548c" transparent opacity={0.5} blending={AdditiveBlending} depthWrite={false} />
        </sprite>
      )}
      <group scale={scale}>
        <group ref={rig} rotation-y={-0.35}>
          {Object.entries(OBJECTS).map(([slug, Shape]) => (
            <Holder key={slug} active={slug === subject} still={still}>
              <group {...(large ? getLargeFit(viewport, LARGE_FIT[slug]) : undefined)}><Shape still={still} /></group>
            </Holder>
          ))}
        </group>
      </group>
    </>
  );
}
