"use client";
import React from 'react';
import SceneStage from '../SceneStage';
import SubjectScene from '../scenes/SubjectScene';

export default function SubjectStage(props) {
  return <SceneStage Scene={SubjectScene} {...props} />;
}
