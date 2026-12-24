import React from 'react';

// Adds a cool light along the silhouette, so dark edges never sink into the page.
function addRim(shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `float rim = pow(1.0 - saturate(dot(normalize(normal), normalize(vViewPosition))), 3.2);
    outgoingLight += vec3(0.2, 0.72, 1.0) * rim * 0.8;
    #include <opaque_fragment>`,
  );
}

const TONES = {
  blue: { color: '#35c0ff', metalness: 0.82 },
  deep: { color: '#1f7db8', metalness: 0.82 },
  pale: { color: '#e4f6ff', metalness: 0.6 },
};

/** The polished blue glass of the course artwork, for live scenes. */
export default function GlossMaterial({ tone = 'blue', roughness = 0.13, clearcoat = 1 }) {
  return (
    <meshPhysicalMaterial
      {...TONES[tone]}
      roughness={roughness}
      clearcoat={clearcoat}
      clearcoatRoughness={0.04}
      envMapIntensity={1.25}
      onBeforeCompile={addRim}
    />
  );
}
