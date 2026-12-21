import { fxApi, tradeSnapApi } from '@/lib/api';

export const historyDeletes = {
    deleteQuestionHistoryItem: ({ userId, id }) =>
        fxApi.deleteQuestionHistoryItem(userId, id),

    deleteBlogHistoryItem: ({ userId, id }) =>
        fxApi.deleteBlogHistoryItem(userId, id),

    deleteAnalysisHistoryItem: ({ userId, id }) =>
        tradeSnapApi.deleteAnalysisHistoryItem(userId, id),

    deleteAiAssistantItem: ({ userId, conversationId }) => {
        if (!conversationId) return Promise.resolve();
        return fxApi.deleteQuestionHistoryItem(userId, conversationId);
    },
};
