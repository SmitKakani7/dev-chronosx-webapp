'use client';

import React, { useState } from 'react';
import styles from '../aiAssistant.module.scss';

const HORIZON_CHIPS = [
    { label: 'Short-term', value: 'short-term' },
    { label: 'Mid-term', value: 'mid-term' },
    { label: 'Long-term', value: 'long-term' },
];

const PRIMARY_TF_CHIPS = ['M15', 'H1', 'H4', 'D1'];
const MORE_TF_CHIPS = ['M1', 'M5', 'M30'];
const ALL_CANONICAL_TFS = ['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1'];
const SUPPORTED_INSTRUMENTS = ['XAU/USD', 'EUR/USD', 'GBP/USD', 'GBP/JPY', 'EUR/JPY', 'USD/CAD'];

function formatJoinedValues(values) {
    if (values.length <= 1) return values[0] || '';
    if (values.length === 2) return `${values[0]} and ${values[1]}`;
    return `${values.slice(0, -1).join(', ')}, and ${values[values.length - 1]}`;
}

/**
 * Renders pair-mismatch switch buttons and slot-clarification quick-pick chips.
 * Prefers backend-supplied localized options (clarification.options / dynamic_options / cta_buttons)
 * and supports inline custom/multi-timeframe selection when clarification.supports_custom_timeframe is true.
 */
export default function ClarificationChipsView({
    msg,
    onSwitchPair,
    onSendChipText,
    disabled = false,
}) {
    const [selectedChips, setSelectedChips] = useState([]);
    const [showMoreTf, setShowMoreTf] = useState(false);
    const [showCustomTfTray, setShowCustomTfTray] = useState(false);
    const [customSelectedTfs, setCustomSelectedTfs] = useState([]);

    if (!msg) return null;

    const qType = msg.query_type;
    const pending = msg.pending_clarification || {};
    const clarMeta = msg.clarification || {};
    const missingSlots = pending.missing_slots || clarMeta.missing_slots || [];
    const knownCtx = pending.known_context || clarMeta.known_context || {};

    // 1. Pair mismatch clarification: "Switch to <PAIR>" (+ "All" if multiple)
    if (qType === 'pair_mismatch_clarification') {
        const requestedPairs = Array.isArray(knownCtx.requested_pairs) ? knownCtx.requested_pairs : [];
        if (requestedPairs.length === 0) return null;

        return (
            <div className={styles.clarificationChipsContainer}>
                <div className={styles.clarificationChipsRow}>
                    {requestedPairs.map((pair) => (
                        <button
                            key={pair}
                            type="button"
                            disabled={disabled}
                            onClick={() => onSwitchPair && onSwitchPair(pair)}
                            className={`${styles.clarificationChipBtn} ${styles.clarificationSwitchBtn}`}
                        >
                            Switch to {pair}
                        </button>
                    ))}
                    {requestedPairs.length > 1 && (
                        <button
                            type="button"
                            disabled={disabled}
                            onClick={() => onSwitchPair && onSwitchPair('ALL')}
                            className={styles.clarificationChipBtn}
                        >
                            All
                        </button>
                    )}
                </div>
            </div>
        );
    }

    const isSlotClarification =
        Boolean(clarMeta.is_clarification || msg.pending_clarification) ||
        qType === 'slot_clarification' ||
        qType === 'slot_clarification_followup';

    if (!isSlotClarification) return null;

    const primarySlot = missingSlots[0] || '';
    if (primarySlot === 'timeframe_roles') return null;

    const backendOptions =
        (Array.isArray(clarMeta.options) && clarMeta.options.length > 0 && clarMeta.options) ||
        (Array.isArray(msg.dynamic_options) && msg.dynamic_options.length > 0 && msg.dynamic_options) ||
        (Array.isArray(msg.cta_buttons) && msg.cta_buttons.length > 0 && msg.cta_buttons) ||
        null;

    const maxMtf = clarMeta.max_mtf_timeframes || 3;
    const selectionMode = clarMeta.selection_mode || (primarySlot === 'analysis_horizon' ? 'single_or_multi' : primarySlot === 'mtf_timeframes' ? 'multi' : 'single');
    const isMultiMode = selectionMode === 'multi' || selectionMode === 'single_or_multi';

    // Custom / Multi-Timeframe Tray handler
    const supportedTfs = Array.isArray(clarMeta.supported_timeframes) && clarMeta.supported_timeframes.length > 0
        ? clarMeta.supported_timeframes
        : ALL_CANONICAL_TFS;

    const toggleCustomTf = (tf) => {
        if (disabled) return;
        setCustomSelectedTfs((prev) => {
            if (prev.includes(tf)) return prev.filter((x) => x !== tf);
            if (prev.length >= maxMtf) return [...prev.slice(1), tf];
            return [...prev, tf];
        });
    };

    const submitCustomTfs = () => {
        if (disabled || customSelectedTfs.length === 0) return;
        const isSingleTf = customSelectedTfs.length === 1;
        const text = formatJoinedValues(customSelectedTfs);
        const tfOverride = isSingleTf ? customSelectedTfs[0] : undefined;
        setCustomSelectedTfs([]);
        setShowCustomTfTray(false);
        onSendChipText && onSendChipText(text, tfOverride ? { timeframe: tfOverride } : undefined);
    };

    // 2. Backend-supplied localized options (covers analysis_domain, timeframe, mtf_timeframes, analysis_horizon, etc.)
    if (backendOptions) {
        const toggleOption = (val) => {
            if (disabled) return;
            setSelectedChips((prev) => {
                if (prev.includes(val)) return prev.filter((item) => item !== val);
                if (prev.length >= maxMtf) return [...prev.slice(1), val];
                return [...prev, val];
            });
        };

        const submitSelected = () => {
            if (disabled || selectedChips.length === 0) return;
            const text = formatJoinedValues(selectedChips);
            setSelectedChips([]);
            onSendChipText && onSendChipText(text);
        };

        return (
            <div className={styles.clarificationChipsContainer}>
                <div className={styles.clarificationChipsRow}>
                    {backendOptions.map((opt) => {
                        const val = opt.value ?? opt.label;
                        const isSelected = selectedChips.includes(val);
                        const handleOptClick = () => {
                            if (disabled) return;
                            const isCustom = Boolean(
                                opt.is_custom_trigger ||
                                opt.action === 'open_custom_timeframe_selector' ||
                                val === 'custom' ||
                                val === 'open_custom_timeframe_selector'
                            );
                            if (isCustom && (clarMeta.supports_custom_timeframe !== false)) {
                                setShowCustomTfTray((prev) => !prev);
                                return;
                            }
                            if (opt.is_default || opt.is_mtf || !isMultiMode || primarySlot === 'analysis_domain' || primarySlot === 'instrument') {
                                onSendChipText && onSendChipText(val);
                                return;
                            }
                            toggleOption(val);
                        };

                        return (
                            <button
                                key={val}
                                type="button"
                                disabled={disabled}
                                onClick={handleOptClick}
                                title={opt.description || undefined}
                                className={`${styles.clarificationChipBtn} ${opt.description ? styles.clarificationChipWithDesc : ''} ${isSelected ? styles.clarificationChipSelected : ''}`}
                            >
                                <span className={styles.clarificationChipLabel}>{opt.label || val}</span>
                                {opt.description && (
                                    <span className={styles.clarificationChipDesc}>{opt.description}</span>
                                )}
                            </button>
                        );
                    })}
                    {isMultiMode && selectedChips.length > 0 && (
                        <button
                            type="button"
                            disabled={disabled}
                            onClick={submitSelected}
                            className={styles.clarificationSendBtn}
                        >
                            Send ({selectedChips.length})
                        </button>
                    )}
                </div>

                {showCustomTfTray && (
                    <div className={styles.clarificationChipsRow} style={{ marginTop: 8 }}>
                        {supportedTfs.map((tf) => {
                            const isPicked = customSelectedTfs.includes(tf);
                            return (
                                <button
                                    key={tf}
                                    type="button"
                                    disabled={disabled}
                                    onClick={() => toggleCustomTf(tf)}
                                    className={`${styles.clarificationChipBtn} ${isPicked ? styles.clarificationChipSelected : ''}`}
                                >
                                    {tf}
                                </button>
                            );
                        })}
                        {customSelectedTfs.length > 0 && (
                            <button
                                type="button"
                                disabled={disabled}
                                onClick={submitCustomTfs}
                                className={styles.clarificationSendBtn}
                            >
                                Send ({customSelectedTfs.length})
                            </button>
                        )}
                    </div>
                )}
            </div>
        );
    }

    // 3. Fallback static chips if backend options were omitted
    if (primarySlot === 'instrument' || primarySlot === 'pair_selection') {
        const pairList = primarySlot === 'pair_selection' && Array.isArray(knownCtx.requested_pairs) && knownCtx.requested_pairs.length > 0
            ? knownCtx.requested_pairs
            : SUPPORTED_INSTRUMENTS;

        return (
            <div className={styles.clarificationChipsContainer}>
                <div className={styles.clarificationChipsRow}>
                    {pairList.map((pair) => (
                        <button
                            key={pair}
                            type="button"
                            disabled={disabled}
                            onClick={() => onSendChipText && onSendChipText(pair)}
                            className={styles.clarificationChipBtn}
                        >
                            {pair}
                        </button>
                    ))}
                </div>
            </div>
        );
    }

    let chips = [];
    let isTimeframeSlot = false;
    const isCombinedSlots = missingSlots.includes('timeframe') && missingSlots.includes('analysis_horizon');

    if (isCombinedSlots) {
        chips = [
            ...PRIMARY_TF_CHIPS.map((tf) => ({ label: tf, value: tf })),
            ...HORIZON_CHIPS,
        ];
    } else if (primarySlot === 'analysis_horizon') {
        chips = HORIZON_CHIPS;
    } else if (primarySlot === 'timeframe' || primarySlot === 'mtf_timeframes') {
        isTimeframeSlot = true;
        const base = showMoreTf ? [...PRIMARY_TF_CHIPS, ...MORE_TF_CHIPS] : PRIMARY_TF_CHIPS;
        chips = base.map((tf) => ({ label: tf, value: tf }));
    } else if (primarySlot === 'timeframe_selection') {
        const named = knownCtx.requested_timeframes || knownCtx.timeframes || PRIMARY_TF_CHIPS;
        chips = (Array.isArray(named) ? named : PRIMARY_TF_CHIPS).map((tf) => ({ label: tf, value: tf }));
    }

    if (chips.length === 0) return null;

    const toggleChip = (val) => {
        if (disabled) return;
        setSelectedChips((prev) => {
            if (prev.includes(val)) return prev.filter((item) => item !== val);
            if (prev.length >= maxMtf) return [...prev.slice(1), val];
            return [...prev, val];
        });
    };

    const handleConfirmSelection = () => {
        if (disabled || selectedChips.length === 0) return;
        const text = formatJoinedValues(selectedChips);
        setSelectedChips([]);
        onSendChipText && onSendChipText(text);
    };

    return (
        <div className={styles.clarificationChipsContainer}>
            <div className={styles.clarificationChipsRow}>
                {chips.map((chip) => {
                    const isSelected = selectedChips.includes(chip.value);
                    return (
                        <button
                            key={chip.value}
                            type="button"
                            disabled={disabled}
                            onClick={() => toggleChip(chip.value)}
                            className={`${styles.clarificationChipBtn} ${isSelected ? styles.clarificationChipSelected : ''}`}
                        >
                            {chip.label}
                        </button>
                    );
                })}
                {isTimeframeSlot && (
                    <button
                        type="button"
                        disabled={disabled}
                        onClick={() => setShowMoreTf((prev) => !prev)}
                        className={styles.clarificationMoreBtn}
                    >
                        {showMoreTf ? 'Less' : 'More'}
                    </button>
                )}
                {selectedChips.length > 0 && (
                    <button
                        type="button"
                        disabled={disabled}
                        onClick={handleConfirmSelection}
                        className={styles.clarificationSendBtn}
                    >
                        Send ({selectedChips.length})
                    </button>
                )}
            </div>
        </div>
    );
}
