import assert from 'assert';
import {
    MAX_CHART_IMAGE_BYTES,
    validateChartFileMetadata,
    validateDataUrlChart,
    resolveAttachmentTransportFields,
    isAttachmentBlockingSend,
} from './chartAttachmentHelpers.js';
import { buildChatRequestPayload } from '../services/chatPayloadBuilder.js';

// 1. File metadata validation
assert.strictEqual(validateChartFileMetadata({ type: 'image/png', size: 1024 }).ok, true);
assert.strictEqual(validateChartFileMetadata({ type: 'image/jpeg', size: 1024 }).ok, true);
assert.strictEqual(validateChartFileMetadata({ type: 'image/jpg', size: 1024 }).mimeType, 'image/jpeg');
assert.strictEqual(validateChartFileMetadata({ type: 'image/webp', size: 1024 }).ok, true);
assert.strictEqual(validateChartFileMetadata({ type: 'image/gif', size: 1024 }).ok, false);
assert.strictEqual(validateChartFileMetadata({ type: 'image/png', size: MAX_CHART_IMAGE_BYTES + 1 }).ok, false);

// 2. Data URL validation (format, size, megapixels)
const samplePng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
assert.strictEqual(validateDataUrlChart(samplePng, 1920, 1080).ok, true);
assert.strictEqual(validateDataUrlChart(samplePng, 8000, 4000).ok, false); // 32 MP > 24 MP
assert.strictEqual(validateDataUrlChart('data:image/gif;base64,R0lGODlh', 100, 100).ok, false);

// 3. Transport field resolution
assert.strictEqual(isAttachmentBlockingSend({ status: 'preparing', previewUrl: 'blob:http://localhost/1' }), true);
assert.strictEqual(isAttachmentBlockingSend({ status: 'failed', error: 'Too large' }), true);
assert.strictEqual(isAttachmentBlockingSend({ status: 'ready', url: samplePng }), false);

const blobRejected = resolveAttachmentTransportFields({ status: 'ready', url: 'blob:http://localhost/123' });
assert.strictEqual(blobRejected.ready, false);
assert.strictEqual(blobRejected.imageBase64, null);
assert.strictEqual(blobRejected.imageUrl, null);

const b64Resolved = resolveAttachmentTransportFields({ status: 'ready', url: samplePng });
assert.strictEqual(b64Resolved.ready, true);
assert.strictEqual(b64Resolved.imageBase64, samplePng);
assert.strictEqual(b64Resolved.imageUrl, null);

const httpsResolved = resolveAttachmentTransportFields({ status: 'ready', url: 'https://cdn.example.com/chart.png' });
assert.strictEqual(httpsResolved.ready, true);
assert.strictEqual(httpsResolved.imageBase64, null);
assert.strictEqual(httpsResolved.imageUrl, 'https://cdn.example.com/chart.png');

// 4. Payload builder across Normal Chat, Think Mode, and Deep Research (including chart-only empty message)
const normalChartPayload = buildChatRequestPayload({
    message: '',
    pair: 'XAUUSD',
    chatMode: 'normal_chat',
    thinkMode: false,
    timeframe: '15m',
    timeframeTouched: true,
    analysisPeriod: 'short_term',
    responseFormat: 'deep_analysis',
    isDeepAnalysis: true,
    imageBase64: samplePng,
});
assert.strictEqual(normalChartPayload.message, '');
assert.strictEqual(normalChartPayload.chat_mode, 'normal_chat');
assert.strictEqual(normalChartPayload.think_mode, false);
assert.strictEqual(normalChartPayload.has_image_attachment, true);
assert.strictEqual(normalChartPayload.image_base64, samplePng);
assert.strictEqual(normalChartPayload.image_url, undefined);
assert.strictEqual(normalChartPayload.timeframe, undefined);
assert.strictEqual(normalChartPayload.ui_timeframe_explicit, false);
assert.strictEqual(normalChartPayload.analysis_period, undefined);
assert.strictEqual(normalChartPayload.response_format, undefined);
assert.strictEqual(normalChartPayload.is_deep_analysis, undefined);

const thinkChartPayload = buildChatRequestPayload({
    message: 'Should I buy or sell?',
    pair: 'XAUUSD',
    chatMode: 'normal_chat',
    thinkMode: true,
    imageBase64: samplePng,
});
assert.strictEqual(thinkChartPayload.chat_mode, 'normal_chat');
assert.strictEqual(thinkChartPayload.think_mode, true);
assert.strictEqual(thinkChartPayload.has_image_attachment, true);
assert.strictEqual(thinkChartPayload.image_base64, samplePng);

const drChartPayload = buildChatRequestPayload({
    message: 'Should I buy or sell?',
    pair: 'XAUUSD',
    chatMode: 'deep_research',
    stream: true,
    background: false,
    imageBase64: samplePng,
});
assert.strictEqual(drChartPayload.chat_mode, 'deep_research');
assert.strictEqual(drChartPayload.think_mode, true);
assert.strictEqual(drChartPayload.stream, true);
assert.strictEqual(drChartPayload.background, false);
assert.strictEqual(drChartPayload.has_image_attachment, true);
assert.strictEqual(drChartPayload.image_base64, samplePng);
assert.strictEqual(drChartPayload.timeframe, undefined);

const textOnlyPayload = buildChatRequestPayload({
    message: 'Analyze XAUUSD',
    pair: 'XAUUSD',
    chatMode: 'normal_chat',
    thinkMode: false,
});
assert.strictEqual(textOnlyPayload.has_image_attachment, undefined);

console.log('All chartAttachmentHelpers & chart payload tests passed!');

