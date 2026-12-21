"use client";
import React, { useState } from 'react';
import { getSubjectPoster } from '../constants';
import { getSubjectKey } from '../utils/subjects';

const FRAME = { aspectRatio: '8 / 5', objectFit: 'cover' };

/** The course thumbnail, or its subject's artwork when there is none or it fails to load. */
export default function CourseImage({ course, alt = '', ...props }) {
  const [failedUrl, setFailedUrl] = useState(null);
  const url = course.thumbnail_url;
  const src = url && url !== failedUrl ? url : getSubjectPoster(getSubjectKey(course.recorded_class_categories?.name));
  return (
    <img
      src={src}
      alt={alt}
      width="800"
      height="500"
      loading="lazy"
      decoding="async"
      style={FRAME}
      onError={() => setFailedUrl(url)}
      {...props}
    />
  );
}
