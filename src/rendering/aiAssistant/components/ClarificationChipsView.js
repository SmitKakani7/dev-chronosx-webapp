'use client';

import React, { useState, useEffect } from 'react';
import styles from '../aiAssistant.module.scss';

const HORIZON_CHIPS = [
    { label: 'Short-term', value: 'Short-term', period: 'short_term' },
    { label: 'Mid-term', value: 'Mid-term', period: 'mid_term' },
    { label: 'Long-term', value: 'Long-term', period: 'long_term' },
];

const PRIMARY_TF_CHIPS = ['M15', 'H1', 'H4', 'D1'];
const ALL_CANONICAL_TFS = ['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1'];
const SUPPORTED_INSTRUMENTS = ['XAU/USD', 'EUR/USD', 'GBP/USD', 'GBP/JPY', 'EUR/JPY', 'USD/CAD'];

function formatJoinedValues(values) {
    if (values.length <= 1) return values[0] || '';
    if (values.length === 2) return `${values[0]} and ${values[1]}`;
    return `${values.slice(0, -1).join(', ')}, and ${values[values.length - 1]}`;
}

export function resolveCtaButtons(msg) {
    if (!msg || typeof msg !== 'object') return [];
    const candidates =
        (Array.isArray(msg.cta_buttons) && msg.cta_buttons.length > 0 && msg.cta_buttons) ||
        (Array.isArray(msg.dynamic_options) && msg.dynamic_options.length > 0 && msg.dynamic_options) ||
        (Array.isArray(msg.clarification?.options) && msg.clarification.options.length > 0 && msg.clarification.options) ||
        [];
    return candidates.filter((item) => item && typeof item === 'object' && (item.label || item.value));
}

/**
 * Universal Backend CTA Panel (<ChatCtaPanel />).
 * Renders cta_buttons / dynamic_options / clarification.options across Normal Chat, Deep Research,
 * pair mismatch, trade_decision_clarification, and slot_clarification turns.
 */
export default function ClarificationChipsView({
    msg,
    onSwitchPair,
    onSendChipText,
    disabled = false,
}) {
    const [selectedItems, setSelectedItems] = useState([]);
    const [multiToggleOn, setMultiToggleOn] = useState(false);
    const [customTfOpen, setCustomTfOpen] = useState(false);
    const [customTfValue, setCustomTfValue] = useState('');

    useEffect(() => {
        setSelectedItems([]);
        setMultiToggleOn(false);
        setCustomTfOpen(false);
        setCustomTfValue('');
    }, [msg?.id, msg?.time, msg?.content]);

    if (!msg) return null;

    const qType = msg.query_type;
    const pending = msg.pending_clarification || {};
    const clarMeta = msg.clarification || {};
    const missingSlots = pending.missing_slots || clarMeta.missing_slots || [];
    const knownCtx = pending.known_context || clarMeta.known_context || {};
    const primarySlot = missingSlots[0] || '';

    const ctaButtons = resolveCtaButtons(msg);

    // Pair mismatch fallback when backend sent requested_pairs without cta_buttons
    if (qType === 'pair_mismatch_clarification' && ctaButtons.length === 0) {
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
                            onClick={() => onSwitchPair && onSwitchPair(pair, 'done')}
                            className={`${styles.clarificationChipBtn} ${styles.clarificationSwitchBtn}`}
                        >
                            Switch to {pair}
                        </button>
                    ))}
                    {requestedPairs.length > 1 && (
                        <button
                            type="button"
                            disabled={disabled}
                            onClick={() => onSwitchPair && onSwitchPair('ALL', 'done')}
                            className={styles.clarificationChipBtn}
                        >
                            All
                        </button>
                    )}
                </div>
            </div>
        );
    }

    if (primarySlot === 'timeframe_roles' && ctaButtons.length === 0) {
        return null;
    }

    const maxSelections = clarMeta.max_mtf_timeframes ?? clarMeta.max_selections ?? 3;
    const selectionMode = clarMeta.selection_mode || (
        (primarySlot === 'mtf_timeframes' || primarySlot === 'timeframe_selection')
            ? 'multi'
            : (primarySlot === 'analysis_horizon' || clarMeta.allow_multi_select)
                ? 'single_or_multi'
                : 'single'
    );

    const isForcedMulti = selectionMode === 'multi';
    const canToggleMulti = selectionMode === 'single_or_multi' && (clarMeta.allow_multi_select || primarySlot === 'analysis_horizon');
    const isMultiActive = isForcedMulti || (canToggleMulti && multiToggleOn);
    const minSelections = isForcedMulti ? 2 : 1;

    // Build fallback options if backend omitted cta_buttons/dynamic_options/clarification.options
    let optionsToRender = ctaButtons;
    if (optionsToRender.length === 0) {
        if (primarySlot === 'instrument' || primarySlot === 'pair_selection') {
            const pairList = primarySlot === 'pair_selection' && Array.isArray(knownCtx.requested_pairs) && knownCtx.requested_pairs.length > 0
                ? knownCtx.requested_pairs
                : SUPPORTED_INSTRUMENTS;
            optionsToRender = pairList.map((p) => ({ label: p, value: p, pair: p }));
        } else if (missingSlots.includes('timeframe') && missingSlots.includes('analysis_horizon')) {
            optionsToRender = [
                ...PRIMARY_TF_CHIPS.map((tf) => ({ label: tf, value: tf, timeframe: tf })),
                ...HORIZON_CHIPS,
            ];
        } else if (primarySlot === 'analysis_horizon') {
            optionsToRender = HORIZON_CHIPS;
        } else if (primarySlot === 'timeframe' || primarySlot === 'mtf_timeframes' || primarySlot === 'timeframe_selection') {
            const tfs = clarMeta.supported_timeframes || knownCtx.requested_timeframes || PRIMARY_TF_CHIPS;
            optionsToRender = (Array.isArray(tfs) ? tfs : ALL_CANONICAL_TFS).map((tf) => ({ label: tf, value: tf, timeframe: tf }));
        }
    }

    if (optionsToRender.length === 0) return null;

    const getSubmissionToken = (opt) => {
        if (opt.timeframe && !opt.is_mtf) return opt.timeframe;
        return opt.value || opt.label;
    };

    const expandPresetTokens = (token) => {
        const raw = String(token || '').trim();
        if (!raw) return [];
        if (/,|\band\b/i.test(raw)) {
            return raw
                .split(/,|\band\b/i)
                .map((part) => part.trim())
                .filter(Boolean);
        }
        return [raw];
    };

    const toggleMultiItem = (opt) => {
        if (disabled) return;
        const token = getSubmissionToken(opt);
        const tokens = expandPresetTokens(token);
        setSelectedItems((prev) => {
            if (tokens.length === 1 && prev.includes(tokens[0])) {
                return prev.filter((item) => item !== tokens[0]);
            }
            const merged = [...prev];
            for (const tkn of tokens) {
                if (!merged.includes(tkn)) {
                    merged.push(tkn);
                }
            }
            return merged.slice(-maxSelections);
        });
    };

    const submitSingleOption = (opt) => {
        if (disabled) return;
        if (opt.action === 'open_custom_timeframe_selector') {
            setCustomTfOpen((prev) => !prev);
            return;
        }
        if (opt.domain && !opt.pair && !opt.timeframe) {
            // Analysis-domain action: label for display, full value as message, domain for routing
            onSendChipText && onSendChipText(opt.value || opt.label, { domain: opt.domain, instrument: msg.instrument || msg.detected_pair || null });
            return;
        }
        if (opt.pair && (opt.action === 'switch_pair' || missingSlots.includes('instrument') || qType === 'pair_mismatch_clarification')) {
            const msgToSend = opt.action === 'switch_pair' ? (opt.value || 'done') : (opt.value || opt.pair);
            onSwitchPair && onSwitchPair(opt.pair, msgToSend);
            return;
        }
        const isEnableMtf = opt.action === 'enable_mtf' || opt.is_mtf;
        const msgToSend = isEnableMtf ? (opt.value || 'Multiple timeframes') : getSubmissionToken(opt);
        const extra = { action: opt.action || null };
        if (isEnableMtf) {
            extra.is_mtf = true;
        } else if (opt.timeframe) {
            extra.timeframe = opt.timeframe;
            extra.is_default = Boolean(opt.is_default || opt.action === 'select_default');
        }
        onSendChipText && onSendChipText(msgToSend, extra);
    };

    const submitCustomTimeframe = (e) => {
        if (e) e.preventDefault();
        const trimmed = customTfValue.trim();
        if (disabled || !trimmed) return;
        setCustomTfOpen(false);
        setCustomTfValue('');
        onSendChipText && onSendChipText(trimmed, {
            timeframe: trimmed,
            action: 'open_custom_timeframe_selector',
        });
    };

    const submitMultiSelection = () => {
        if (disabled || selectedItems.length < minSelections) return;
        const joined = formatJoinedValues(selectedItems);
        setSelectedItems([]);
        setMultiToggleOn(false);
        onSendChipText && onSendChipText(joined, { is_mtf: true });
    };

    return (
        <div className={styles.clarificationChipsContainer}>
            {(isForcedMulti || canToggleMulti) && (
                <div className={styles.clarificationChipsRow} style={{ marginBottom: 6, justifyContent: 'space-between' }}>
                    <span className={styles.clarificationChipDesc}>
                        {isForcedMulti
                            ? `Select ${minSelections} to ${maxSelections} timeframes`
                            : (multiToggleOn ? `Select up to ${maxSelections} to compare` : 'Click one option or compare multiple')}
                    </span>
                    {canToggleMulti && (
                        <button
                            type="button"
                            disabled={disabled}
                            onClick={() => {
                                setMultiToggleOn((prev) => !prev);
                                setSelectedItems([]);
                            }}
                            className={styles.clarificationMoreBtn}
                        >
                            {multiToggleOn ? 'Single click' : 'Compare multiple'}
                        </button>
                    )}
                </div>
            )}

            <div className={styles.clarificationChipsRow}>
                {optionsToRender.map((opt, idx) => {
                    const token = getSubmissionToken(opt);
                    const isSelected = selectedItems.includes(token);
                    const isDefaultBadge = Boolean(opt.is_default || opt.action === 'select_default');
                    const isMtfBadge = Boolean(opt.is_mtf || opt.action === 'enable_mtf');

                    return (
                        <button
                            key={`${opt.domain || ''}-${token}-${idx}`}
                            type="button"
                            disabled={disabled}
                            onClick={() => {
                                if (isMultiActive && !opt.domain && !isMtfBadge && opt.action !== 'open_custom_timeframe_selector' && !/,|\band\b/i.test(token)) {
                                    toggleMultiItem(opt);
                                } else {
                                    submitSingleOption(opt);
                                }
                            }}
                            title={opt.description || undefined}
                            className={`${styles.clarificationChipBtn} ${opt.description ? styles.clarificationChipWithDesc : ''} ${isSelected ? styles.clarificationChipSelected : ''} ${opt.action === 'switch_pair' ? styles.clarificationSwitchBtn : ''}`}
                        >
                            <span className={styles.clarificationChipLabel} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                <span>{opt.label || opt.value}</span>
                                {isDefaultBadge && <span className={styles.clarificationMoreBtn} style={{ padding: '1px 6px', fontSize: 10 }}>Default</span>}
                                {isMtfBadge && <span className={styles.clarificationMoreBtn} style={{ padding: '1px 6px', fontSize: 10 }}>MTF</span>}
                            </span>
                            {opt.description && (
                                <span className={styles.clarificationChipDesc}>{opt.description}</span>
                            )}
                        </button>
                    );
                })}
            </div>

            {customTfOpen && (
                <form className={styles.clarificationChipsRow} style={{ marginTop: 8 }} onSubmit={submitCustomTimeframe}>
                    <input
                        type="text"
                        value={customTfValue}
                        onChange={(e) => setCustomTfValue(e.target.value)}
                        placeholder="Enter interval (e.g. 20m, H2)"
                        aria-label="Custom timeframe"
                        disabled={disabled}
                        style={{
                            padding: '5px 10px',
                            borderRadius: 7,
                            border: '1px solid rgba(148, 163, 184, 0.35)',
                            background: 'rgba(15, 23, 42, 0.65)',
                            color: '#F1F5F9',
                            fontSize: 12,
                            minWidth: 150,
                        }}
                    />
                    <button
                        type="submit"
                        disabled={disabled || !customTfValue.trim()}
                        className={styles.clarificationSendBtn}
                    >
                        Apply
                    </button>
                    <button
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                            setCustomTfOpen(false);
                            setCustomTfValue('');
                        }}
                        className={styles.clarificationMoreBtn}
                    >
                        Cancel
                    </button>
                </form>
            )}

            {isMultiActive && selectedItems.length > 0 && (
                <div className={styles.clarificationChipsRow} style={{ marginTop: 8 }}>
                    <button
                        type="button"
                        disabled={disabled || selectedItems.length < minSelections}
                        onClick={submitMultiSelection}
                        className={styles.clarificationSendBtn}
                    >
                        {isForcedMulti ? `Compare Timeframes (${selectedItems.length})` : `Compare Selected (${selectedItems.length})`}
                    </button>
                </div>
            )}
        </div>
    );
}
