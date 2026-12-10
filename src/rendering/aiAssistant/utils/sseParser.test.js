import assert from 'assert';
import { createSseParser } from './sseParser.js';

const collect = () => {
    const events = [];
    const comments = [];
    const parser = createSseParser({
        onEvent: (e) => events.push(e),
        onComment: (c) => comments.push(c),
    });
    return { events, comments, parser };
};

// 1. Multiple frames in one read + keepalive comment
{
    const { events, comments, parser } = collect();
    parser.push('event: job\ndata: {"status":"running"}\n\n: keepalive\n\nevent: job\ndata: {"status":"completed"}\n\n');
    assert.strictEqual(events.length, 2);
    assert.strictEqual(events[0].event, 'job');
    assert.deepStrictEqual(JSON.parse(events[1].data), { status: 'completed' });
    assert.deepStrictEqual(comments, ['keepalive']);
}

// 2. CRLF line endings, including CRLF split across chunks
{
    const { events, parser } = collect();
    parser.push('event: job\r\ndata: {"a":1}\r');
    parser.push('\n\r');
    parser.push('\n');
    assert.strictEqual(events.length, 1);
    assert.deepStrictEqual(JSON.parse(events[0].data), { a: 1 });
}

// 3. Event split in the middle of a line, dispatched only on the blank line
{
    const { events, parser } = collect();
    parser.push('event: jo');
    parser.push('b\ndata: {"partial_text":"## Sum');
    assert.strictEqual(events.length, 0);
    parser.push('mary"}\n');
    assert.strictEqual(events.length, 0);
    parser.push('\n');
    assert.strictEqual(events.length, 1);
    assert.strictEqual(JSON.parse(events[0].data).partial_text, '## Summary');
}

// 4. Multiple data: lines are joined with \n
{
    const { events, parser } = collect();
    parser.push('data: line1\ndata: line2\n\n');
    assert.strictEqual(events[0].event, 'message');
    assert.strictEqual(events[0].data, 'line1\nline2');
}

// 5. UTF-8 multi-byte character split across network chunks (streaming TextDecoder)
{
    const { events, parser } = collect();
    const bytes = new TextEncoder().encode('event: job\ndata: {"activity_label":"Writing your answer…"}\n\n');
    const ellipsisIdx = bytes.indexOf(0xe2);
    const decoder = new TextDecoder('utf-8');
    parser.push(decoder.decode(bytes.slice(0, ellipsisIdx + 1), { stream: true }));
    parser.push(decoder.decode(bytes.slice(ellipsisIdx + 1), { stream: true }));
    assert.strictEqual(events.length, 1);
    assert.strictEqual(JSON.parse(events[0].data).activity_label, 'Writing your answer…');
}

// 6. Error event name is reported
{
    const { events, parser } = collect();
    parser.push('event: error\ndata: {"status_code":503,"error":"unavailable"}\n\n');
    assert.strictEqual(events[0].event, 'error');
}

console.log('All SSE parser tests passed!');
