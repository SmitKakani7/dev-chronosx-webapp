import assert from 'assert';
import {
    isTerminalCompleted,
    isTerminalFailed,
    snapshotMatchesJob,
    getBackoffDelay,
    getReconnectDelay,
    buildRunningJobPatch,
} from './deepResearchJobState.js';

const JOB = '42da33db-093a-4b9a-9a54-4af8c192583c';

// Terminal detection uses only the job-level status
assert.ok(isTerminalCompleted('completed'));
assert.ok(isTerminalFailed('failed'));
assert.ok(!isTerminalCompleted('running'));
assert.ok(!isTerminalFailed('running'));

// job_id matching
assert.ok(snapshotMatchesJob({ status: 'running' }, JOB));
assert.ok(snapshotMatchesJob({ job_id: JOB }, JOB));
assert.ok(!snapshotMatchesJob({ job_id: 'other' }, JOB));

// Retry-After wins, otherwise backoff schedule
assert.strictEqual(getBackoffDelay(1, 5000), 5000);
assert.strictEqual(getBackoffDelay(1), 3000);
assert.strictEqual(getBackoffDelay(2), 6000);
assert.strictEqual(getBackoffDelay(99), 30000);
assert.strictEqual(getReconnectDelay(0), 1000);
assert.strictEqual(getReconnectDelay(99), 8000);

// Repeated cumulative previews replace the same draft (no duplicated text)
let msg = { id: 'asst_1', role: 'assistant', researchActivity: { status: 'running' } };
msg = buildRunningJobPatch(msg, { job_id: JOB, status: 'running', partial_text: '## Summary\n\nThe H1 trend is' }, JOB);
msg = buildRunningJobPatch(msg, { job_id: JOB, status: 'running', partial_text: '## Summary\n\nThe H1 trend is mixed' }, JOB);
assert.strictEqual(msg.partial_text, '## Summary\n\nThe H1 trend is mixed');

// Progress-only snapshot keeps the previous preview and replaces progress
msg = buildRunningJobPatch(msg, { job_id: JOB, status: 'running', progress: { stage: 'synthesizing', progress_pct: 80 } }, JOB);
assert.strictEqual(msg.partial_text, '## Summary\n\nThe H1 trend is mixed');
assert.strictEqual(msg.researchActivity.progress.stage, 'synthesizing');

// Snapshot without progress keeps the previous progress
msg = buildRunningJobPatch(msg, { job_id: JOB, status: 'running', thinking_text: 'Checked MT5 data' }, JOB);
assert.strictEqual(msg.researchActivity.progress.progress_pct, 80);
assert.strictEqual(msg.researchActivity.thinkingText, 'Checked MT5 data');
assert.strictEqual(msg.job_id, JOB);

console.log('All Deep Research job state tests passed!');
