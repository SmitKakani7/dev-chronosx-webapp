'use client';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import styles from './aiAssistant.module.scss';
import HistoryButton from '@/components/historyButton';
import { toast } from '@/components/toast';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';
import { trackFeatureVisit } from '@/lib/featureTracking';
import TradingViewChartPane, { PAIR_GROUPS, ALL_PAIRS, SYMBOL_DATABASE, normalizeSymbol } from './TradingViewChartPane';
import ImagePreviewModal from './ImagePreviewModal';
import ChatMessageList from './components/ChatMessageList';
import ChatInputBar from './components/ChatInputBar';
import AssistantModals from './components/AssistantModals';
import { useAiAssistantStore } from '@/context/toolState';
import { extractChatId, isMarketOverviewOrNoPair } from '@/context/toolState/useAiAssistantStore';
import { getHistoryItemTime } from '@/utils/chatParser';

const Logo = '/assets/logo/smallLogo.png';

export { PAIR_GROUPS, ALL_PAIRS, SYMBOL_DATABASE, normalizeSymbol };

const MAX_IMAGE_SIZE_MB = 10;
const MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024;

const AiAssistant = ({ initialTab, initialOpenId, initialPrompt, initialPair } = {}) => {
    const { t } = useLanguage();
    const { theme } = useTheme();
    const isDark = theme !== 'light';

    const {
        userId,
        chatHistory,
        selectedChat,
        currentConversationId,
        chatMessages,
        chatInput,
        setChatInput,
        selectedPair,
        setSelectedPair,
        selectedTimeframe,
        setSelectedTimeframe,
        dropdownOpen,
        setDropdownOpen,
        attachDropdownOpen,
        setAttachDropdownOpen,
        attachmentDraft,
        setAttachmentDraft,
        previewAttachment,
        setPreviewAttachment,
        loadingHistory,
        fetchChatHistory,
        isLoadingChat,
        pendingRequest,
        queuedCount,
        confirmDeleteOpen,
        setConfirmDeleteOpen,
        pendingDeleteItem,
        setPendingDeleteItem,
        historyModalOpen,
        setHistoryModalOpen,
        activeAnalysisMode,
        setActiveAnalysisMode,
        activeAnalysisModes,
        setActiveAnalysisModes,
        toggleAnalysisMode,
        removeAnalysisMode,
        clearAnalysisModes,
        selectedTerm,
        setSelectedTerm,
        chatMode,
        setChatMode,
        deepResearchEngine,
        setDeepResearchEngine,
        analysisOptions,
        chatWidthPercent,
        setChatWidthPercent,
        handleCreateNew,
        handleSelectChat,
        handleSendChatMessage: rawHandleSendChatMessage,
        handleSwitchPairAndResume,
        handleRetryMessage,
        handleConfirmDelete,
        highlightPairSelector,
        setHighlightPairSelector,
        hasUserPickedTimeframe,
        thinkMode,
        setThinkMode,
    } = useAiAssistantStore();

    const handleSendChatMessage = (...args) => {
        trackFeatureVisit('ai_market_assistant', 'use');
        return rawHandleSendChatMessage(...args);
    };

    const [showChart, setShowChart] = useState(true);
    const [chartTimeframe, setChartTimeframe] = useState('15m');
    const [isDragging, setIsDragging] = useState(false);
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const checkMobile = () => {
            setIsMobile(window.innerWidth <= 1024);
        };
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    // Keep page scrolling active on mobile while the chart is in the page flow.
    useEffect(() => {
        if (typeof window === 'undefined' || !window.lenis) return;

        if (isMobile && showChart) {
            window.lenis.start();
        } else {
            window.lenis.stop();
        }

        return () => window.lenis.start();
    }, [isMobile, showChart]);

    // Dynamically toggle chart layout classes on body and children-wrapper for seamless mobile scrolling
    useEffect(() => {
        if (typeof document === 'undefined') return;
        const wrapper = document.querySelector('.children-wrapper');
        if (showChart) {
            wrapper?.classList.add('chart-mode-open');
            wrapper?.classList.remove('chart-mode-closed');
            document.body.classList.add('ai-chart-open');
        } else {
            wrapper?.classList.remove('chart-mode-open');
            wrapper?.classList.add('chart-mode-closed');
            document.body.classList.remove('ai-chart-open');
        }
        return () => {
            wrapper?.classList.remove('chart-mode-open', 'chart-mode-closed');
            document.body.classList.remove('ai-chart-open');
        };
    }, [showChart]);

    // Refs
    const dropdownRef = useRef(null);
    const attachDropdownRef = useRef(null);
    const chatEndRef = useRef(null);
    const gridRef = useRef(null);
    const fileInputRef = useRef(null);
    const chartPaneRef = useRef(null);
    const textareaRef = useRef(null);

    // Helper: Fast client-side image compression to prevent large base64 timeouts
    const compressImageDataUrl = (dataUrl, maxWidth = 1280, maxHeight = 1280, quality = 0.85) => {
        return new Promise((resolve) => {
            if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
                return resolve(dataUrl);
            }
            const img = new Image();
            img.onload = () => {
                let width = img.width;
                let height = img.height;
                if (width > maxWidth || height > maxHeight) {
                    if (width / height > maxWidth / maxHeight) {
                        height = Math.round((height * maxWidth) / width);
                        width = maxWidth;
                    } else {
                        width = Math.round((width * maxHeight) / height);
                        height = maxHeight;
                    }
                }
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                resolve(canvas.toDataURL('image/jpeg', quality));
            };
            img.onerror = () => resolve(dataUrl);
            img.src = dataUrl;
        });
    };

    const validateImageFile = (file) => {
        if (!file) return false;
        if (!file.type || !file.type.startsWith('image/')) {
            toast(t('aiAssistant.index.imageFilesOnly', 'Strictly image files allowed (PNG, JPG, WebP)'));
            return false;
        }
        if (file.size > MAX_IMAGE_SIZE_BYTES) {
            toast(t('aiAssistant.index.imageTooLarge', 'Image size must be less than {{size}}MB', { size: MAX_IMAGE_SIZE_MB }));
            return false;
        }
        return true;
    };

    // Quick Action Chip & Mode Tab Handlers
    const handleGenerateFromImageClick = useCallback(async () => {
        if (pendingRequest) return;
        if (!showChart) {
            setShowChart(true);
            await new Promise((resolve) => setTimeout(resolve, 350));
        }
        let draft = null;
        if (chartPaneRef.current) {
            const dataUrl = await chartPaneRef.current.getScreenshotDataUrl();
            if (dataUrl) {
                const optimizedUrl = await compressImageDataUrl(dataUrl);
                draft = {
                    name: `${normalizeSymbol(selectedPair)}_chart.jpg`,
                    url: optimizedUrl,
                    type: 'image/jpeg'
                };
                setAttachmentDraft(draft);
            }
        }
        setActiveAnalysisMode('image');
        setTimeout(() => textareaRef.current?.focus(), 60);
    }, [pendingRequest, selectedPair, setAttachmentDraft, setActiveAnalysisMode, showChart]);

    const handleDeepAnalysisClick = useCallback(() => {
        if (pendingRequest) return;
        if (toggleAnalysisMode) {
            toggleAnalysisMode('deep');
        } else {
            setActiveAnalysisMode(prev => prev === 'deep' ? null : 'deep');
        }
        setTimeout(() => textareaRef.current?.focus(), 60);
    }, [pendingRequest, toggleAnalysisMode, setActiveAnalysisMode]);

    const handleMacroNewsClick = useCallback(() => {
        if (pendingRequest) return;
        if (toggleAnalysisMode) {
            toggleAnalysisMode('news');
        } else {
            setActiveAnalysisMode(prev => prev === 'news' ? null : 'news');
        }
        setTimeout(() => textareaRef.current?.focus(), 60);
    }, [pendingRequest, toggleAnalysisMode, setActiveAnalysisMode]);

    const handleSelectStarterQuestion = useCallback((q) => {
        setChatInput(q);
        setTimeout(() => textareaRef.current?.focus(), 60);
    }, [setChatInput]);

    const handleFileSelect = (e) => {
        if (pendingRequest) return;
        const file = e.target.files?.[0];
        if (!file) return;

        if (!validateImageFile(file)) {
            e.target.value = '';
            return;
        }

        const reader = new FileReader();
        reader.onload = async (event) => {
            const rawUrl = event.target.result;
            const optimizedUrl = await compressImageDataUrl(rawUrl);
            setAttachmentDraft({
                url: optimizedUrl,
                name: file.name || t('aiAssistant.index.imageAttachment', 'Image Attachment'),
                type: file.type || 'image/jpeg'
            });
            setSelectedPair('Market Overview');
        };
        reader.readAsDataURL(file);
        setSelectedPair('Market Overview');
        e.target.value = '';
    };

    const handlePaste = (e) => {
        if (pendingRequest) return;
        const items = e.clipboardData?.items;
        if (!items) return;
        for (let i = 0; i < items.length; i++) {
            if (items[i].type && items[i].type.startsWith('image/')) {
                const file = items[i].getAsFile();
                if (file) {
                    if (!validateImageFile(file)) return;
                    const reader = new FileReader();
                    reader.onload = async (event) => {
                        const rawUrl = event.target.result;
                        const optimizedUrl = await compressImageDataUrl(rawUrl);
                        setAttachmentDraft({
                            url: optimizedUrl,
                            name: file.name || 'Pasted Screenshot.jpg',
                            type: file.type || 'image/jpeg'
                        });
                        setSelectedPair('Market Overview');
                    };
                    reader.readAsDataURL(file);
                    setSelectedPair('Market Overview');
                    break;
                }
            }
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        if (pendingRequest) return;
        const file = e.dataTransfer?.files?.[0];
        if (file) {
            if (!validateImageFile(file)) return;
            const reader = new FileReader();
            reader.onload = async (event) => {
                const rawUrl = event.target.result;
                const optimizedUrl = await compressImageDataUrl(rawUrl);
                setAttachmentDraft({
                    url: optimizedUrl,
                    name: file.name || t('aiAssistant.index.imageAttachment', 'Image Attachment'),
                    type: file.type || 'image/jpeg'
                });
                setSelectedPair('Market Overview');
            };
            reader.readAsDataURL(file);
            setSelectedPair('Market Overview');
        }
    };

    const handleMouseDown = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    useEffect(() => {
        if (!isDragging) return;

        let animationFrameId = null;

        const handleMouseMove = (e) => {
            if (!gridRef.current) return;
            if (animationFrameId) cancelAnimationFrame(animationFrameId);

            animationFrameId = requestAnimationFrame(() => {
                if (!gridRef.current) return;
                const rect = gridRef.current.getBoundingClientRect();
                const offsetX = e.clientX - rect.left;
                const totalWidth = rect.width;
                const newPercent = (offsetX / totalWidth) * 100;
                const clamped = Math.max(20, Math.min(60, newPercent));
                setChatWidthPercent(clamped);
            });
        };

        const handleMouseUp = () => {
            setIsDragging(false);
            if (animationFrameId) cancelAnimationFrame(animationFrameId);
        };

        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
            if (animationFrameId) cancelAnimationFrame(animationFrameId);
        };
    }, [isDragging, setChatWidthPercent]);

    // Close dropdown on click outside
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setDropdownOpen(false);
            }
            if (attachDropdownRef.current && !attachDropdownRef.current.contains(e.target)) {
                setAttachDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [setDropdownOpen, setAttachDropdownOpen]);

    // Scroll handling: scroll container only on new chat messages, and keep at top on empty/initial welcome view
    useEffect(() => {
        const container = chatEndRef.current?.parentElement;
        if (chatMessages && chatMessages.length > 0) {
            if (container && typeof container.scrollTo === 'function') {
                container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
            } else if (chatEndRef.current?.scrollIntoView) {
                chatEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        } else if (container && typeof container.scrollTo === 'function') {
            container.scrollTo({ top: 0, behavior: 'instant' });
        }
    }, [chatMessages, pendingRequest]);

    // Deep-link support
    const initialOpenHandledRef = useRef(null);

    // Sync initialPair if provided
    useEffect(() => {
        if (!initialPair) return;
        const clean = String(initialPair).replace(/[^A-Z0-9]/g, '').toUpperCase();
        const match = ALL_PAIRS.find(p => p.replace(/[^A-Z0-9]/g, '').toUpperCase() === clean);
        if (match) setSelectedPair(match);
    }, [initialPair, setSelectedPair]);

    useEffect(() => {
        if (!initialOpenId) return;

        const targetId = String(initialOpenId).trim();
        if (initialOpenHandledRef.current === targetId) return;

        // If history is currently loading from server, wait for it to arrive
        if (loadingHistory) return;

        // If history hasn't been loaded yet, trigger fetch and wait
        if (!chatHistory || chatHistory.length === 0) {
            if (typeof fetchChatHistory === 'function') {
                fetchChatHistory();
            }
            return;
        }

        const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
        const targetCreatedAt = urlParams?.get('createdAt');
        const targetChatIndex = urlParams?.get('chatIndex');
        const hPrompt = urlParams?.get('historyPrompt');

        // 1. Direct ID match
        let found = chatHistory.find((it) => {
            if (!it) return false;
            const itemConvId = extractChatId(it);
            const possibleIds = [
                itemConvId,
                it.session_id,
                it.sessionId,
                it.conversation_id,
                it.chat_id,
                it.chatId,
                it.question_id,
                it.history_id,
                it.ref_id,
                it.reference_id,
                it._id,
                it.id,
            ].filter(Boolean).map(String);
            return possibleIds.includes(targetId);
        });

        // 2. Prompt match if available and not a credit billing note
        if (!found && hPrompt && !hPrompt.toLowerCase().includes('deduction')) {
            const cleanH = hPrompt.replace(/^\[(?:Deep Market Analysis|Macro News & Events)[^\]]*\]\s*/i, '').trim().toLowerCase();
            found = chatHistory.find((it) => {
                const qText = (it.title || it.first_question || it.question || it.message || '').replace(/^\[(?:Deep Market Analysis|Macro News & Events)[^\]]*\]\s*/i, '').trim().toLowerCase();
                return qText && cleanH && (qText === cleanH || qText.includes(cleanH) || cleanH.includes(qText));
            });
        }

        // 3. Timestamp proximity match (within 5 minutes of activity creation)
        if (!found && targetCreatedAt) {
            const t1 = new Date(targetCreatedAt).getTime();
            if (!isNaN(t1)) {
                let minDiff = 300000;
                let closest = null;
                chatHistory.forEach((it) => {
                    const rawTime = getHistoryItemTime(it) || it.created_at || it.createdAt || it.timestamp || it.date;
                    const itTime = new Date(rawTime).getTime();
                    if (!isNaN(itTime)) {
                        const diff = Math.abs(t1 - itTime);
                        if (diff < minDiff) {
                            minDiff = diff;
                            closest = it;
                        }
                    }
                });
                if (closest) found = closest;
            }
        }

        // 4. Chat index match
        if (!found && targetChatIndex !== null && targetChatIndex !== undefined) {
            const idxNum = Number(targetChatIndex);
            if (!isNaN(idxNum) && idxNum >= 0 && idxNum < chatHistory.length) {
                found = chatHistory[idxNum];
            }
        }

        // 5. Numeric targetId as index
        if (!found && /^\d+$/.test(targetId)) {
            const num = Number(targetId);
            if (num >= 0 && num < chatHistory.length) {
                found = chatHistory[num];
            }
        }

        if (found) {
            initialOpenHandledRef.current = targetId;
            handleSelectChat(found);
            return;
        }

        // 6. Direct server fetch fallback for valid non-index IDs
        const isPureIndex = /^\d+$/.test(targetId) && Number(targetId) < 100;
        if (!isPureIndex) {
            initialOpenHandledRef.current = targetId;
            handleSelectChat({
                id: targetId,
                conversation_id: targetId,
                session_id: targetId,
                _id: targetId,
            });
        }
    }, [initialOpenId, chatHistory, loadingHistory, fetchChatHistory, handleSelectChat]);

    const initialPromptExecutedRef = useRef(false);

    // Auto-execute initial prompt if navigated with query parameter (e.g. from homepage input)
    useEffect(() => {
        if (!initialPrompt || initialPromptExecutedRef.current) return;
        const promptText = initialPrompt.trim();
        if (!promptText) return;

        initialPromptExecutedRef.current = true;
        setChatInput(promptText);

        // Clean query parameter from URL to avoid repeated execution
        if (typeof window !== 'undefined' && window.history?.replaceState) {
            const url = new URL(window.location.href);
            url.searchParams.delete('prompt');
            url.searchParams.delete('q');
            url.searchParams.delete('message');
            window.history.replaceState({}, '', url.toString());
        }

        const timer = setTimeout(() => {
            handleSendChatMessage(promptText);
        }, 300);

        return () => clearTimeout(timer);
    }, [initialPrompt, setChatInput, handleSendChatMessage]);

    const handleOpenHistory = useCallback(() => {
        const activeUid = userId || (typeof window !== 'undefined' ? (localStorage.getItem('user_id') || localStorage.getItem('userId')) : null);
        if (activeUid && fetchChatHistory) {
            fetchChatHistory(activeUid);
        }
        setHistoryModalOpen(true);
    }, [userId, fetchChatHistory, setHistoryModalOpen]);

    const handleOptionClick = useCallback((optionLabel, isDeep = false, analysisType = undefined, extra = {}) => {
        if (pendingRequest) return;
        setChatInput(optionLabel);
        const explicitTf = extra?.is_mtf
            ? undefined
            : (extra?.timeframe || (hasUserPickedTimeframe ? selectedTimeframe : undefined));
        setTimeout(() => handleSendChatMessage(optionLabel, undefined, undefined, {
            timeframe: explicitTf,
            isDeepAnalysis: isDeep,
            analysisType: analysisType || (isDeep ? 'deep' : undefined),
            clarificationAction: extra?.action || undefined,
            isMtf: extra?.is_mtf || undefined,
        }), 50);
    }, [pendingRequest, setChatInput, handleSendChatMessage, selectedTimeframe, hasUserPickedTimeframe]);

    const handleFollowUpClick = useCallback((question) => {
        if (pendingRequest) return;
        setChatInput(question);
        setTimeout(() => handleSendChatMessage(question, undefined, undefined, {
            timeframe: hasUserPickedTimeframe ? selectedTimeframe : undefined
        }), 50);
    }, [pendingRequest, setChatInput, handleSendChatMessage, selectedTimeframe, hasUserPickedTimeframe]);

    const openDeleteConfirm = (e, type, index, item) => {
        e.stopPropagation();
        setPendingDeleteItem({ type, index, item });
        setConfirmDeleteOpen(true);
    };

    const closeDeleteConfirm = () => {
        setPendingDeleteItem(null);
        setConfirmDeleteOpen(false);
    };

    const getQuestionText = (item) => item.title || item.name || item.first_question || item.question || item.message || item.input_data || t('aiAssistant.index.untitledConversation', 'Untitled Conversation');

    const chatInputBarElement = (
        <ChatInputBar
            textareaRef={textareaRef}
            chatInput={chatInput}
            setChatInput={setChatInput}
            handleSendChatMessage={handleSendChatMessage}
            handlePaste={handlePaste}
            handleDrop={handleDrop}
            pendingRequest={pendingRequest}
            queuedCount={queuedCount}
            activeAnalysisMode={activeAnalysisMode}
            setActiveAnalysisMode={setActiveAnalysisMode}
            activeAnalysisModes={activeAnalysisModes}
            toggleAnalysisMode={toggleAnalysisMode}
            removeAnalysisMode={removeAnalysisMode}
            selectedTerm={selectedTerm}
            setSelectedTerm={setSelectedTerm}
            selectedPair={selectedPair}
            setSelectedPair={setSelectedPair}
            selectedTimeframe={selectedTimeframe}
            setSelectedTimeframe={setSelectedTimeframe}
            attachmentDraft={attachmentDraft}
            setAttachmentDraft={setAttachmentDraft}
            setPreviewAttachment={setPreviewAttachment}
            fileInputRef={fileInputRef}
            handleFileSelect={handleFileSelect}
            attachDropdownRef={attachDropdownRef}
            attachDropdownOpen={attachDropdownOpen}
            setAttachDropdownOpen={setAttachDropdownOpen}
            dropdownRef={dropdownRef}
            dropdownOpen={dropdownOpen}
            setDropdownOpen={setDropdownOpen}
            handleGenerateFromImageClick={handleGenerateFromImageClick}
            handleDeepAnalysisClick={handleDeepAnalysisClick}
            handleMacroNewsClick={handleMacroNewsClick}
            chatMode={chatMode}
            setChatMode={setChatMode}
            deepResearchEngine={deepResearchEngine}
            setDeepResearchEngine={setDeepResearchEngine}
            analysisOptions={analysisOptions}
            hasUserPickedTimeframe={hasUserPickedTimeframe}
            highlightPairSelector={highlightPairSelector}
            setHighlightPairSelector={setHighlightPairSelector}
            thinkMode={thinkMode}
            setThinkMode={setThinkMode}
            isDark={isDark}
            t={t}
        />
    );

    return (
        <div className={`${styles.aiAssistant} ${showChart ? `${styles.chartOpen} chartOpen` : `${styles.chartClosed} chartClosed`} ${isDark ? styles.isDark : styles.isLight}`} data-lenis-prevent="true">
            <div
                ref={gridRef}
                suppressHydrationWarning
                data-lenis-prevent="true"
                className={`${styles.splitLayoutGrid} ${showChart ? `${styles.chartOpen} chartOpen` : `${styles.chartClosed} chartClosed`} ${isDragging ? styles.isDraggingGrid : ''}`}
                style={showChart && !isMobile && (typeof window === 'undefined' || window.innerWidth > 1024) ? {
                    gridTemplateColumns: `minmax(320px, ${chatWidthPercent}%) 10px minmax(360px, 1fr)`,
                    transition: isDragging ? 'none' : 'grid-template-columns 0.4s cubic-bezier(0.16, 1, 0.3, 1)'
                } : { gridTemplateColumns: '1fr' }}
            >
                {/* Center / Left Panel: Chatbot conversation view */}
                <div className={styles.chatSingleBody} data-lenis-prevent="true">
                    <div className={styles.chatCard} data-lenis-prevent="true">
                        <div className={`${styles.chatHeader} ${(chatWidthPercent <= 48 && showChart) || isMobile ? styles.compactHeader : ''}`}>
                            <div className={styles.headerAction}>
                                <button
                                    type="button"
                                    className={`${styles.chartHeaderBtn} ${showChart ? styles.chartHeaderBtnActive : styles.chartHeaderBtnInactive}`}
                                    onClick={() => setShowChart((prev) => !prev)}
                                    title={showChart ? t('aiAssistant.hideChart', 'Hide Chart (ON)') : t('aiAssistant.showChart', 'Show Chart (OFF)')}
                                    aria-label={t('aiAssistant.index.toggleChart', 'Toggle Chart On/Off')}
                                >
                                    <span className={`${styles.chartPillSwitch} ${showChart ? styles.chartPillSwitchOn : styles.chartPillSwitchOff}`}>
                                        <span className={styles.chartPillLabel}>{t('aiAssistant.chart', 'Chart')}</span>
                                        <span className={styles.chartPillThumb}>
                                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={styles.thumbChartIcon}>
                                                <line x1="18" y1="20" x2="18" y2="10" />
                                                <line x1="12" y1="20" x2="12" y2="4" />
                                                <line x1="6" y1="20" x2="6" y2="14" />
                                            </svg>
                                        </span>
                                    </span>
                                    <span className={styles.chartCompactIcon}>
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                            <line x1="18" y1="20" x2="18" y2="10" />
                                            <line x1="12" y1="20" x2="12" y2="4" />
                                            <line x1="6" y1="20" x2="6" y2="14" />
                                        </svg>
                                    </span>
                                </button>
                                {chatMessages && chatMessages.length > 0 && (
                                    <button
                                        type="button"
                                        className={styles.createNewBtn}
                                        onClick={handleCreateNew}
                                        title={t('aiAssistant.createNewChat', 'Create New Chat')}
                                    >
                                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                                            <path d="M18.375 2.625a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4Z" />
                                        </svg>
                                        <span>{t('aiAssistant.createNewChat', 'New Chat')}</span>
                                    </button>
                                )}
                                <HistoryButton
                                    text={t('aiAssistant.history', 'History')}
                                    onClick={handleOpenHistory}
                                    className={styles.historyHeaderBtn}
                                />
                            </div>
                        </div>

                        {/* Chat Messages */}
                        <ChatMessageList
                            chatMessages={chatMessages}
                            chatInput={chatInput}
                            isLoadingChat={isLoadingChat}
                            pendingRequest={pendingRequest}
                            queuedCount={queuedCount}
                            selectedPair={selectedPair}
                            selectedTimeframe={selectedTimeframe}
                            chatEndRef={chatEndRef}
                            t={t}
                            handleDeepAnalysisClick={handleDeepAnalysisClick}
                            handleGenerateFromImageClick={handleGenerateFromImageClick}
                            handleUploadDeviceClick={() => fileInputRef.current?.click()}
                            handleMacroNewsClick={handleMacroNewsClick}
                            handleSelectStarterQuestion={handleSelectStarterQuestion}
                            activeAnalysisModes={activeAnalysisModes}
                            setPreviewAttachment={setPreviewAttachment}
                            handleOptionClick={handleOptionClick}
                            handleFollowUpClick={handleFollowUpClick}
                            handleSwitchPairAndResume={handleSwitchPairAndResume}
                            handleRetryMessage={handleRetryMessage}
                            showChart={showChart}
                            inputBar={chatInputBarElement}
                        />
                    </div>

                    {/* Chat input box at bottom (only when active conversation has messages or loading) */}
                    {(chatMessages.length > 0 || isLoadingChat) && (
                        <div className={styles.bottomChatInputWrap}>
                            {chatInputBarElement}
                        </div>
                    )}
                </div>

                {/* Resizable Splitter Line Handle */}
                {showChart && (
                    <div
                        className={`${styles.resizerSplitter} ${isDragging ? styles.resizerActive : ''}`}
                        onMouseDown={handleMouseDown}
                        title={t('aiAssistant.index.dragToResize', 'Drag to resize panels')}
                    >
                        <div className={styles.resizerLine} />
                    </div>
                )}

                {/* Right Panel: TradingView Chart Pane */}
                {showChart && (
                    <div className={styles.chartSingleBody}>
                        <TradingViewChartPane
                            ref={chartPaneRef}
                            symbol={selectedPair}
                            timeframe={chartTimeframe}
                            onTimeframeChange={setChartTimeframe}
                            onSymbolChange={(newSymbol) => {
                                if (!newSymbol || isMarketOverviewOrNoPair(newSymbol)) {
                                    setSelectedPair('XAU/USD');
                                    return;
                                }
                                const cleanNew = String(newSymbol).replace(/[^A-Z0-9]/g, '').toUpperCase();
                                const match = ALL_PAIRS.find(p => p.replace(/[^A-Z0-9]/g, '').toUpperCase() === cleanNew);
                                setSelectedPair(match || newSymbol);
                            }}
                            onAttachScreenshot={(attachment) => {
                                if (!attachment) return;
                                if (typeof attachment === 'string') {
                                    setAttachmentDraft({
                                        name: `${normalizeSymbol(selectedPair)}_chart.png`,
                                        url: attachment,
                                        type: 'image/png'
                                    });
                                } else {
                                    setAttachmentDraft(attachment);
                                }
                            }}
                        />
                    </div>
                )}
            </div>

            {/* Modals */}
            <AssistantModals
                confirmDeleteOpen={confirmDeleteOpen}
                closeDeleteConfirm={closeDeleteConfirm}
                handleConfirmDelete={handleConfirmDelete}
                pendingDeleteItem={pendingDeleteItem}
                historyModalOpen={historyModalOpen}
                setHistoryModalOpen={setHistoryModalOpen}
                loadingHistory={loadingHistory}
                chatHistory={chatHistory}
                selectedChat={selectedChat}
                currentConversationId={currentConversationId}
                handleSelectChat={handleSelectChat}
                openDeleteConfirm={openDeleteConfirm}
                getQuestionText={getQuestionText}
                onNewChat={handleCreateNew}
                t={t}
            />

            <ImagePreviewModal
                attachment={previewAttachment}
                onClose={() => setPreviewAttachment(null)}
            />
        </div>
    );
};

export default AiAssistant;
