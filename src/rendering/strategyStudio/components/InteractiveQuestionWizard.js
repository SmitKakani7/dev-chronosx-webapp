'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import styles from '../styles/strategyStudio.module.scss';
import { RightArrowSelectedIcon, SendPaperAirplaneIcon } from './StudioIcons';
import { getTradingOptionDescription } from '../utils/chatUiHelpers';
import {
    KNOWN_WIZARD_STEPS,
    extractQuestionTitle,
    extractQuestionDescription,
    formatWizardOption,
} from '../utils/wizardQuestionHelpers';
import { useLanguage } from '@/context/LanguageContext';
import { translateResponseText } from '@/lib/translateService';

export default function InteractiveQuestionWizard({
    latestAiMessage,
    messages = [],
    onComplete,
    onDismiss,
    loading
}) {
    const { t, language = 'en', isRTL = false } = useLanguage();
    const [currentIndex, setCurrentIndex] = useState(0);
    const [selectedOptionIndex, setSelectedOptionIndex] = useState(0);
    const [inlineAnswer, setInlineAnswer] = useState('');
    const [collectedAnswers, setCollectedAnswers] = useState([]);
    const [multiSelectedTfs, setMultiSelectedTfs] = useState([]);
    const [translatedContent, setTranslatedContent] = useState({});
    const inputRef = useRef(null);
    const containerRef = useRef(null);
    const isSubmittingRef = useRef(false);
    const translatedKeysRef = useRef(new Set());
    const pendingTranslateKeysRef = useRef(new Set());

    // Collect all questions that the user has already answered in the chat session
    const previouslyAnsweredSet = useMemo(() => {
        const set = new Set();
        (messages || []).forEach((msg) => {
            if (msg.role === 'user') {
                if (msg.qaList && Array.isArray(msg.qaList)) {
                    msg.qaList.forEach((qa) => {
                        if (qa.question_id) set.add(qa.question_id.toLowerCase().trim());
                        if (qa.question) set.add(qa.question.toLowerCase().trim());
                    });
                }
                if (typeof msg.text === 'string' && msg.text.includes('?')) {
                    const lines = msg.text.split('\n');
                    lines.forEach((line) => {
                        if (line.includes('?')) {
                            set.add(line.toLowerCase().trim());
                        }
                    });
                }
            }
        });
        if (latestAiMessage?.answered_questions && Array.isArray(latestAiMessage.answered_questions)) {
            latestAiMessage.answered_questions.forEach((q) => {
                if (typeof q === 'string') set.add(q.toLowerCase().trim());
                else if (q?.question_id) set.add(q.question_id.toLowerCase().trim());
                else if (q?.question) set.add(q.question.toLowerCase().trim());
            });
        }
        return set;
    }, [messages, latestAiMessage]);

    const msgAskingFor = String(latestAiMessage?.asking_for || latestAiMessage?.step || '').toLowerCase().trim();
    const isActivelyAsking = Boolean(
        msgAskingFor &&
        msgAskingFor !== 'none' &&
        latestAiMessage?.json_fulfilled !== true &&
        String(latestAiMessage?.json_fulfilled) !== 'true' &&
        latestAiMessage?.complete !== true &&
        String(latestAiMessage?.complete) !== 'true'
    );

    // Parse questions list from AI message — never show questions if strategy is complete or fulfilled
    const questionsList = useMemo(() => {
        const strat = latestAiMessage?.strategy || {};
        const isReadyToProceed = isActivelyAsking
            ? false
            : Boolean(
                !latestAiMessage ||
                latestAiMessage?.complete === true ||
                String(latestAiMessage?.complete) === 'true' ||
                latestAiMessage?.json_fulfilled === true ||
                String(latestAiMessage?.json_fulfilled) === 'true' ||
                latestAiMessage?.is_complete === true ||
                latestAiMessage?.ready_for_backtest === true ||
                latestAiMessage?.ready_to_proceed === true ||
                latestAiMessage?.asking_for === 'none' ||
                latestAiMessage?.step === 'none' ||
                (
                    Boolean(strat?.stock_name?.[0]) &&
                    Boolean(strat?.interval) &&
                    Boolean(strat?.from_date && strat?.to_date) &&
                    (strat?.entry_conditions?.rules?.length || 0) > 0 &&
                    (strat?.exit_conditions?.target != null || strat?.exit_conditions?.stoploss != null || (strat?.exit_conditions?.rules?.length || 0) > 0)
                )
            );
        if (isReadyToProceed) return [];
        if (latestAiMessage?.isError) return [];

        const stepKey = (latestAiMessage?.step || latestAiMessage?.asking_for || '').toLowerCase().trim();
        // Do not skip when AI is explicitly asking for this step (e.g. chat editing)
        if (!isActivelyAsking) {
            if ((stepKey === 'timeframe' || stepKey === 'interval') && strat?.interval) return [];
            if ((stepKey === 'pair' || stepKey === 'instrument' || stepKey === 'symbol') && Array.isArray(strat?.stock_name) && strat.stock_name.length > 0) return [];
            if ((stepKey === 'period' || stepKey === 'duration') && strat?.from_date && strat?.to_date) return [];
            if ((stepKey === 'entry_rules' || stepKey === 'strategy' || stepKey === 'rules' || stepKey === 'direction') && (strat?.entry_conditions?.rules?.length || 0) > 0) return [];
            if ((stepKey === 'exit' || stepKey === 'exits' || stepKey === 'tp' || stepKey === 'sl') && (strat?.exit_conditions?.target != null || strat?.exit_conditions?.stoploss != null || (strat?.exit_conditions?.rules?.length || 0) > 0)) return [];
        }

        let raw = [];

        // 1. AI-provided questions take priority
        if (latestAiMessage?.questions && Array.isArray(latestAiMessage.questions) && latestAiMessage.questions.length > 0) {
            raw = latestAiMessage.questions.map((q) => ({
                ...q,
                options: (q.options || []).map((opt) => {
                    const val = typeof opt === 'string' ? opt : (opt.value || opt.label || '');
                    const lbl = typeof opt === 'string' ? opt : (opt.label || opt.title || opt.value || '');
                    return {
                        label: lbl,
                        value: val,
                        description: (typeof opt === 'object' && opt.description) ? opt.description : getTradingOptionDescription(val, lbl),
                        is_custom: Boolean(typeof opt === 'object' && opt.is_custom)
                    };
                })
            }));
        } else if (latestAiMessage?.current_question) {
            const cq = latestAiMessage.current_question;
            raw = [{
                ...cq,
                options: (cq.options || []).map((opt) => {
                    const val = typeof opt === 'string' ? opt : (opt.value || opt.label || '');
                    const lbl = typeof opt === 'string' ? opt : (opt.label || opt.title || opt.value || '');
                    return {
                        label: lbl,
                        value: val,
                        description: (typeof opt === 'object' && opt.description) ? opt.description : getTradingOptionDescription(val, lbl),
                        is_custom: Boolean(typeof opt === 'object' && opt.is_custom)
                    };
                })
            }];
        } else if (latestAiMessage?.options && Array.isArray(latestAiMessage.options) && latestAiMessage.options.length > 0) {
            const knownStep = KNOWN_WIZARD_STEPS[stepKey];
            const title = extractQuestionTitle(latestAiMessage);
            const desc = extractQuestionDescription(latestAiMessage);
            raw = [{
                question_id: latestAiMessage.question_id || (stepKey ? stepKey : `q_${latestAiMessage.step || 1}`),
                question_number: latestAiMessage.step_number || latestAiMessage.question_number || knownStep?.stepNumber || 1,
                total_questions: latestAiMessage.total_steps || latestAiMessage.total_questions || knownStep?.totalSteps || 5,
                step_badge: latestAiMessage.step_badge,
                has_custom: latestAiMessage.has_custom ?? knownStep?.hasCustom ?? false,
                question: title,
                question_title: title,
                description: desc,
                options: latestAiMessage.options.map((opt) => formatWizardOption(opt, stepKey))
            }];
        } else if ((latestAiMessage?.cta_buttons || latestAiMessage?.ctaButtons)) {
            const ctas = latestAiMessage.cta_buttons || latestAiMessage.ctaButtons;
            if (Array.isArray(ctas) && ctas.length > 0) {
                const stepKey = (latestAiMessage.step || latestAiMessage.asking_for || '').toLowerCase().trim();
                const knownStep = KNOWN_WIZARD_STEPS[stepKey];
                const qTitle = extractQuestionTitle(latestAiMessage);
                const qDesc = extractQuestionDescription(latestAiMessage);
                raw = [{
                    question_id: latestAiMessage.question_id || (stepKey ? stepKey : `q_${latestAiMessage.step || 1}`),
                    question_number: latestAiMessage.step_number || latestAiMessage.question_number || knownStep?.stepNumber || 1,
                    total_questions: latestAiMessage.total_steps || latestAiMessage.total_questions || knownStep?.totalSteps || 5,
                    step_badge: latestAiMessage.step_badge,
                    has_custom: latestAiMessage.has_custom ?? knownStep?.hasCustom ?? false,
                    question: qTitle,
                    question_title: qTitle,
                    description: qDesc,
                    options: ctas.map((c) => formatWizardOption(c, stepKey))
                }];
            }
        } else if (latestAiMessage?.suggestions && Array.isArray(latestAiMessage.suggestions) && latestAiMessage.suggestions.length > 0) {
            raw = [{
                question_id: 'quick_actions',
                question_number: 1,
                total_questions: 1,
                question: t('strategyStudio.selectDirectionTitle', 'Select a recommended strategy direction:'),
                question_title: t('strategyStudio.selectDirectionTitle', 'Select a recommended strategy direction:'),
                description: t('strategyStudio.selectDirectionDesc', 'Choose one of our optimized algorithmic parameters:'),
                options: latestAiMessage.suggestions.map((sug) => {
                    const clean = sug.replace(/^[\p{Emoji}\s]+/u, '').trim();
                    return {
                        label: clean,
                        description: clean.toLowerCase().includes('backtest')
                            ? t('strategyStudio.simulateBacktestDesc', 'Simulate strategy performance across historical candles.')
                            : t('strategyStudio.calibrateParamsDesc', 'Calibrate parameters for higher statistical edge.'),
                        value: clean
                    };
                })
            }];
        }

        // 2. When AI provides no options or questions, strictly return empty list (no popup)
        if (raw.length === 0) {
            return [];
        }

        // 3. Strict Deduplication Filter: Filter out any questions whose parameters are already decided in the strategy draft
        const isQuestionAlreadyAnswered = (q) => {
            const qKey = (q.step || q.question_id || q.asking_for || '').toLowerCase().trim();

            // Check against strategy state parameters: only consider answered if actually present in strat
            if (['pair', 'instrument', 'symbol', 'asset_symbol'].includes(qKey)) {
                if ((Array.isArray(strat?.stock_name) && strat.stock_name.length > 0 && strat.stock_name[0]) || strat?.symbol) return true;
            }
            if (['timeframe', 'interval'].includes(qKey)) {
                if (strat?.interval) return true;
            }
            if (['period', 'duration'].includes(qKey)) {
                if (strat?.from_date && strat?.to_date) return true;
            }
            if (['strategy', 'entry_rules', 'rules', 'condition', 'direction', 'entry_strategy'].includes(qKey)) {
                if (strat?.entry_conditions?.rules?.length > 0) return true;
            }
            if (['exit', 'exits', 'tp', 'sl', 'stop_loss', 'take_profit'].includes(qKey)) {
                if (strat?.exit_conditions?.target != null || strat?.exit_conditions?.stoploss != null || (strat?.exit_conditions?.rules?.length || 0) > 0) return true;
            }

            return false;
        };

        const filteredRaw = isActivelyAsking ? raw : raw.filter((q) => !isQuestionAlreadyAnswered(q));

        // 4. Ensure no duplicate question IDs within the questions list
        const seenIds = new Set();
        const deduplicated = [];
        for (const q of filteredRaw) {
            const idKey = (q.question_id || q.question || '').toLowerCase().trim();
            if (!idKey || !seenIds.has(idKey)) {
                if (idKey) seenIds.add(idKey);
                deduplicated.push(q);
            }
        }

        return deduplicated;
    }, [latestAiMessage, previouslyAnsweredSet, isActivelyAsking]);

    // Reset when a brand new AI message arrives with questions
    useEffect(() => {
        const initialIdx = typeof latestAiMessage?.current_question_index === 'number'
            ? Math.max(0, Math.min(latestAiMessage.current_question_index, Math.max(0, questionsList.length - 1)))
            : 0;
        setCurrentIndex(initialIdx);
        setSelectedOptionIndex(0);
        setInlineAnswer('');
        setCollectedAnswers([]);
        setMultiSelectedTfs([]);
        isSubmittingRef.current = false;
    }, [latestAiMessage, questionsList.length]);

    const parsePositiveNum = (val) => {
        if (typeof val === 'number' && !isNaN(val) && val > 0) return val;
        if (typeof val === 'string') {
            const parsed = parseInt(val, 10);
            if (!isNaN(parsed) && parsed > 0) return parsed;
            const match = val.match(/\b(\d+)\b/);
            if (match) {
                const num = parseInt(match[1], 10);
                if (!isNaN(num) && num > 0) return num;
            }
        }
        return null;
    };

    const textStepMatch = typeof latestAiMessage?.text === 'string'
        ? latestAiMessage.text.match(/Step\s*(\d+)(?:\s*(?:of|\/)\s*(\d+))?/i)
        : null;

    const safeCurrentIndex = Math.min(Math.max(0, currentIndex), Math.max(0, questionsList.length - 1));
    const activeQuestion = questionsList[safeCurrentIndex] || questionsList[0] || null;

    const stepKey = (latestAiMessage?.step || latestAiMessage?.asking_for || activeQuestion?.question_id || '').toLowerCase().trim();
    const isTimeframeStep = Boolean(
        activeQuestion && (
            (activeQuestion.question_id || '').toLowerCase().includes('timeframe') ||
            (activeQuestion.question_id || '').toLowerCase().includes('interval') ||
            (activeQuestion.question || '').toLowerCase().includes('timeframe') ||
            (activeQuestion.question_title || '').toLowerCase().includes('timeframe') ||
            stepKey === 'timeframe' ||
            stepKey === 'interval'
        )
    );
    const knownStep = KNOWN_WIZARD_STEPS[stepKey];

    const totalQuestions = Math.max(
        1,
        parsePositiveNum(latestAiMessage?.total_questions)
        || parsePositiveNum(latestAiMessage?.total_steps)
        || (textStepMatch && textStepMatch[2] ? parseInt(textStepMatch[2], 10) : null)
        || parsePositiveNum(activeQuestion?.total_questions)
        || (knownStep ? knownStep.totalSteps : null)
        || (questionsList.length > 1 ? questionsList.length : null)
        || 5
    );

    const rawStep = activeQuestion?.question_number
        ?? latestAiMessage?.step_number
        ?? latestAiMessage?.question_number
        ?? (parsePositiveNum(latestAiMessage?.step) ? latestAiMessage.step : null)
        ?? (textStepMatch ? parseInt(textStepMatch[1], 10) : null)
        ?? (knownStep ? knownStep.stepNumber : null)
        ?? (safeCurrentIndex + 1);

    const parsedStep = parsePositiveNum(rawStep) || (safeCurrentIndex + 1);
    const displayStepNumber = Math.min(Math.max(1, parsedStep), totalQuestions);

    const activeOptions = useMemo(() => {
        if (!activeQuestion || !activeQuestion.options || !Array.isArray(activeQuestion.options)) {
            return [];
        }
        let list = activeQuestion.options.map((opt) =>
            typeof opt === 'string'
                ? { label: opt, description: '', value: opt }
                : {
                    label: opt.label || opt.title || opt.value || '',
                    description: opt.description || opt.desc || '',
                    value: opt.value || opt.label || opt.title || '',
                    is_custom: Boolean(opt.is_custom)
                }
        );

        const isTimeframeQuestion = Boolean(
            (activeQuestion.question_id || '').toLowerCase().includes('timeframe') ||
            (activeQuestion.question_id || '').toLowerCase().includes('interval') ||
            (activeQuestion.question || '').toLowerCase().includes('timeframe') ||
            (activeQuestion.question_title || '').toLowerCase().includes('timeframe') ||
            (latestAiMessage?.step || '').toLowerCase() === 'timeframe' ||
            (latestAiMessage?.asking_for || '').toLowerCase() === 'timeframe'
        );

        if (isTimeframeQuestion) {
            // Strictly exclude any Custom option for timeframe as requested
            return list.filter((opt) => {
                const lbl = (opt.label || '').toLowerCase().trim();
                const val = (opt.value || '').toLowerCase().trim();
                return lbl !== 'custom' && val !== 'custom' && !opt.is_custom;
            });
        }

        const hasCustomOption = list.some(
            (opt) =>
                opt.is_custom ||
                opt.label?.toLowerCase().trim() === 'custom' ||
                opt.value?.toLowerCase().trim() === 'custom'
        );
        if (activeQuestion.has_custom && !hasCustomOption) {
            list.push({
                label: t('strategyStudio.customOption', 'Custom'),
                description: t('strategyStudio.describeYourOwn', 'Describe your own'),
                value: 'custom',
                is_custom: true
            });
        }

        return list;
    }, [activeQuestion, latestAiMessage, t]);

    const selectedOption = activeOptions[selectedOptionIndex] || null;
    const isCustomSelected = Boolean(
        selectedOption &&
        (selectedOption.is_custom ||
            selectedOption.value === 'custom' ||
            selectedOption.label?.toLowerCase().trim() === 'custom' ||
            selectedOption.label?.toLowerCase().startsWith('custom'))
    );

    // Reset submission lock whenever parent loading state clears
    useEffect(() => {
        if (!loading) {
            isSubmittingRef.current = false;
        }
    }, [loading]);

    // Auto-focus container or custom input without fighting chat scroll
    useEffect(() => {
        if (isCustomSelected) {
            const timer = setTimeout(() => {
                inputRef.current?.focus({ preventScroll: true });
            }, 60);
            return () => clearTimeout(timer);
        } else {
            const timer = setTimeout(() => {
                containerRef.current?.focus({ preventScroll: true });
            }, 60);
            return () => clearTimeout(timer);
        }
    }, [isCustomSelected, currentIndex, selectedOptionIndex]);

    const strat = latestAiMessage?.strategy || {};
    const isStrategyCompletedOrFulfilled = isActivelyAsking
        ? false
        : Boolean(
            !latestAiMessage ||
            latestAiMessage?.complete === true ||
            String(latestAiMessage?.complete) === 'true' ||
            latestAiMessage?.json_fulfilled === true ||
            String(latestAiMessage?.json_fulfilled) === 'true' ||
            latestAiMessage?.is_complete === true ||
            latestAiMessage?.ready_for_backtest === true ||
            latestAiMessage?.ready_to_proceed === true ||
            latestAiMessage?.asking_for === 'none' ||
            latestAiMessage?.step === 'none' ||
            (
                Boolean(strat?.stock_name?.[0]) &&
                Boolean(strat?.interval) &&
                Boolean(strat?.from_date && strat?.to_date) &&
                (strat?.entry_conditions?.rules?.length || 0) > 0 &&
                (strat?.exit_conditions?.target != null || strat?.exit_conditions?.stoploss != null || (strat?.exit_conditions?.rules?.length || 0) > 0)
            )
        );

    const activeStepKey = (activeQuestion?.step || activeQuestion?.asking_for || activeQuestion?.question_id || latestAiMessage?.step || latestAiMessage?.asking_for || '').toLowerCase().trim();
    const isRedundantQuestion = isActivelyAsking
        ? false
        : Boolean(
            ((['pair', 'instrument', 'symbol', 'asset_symbol'].includes(activeStepKey)) && ((Array.isArray(strat?.stock_name) && strat.stock_name.length > 0 && strat.stock_name[0]) || strat?.symbol)) ||
            ((['timeframe', 'interval'].includes(activeStepKey)) && strat?.interval) ||
            ((['period', 'duration'].includes(activeStepKey)) && strat?.from_date && strat?.to_date) ||
            ((['strategy', 'entry_rules', 'rules', 'condition', 'direction', 'entry_strategy'].includes(activeStepKey)) && (strat?.entry_conditions?.rules?.length > 0)) ||
            ((['exit', 'exits', 'tp', 'sl', 'stop_loss', 'take_profit'].includes(activeStepKey)) && (strat?.exit_conditions?.target != null || strat?.exit_conditions?.stoploss != null || (strat?.exit_conditions?.rules?.length || 0) > 0))
        );

    const activeTitleText = activeQuestion?.question || activeQuestion?.question_title || '';
    const activeDescText = activeQuestion?.description || '';
    const translationKey = `${language}::${activeStepKey}::${activeTitleText}::${activeOptions.map((o) => `${o.label}|${o.description}`).join('||')}`;

    useEffect(() => {
        if (!language || language === 'en') return;
        if (isStrategyCompletedOrFulfilled || isRedundantQuestion || !activeQuestion || activeOptions.length === 0) return;
        if (translatedKeysRef.current.has(translationKey) || pendingTranslateKeysRef.current.has(translationKey)) return;

        let cancelled = false;
        pendingTranslateKeysRef.current.add(translationKey);
        const backendMatchedLang = !latestAiMessage?.fromHistory && latestAiMessage?.language_code === language;
        const isCodeOnlyStep = ['pair', 'instrument', 'symbol', 'asset_symbol', 'timeframe', 'interval'].includes(activeStepKey);

        const safeTranslate = (txt) => {
            if (!txt || typeof txt !== 'string' || !txt.trim()) return Promise.resolve(txt);
            return translateResponseText(txt, language).catch(() => txt);
        };

        const runTranslation = async () => {
            try {
                const needTitle = !backendMatchedLang && Boolean(activeTitleText.trim());
                const needDesc = !backendMatchedLang && Boolean(activeDescText.trim());

                const [tTitle, tDesc, tOptions] = await Promise.all([
                    needTitle ? safeTranslate(activeTitleText) : Promise.resolve(activeTitleText),
                    needDesc ? safeTranslate(activeDescText) : Promise.resolve(activeDescText),
                    Promise.all(
                        activeOptions.map(async (choice) => {
                            if (choice.is_custom) {
                                return { label: choice.label, description: choice.description };
                            }
                            const needLabel = !backendMatchedLang && !isCodeOnlyStep && Boolean(choice.label?.trim());
                            const isFallbackDesc = Boolean(choice.description) && (
                                choice.description === getTradingOptionDescription(choice.value, choice.label) ||
                                /^Select\s+/i.test(choice.description)
                            );
                            const needOptDesc = Boolean(choice.description?.trim()) && (!backendMatchedLang || isFallbackDesc);
                            const [lbl, desc] = await Promise.all([
                                needLabel ? safeTranslate(choice.label) : Promise.resolve(choice.label),
                                needOptDesc ? safeTranslate(choice.description) : Promise.resolve(choice.description),
                            ]);
                            return { label: lbl, description: desc };
                        })
                    ),
                ]);

                if (!cancelled) {
                    translatedKeysRef.current.add(translationKey);
                    setTranslatedContent((prev) => ({
                        ...prev,
                        [translationKey]: { title: tTitle, desc: tDesc, options: tOptions },
                    }));
                }
            } finally {
                pendingTranslateKeysRef.current.delete(translationKey);
            }
        };

        runTranslation();
        return () => {
            cancelled = true;
        };
    }, [
        language,
        translationKey,
        activeTitleText,
        activeDescText,
        activeOptions,
        activeStepKey,
        latestAiMessage,
        isStrategyCompletedOrFulfilled,
        isRedundantQuestion,
        activeQuestion,
    ]);

    const localizedQ = language !== 'en' ? translatedContent[translationKey] : null;
    const displayQuestionTitle = localizedQ?.title || activeTitleText;
    const displayQuestionDesc = localizedQ?.desc || activeDescText;

    if (isStrategyCompletedOrFulfilled || isRedundantQuestion || !activeQuestion || activeOptions.length === 0 || loading || latestAiMessage?.isError) {
        return null;
    }

    const handleAnswerSubmit = (value, label = '', displayLabel = '') => {
        const answerText = value || label;
        if (!answerText) return;

        const newAnswerItem = {
            question_id: activeQuestion.question_id || `q_${currentIndex}`,
            question: displayQuestionTitle || 'Question',
            answer: answerText,
            label: label || answerText,
            ...(displayLabel && displayLabel !== label ? { displayLabel } : {}),
        };

        const updatedAnswers = [...collectedAnswers, newAnswerItem];
        setCollectedAnswers(updatedAnswers);

        // Check if there are more questions in the flow
        if (currentIndex + 1 < questionsList.length) {
            setCurrentIndex((prev) => prev + 1);
            setSelectedOptionIndex(0);
            setInlineAnswer('');
            isSubmittingRef.current = false;
        } else {
            // All questions answered — compile clean canonical summary for backend parser
            const formattedSummary = updatedAnswers
                .map((item) => item.answer || item.label)
                .join(', ');

            onComplete(formattedSummary, updatedAnswers);
            setCurrentIndex(0);
            setCollectedAnswers([]);
            // Keep locked until new AI response arrives
            isSubmittingRef.current = true;
        }
    };

    const toggleMultiTf = (choice, dispLabel) => {
        if (loading || isSubmittingRef.current) return;
        const lbl = dispLabel || choice.label;
        setMultiSelectedTfs((prev) =>
            prev.some((x) => x.value === choice.value)
                ? prev.filter((x) => x.value !== choice.value)
                : [...prev, { value: choice.value, label: lbl }]
        );
    };

    const submitMultiTfs = () => {
        if (loading || isSubmittingRef.current || multiSelectedTfs.length === 0) return;
        isSubmittingRef.current = true;
        if (multiSelectedTfs.length === 1) {
            const one = multiSelectedTfs[0];
            handleAnswerSubmit(one.value, one.label, one.label);
            return;
        }
        const joinedLabels = multiSelectedTfs.map((x) => x.label).join(' + ');
        const msg = `Use multi-timeframe: ${multiSelectedTfs.map((x) => x.label).join(', ')}`;
        handleAnswerSubmit(msg, joinedLabels, joinedLabels);
    };

    const handleOptionClick = (choice, cIdx, dispLabel = '') => {
        if (isSubmittingRef.current || loading) return;
        setSelectedOptionIndex(cIdx);
        const isCustom = Boolean(
            choice.is_custom ||
            choice.value === 'custom' ||
            choice.label?.toLowerCase().trim() === 'custom' ||
            choice.label?.toLowerCase().startsWith('custom')
        );
        if (isTimeframeStep && !isCustom) {
            toggleMultiTf(choice, dispLabel);
            return;
        }

        if (isCustom) {
            setTimeout(() => {
                inputRef.current?.focus();
            }, 60);
        } else {
            isSubmittingRef.current = true;
            // Visually show option selected with arrow before submitting
            setTimeout(() => {
                if (loading) {
                    isSubmittingRef.current = false;
                    return;
                }
                handleAnswerSubmit(choice.value, choice.label, dispLabel);
            }, 180);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (activeOptions.length > 0) {
                setSelectedOptionIndex((prev) => (prev + 1) % activeOptions.length);
            }
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (activeOptions.length > 0) {
                setSelectedOptionIndex((prev) => (prev - 1 + activeOptions.length) % activeOptions.length);
            }
        } else if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            if (isSubmittingRef.current || loading) return;
            if (inlineAnswer.trim()) {
                isSubmittingRef.current = true;
                handleAnswerSubmit(inlineAnswer.trim(), inlineAnswer.trim());
            } else if (selectedOption) {
                if (isCustomSelected) {
                    inputRef.current?.focus();
                } else if (isTimeframeStep) {
                    const dispLabel = localizedQ?.options?.[selectedOptionIndex]?.label || selectedOption.label;
                    toggleMultiTf(selectedOption, dispLabel);
                } else {
                    isSubmittingRef.current = true;
                    const dispLabel = localizedQ?.options?.[selectedOptionIndex]?.label || selectedOption.label;
                    handleAnswerSubmit(selectedOption.value, selectedOption.label, dispLabel);
                }
            }
        } else if (e.key === 'Escape') {
            e.preventDefault();
            if (onDismiss) onDismiss();
        }
    };

    if (isStrategyCompletedOrFulfilled || !activeQuestion || questionsList.length === 0 || activeOptions.length === 0) {
        return null;
    }

    return (
        <div
            ref={containerRef}
            className={styles.interactiveOptionBox}
            onKeyDown={handleKeyDown}
            tabIndex={0}
            dir={isRTL ? 'rtl' : undefined}
            style={{ outline: 'none' }}
            role="region"
            aria-label={t('strategyStudio.wizardAriaLabel', 'Strategy Questions Wizard')}
        >
            {/* Header: Keyboard Navigation Shortcuts (Left) + Step Counter Badge (Right) */}
            <div className={styles.optionBoxHeaderRow}>
                <div className={styles.optionBoxHintsRow}>
                    <span className={styles.hint}>
                        <kbd>
                            <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="18 15 12 9 6 15" />
                            </svg>
                        </kbd>
                        <kbd>
                            <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="6 9 12 15 18 9" />
                            </svg>
                        </kbd>
                        <span>{t('strategyStudio.toNavigate', 'to navigate')}</span>
                    </span>
                    <span className={styles.hint}>
                        <kbd>
                            <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="9 10 4 15 9 20" />
                                <path d="M20 4v7a4 4 0 0 1-4 4H4" />
                            </svg>
                        </kbd>
                        <span>{t('strategyStudio.toSelect', 'to select')}</span>
                    </span>
                    <span className={styles.hint}>
                        <kbd>esc</kbd>
                        <span>{t('strategyStudio.toClose', 'to close')}</span>
                    </span>
                </div>
                <div className={styles.stepCounterBadge}>
                    <span>{displayStepNumber}/{totalQuestions}</span>
                </div>
            </div>

            {/* User-facing Question */}
            <div className={styles.optionBoxQuestion}>
                {displayQuestionTitle}
            </div>

            {/* Optional Question Context / Description */}
            {(displayQuestionDesc || isTimeframeStep) && (
                <div className={styles.optionBoxDescription}>
                    {displayQuestionDesc}
                    {isTimeframeStep && (
                        <span style={{ display: 'inline-block', marginLeft: displayQuestionDesc ? '8px' : 0, fontSize: '11px', fontWeight: 600, color: '#00B7FF' }}>
                            • Multi-Timeframe Supported (select 1 or more, then click Continue)
                        </span>
                    )}
                </div>
            )}

            {/* Selectable Option Choices List */}
            <div className={styles.optionChoicesList}>
                {activeOptions.map((choice, cIdx) => {
                    const isSelected = selectedOptionIndex === cIdx;
                    const isChecked = isTimeframeStep && multiSelectedTfs.some((x) => x.value === choice.value);
                    const dispLabel = localizedQ?.options?.[cIdx]?.label || choice.label;
                    const dispDesc = localizedQ?.options?.[cIdx]?.description || choice.description;
                    return (
                        <button
                            key={cIdx}
                            type="button"
                            disabled={loading}
                            className={`${styles.optionChoiceItem} ${isSelected || isChecked ? styles.selectedOption : ''}`}
                            onClick={() => handleOptionClick(choice, cIdx, dispLabel)}
                        >
                            <span className={`${styles.selectedArrowPrefix} ${isSelected || isChecked ? styles.visibleArrow : styles.placeholderArrow}`}>
                                <RightArrowSelectedIcon size={14} color="#00B7FF" />
                            </span>
                            <div className={styles.choiceTextContainer} style={{ flex: 1 }}>
                                <span className={styles.choiceTitle}>{dispLabel}</span>
                                {dispDesc && (
                                    <span className={styles.choiceDesc}>{dispDesc}</span>
                                )}
                            </div>
                            {isTimeframeStep && (
                                <span
                                    role="checkbox"
                                    aria-checked={isChecked}
                                    onClick={(e) => { e.stopPropagation(); toggleMultiTf(choice, dispLabel); }}
                                    style={{
                                        width: '18px', height: '18px', borderRadius: '4px', flexShrink: 0,
                                        border: `1.5px solid ${isChecked ? '#00B7FF' : 'rgba(148,163,184,0.45)'}`,
                                        background: isChecked ? '#00B7FF' : 'transparent',
                                        color: '#040709', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                                        fontSize: '12px', fontWeight: 800, marginLeft: '8px'
                                    }}
                                    title="Select multiple timeframes"
                                >
                                    {isChecked ? '✓' : ''}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>

            {isTimeframeStep && multiSelectedTfs.length > 0 && (
                <div style={{ marginTop: '10px', display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                        type="button"
                        disabled={loading}
                        onClick={submitMultiTfs}
                        style={{
                            background: '#00B7FF', color: '#040709', border: 'none', borderRadius: '8px',
                            padding: '7px 14px', fontSize: '12.5px', fontWeight: 700, cursor: 'pointer'
                        }}
                    >
                        {`Continue with ${multiSelectedTfs.length} Timeframe${multiSelectedTfs.length > 1 ? 's' : ''} (${multiSelectedTfs.map((x) => x.label).join(' + ')})`}
                    </button>
                </div>
            )}

            {/* Bottom Row: Type Custom Answer + Send Airplane Icon — ONLY DISPLAYED WHEN CUSTOM IS SELECTED */}
            {isCustomSelected && (
                <div className={styles.optionInlineInputWrap}>
                    <input
                        ref={inputRef}
                        type="text"
                        placeholder={t('strategyStudio.typeYourAnswer', 'Type your answer...')}
                        value={inlineAnswer}
                        onChange={(e) => setInlineAnswer(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && inlineAnswer.trim()) {
                                e.preventDefault();
                                handleAnswerSubmit(inlineAnswer.trim(), inlineAnswer.trim());
                            }
                        }}
                    />
                    <button
                        type="button"
                        className={styles.inlineSendBtn}
                        onClick={() => {
                            if (inlineAnswer.trim()) {
                                handleAnswerSubmit(inlineAnswer.trim(), inlineAnswer.trim());
                            }
                        }}
                        disabled={!inlineAnswer.trim()}
                        title={t('strategyStudio.submitAnswer', 'Submit Answer')}
                    >
                        <SendPaperAirplaneIcon size={14} color="#00B7FF" />
                    </button>
                </div>
            )}
        </div>
    );
}
