/**
 * Spec-compliant incremental Server-Sent Events parser.
 *
 * - Buffers partial lines across network chunks (one chunk may hold several events or part of one).
 * - Handles LF, CRLF and lone CR line endings, including a CRLF split across two chunks.
 * - Joins multiple `data:` lines with "\n" and dispatches only on the blank line that ends a frame.
 * - Reports comment lines (": keepalive") through onComment so callers can count connection activity.
 *
 * Feed it already-decoded text (use a streaming TextDecoder so UTF-8 split across chunks stays intact).
 *
 * @param {Object} handlers
 * @param {(evt: { event: string, data: string, id: string|null }) => void} handlers.onEvent
 * @param {(comment: string) => void} [handlers.onComment]
 */
export function createSseParser({ onEvent, onComment } = {}) {
    let buffer = '';
    let pendingCr = false;
    let eventName = '';
    let dataLines = [];
    let lastEventId = null;

    const dispatch = () => {
        if (dataLines.length === 0) {
            eventName = '';
            return;
        }
        const evt = { event: eventName || 'message', data: dataLines.join('\n'), id: lastEventId };
        eventName = '';
        dataLines = [];
        if (typeof onEvent === 'function') onEvent(evt);
    };

    const processLine = (line) => {
        if (line === '') {
            dispatch();
            return;
        }
        if (line.startsWith(':')) {
            if (typeof onComment === 'function') onComment(line.slice(1).trim());
            return;
        }
        const colonIdx = line.indexOf(':');
        const field = colonIdx === -1 ? line : line.slice(0, colonIdx);
        let value = colonIdx === -1 ? '' : line.slice(colonIdx + 1);
        if (value.startsWith(' ')) value = value.slice(1);

        if (field === 'event') eventName = value;
        else if (field === 'data') dataLines.push(value);
        else if (field === 'id') lastEventId = value;
        // `retry` and unknown fields are ignored
    };

    const push = (text) => {
        if (!text) return;
        let chunk = text;
        // A CR at the end of the previous chunk may be the first half of CRLF
        if (pendingCr) {
            pendingCr = false;
            if (chunk.startsWith('\n')) chunk = chunk.slice(1);
        }
        buffer += chunk;

        let start = 0;
        for (let i = 0; i < buffer.length; i += 1) {
            const ch = buffer[i];
            if (ch !== '\n' && ch !== '\r') continue;
            processLine(buffer.slice(start, i));
            if (ch === '\r') {
                if (i + 1 < buffer.length) {
                    if (buffer[i + 1] === '\n') i += 1;
                } else {
                    pendingCr = true;
                }
            }
            start = i + 1;
        }
        buffer = buffer.slice(start);
    };

    /** Discard any incomplete frame (a frame is only valid once its terminating blank line arrives). */
    const reset = () => {
        buffer = '';
        pendingCr = false;
        eventName = '';
        dataLines = [];
    };

    return { push, reset };
}

/**
 * Read a fetch Response body as SSE using a streaming UTF-8 decoder.
 * Resolves when the body ends; rejects on read errors (including abort).
 *
 * @param {Response} res
 * @param {{ onEvent: Function, onComment?: Function, onBytes?: Function }} handlers
 */
export async function readSseResponse(res, { onEvent, onComment, onBytes } = {}) {
    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    const parser = createSseParser({ onEvent, onComment });
    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (typeof onBytes === 'function') onBytes(value?.byteLength || 0);
            parser.push(decoder.decode(value, { stream: true }));
        }
        parser.push(decoder.decode());
    } finally {
        try {
            reader.releaseLock();
        } catch {
            /* reader already released */
        }
    }
}
