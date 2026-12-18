"use client";
import React from 'react';
import SceneStage from '../SceneStage';
import CubesScene from '../scenes/CubesScene';

export default function CubesStage(props) {
  return <SceneStage Scene={CubesScene} {...props} />;
}
