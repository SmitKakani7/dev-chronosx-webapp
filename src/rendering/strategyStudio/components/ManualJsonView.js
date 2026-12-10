'use client';

import React, { useRef } from 'react';
import styles from '../styles/strategyStudio.module.scss';
import CustomSelect from './CustomSelect';
import { useLanguage } from '@/context/LanguageContext';
import { STRATEGY_PRESETS, validateStrategyInput } from '../utils/backtestEngine';
import {
    SparklesMagicIcon,
    CopyClipboardIcon,
    UploadFileIcon,
    RefreshResetIcon,
    RocketRunIcon,
    ShieldCheckIcon
} from './StudioIcons';

export default function ManualJsonView({
    jsonInput,
    setJsonInput,
    onSyncToolbar,
    onRunBacktest,
    onToast
}) {
    const { t } = useLanguage();
    const PRESET_OPTIONS = [
        { value: '', label: t('strategyStudio.manualJsonView.selectPreset', 'Select Strategy Preset...') },
        { value: 'donchian', label: t('strategyStudio.manualJsonView.presetDonchian', 'Donchian Breakout (XAUUSD 15m)') },
        { value: 'bollinger', label: t('strategyStudio.manualJsonView.presetBollinger', 'Bollinger Bands Breakout (GBPUSD 15m)') },
        { value: 'ema', label: t('strategyStudio.manualJsonView.presetEma', 'EMA Fast/Slow Crossover (EURUSD 30m)') },
        { value: 'rsi', label: t('strategyStudio.manualJsonView.presetRsi', 'RSI Oversold Reversal (USDJPY 15m)') },
        { value: 'macd', label: t('strategyStudio.manualJsonView.presetMacd', 'MACD Signal Crossover (EURUSD 60m)') }
    ];
    const fileInputRef = useRef(null);
    const validation = validateStrategyInput(jsonInput);

    const handlePresetChange = (val) => {
        if (val && STRATEGY_PRESETS[val]) {
            setJsonInput(JSON.stringify(STRATEGY_PRESETS[val], null, 2));
            if (onToast) onToast(t('strategyStudio.manualJsonView.presetLoaded', 'Preset loaded: {{val}}', { val }));
        }
    };

    const handlePrettify = () => {
        try {
            const parsed = JSON.parse(jsonInput);
            setJsonInput(JSON.stringify(parsed, null, 2));
            if (onToast) onToast(t('strategyStudio.manualJsonView.jsonFormatted', 'JSON formatted successfully'));
        } catch (err) {
            if (onToast) onToast(t('strategyStudio.manualJsonView.invalidJson', 'Invalid JSON: {{msg}}', { msg: err.message }));
        }
    };

    const handlePaste = async () => {
        try {
            const clip = await navigator.clipboard.readText();
            if (clip) {
                setJsonInput(clip);
                if (onToast) onToast(t('strategyStudio.manualJsonView.pasted', 'Pasted from clipboard'));
            }
        } catch (err) {
            if (onToast) onToast(t('strategyStudio.manualJsonView.clipboardError', 'Clipboard access error'));
        }
    };

    const handleFileUpload = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                setJsonInput(event.target.result);
                if (onToast) onToast(t('strategyStudio.manualJsonView.loadedFile', 'Loaded file: {{name}}', { name: file.name }));
            };
            reader.readAsText(file);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Tab') {
            e.preventDefault();
            const textarea = e.target;
            const start = textarea.selectionStart;
            const end = textarea.selectionEnd;
            const nextValue = jsonInput.substring(0, start) + '  ' + jsonInput.substring(end);
            setJsonInput(nextValue);
            setTimeout(() => {
                textarea.selectionStart = textarea.selectionEnd = start + 2;
            }, 0);
        }
    };

    return (
        <div className={styles.manualStudioView}>
            <div className={styles.manualToolbar}>
                <CustomSelect
                    value=""
                    onChange={handlePresetChange}
                    options={PRESET_OPTIONS}
                    placeholder={t('strategyStudio.manualJsonView.selectPreset', 'Select Strategy Preset...')}
                    width="230px"
                />

                <div className={styles.jsonActionsRow}>
                    <button type="button" className={styles.btnGhost} onClick={handlePrettify} title={t('strategyStudio.manualJsonView.prettifyJson', 'Prettify JSON')}>
                        <SparklesMagicIcon size={13} />
                        <span>{t('strategyStudio.manualJsonView.prettify', 'Prettify')}</span>
                    </button>
                    <button type="button" className={styles.btnGhost} onClick={handlePaste} title={t('strategyStudio.manualJsonView.pasteFromClipboard', 'Paste from clipboard')}>
                        <CopyClipboardIcon size={13} />
                        <span>{t('strategyStudio.manualJsonView.paste', 'Paste')}</span>
                    </button>
                    <button
                        type="button"
                        className={styles.btnGhost}
                        onClick={() => fileInputRef.current?.click()}
                        title={t('strategyStudio.manualJsonView.uploadJsonFile', 'Upload JSON file')}
                    >
                        <UploadFileIcon size={13} />
                        <span>{t('strategyStudio.manualJsonView.upload', 'Upload')}</span>
                    </button>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".json"
                        className={styles.hiddenFileInput}
                        onChange={handleFileUpload}
                    />
                    <button
                        type="button"
                        className={`${styles.btnGhost} ${styles.btnClearJson}`}
                        onClick={() => setJsonInput('')}
                    >
                        {t('strategyStudio.manualJsonView.clear', 'Clear')}
                    </button>
                </div>
            </div>

            <textarea
                className={styles.jsonEditorTextarea}
                spellCheck={false}
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={t('strategyStudio.manualJsonView.jsonPlaceholder', 'Paste or write your custom strategy specification JSON...')}
            />

            <div
                className={`${styles.validationBox} ${
                    !jsonInput.trim()
                        ? styles.idle
                        : validation.valid
                        ? styles.valid
                        : styles.invalid
                }`}
            >
                <ShieldCheckIcon size={14} />
                <span>
                    {!jsonInput.trim()
                        ? t('strategyStudio.manualJsonView.pasteHint', 'Paste a Strategy JSON or select a preset template above.')
                        : validation.valid
                        ? validation.summary
                        : validation.message}
                </span>
            </div>

            <div className={styles.jsonFooterRow}>
                <button
                    type="button"
                    className={styles.btnGhost}
                    onClick={onSyncToolbar}
                    disabled={!validation.valid}
                >
                    <RefreshResetIcon size={13} />
                    <span>{t('strategyStudio.manualJsonView.syncToolbar', 'Sync to Toolbar')}</span>
                </button>
                <button
                    type="button"
                    className={styles.btnNeonRunBacktest}
                    onClick={() => onRunBacktest(validation.strategy)}
                    disabled={!validation.valid}
                >
                    <RocketRunIcon size={14} />
                    <span>{t('strategyStudio.manualJsonView.runStrategy', 'Run This Strategy')}</span>
                </button>
            </div>
        </div>
    );
}
