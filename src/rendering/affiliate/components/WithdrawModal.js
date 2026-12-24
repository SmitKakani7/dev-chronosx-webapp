import React, { useMemo } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '@/context/ThemeContext';
import { WalletCryptoIcon, CloseIcon, QrCodeIcon, CopyIcon } from './AffiliateIcons';
import { validateWalletAddress } from '@/services/affiliateService';
import { useServerText } from '@/lib/i18n';

function ServerMessage({ text }) {
    const shown = useServerText(text);
    return <>{shown}</>;
}

export function WithdrawModal({
    showWithdrawModal,
    setShowWithdrawModal,
    styles,
    t,
    handleWithdrawSubmit,
    stats = {},
    withdrawForm,
    setWithdrawForm,
    withdrawing
}) {
    const withdrawableBal = Number(stats?.withdrawable_balance || 0);
    const minAmount = Number(stats?.min_withdrawal_amount ?? stats?.current_tier?.min_withdrawal ?? 50);
    const isBelowMin = withdrawableBal < minAmount;

    // Real-time client-side address validation
    const addressValidation = useMemo(() => {
        if (!withdrawForm.wallet_address) return null;
        return validateWalletAddress(withdrawForm.wallet_address, withdrawForm.network);
    }, [withdrawForm.network, withdrawForm.wallet_address]);

    return (
        <AnimatePresence>
            {showWithdrawModal && (
                <div className={styles.modalOverlay} onClick={() => setShowWithdrawModal(false)}>
                    <motion.div
                        className={styles.modalCard}
                        onClick={(e) => e.stopPropagation()}
                        initial={{ opacity: 0, scale: 0.95, y: 15 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 15 }}
                        transition={{ duration: 0.2 }}
                    >
                        <div className={styles.modalHeader}>
                            <div className={styles.modalTitleGroup}>
                                <div className={styles.modalIconWrap}>
                                    <WalletCryptoIcon />
                                </div>
                                <div>
                                    <h3>{t('affiliate.modalWithdrawTitle', 'Request Crypto Withdrawal')}</h3>
                                    <p>{t('affiliate.modalWithdrawDesc', 'Fast on-chain settlement directly to your wallet')}</p>
                                </div>
                            </div>
                            <button type="button" className={styles.modalCloseBtn} onClick={() => setShowWithdrawModal(false)}>
                                <CloseIcon />
                            </button>
                        </div>

                        <form onSubmit={handleWithdrawSubmit} className={styles.modalForm}>
                            {/* Balance Notice */}
                            <div className={styles.modalBalanceBox}>
                                <span className={styles.balanceLabel}>{t('affiliate.withdrawableBalance', 'Withdrawable Balance')}</span>
                                <span className={styles.balanceAmount}>${withdrawableBal.toFixed(2)} USDT</span>
                            </div>

                            {/* Minimum Balance / Insufficient Alert Notice */}
                            {isBelowMin && (
                                <div className={styles.zeroBalanceAlert}>
                                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <circle cx="12" cy="12" r="10" />
                                        <line x1="12" y1="8" x2="12" y2="12" />
                                        <line x1="12" y1="16" x2="12.01" y2="16" />
                                    </svg>
                                    <span>
                                        {t('affiliate.belowMinNotice', 'Minimum withdrawal amount is ${min}.00. Your withdrawable balance (${bal}) is below the threshold.')
                                            .replace('{min}', minAmount)
                                            .replace('{bal}', `$${withdrawableBal.toFixed(2)}`)}
                                    </span>
                                </div>
                            )}

                            {/* Asset Selection */}
                            <div className={styles.formGroup}>
                                <label>{t('affiliate.selectCryptoAsset', 'Select Crypto Asset')}</label>
                                <div className={styles.assetSelector}>
                                    {['USDT', 'USDC'].map((asset) => (
                                        <button
                                            type="button"
                                            key={asset}
                                            className={`${styles.assetOption} ${withdrawForm.asset === asset ? styles.assetActive : ''}`}
                                            onClick={() => setWithdrawForm(f => ({ ...f, asset }))}
                                        >
                                            <span className={styles.coinCircle}>{asset}</span>
                                            <span>{asset} ({asset === 'USDT' ? t('affiliate.withdrawModal.tether', 'Tether') : t('affiliate.withdrawModal.usdCoin', 'USD Coin')})</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Network Selection */}
                            <div className={styles.formGroup}>
                                <label>{t('affiliate.selectNetwork', 'Select Network')}</label>
                                <div className={styles.networkGrid}>
                                    {[
                                        { id: 'TRC20', name: 'Tron (TRC20)', speed: t('affiliate.withdrawModal.speed2min', '~2 mins') },
                                        { id: 'BEP20', name: 'BNB Smart Chain (BEP20)', speed: t('affiliate.withdrawModal.speed1min', '~1 min') },
                                        { id: 'SOLANA', name: 'Solana (SPL)', speed: t('affiliate.withdrawModal.speed30s', '< 30s') },
                                        { id: 'ERC20', name: 'Ethereum (ERC20)', speed: t('affiliate.withdrawModal.speed5min', '~5 mins') },
                                    ].map((net) => (
                                        <button
                                            type="button"
                                            key={net.id}
                                            className={`${styles.netBtn} ${withdrawForm.network === net.id ? styles.netActive : ''}`}
                                            onClick={() => setWithdrawForm(f => ({ ...f, network: net.id }))}
                                        >
                                            <span className={styles.netName}>{net.name}</span>
                                            <span className={styles.netSpeed}>{net.speed}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Destination Address */}
                            <div className={styles.formGroup}>
                                <label>{t('affiliate.destWalletAddress', 'Destination Wallet Address')}</label>
                                <div className={styles.inputWithAction}>
                                    <input
                                        type="text"
                                        placeholder={t('affiliate.pastePlaceholder', 'Paste your {network} {asset} address').replace('{network}', withdrawForm.network).replace('{asset}', withdrawForm.asset)}
                                        value={withdrawForm.wallet_address}
                                        onChange={(e) => setWithdrawForm(f => ({ ...f, wallet_address: e.target.value.trim() }))}
                                        required
                                    />
                                    <button
                                        type="button"
                                        className={styles.inlinePasteBtn}
                                        onClick={async () => {
                                            if (navigator?.clipboard) {
                                                const clip = await navigator.clipboard.readText();
                                                if (clip) setWithdrawForm(f => ({ ...f, wallet_address: clip.trim() }));
                                            }
                                        }}
                                    >
                                        {t('affiliate.pasteBtn', 'Paste')}
                                    </button>
                                </div>
                                {addressValidation && !addressValidation.valid && (
                                    <span style={{ color: '#F87171', fontSize: '11.5px', marginTop: '4px', display: 'block' }}>
                                        <ServerMessage text={addressValidation.message} />
                                    </span>
                                )}
                            </div>

                            {/* Amount Input */}
                            <div className={styles.formGroup}>
                                <div className={styles.amountLabelRow}>
                                    <label>{t('affiliate.withdrawalAmount', 'Withdrawal Amount (${asset})').replace('{asset}', withdrawForm.asset)}</label>
                                    <span className={styles.minLimitText}>
                                        {t('affiliate.minLimit', 'Min: ${min}.00').replace('{min}', minAmount)}
                                    </span>
                                </div>
                                <div className={styles.inputWithAction}>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min={minAmount}
                                        max={withdrawableBal}
                                        placeholder="0.00"
                                        value={withdrawForm.amount}
                                        onChange={(e) => setWithdrawForm(f => ({ ...f, amount: e.target.value }))}
                                        required
                                    />
                                    <button
                                        type="button"
                                        className={styles.inlineMaxBtn}
                                        onClick={() => setWithdrawForm(f => ({ ...f, amount: String(withdrawableBal) }))}
                                        disabled={isBelowMin}
                                    >
                                        {t('affiliate.maxBtn', 'MAX')}
                                    </button>
                                </div>
                            </div>

                            {/* Summary Breakdown */}
                            <div className={styles.feeBreakdown}>
                                <div className={styles.feeRow}>
                                    <span>{t('affiliate.networkFee', 'Network Transaction Fee:')}</span>
                                    <span className={styles.feeFree}>{t('affiliate.zeroFee', '$0.00 (Zero Fee)')}</span>
                                </div>
                                <div className={styles.feeRow}>
                                    <span>{t('affiliate.estimatedSettlement', 'Estimated Settlement:')}</span>
                                    <span>{t('affiliate.within24h', 'Within 24 Hours')}</span>
                                </div>
                                <div className={`${styles.feeRow} ${styles.totalRow}`}>
                                    <span>{t('affiliate.netAmountReceive', 'Net Amount to Receive:')}</span>
                                    <strong>${Number(withdrawForm.amount || 0).toFixed(2)} {withdrawForm.asset}</strong>
                                </div>
                            </div>

                            <button
                                type="submit"
                                className={styles.modalSubmitBtn}
                                disabled={withdrawing || isBelowMin || (addressValidation && !addressValidation.valid)}
                            >
                                {withdrawing
                                    ? t('affiliate.submittingRequest', 'Submitting Request...')
                                    : isBelowMin
                                        ? t('affiliate.insufficientBalanceBtn', 'Balance below minimum ($50.00)')
                                        : t('affiliate.confirmWithdrawal', 'Confirm Crypto Withdrawal')}
                            </button>
                        </form>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}

export function QrModal({
    showQrModal,
    setShowQrModal,
    styles,
    t,
    referralUrl,
    referralCode,
    handleCopyLink
}) {
    const { theme } = useTheme();
    const isLight = theme === 'light';
    const qrBgColor = isLight ? 'FFFFFF' : '040709';
    const qrColor = isLight ? '0F172A' : 'FFFFFF';

    return (
        <AnimatePresence>
            {showQrModal && (
                <div className={styles.modalOverlay} onClick={() => setShowQrModal(false)}>
                    <motion.div
                        className={styles.qrModalCard}
                        onClick={(e) => e.stopPropagation()}
                        initial={{ opacity: 0, scale: 0.94, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.94, y: 8 }}
                        transition={{ duration: 0.18 }}
                    >
                        <div className={styles.modalHeader}>
                            <div className={styles.qrHeaderTitle}>
                                <span className={styles.qrModalIcon}>
                                    <QrCodeIcon />
                                </span>
                                <h3>{t('affiliate.scanQrTitle', 'Scan to Join via Referral')}</h3>
                            </div>
                            <button
                                type="button"
                                className={styles.modalCloseBtn}
                                onClick={() => setShowQrModal(false)}
                                aria-label={t('common.close', 'Close')}
                            >
                                <CloseIcon />
                            </button>
                        </div>

                        <div className={styles.qrBox}>
                            <div className={styles.qrFrame}>
                                <img
                                    src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(referralUrl)}&color=${qrColor}&bgcolor=${qrBgColor}&margin=10`}
                                    alt={t('affiliate.withdrawModal.qrAlt', 'Referral QR Code')}
                                    className={styles.qrImage}
                                />
                            </div>
                            <span className={styles.qrCodeText}>
                                {t('affiliate.codePrefix', 'Code:')}{' '}
                                <span className={styles.qrCodeValue}>{referralCode}</span>
                            </span>
                        </div>

                        <button
                            type="button"
                            className={styles.modalSubmitBtn}
                            onClick={handleCopyLink}
                        >
                            <CopyIcon />
                            <span>
                                {t('affiliate.copyLink', 'Copy Link')} (<span className={styles.btnCodeValue}>{referralCode}</span>)
                            </span>
                        </button>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
