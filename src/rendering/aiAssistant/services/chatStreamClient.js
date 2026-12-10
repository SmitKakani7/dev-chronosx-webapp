import { BASE_URL, getAuthHeaders, tryRefreshToken, clearAuthAndRedirect } from '@/lib/apiClient';
import { notifyCreditsUpdated, openCreditsModal } from '@/lib/credits';

/**
 * Stream or execute POST /api/v1/chat with multi-stage progress support.
 *
 * @param {Object} payload - Serialized request payload
 * @param {Object} callbacks - Handler callbacks
 * @param {Function} callbacks.onStatus - (status: { stage: string, detail: string }) => void
 * @param {Function} callbacks.onDelta - (deltaText: string, fullBuffer: string) => void
 * @param {Function} callbacks.onDone - (donePayload: Object) => void
 * @param {Function} callbacks.onError - (err: Error) => void
 * @param {AbortSignal} [signal] - Optional abort signal
 * @returns {Promise<Object>} Resolves with the final done payload
 */
export async function streamChatRequest(payload, callbacks = {}, signal = null) {
    const {
        onStatus = () => {},
        onThinking = () => {},
        onDelta = () => {},
        onDone = () => {},
        onError = () => {},
        onTechnicalUi = () => {},
    } = callbacks;

    // Build headers
    const authHeaders = getAuthHeaders();
    const headers = {
        'Content-Type': 'application/json',
        accept: 'text/event-stream, application/json',
        'ngrok-skip-browser-warning': 'true',
        ...authHeaders,
    };

    // Client abort timeout >= 120s
    const timeoutController = new AbortController();
    const timeoutId = setTimeout(() => {
        timeoutController.abort(new Error('Request timed out after 120 seconds.'));
    }, 120000);

    // Merge external abort signal if provided
    let combinedSignal = timeoutController.signal;
    if (signal) {
        if (typeof AbortSignal.any === 'function') {
            combinedSignal = AbortSignal.any([signal, timeoutController.signal]);
        } else {
            signal.addEventListener('abort', () => timeoutController.abort(signal.reason), { once: true });
        }
    }

    try {
        let res = await fetch(`${BASE_URL}/chat`, {
            method: 'POST',
            headers,
            body: JSON.stringify(payload),
            signal: combinedSignal,
        });

        // Handle 401 Session Refresh
        if (res.status === 401) {
            const freshToken = await tryRefreshToken();
            if (freshToken) {
                headers.Authorization = `Bearer ${freshToken}`;
                res = await fetch(`${BASE_URL}/chat`, {
                    method: 'POST',
                    headers,
                    body: JSON.stringify(payload),
                    signal: combinedSignal,
                });
            } else {
                clearAuthAndRedirect();
                const err = new Error('Session expired. Please log in again.');
                err.status = 401;
                throw err;
            }
        }

        // Handle Errors (402, 413, 415, 422, 500, etc.)
        if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            let errorMsg = 'Failed to generate response.';

            if (typeof errData?.detail === 'string') {
                errorMsg = errData.detail;
            } else if (Array.isArray(errData?.detail)) {
                errorMsg = errData.detail.map((d) => d.msg || d.message).join(', ');
            } else if (errData?.detail?.message) {
                errorMsg = errData.detail.message;
            } else if (errData?.message) {
                errorMsg = errData.message;
            } else if (res.status === 413) {
                errorMsg = 'Uploaded chart image exceeds the maximum request size (HTTP 413). Please use a smaller image under 5 MB.';
            } else if (res.status === 415) {
                errorMsg = 'Unsupported image format (HTTP 415). Please upload a static PNG, JPEG, or WebP screenshot.';
            }

            if (res.status === 402 || errData?.detail?.error_code === 'INSUFFICIENT_CREDITS') {
                notifyCreditsUpdated(0);
                setTimeout(() => openCreditsModal(), 400);
            }

            const errorObj = new Error(errorMsg);
            errorObj.status = res.status;
            errorObj.data = errData;
            errorObj.error_code = errData?.detail?.code || errData?.detail?.error_code || errData?.error_code || errData?.code || null;
            onError(errorObj);
            throw errorObj;
        }

        const contentType = res.headers.get('content-type') || '';

        // Fallback for non-streaming response (e.g. image upload returns standard JSON)
        if (!contentType.includes('text/event-stream')) {
            const json = await res.json();
            if (json?.status !== 'error' && json.available_credits !== undefined && json.available_credits !== null) {
                notifyCreditsUpdated(json.available_credits);
            }
            onDone(json);
            return json;
        }

        // Parse SSE stream
        const reader = res.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';
        let fullTextBuffer = '';
        let thinkingBuffer = '';
        let currentEvent = 'message';
        let finalDonePayload = null;

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const blocks = buffer.split('\n\n');
            buffer = blocks.pop() || '';

            for (const block of blocks) {
                const lines = block.split('\n');
                let eventName = currentEvent;
                let dataStr = '';

                for (const line of lines) {
                    if (line.startsWith('event:')) {
                        eventName = line.slice(6).trim();
                    } else if (line.startsWith('data:')) {
                        dataStr += (dataStr ? '\n' : '') + line.slice(5).trim();
                    }
                }

                if (!dataStr) continue;

                let parsedData = null;
                try {
                    parsedData = JSON.parse(dataStr);
                } catch {
                    parsedData = dataStr;
                }

                if (eventName === 'status') {
                    onStatus(parsedData);
                    if (parsedData?.technical_ui) {
                        onTechnicalUi(parsedData.technical_ui);
                    }
                } else if (eventName === 'technical_ui' || eventName === 'technicalUi' || eventName === 'signals' || eventName === 'signal') {
                    onTechnicalUi(parsedData?.technical_ui || parsedData);
                } else if (eventName === 'thinking') {
                    const thinkingChunk = parsedData?.text || parsedData?.message || '';
                    if (thinkingChunk) {
                        if (parsedData?.is_stage_update) {
                            thinkingBuffer += (thinkingBuffer && !thinkingBuffer.endsWith('\n') ? '\n' : '') + thinkingChunk + '\n';
                        } else {
                            thinkingBuffer += thinkingChunk;
                        }
                    }
                    onThinking(thinkingChunk, thinkingBuffer, parsedData);
                } else if (eventName === 'delta') {
                    const deltaText = parsedData?.text || '';
                    fullTextBuffer += deltaText;
                    onDelta(deltaText, fullTextBuffer);
                } else if (eventName === 'done') {
                    finalDonePayload = parsedData;
                    if (parsedData?.status !== 'error') {
                        if (parsedData?.available_credits !== undefined && parsedData?.available_credits !== null) {
                            notifyCreditsUpdated(parsedData.available_credits);
                        } else if (parsedData?.response?.available_credits !== undefined) {
                            notifyCreditsUpdated(parsedData.response.available_credits);
                        }
                    }
                    onDone(parsedData);
                } else if (eventName === 'error') {
                    const errorMsg = parsedData?.message || parsedData?.error || parsedData?.text || 'An error occurred during streaming.';
                    const err = new Error(errorMsg);
                    err.credits_used = 0;
                    err.retryable = parsedData?.retryable ?? true;
                    err.error_code = parsedData?.error_code;
                    onError(err);
                    throw err;
                }
            }
        }

        return finalDonePayload || { status: 'success', response: { text: fullTextBuffer } };
    } catch (err) {
        if (err.name === 'AbortError') {
            const abortErr = new Error('Request was aborted or timed out.');
            onError(abortErr);
            throw abortErr;
        }
        onError(err);
        throw err;
    } finally {
        clearTimeout(timeoutId);
    }
}
