'use client';

import React from 'react';
import {
    SparkleIcon,
    CheckIcon,
    StarIcon,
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
    const progressCount = stats.current_tier?.progress_count || 0;
    const progressThreshold = stats.current_tier?.next_tier_threshold || 30;
    const progressPercent = Math.min(100, (progressCount / progressThreshold) * 100);
    const neededTraders = Math.max(0, progressThreshold - progressCount);

    return (
        <div className={styles.overviewGrid}>
            {/* Left Column: Dynamic Tier Card & Progress */}
            <div className={styles.tierBoxCard}>
                <div className={styles.tierHeader}>
                    {loading ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '100%', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                <span className={styles.skeletonPulse} style={{ width: '120px', height: '24px', borderRadius: '99px' }} />
                                <span className={styles.skeletonPulse} style={{ width: '90px', height: '20px' }} />
                            </div>
                            <span className={styles.skeletonPulse} style={{ width: '80px', height: '18px' }} />
                        </div>
                    ) : (
                        <>
                            <div className={styles.tierBadgeGroup}>
                                <div className={styles.tierTag}>
                                    <SparkleIcon />
                                    <span>{t('affiliate.tierPartner', 'TIER {level} PARTNER').replace('{level}', stats.current_tier?.level || 1)}</span>
                                </div>
                                <span className={styles.tierRate}>
                                    {stats.current_tier?.rate_percentage || 10}{t('affiliate.commissionSuffix', '% Commission')}
                                </span>
                            </div>
                            <div className={styles.tierStatus}>{t('affiliate.activeStandard', 'Active Standard')}</div>
                        </>
                    )}
                </div>

                <div className={styles.tierProgressBlock}>
                    {loading ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', margin: '4px 0' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span className={styles.skeletonPulse} style={{ width: '140px', height: '16px' }} />
                                <span className={styles.skeletonPulse} style={{ width: '100px', height: '16px' }} />
                            </div>
                            <div className={styles.skeletonPulse} style={{ width: '100%', height: '8px', borderRadius: '99px' }} />
                            <span className={styles.skeletonPulse} style={{ width: '80%', height: '14px' }} />
                        </div>
                    ) : (
                        <>
                            <div className={styles.progressLabels}>
                                <span>{t('affiliate.milestoneTo', 'Milestone to')} {stats.current_tier?.next_tier_name || 'Tier 2 (20%)'}</span>
                                <strong>{progressCount} / {progressThreshold} {t('affiliate.activeTraders', 'Active Traders')}</strong>
                            </div>
                            <div className={styles.progressBarTrack}>
                                <div
                                    className={styles.progressBarFill}
                                    style={{ width: `${progressPercent}%` }}
                                />
                            </div>
                            <p className={styles.progressHint}>
                                {t('affiliate.referMorePrefix', 'Refer')}{' '}
                                <strong>
                                    {neededTraders} {t('affiliate.referMoreMiddle', 'more active traders to unlock')}
                                </strong>{' '}
                                <strong>{t('affiliate.referMoreHighlight', '20% Lifetime Commissions')}</strong>{' '}
                                {t('affiliate.referMoreSuffix', 'and same-day priority crypto settlements.')}
                            </p>
                        </>
                    )}
                </div>

                {/* Tier Benefits Comparison */}
                <div className={styles.tierPerksGrid}>
                    <div className={`${styles.perkCard} ${styles.currentPerk}`}>
                        <div className={styles.perkTitle}>{t('affiliate.tier1Current', 'Tier 1 (Current)')}</div>
                        <ul>
                            <li><span className={styles.bulletIcon}><CheckIcon /></span> {t('affiliate.perk1_1', '10% Recurring Commission on all deposits')}</li>
                            <li><span className={styles.bulletIcon}><CheckIcon /></span> {t('affiliate.perk1_2', 'Weekly automated USDT/USDC payouts')}</li>
                            <li><span className={styles.bulletIcon}><CheckIcon /></span> {t('affiliate.perk1_3', 'Min withdrawal: $50.00')}</li>
                            <li><span className={styles.bulletIcon}><CheckIcon /></span> {t('affiliate.perk1_4', 'Standard dashboard analytics')}</li>
                        </ul>
                    </div>
                    <div className={`${styles.perkCard} ${styles.vipPerk}`}>
                        <div className={styles.perkTitle}>{t('affiliate.tier2Pro', 'Tier 2 (Pro Partner)')}</div>
                        <ul>
                            <li><span className={styles.starBullet}><StarIcon /></span> <strong>{t('affiliate.perk2_1', '20% Recurring Commission')}</strong></li>
                            <li><span className={styles.starBullet}><StarIcon /></span> {t('affiliate.perk2_2', 'Priority Same-Day crypto settlements')}</li>
                            <li><span className={styles.starBullet}><StarIcon /></span> {t('affiliate.perk2_3', 'Min withdrawal: $25.00')}</li>
                            <li><span className={styles.starBullet}><StarIcon /></span> {t('affiliate.perk2_4', 'Dedicated VIP Partner Manager on Telegram')}</li>
                        </ul>
                    </div>
                </div>
            </div>

            {/* Right Column: Referral Link & 1-Click Social Sharing */}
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
        </div>
    );
}

