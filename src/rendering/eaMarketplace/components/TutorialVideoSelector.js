'use client';

import React, { useMemo, useState } from 'react';
import { getYoutubeEmbedUrl, isSafeHttpUrl } from '@/utils/marketplaceHelpers';
import styles from '../styles/strategyDetail.module.scss';

/**
 * Open, full-width Tutorial video section (no heavy box wrapper)
 * aligned edge-to-edge with the detail page container.
 */
export default function TutorialVideoSelector({ videoLinks = [], strategyName = 'Strategy' }) {
    const validVideos = useMemo(() => {
        if (!Array.isArray(videoLinks)) return [];
        return videoLinks.filter((item) => item && isSafeHttpUrl(item.url));
    }, [videoLinks]);

    const [activeIndex, setActiveIndex] = useState(0);

    if (validVideos.length === 0) return null;

    const safeIndex = activeIndex < validVideos.length ? activeIndex : 0;
    const currentVideo = validVideos[safeIndex];
    const embedUrl = getYoutubeEmbedUrl(currentVideo?.url);

    return (
        <section className={styles.openSection} aria-label="Tutorial Videos">
            <div className={styles.sectionHeaderRow}>
                <h2 className={styles.sectionHeading}>Tutorial</h2>

                <div className={styles.tutorialControls}>
                    <div className={styles.langSelectWrap}>
                        <label htmlFor="tutorial-lang-select">Language:</label>
                        <select
                            id="tutorial-lang-select"
                            value={safeIndex}
                            onChange={(e) => setActiveIndex(Number(e.target.value))}
                        >
                            {validVideos.map((video, idx) => (
                                <option key={`${video.language}-${idx}`} value={idx}>
                                    {video.language || `Language ${idx + 1}`}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {validVideos.length > 1 && (
                <div className={styles.langPills} role="tablist" aria-label="Tutorial languages">
                    {validVideos.map((video, idx) => (
                        <button
                            key={`${video.language}-pill-${idx}`}
                            type="button"
                            role="tab"
                            aria-selected={idx === safeIndex}
                            className={`${styles.langPill} ${idx === safeIndex ? styles.langPillActive : ''}`}
                            onClick={() => setActiveIndex(idx)}
                        >
                            {video.language || `Video ${idx + 1}`}
                        </button>
                    ))}
                </div>
            )}

            {embedUrl ? (
                <div className={styles.videoFrameWrap}>
                    <iframe
                        src={embedUrl}
                        title={`${strategyName} Tutorial (${currentVideo.language || 'Video'})`}
                        loading="lazy"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                    />
                </div>
            ) : (
                <div className={styles.videoFallback}>
                    <p>
                        Watch the <strong>{currentVideo.language || 'tutorial'}</strong> video guide in a new tab.
                    </p>
                    <a
                        href={currentVideo.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.externalLinkBtn}
                    >
                        Open Tutorial Video
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                            <polyline points="15 3 21 3 21 9" />
                            <line x1="10" y1="14" x2="21" y2="3" />
                        </svg>
                    </a>
                </div>
            )}
        </section>
    );
}
