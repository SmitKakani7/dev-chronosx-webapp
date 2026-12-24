"use client";
import { useEffect, useState } from 'react';

function detect() {
  if (navigator.connection?.saveData) return 'none';
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return 'none';
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    // Software rasterisers would spend the whole main thread on the scene.
    if (/swiftshader|llvmpipe|software|basic render/i.test(renderer)) return 'none';
  } catch (_) {
    return 'none';
  }
  const compact = window.matchMedia('(max-width: 1024px), (pointer: coarse)').matches;
  const modest = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  return compact || modest ? 'low' : 'high';
}

let cached = null;

/** 'high' | 'low' | 'none' (poster image only). Null until measured in the browser. */
export default function useSceneQuality() {
  const [quality, setQuality] = useState(null);
  useEffect(() => {
    if (!cached) cached = detect();
    setQuality(cached);
  }, []);
  return quality;
}
