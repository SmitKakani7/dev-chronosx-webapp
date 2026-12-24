import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { EdgesGeometry, IcosahedronGeometry, Object3D, Vector3 } from 'three';
import { SCENE_COLORS } from './palette';
import { createRng } from './rng';
import { createWolfGeometry } from './wolfGeometry';

const Ice = () => <meshStandardMaterial color={SCENE_COLORS.ice} metalness={0.3} roughness={0.2} emissive={SCENE_COLORS.cyan} emissiveIntensity={0.55} />;

/* ---------- AI: a network that reads, with the wolf's judgement inside ---------- */
function createLattice() {
  const solid = new IcosahedronGeometry(1.42, 1);
  const position = solid.getAttribute('position');
  const unique = new Map();
  for (let i = 0; i < position.count; i += 1) {
    const point = new Vector3().fromBufferAttribute(position, i);
    unique.set(point.toArray().map((value) => value.toFixed(3)).join(), point);
  }
  const edges = new EdgesGeometry(solid, 1);
  solid.dispose();
  return { edges, vertices: [...unique.values()] };
}

export function AiObject({ still }) {
  const lattice = useRef(null);
  const nodes = useRef(null);
  const { edges, vertices } = useMemo(createLattice, []);
  const wolf = useMemo(() => createWolfGeometry({ depth: 0.14, bevel: 0.02, segments: 4 }), []);
  useEffect(() => () => {
    edges.dispose();
    wolf.dispose();
  }, [edges, wolf]);

  useLayoutEffect(() => {
    const dummy = new Object3D();
    const rng = createRng(9);
    vertices.forEach((point, i) => {
      dummy.position.copy(point);
      dummy.scale.setScalar(0.03 + rng() * 0.04);
      dummy.updateMatrix();
      nodes.current.setMatrixAt(i, dummy.matrix);
    });
    nodes.current.instanceMatrix.needsUpdate = true;
  }, [vertices]);

  useFrame((_, delta) => {
    if (!still) lattice.current.rotation.y += Math.min(delta, 0.05) * 0.16;
  });

  return (
    <group>
      <group ref={lattice} rotation-z={0.2}>
        <lineSegments geometry={edges}>
          <lineBasicMaterial color={SCENE_COLORS.ice} transparent opacity={0.32} depthWrite={false} />
        </lineSegments>
        <instancedMesh ref={nodes} args={[undefined, undefined, vertices.length]} frustumCulled={false}>
          <sphereGeometry args={[1, 20, 14]} />
          <Ice />
        </instancedMesh>
      </group>
      <mesh geometry={wolf} scale={1.45} rotation-y={-0.25}>
        <meshStandardMaterial vertexColors metalness={0.7} roughness={0.24} envMapIntensity={1.9} emissive={SCENE_COLORS.deep} emissiveIntensity={0.3} />
      </mesh>
    </group>
  );
}
