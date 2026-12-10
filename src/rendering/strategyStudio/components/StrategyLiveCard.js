'use client';

import React from 'react';
import styles from '../styles/strategyStudio.module.scss';
import { useLanguage } from '@/context/LanguageContext';
import { EditPencilIcon, RocketRunIcon } from './StudioIcons';

const MISSING_LABEL_KEYS = ['pair', 'timeframe', 'period', 'entry_rules', 'direction', 'exit'];

export default function StrategyLiveCard({
    resp,
    onSwitchToEdit,
    onRunBacktest,
    busy = false,
}) {
    const { t } = useLanguage();
    const MISSING_LABEL_MAP = {
        pair: t('strategyStudio.strategyLiveCard.pair', 'Pair'),
        timeframe: t('strategyStudio.strategyLiveCard.timeframe', 'Timeframe'),
        period: t('strategyStudio.strategyLiveCard.period', 'Period'),
        entry_rules: t('strategyStudio.strategyLiveCard.entryRules', 'Entry rules'),
        direction: t('strategyStudio.strategyLiveCard.direction', 'Direction'),
        exit: t('strategyStudio.strategyLiveCard.exit', 'Exit'),
    };
    if (!resp) {
        return (
            <div className={styles.copilotCard}>
                <div className={styles.cardTitle}>{t('strategyStudio.strategyLiveCard.connecting', 'Connecting to Strategy Copilot…')}</div>
                <div className={styles.fieldHint}>{t('strategyStudio.strategyLiveCard.initializing', 'Initializing metadata and engine sessions…')}</div>
            </div>
        );
    }

    const summary = resp.strategy_summary || {
        title: t('strategyStudio.strategyLiveCard.newStrategy', 'New strategy'),
        market: {},
        entry: { rules: [] },
        exit: { rules: [] },
        risk: {},
    };

    const isReady = resp.stage === 'review';
    const missingKeys = resp.missing || [];
    const allKeys = MISSING_LABEL_KEYS;
    const errors = resp.errors || [];
    const payloadJson = resp.engine_payload || resp.strategy || {};

    return (
        <div className={styles.copilotCard}>
            {/* Header: Title and Draft / Ready Badge */}
            <div className={styles.cardHeaderRow}>
                <h2 className={styles.cardTitle}>{summary.title || t('strategyStudio.strategyLiveCard.untitled', 'Untitled Strategy')}</h2>
                <span
                    className={`${styles.stageChip} ${
                        isReady ? styles.chipReady : styles.chipDraft
                    }`}
                >
                    {isReady ? t('strategyStudio.strategyLiveCard.ready', 'Ready') : t('strategyStudio.strategyLiveCard.draft', 'Draft')}
                </span>
            </div>

            {/* 6 Completeness Chips */}
            <div className={styles.chipsRow}>
                {allKeys.map((k) => {
                    const isMissing = missingKeys.includes(k);
                    return (
                        <span
                            key={k}
                            className={`${styles.chipItem} ${
                                isMissing ? styles.chipTodo : styles.chipDone
                            }`}
                        >
                            {MISSING_LABEL_MAP[k]}
                        </span>
                    );
                })}
            </div>

            {/* Market Specifications */}
            <div className={styles.sectionSubheader}>{t('strategyStudio.strategyLiveCard.market', 'Market')}</div>
            <div className={styles.kvGrid}>
                <div className={styles.kvKey}>{t('strategyStudio.strategyLiveCard.pair', 'Pair')}</div>
                <div className={styles.kvVal}>{summary.market?.pair || '—'}</div>
                <div className={styles.kvKey}>{t('strategyStudio.strategyLiveCard.timeframe', 'Timeframe')}</div>
                <div className={styles.kvVal}>
                    {summary.market?.is_multi_timeframe && summary.market?.timeframes_used?.length > 1
                        ? t('strategyStudio.strategyLiveCard.mtf', 'MTF ({{tfs}})', { tfs: summary.market.timeframes_used.join(' / ') })
                        : (summary.market?.timeframe || '—')}
                </div>
                <div className={styles.kvKey}>{t('strategyStudio.strategyLiveCard.period', 'Period')}</div>
                <div className={styles.kvVal}>{summary.market?.period || '—'}</div>
                <div className={styles.kvKey}>{t('strategyStudio.strategyLiveCard.direction', 'Direction')}</div>
                <div className={styles.kvVal}>{summary.market?.direction || '—'}</div>
            </div>

            {/* Entry Rules & Session */}
            <div className={styles.sectionSubheader}>
                {t('strategyStudio.strategyLiveCard.entryLogic', 'Entry · {{logic}}', { logic: summary.entry?.logic || t('strategyStudio.strategyLiveCard.allRulesAnd', 'ALL rules (AND)') })}
            </div>
            {summary.entry?.rules && summary.entry.rules.length > 0 ? (
                summary.entry.rules.map((rule, idx) => (
                    <div key={idx} className={styles.rulePill}>
                        {rule}
                    </div>
                ))
            ) : (
                <div className={styles.fieldHint}>{t('strategyStudio.strategyLiveCard.noEntryRules', 'No entry rules defined yet')}</div>
            )}
            <div className={styles.fieldHint}>{t('strategyStudio.strategyLiveCard.session', 'Session {{session}}', { session: summary.entry?.session || t('strategyStudio.strategyLiveCard.defaultSession', '00:00 - 23:59 (server time)') })}</div>

            {/* Exit Parameters & Optional Rules */}
            <div className={styles.sectionSubheader}>{t('strategyStudio.strategyLiveCard.exit', 'Exit')}</div>
            <div className={styles.kvGrid}>
                <div className={styles.kvKey}>{t('strategyStudio.strategyLiveCard.takeProfit', 'Take profit')}</div>
                <div className={styles.kvVal}>{summary.exit?.take_profit || t('strategyStudio.strategyLiveCard.off', 'off')}</div>
                <div className={styles.kvKey}>{t('strategyStudio.strategyLiveCard.stopLoss', 'Stop loss')}</div>
                <div className={styles.kvVal}>
                    {summary.exit?.stop_loss || t('strategyStudio.strategyLiveCard.off', 'off')}
                    {summary.exit?.trailing_stop ? ` ${t('strategyStudio.strategyLiveCard.trailing', '(trailing)')}` : ''}
                </div>
            </div>
            {summary.exit?.rules && summary.exit.rules.length > 0 && (
                <>
                    <div className={styles.fieldHint} style={{ marginTop: '8px' }}>
                        {t('strategyStudio.strategyLiveCard.exitWhen', 'Exit when {{logic}}:', { logic: summary.exit?.logic || t('strategyStudio.strategyLiveCard.anyRuleOr', 'ANY rule (OR)') })}
                    </div>
                    {summary.exit.rules.map((rule, idx) => (
                        <div key={idx} className={styles.rulePill}>
                            {rule}
                        </div>
                    ))}
                </>
            )}

            {/* Risk Sizing */}
            <div className={styles.sectionSubheader}>{t('strategyStudio.strategyLiveCard.risk', 'Risk')}</div>
            <div className={styles.kvGrid}>
                <div className={styles.kvKey}>{t('strategyStudio.strategyLiveCard.lots', 'Lots')}</div>
                <div className={styles.kvVal}>{summary.risk?.lots ?? 0.01}</div>
                <div className={styles.kvKey}>{t('strategyStudio.strategyLiveCard.initialCapital', 'Initial capital')}</div>
                <div className={styles.kvVal}>${summary.risk?.initial_capital ?? 10000}</div>
                <div className={styles.kvKey}>{t('strategyStudio.strategyLiveCard.closeAtDayEnd', 'Close at day end')}</div>
                <div className={styles.kvVal}>{summary.risk?.close_at_day_end ? t('strategyStudio.strategyLiveCard.yes', 'Yes') : t('strategyStudio.strategyLiveCard.no', 'No')}</div>
            </div>

            {/* Validation Errors Box */}
            {errors && errors.length > 0 && (
                <div className={styles.validationErrors}>
                    <strong>{t('strategyStudio.strategyLiveCard.needsFixing', 'Needs fixing:')}</strong>
                    <ul>
                        {errors.map((err, idx) => (
                            <li key={idx}>{err}</li>
                        ))}
                    </ul>
                </div>
            )}

            {/* Contextual Actions */}
            <div className={styles.cardActions}>
                {isReady ? (
                    <>
                        <button
                            type="button"
                            className={styles.btnGhostAction}
                            onClick={onSwitchToEdit}
                            disabled={busy}
                        >
                            <EditPencilIcon size={14} color="currentColor" />
                            <span>{t('strategyStudio.strategyLiveCard.modifyStrategy', 'Modify strategy')}</span>
                        </button>
                        <button
                            type="button"
                            className={styles.btnPrimaryAction}
                            onClick={onRunBacktest}
                            disabled={busy}
                        >
                            {busy ? (
                                <span>{t('strategyStudio.strategyLiveCard.runningBacktest', 'Running backtest…')}</span>
                            ) : (
                                <>
                                    <RocketRunIcon size={14} color="currentColor" />
                                    <span>{t('strategyStudio.strategyLiveCard.runBacktest', 'Run backtest')}</span>
                                </>
                            )}
                        </button>
                    </>
                ) : (
                    <button
                        type="button"
                        className={styles.btnGhostAction}
                        onClick={onSwitchToEdit}
                        disabled={busy}
                        title={t('strategyStudio.strategyLiveCard.skipTitle', 'Skip the questions and fill the form yourself')}
                    >
                        {t('strategyStudio.strategyLiveCard.fillManually', 'Fill in manually instead')}
                    </button>
                )}
            </div>

            {/* Collapsible JSON Engine Payload */}
            <details className={styles.jsonAccordion}>
                <summary>{t('strategyStudio.strategyLiveCard.jsonPayload', 'JSON (engine payload)')}</summary>
                <pre>{JSON.stringify(payloadJson, null, 2)}</pre>
            </details>
        </div>
    );
}
