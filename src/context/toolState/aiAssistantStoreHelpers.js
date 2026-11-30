'use client';

import { ALL_PAIRS } from '@/rendering/aiAssistant/constants/chartConstants';

export function isMarketOverviewOrNoPair(symbol) {
    if (!symbol) return true;
    const s = String(symbol).trim().toLowerCase();
    return (
        s === 'no pair' ||
        s === 'no_pair' ||
        s === 'none' ||
        s === 'market overview' ||
        s === 'market_overview' ||
        s === 'general market' ||
        s.includes('no pair') ||
        s.includes('market overview')
    );
}

export function extractChatId(raw) {
    if (!raw) return null;
    let envelope = raw?.data || raw;
    if (Array.isArray(envelope) && envelope.length > 0) {
        envelope = envelope[envelope.length - 1];
    }

    const findId = (obj) => {
        if (!obj || typeof obj !== 'object') return null;
        return (
            obj.session_id ||
            obj.sessionId ||
            obj.conversation_id ||
            obj.chat_id ||
            obj.chatId ||
            obj.id ||
            obj._id ||
            obj.question_id ||
            obj.history_id ||
            obj.uuid ||
            null
        );
    };

    let id = findId(raw) || findId(envelope);
    if (id) return id;

    const chats = (Array.isArray(envelope?.chats) && envelope.chats) || (Array.isArray(raw?.chats) && raw.chats) || null;
    if (chats && chats.length > 0) {
        id = findId(chats[chats.length - 1]) || findId(chats[0]);
        if (id) return id;
    }

    return null;
}

export const isLastMessageClarification = (messages) => {
    if (!Array.isArray(messages) || messages.length === 0) return false;
    for (let i = messages.length - 1; i >= 0; i--) {
        const m = messages[i];
        if (m.role === 'assistant') {
            const qType = m.query_type || '';
            if (['pair_mismatch_clarification', 'pair_clarification'].includes(qType)) {
                return true;
            }
            const content = (m.content || '').toLowerCase();
            if (
                content.includes('which pair') ||
                content.includes('kaunsa pair') ||
                content.includes('kayo pair') ||
                content.includes('kis pair') ||
                content.includes('would you like to analyze')
            ) {
                return true;
            }
            return false;
        }
    }
    return false;
};

export const detectExplicitTargetPair = (text, allPairs = ALL_PAIRS, isReplyingToClarification = false) => {
    if (!text || typeof text !== 'string') return null;
    const cleanText = text.trim();
    if (!cleanText) return null;

    // 1. Explicit CTA clarification buttons: e.g. "Analyze GBPUSD (Requested)", "Analyze XAUUSD (Active)"
    const ctaMatch = cleanText.match(/([A-Za-z0-9/]+)\s*\((?:Requested|Active|Selected)\)/i);
    if (ctaMatch) {
        const candidate = ctaMatch[1].replace(/[^A-Za-z0-9]/g, '').toUpperCase();
        const matched = allPairs.find(p => p.replace(/[^A-Za-z0-9]/g, '').toUpperCase() === candidate);
        if (matched && !isMarketOverviewOrNoPair(matched)) return matched;
    }

    // 2. Only if the user is replying to a previous clarification question or starts with No Pair:
    if (isReplyingToClarification) {
        const analyzeMatch = cleanText.match(/^Analyze\s+(?:[A-Za-z]+\s+)?\(?([A-Za-z0-9/]+)\)?/i);
        if (analyzeMatch) {
            const candidate = analyzeMatch[1].replace(/[^A-Za-z0-9]/g, '').toUpperCase();
            const matched = allPairs.find(p => p.replace(/[^A-Za-z0-9]/g, '').toUpperCase() === candidate);
            if (matched && !isMarketOverviewOrNoPair(matched)) return matched;
        }

        const standaloneCandidate = cleanText.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
        if (['XAUUSD', 'EURUSD', 'GBPUSD', 'GBPJPY', 'EURJPY', 'USDCAD'].includes(standaloneCandidate)) {
            const matched = allPairs.find(p => p.replace(/[^A-Za-z0-9]/g, '').toUpperCase() === standaloneCandidate);
            if (matched && !isMarketOverviewOrNoPair(matched)) return matched;
        }
    }

    return null;
};
