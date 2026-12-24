"use client";
import React, { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import classNames from 'classnames';
import useSceneQuality from './useSceneQuality';
import { CAMERA } from './palette';
import styles from './sceneSlot.module.scss';

const SCENES = {
  subjects: dynamic(() => import('./stages/SubjectStage'), { ssr: false }),
  cubes: dynamic(() => import('./stages/CubesStage'), { ssr: false }),
};

/**
 * Reserves space for a 3D scene and shows `poster` (a still of the same scene)
 * until the live one is ready, or for good where WebGL isn't available.
 * Nothing three.js related downloads until the slot is close to the viewport.
 */
export default function SceneSlot({ name, poster, className, priority = false, ...sceneProps }) {
  const root = useRef(null);
  const quality = useSceneQuality();
  const [near, setNear] = useState(priority);
  const [visible, setVisible] = useState(priority);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = root.current;
    const nearObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setNear(true);
    }, { rootMargin: '90% 0px' });
    const visibleObserver = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '5% 0px' });
    nearObserver.observe(element);
    visibleObserver.observe(element);
    return () => {
      nearObserver.disconnect();
      visibleObserver.disconnect();
    };
  }, []);

  const handleReady = useCallback(() => setReady(true), []);
  const handleFail = useCallback(() => {
    setFailed(true);
    setReady(false);
  }, []);

  const Stage = SCENES[name];
  const live = near && !failed && quality && quality !== 'none';

  return (
    <div ref={root} className={classNames(styles.slot, className)} aria-hidden="true">
      {poster && (
        <picture className={classNames(styles.poster, { [styles.posterHidden]: ready })}>
          <img src={poster.src} alt="" decoding="async" loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} />
        </picture>
      )}
      {live && (
        <div className={classNames(styles.live, { [styles.liveReady]: ready })}>
          <Stage
            quality={quality}
            camera={CAMERA[name]}
            visible={visible || !ready}
            onReady={handleReady}
            onFail={handleFail}
            {...sceneProps}
          />
        </div>
      )}
    </div>
  );
}
