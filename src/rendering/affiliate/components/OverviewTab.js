'use client';

import React from 'react';
import {
    SparkleIcon,
    CheckIcon,
    CopyIcon,
    QrCodeIcon
} from './AffiliateIcons';

export function OverviewTab({
    styles,
    t,
    stats,
    loading = false,
    referralCode,
    referralUrl,
    copiedCode,
    copiedLink,
    handleCopyCode,
    handleCopyLink,
    setShowQrModal,
    shareToTwitter,
    shareToTelegram,
    shareToWhatsApp,
    shareToLinkedIn
}) {
    const isEligible = Boolean(stats?.commission_eligible);
    const qualified = Number(stats?.qualified_referrals ?? stats?.active_traders ?? 0);
    const minTarget = Number(stats?.min_referrals_for_commission ?? 0);
    const progressPercent = minTarget > 0 ? Math.min(100, Math.max(0, (qualified / minTarget) * 100)) : 100;

    // Commission rate is 0 until user is eligible
    const activeRate = isEligible ? Number(stats?.active_commission_rate ?? 0) : 0;
    const nextSlab = stats?.next_slab;
    const slabs = Array.isArray(stats?.slabs) ? stats.slabs : [];

    return (
        <div className={styles.overviewGrid}>
            {/* Left Column: Dynamic Rate Card, Eligibility Banner & Slab Table */}
            <div className={styles.tierBoxCard}>
                {/* 1. Header with Commission Rate & Next Slab hint */}
                <div className={styles.tierHeader}>
                    {loading ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '100%', justifyContent: 'space-between' }}>
                            <span className={styles.skeletonPulse} style={{ width: '140px', height: '36px', borderRadius: '8px' }} />
                            <span className={styles.skeletonPulse} style={{ width: '120px', height: '24px', borderRadius: '99px' }} />
                        </div>
                    ) : (
                        <>
                            <div className={styles.rateInfoLeft}>
                                <span className={styles.rateLabel}>{t('affiliate.activeRateLabel', 'Active Commission Rate')}</span>
                                <span className={styles.rateBigValue}>{activeRate}%</span>
                            </div>

                            {nextSlab && (
                                <div className={styles.nextSlabNotice}>
                                    <SparkleIcon />
                                    <span>
                                        {t('affiliate.overviewTab.moreToReachRate', '{{n}} more to reach {{rate}}%', { n: nextSlab.referrals_needed, rate: nextSlab.rate })}
                                    </span>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* 2. Eligibility Progress Banner (shown while commission_eligible is false) */}
                {loading ? (
                    <div className={styles.eligibilityBanner} style={{ pointerEvents: 'none' }}>
                        <div className={styles.eligibilityTop}>
                            <div className={styles.skeletonPulse} style={{ width: '130px', height: '16px', borderRadius: '4px' }} />
                            <div className={styles.skeletonPulse} style={{ width: '110px', height: '20px', borderRadius: '9999px' }} />
                        </div>
                        <div className={styles.progressBarTrack} style={{ background: 'transparent' }}>
                            <div className={styles.skeletonPulse} style={{ width: '100%', height: '8px', borderRadius: '9999px' }} />
                        </div>
                        <div className={styles.skeletonPulse} style={{ width: '85%', height: '12px', borderRadius: '4px', marginTop: '2px' }} />
                    </div>
                ) : (!isEligible && minTarget > 0) ? (
                    <div className={styles.eligibilityBanner}>
                        <div className={styles.eligibilityTop}>
                            <span>
                                {t('affiliate.overviewTab.qualifiedOfTarget', '{{qualified}} / {{target}} paying referrals', { qualified, target: minTarget })}
                            </span>
                            <span className={styles.eligibilityHeldBadge}>
                                {t('affiliate.heldNoticeBadge', 'Commission is held')}
                            </span>
                        </div>
                        <div className={styles.progressBarTrack}>
                            <div
                                className={styles.progressBarFill}
                                style={{ width: `${progressPercent}%` }}
                            />
                        </div>
                        <p className={styles.eligibilityNote}>
                            {t('affiliate.heldUntilTarget', 'Commission is held until you reach {min} paying referrals. Dead signups do not count.')
                                .replace('{min}', minTarget)}
                        </p>
                    </div>
                ) : null}

                {/* 3. Slab Table from backend slabs, current slab highlighted */}
                <div className={styles.slabSection}>
                    <div className={styles.slabSectionHeader}>
                        {loading ? (
                            <div className={styles.skeletonPulse} style={{ width: '130px', height: '18px', borderRadius: '4px' }} />
                        ) : (
                            <span>{t('affiliate.commissionSlabs', 'Commission Slabs')}</span>
                        )}
                    </div>
                    <div className={styles.slabTableWrap}>
                        <table className={styles.slabTable}>
                            <thead>
                                <tr>
                                    <th>{t('affiliate.referralRange', 'Referral Milestone')}</th>
                                    <th>{t('affiliate.slabRate', 'Commission Rate')}</th>
                                    <th style={{ textAlign: 'right' }}>{t('affiliate.slabStatus', 'Status')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    Array.from({ length: 2 }).map((_, idx) => (
                                        <tr key={`skel-slab-${idx}`}>
                                            <td>
                                                <div className={styles.skeletonPulse} style={{ width: '100px', height: '16px', borderRadius: '4px' }} />
                                            </td>
                                            <td>
                                                <div className={styles.skeletonPulse} style={{ width: '40px', height: '16px', borderRadius: '4px' }} />
                                            </td>
                                            <td style={{ textAlign: 'right' }}>
                                                <div className={styles.skeletonPulse} style={{ width: '60px', height: '16px', borderRadius: '4px', marginLeft: 'auto' }} />
                                            </td>
                                        </tr>
                                    ))
                                ) : slabs.length === 0 ? (
                                    <tr>
                                        <td colSpan={3} style={{ textAlign: 'center', color: '#94a3b8', padding: '18px 12px', fontSize: '13px' }}>
                                            {t('affiliate.noSlabsAvailable', 'No commission tiers configured')}
                                        </td>
                                    </tr>
                                ) : (
                                    slabs.map((slab, idx) => {
                                    const min = Number(slab.min_referrals ?? 0);
                                    const max = slab.max_referrals !== null && slab.max_referrals !== undefined && slab.max_referrals !== ''
                                        ? Number(slab.max_referrals)
                                        : null;
                                    const isCurrent = isEligible && (
                                        (Number(stats?.active_commission_rate) === Number(slab.rate)) ||
                                        (qualified >= min && (max === null || qualified <= max))
                                    );
                                    const rangeText = max !== null ? t('affiliate.overviewTab.rangeReferrals', '{{min}} – {{max}} referrals', { min, max }) : t('affiliate.overviewTab.minPlusReferrals', '{{min}}+ referrals', { min });

                                    return (
                                        <tr key={`slab-${idx}`} className={isCurrent ? styles.activeSlabRow : ''}>
                                            <td>{rangeText}</td>
                                            <td><strong>{slab.rate}%</strong></td>
                                            <td style={{ textAlign: 'right' }}>
                                                {isCurrent ? (
                                                    <span className={styles.currentSlabBadge}>{t('affiliate.currentSlab', 'Current')}</span>
                                                ) : (
                                                    <span className={styles.inactiveSlabText}>
                                                        {qualified < min ? t('affiliate.overviewTab.needed', '{{n}} needed', { n: min - qualified }) : '—'}
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Right Column: Referral Link & 1-Click Social Sharing (Original Untouched Design) */}
            <div className={styles.shareBoxCard}>
                <div className={styles.shareCardHeader}>
                    <h3>{t('affiliate.uniqueReferralLink', 'Your Unique Referral Link')}</h3>
                    <p>{t('affiliate.shareLinkDesc', 'Share your link with traders, communities, and followers to earn instant crypto payouts on every trade executed.')}</p>
                </div>

                {/* Link Box */}
                <div className={styles.linkBox}>
                    {loading ? (
                        <div className={styles.skeletonPulse} style={{ width: '100%', height: '44px', borderRadius: '10px' }} />
                    ) : (
                        <>
                            <input
                                type="text"
                                readOnly
                                value={referralUrl}
                                className={styles.linkInput}
                            />
                            <button
                                type="button"
                                className={`${styles.copyBtn} ${copiedLink ? styles.copied : ''}`}
                                onClick={handleCopyLink}
                            >
                                {copiedLink ? <CheckIcon /> : <CopyIcon />}
                                <span>{copiedLink ? t('affiliate.copied', 'Copied') : t('affiliate.copyLink', 'Copy Link')}</span>
                            </button>
                        </>
                    )}
                </div>

                {/* Code Box */}
                <div className={styles.codeRow}>
                    <div className={styles.codeGroup}>
                        <span className={styles.codeLabel}>{t('affiliate.referralCodeLabel', 'Referral Code:')}</span>
                        {loading ? (
                            <span className={styles.skeletonPulse} style={{ width: '110px', height: '24px', borderRadius: '6px' }} />
                        ) : (
                            <>
                                <span className={styles.codeBadge}>{referralCode}</span>
                                <button type="button" className={styles.miniCopyBtn} onClick={handleCopyCode}>
                                    {copiedCode ? <CheckIcon /> : <CopyIcon />}
                                </button>
                            </>
                        )}
                    </div>
                    <button
                        type="button"
                        className={styles.qrBtn}
                        onClick={() => setShowQrModal(true)}
                    >
                        <QrCodeIcon />
                        <span>{t('affiliate.showQrCode', 'Show QR Code')}</span>
                    </button>
                </div>

                {/* Social Share Buttons */}
                <div className={styles.socialShareSection}>
                    <span className={styles.socialTitle}>{t('affiliate.instantSocialSharing', '1-Click Instant Social Sharing')}</span>
                    <div className={styles.socialButtonsRow}>
                        <button type="button" className={styles.socialBtnX} onClick={shareToTwitter}>
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                            </svg>
                            <span>{t('affiliate.shareOnX', 'Share on X')}</span>
                        </button>

                        <button type="button" className={styles.socialBtnTg} onClick={shareToTelegram}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.75-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z"/>
                            </svg>
                            <span>{t('affiliate.telegram', 'Telegram')}</span>
                        </button>

                        <button type="button" className={styles.socialBtnWa} onClick={shareToWhatsApp}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0012.04 2zm0 18.15c-1.49 0-2.94-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.196 8.196 0 01-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 012.41 5.83c.01 4.54-3.68 8.23-8.22 8.23z"/>
                            </svg>
                            <span>{t('affiliate.whatsapp', 'WhatsApp')}</span>
                        </button>

                        <button type="button" className={styles.socialBtnIn} onClick={shareToLinkedIn}>
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 8.76a1.65 1.65 0 0 0 0-3.3 1.66 1.66 0 0 0 0 3.3m1.39 9.74v-8.37H5.07v8.37h2.78z"/>
                            </svg>
                            <span>{t('affiliate.linkedin', 'LinkedIn')}</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* 4. Affiliate Help & FAQ Block */}
            <div className={styles.faqCard}>
                <h4>{t('affiliate.faqTitle', 'Affiliate Program Rules & FAQ')}</h4>
                <div className={styles.faqGrid}>
                    <div className={styles.faqItem}>
                        <strong>{t('affiliate.faqQ1', 'What counts as a qualified referral?')}</strong>
                        <p>{t('affiliate.faqA1', 'Only referrals who purchase a paid subscription plan or make their first deposit count toward your qualified referrals and commission eligibility. Unfunded signups do not count.')}</p>
                    </div>
                    <div className={styles.faqItem}>
                        <strong>{t('affiliate.faqQ2', 'Why are commissions held?')}</strong>
                        <p>{t('affiliate.faqA2', 'Commissions are placed on HOLD until you reach {min} paying referrals. Once you reach {min}, all held commissions are automatically paid out to your withdrawable balance.').replace(/\{min\}/g, String(minTarget))}</p>
                    </div>
                    <div className={styles.faqItem}>
                        <strong>{t('affiliate.faqQ3', 'How do commission slabs work?')}</strong>
                        <p>{t('affiliate.faqA3', 'Your commission rate automatically scales as you bring in more paying referrals, upgrading seamlessly across the slabs.')}</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
