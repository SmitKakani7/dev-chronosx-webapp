'use client';
import { useCallback, useEffect, useState } from 'react';
import { getStoredUserId } from '@/lib/authSession';
import { adminClassesApi } from '@/services/recordedClasses/adminApi';
import { hasSession } from '@/services/recordedClasses/client';

const CACHE_KEY = 'recorded_classes_admin';

function readCache(userId) {
    try {
        const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
        return cached && cached.userId === userId ? cached.isAdmin : null;
    } catch {
        return null;
    }
}

function writeCache(userId, isAdmin) {
    try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify({ userId, isAdmin }));
    } catch { /* storage blocked */ }
}

/**
 * Whether the signed-in user may manage recorded classes.
 * The server decides (200 or 403); this only controls what the UI shows, and a clear
 * answer is remembered for the browser session.
 *
 * @param {{ fresh?: boolean }} options `fresh` skips the remembered answer.
 */
export function useAdminAccess({ fresh = false } = {}) {
    const [state, setState] = useState({ status: 'loading', error: null });

    const check = useCallback(async (isActive = () => true) => {
        if (!hasSession()) {
            setState({ status: 'denied', error: null });
            return;
        }
        const userId = getStoredUserId();
        const cached = fresh ? null : readCache(userId);
        if (cached !== null) {
            setState({ status: cached ? 'allowed' : 'denied', error: null });
            return;
        }
        setState({ status: 'loading', error: null });
        try {
            await adminClassesApi.checkAccess();
            writeCache(userId, true);
            if (isActive()) setState({ status: 'allowed', error: null });
        } catch (error) {
            const isDenied = error.status === 401 || error.status === 403;
            if (error.status === 403) writeCache(userId, false);
            if (isActive()) setState({ status: isDenied ? 'denied' : 'error', error });
        }
    }, [fresh]);

    useEffect(() => {
        let active = true;
        check(() => active);
        return () => { active = false; };
    }, [check]);

    return { ...state, retry: () => check() };
}
