"use client";
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei/core/PerformanceMonitor';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useTheme } from '@/context/ThemeContext';

class SceneBoundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onFail();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Tells the stage once the scene has drawn a few complete frames. */
function ReadySignal({ onReady, frames = 3 }) {
  const count = useRef(0);
  useFrame(({ invalidate }) => {
    count.current += 1;
    if (count.current === frames) onReady();
    else if (count.current < frames) invalidate();
  });
  return null;
}

/**
 * The only place a <Canvas> is created. It draws while on screen, stops when
 * it leaves, and reports failure so the caller can fall back to its poster.
 */
export default function SceneStage({ Scene, quality, camera, onReady, onFail, visible, interactive = false, ...sceneProps }) {
  const still = useReducedMotion();
  const { theme } = useTheme();
  const [lost, setLost] = useState(false);
  // 0: as requested, 1: fewer pixels, 2: fewer pixels and the light materials.
  const [relief, setRelief] = useState(0);
  const canvasRef = useRef(null);

  const handleCreated = useCallback(({ gl }) => {
    canvasRef.current = gl.domElement;
  }, []);

  useEffect(() => {
    const element = canvasRef.current;
    if (!element) return undefined;
    const handleLost = (event) => {
      event.preventDefault();
      setLost(true);
      onFail();
    };
    element.addEventListener('webglcontextlost', handleLost);
    return () => element.removeEventListener('webglcontextlost', handleLost);
  }, [onFail]);

  if (lost) return null;

  const tier = relief > 1 ? 'low' : quality;
  const sharpest = tier === 'high' ? 1.75 : 1.5;
  let frameloop = 'never';
  if (visible) frameloop = still ? 'demand' : 'always';

  return (
    <SceneBoundary onFail={onFail}>
      <Canvas
        dpr={relief ? 1 : [1, sharpest]}
        frameloop={frameloop}
        camera={camera}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={handleCreated}
        style={{ pointerEvents: interactive ? 'auto' : 'none', touchAction: 'pan-y' }}
      >
        <Scene quality={tier} still={still} light={theme === 'light'} {...sceneProps} />
        <ReadySignal onReady={onReady} />
        {!still && relief < 2 && (
          <PerformanceMonitor key={relief} bounds={() => [26, 60]} onDecline={() => setRelief((level) => level + 1)} />
        )}
      </Canvas>
    </SceneBoundary>
  );
}
