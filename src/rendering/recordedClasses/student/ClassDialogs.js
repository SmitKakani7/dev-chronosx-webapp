'use client';
import React from 'react';
import { EnrollPrompt } from './EnrollAction';
import PreviewModal from './PreviewModal';

/** The dialogs a click on a lesson can open. `detail` comes from useClassDetail. */
export default function ClassDialogs({ detail }) {
    const { cls, enroll, previewLesson, isPromptOpen, closeDialogs } = detail;
    if (isPromptOpen) return <EnrollPrompt cls={cls} enroll={enroll} onClose={closeDialogs} />;
    if (previewLesson) return <PreviewModal cls={cls} lesson={previewLesson} enroll={enroll} onClose={closeDialogs} />;
    return null;
}
