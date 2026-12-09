'use client';

import React, { useState, useMemo } from 'react';

import Modal from '@/rendering/tradeSnap/Modal';
import { getHistoryItemTime, formatHistoryTimestamp } from '@/utils/chatParser';
import {
    TrashBinIcon,
    ClockHistoryIcon,
    CloseDrawerIcon,
    PlusMiniIcon,
    SearchMiniIcon
} from '@/rendering/strategyStudio/components/ChatHistoryDrawer';
import styles from '../aiAssistant.module.scss';

export default function AssistantModals({
    confirmDeleteOpen,
    closeDeleteConfirm,
    handleConfirmDelete,
    pendingDeleteItem,
    historyModalOpen,
    setHistoryModalOpen,
    loadingHistory,
    chatHistory = [],
    selectedChat,
    currentConversationId,
    handleSelectChat,
    openDeleteConfirm,
    getQuestionText,
    onNewChat,
    t
}) {
    const [searchQuery, setSearchQuery] = useState('');

    const filteredHistory = useMemo(() => {
        if (!Array.isArray(chatHistory)) return [];
        if (!searchQuery.trim()) return chatHistory;
        const q = searchQuery.toLowerCase().trim();
        return chatHistory.filter((item) => {
            const txt = (getQuestionText?.(item) || item?.title || item?.name || '').toLowerCase();
            return txt.includes(q);
        });
    }, [chatHistory, searchQuery, getQuestionText]);

    return (
        <>
            {/* Slide-in History Drawer from Side (AI Bot Builder style) */}
            {historyModalOpen && (
                <div
                    className={styles.historyDrawerOverlay}
                    onClick={() => setHistoryModalOpen(false)}
                    data-lenis-prevent="true"
                    onWheel={(e) => e.stopPropagation()}
                >
                    <div
                        className={styles.historyDrawerContent}
                        onClick={(e) => e.stopPropagation()}
                        data-lenis-prevent="true"
                        onWheel={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className={styles.historyDrawerHeader}>
                            <div className={styles.historyHeaderTitleWrap}>
                                <ClockHistoryIcon size={18} color="#18C98B" />
                                <span className={styles.historyDrawerTitle}>
                                    {t('aiAssistant.history', 'Chat History')}
                                </span>
                                {chatHistory.length > 0 && (
                                    <span className={styles.historyCountBadge}>
                                        {chatHistory.length}
                                    </span>
                                )}
                            </div>
                            <div className={styles.historyHeaderActions}>
                                {onNewChat && (
                                    <button
                                        type="button"
                                        className={styles.historyNewChatBtn}
                                        onClick={() => {
                                            onNewChat();
                                            setHistoryModalOpen(false);
                                        }}
                                        title={t('aiAssistant.createNewChat', 'Start New Chat')}
                                    >
                                        <PlusMiniIcon size={13} />
                                        <span>{t('aiAssistant.newChat', 'New Chat')}</span>
                                    </button>
                                )}
                                <button
                                    type="button"
                                    className={styles.historyCloseBtn}
                                    onClick={() => setHistoryModalOpen(false)}
                                    title={t('aiAssistant.assistantModals.close', 'Close')}
                                >
                                    <CloseDrawerIcon size={18} />
                                </button>
                            </div>
                        </div>

                        {/* Search Bar */}
                        {chatHistory.length > 3 && (
                            <div className={styles.historySearchWrapper}>
                                <SearchMiniIcon size={14} color="#64748B" />
                                <input
                                    type="text"
                                    className={styles.historySearchInput}
                                    placeholder={t('aiAssistant.searchHistory', 'Search chats...')}
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        className={styles.clearSearchBtn}
                                        onClick={() => setSearchQuery('')}
                                    >
                                        ×
                                    </button>
                                )}
                            </div>
                        )}

                        {/* Drawer Body */}
                        <div
                            className={styles.historyDrawerBody}
                            data-lenis-prevent="true"
                            onWheel={(e) => e.stopPropagation()}
                        >
                            {loadingHistory ? (
                                <div className={styles.historyLoadingState}>
                                    <div className={styles.historySkeletonItem} />
                                    <div className={styles.historySkeletonItem} />
                                    <div className={styles.historySkeletonItem} />
                                </div>
                            ) : filteredHistory.length === 0 ? (
                                <div className={styles.historyEmptyState}>
                                    <div className={styles.historyEmptyIconWrap}>
                                        <ClockHistoryIcon size={28} color="#64748B" />
                                    </div>
                                    <div className={styles.historyEmptyTitle}>
                                        {searchQuery
                                            ? t('aiAssistant.noSearchResults', 'No chats matched your search')
                                            : t('aiAssistant.noHistoryFound', 'No past questions found')}
                                    </div>
                                    <p className={styles.historyEmptySubtitle}>
                                        {t('aiAssistant.noHistoryDesc', 'Your market analysis and chart conversations will appear here.')}
                                    </p>
                                    {onNewChat && (
                                        <button
                                            type="button"
                                            className={styles.historyEmptyStartBtn}
                                            onClick={() => {
                                                onNewChat();
                                                setHistoryModalOpen(false);
                                            }}
                                        >
                                            <PlusMiniIcon size={14} />
                                            <span>{t('aiAssistant.startChat', 'Start a New Chat')}</span>
                                        </button>
                                    )}
                                </div>
                            ) : (
                                <div className={styles.historySessionList}>
                                    {filteredHistory.map((item, index) => {
                                        const sessionId = item?.session_id || item?.sessionId || item?.conversation_id || item?.id || item?.history_id || item?._id;
                                        const isSelected = selectedChat === item || (currentConversationId && sessionId && String(currentConversationId) === String(sessionId));
                                        const rawTime = getHistoryItemTime(item);
                                        const formattedTime = formatHistoryTimestamp(rawTime);
                                        const questionText = getQuestionText(item);

                                        return (
                                            <div
                                                key={sessionId || index}
                                                className={`${styles.historySessionCard} ${isSelected ? styles.historyCardActive : ''}`}
                                                onClick={() => {
                                                    handleSelectChat(item);
                                                    setHistoryModalOpen(false);
                                                }}
                                                data-session-id={sessionId || undefined}
                                            >
                                                <div className={styles.historyCardMain}>
                                                    <div className={styles.historyCardTitleRow}>
                                                        <span className={styles.historyCardTitle} title={questionText}>
                                                            {questionText}
                                                        </span>
                                                    </div>
                                                    {formattedTime && (
                                                        <div className={styles.historyCardTime}>{formattedTime}</div>
                                                    )}
                                                </div>
                                                <button
                                                    type="button"
                                                    className={styles.historyDeleteBtn}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        openDeleteConfirm(e, 'chat', index, item);
                                                    }}
                                                    title={t('aiAssistant.delete', 'Delete')}
                                                >
                                                    <TrashBinIcon size={14} />
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            <Modal
                open={confirmDeleteOpen}
                onClose={closeDeleteConfirm}
                title={t('aiAssistant.deleteConfirmTitle', 'Delete history item?')}
                description={t('aiAssistant.deleteConfirmDesc', 'This action cannot be undone.')}
                zIndex={13000}
                size="small"
                noDividers={true}
                footer={
                    <>
                        <button type="button" className={styles.modalCancelBtn} onClick={closeDeleteConfirm}>
                            {t('aiAssistant.cancel', 'Cancel')}
                        </button>
                        <button type="button" className={styles.modalDeleteBtn} onClick={handleConfirmDelete}>
                            {t('aiAssistant.delete', 'Delete')}
                        </button>
                    </>
                }
            >
                <p className={styles.modalText}>
                    {t('aiAssistant.deleteConfirmBody', 'Are you sure you want to delete this history item?')}
                </p>
            </Modal>
        </>
    );
}
