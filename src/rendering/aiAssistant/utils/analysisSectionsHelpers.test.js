import assert from 'assert';
import {
    validateAnalysisSections,
    extractReferenceDefinitions,
    buildAnalysisSegments,
} from './analysisSectionsHelpers.js';

const sampleText = [
    'Intro paragraph before sections.',
    '',
    '### Price action',
    'The previous swing high still caps the recovery.',
    '',
    'Multiple tests of that level closed back inside the earlier range.',
    '',
    '### Participation',
    'Buying participation has eased into the retest.',
    '',
    'Tick volume faded on the next completed candle [1].',
    '',
    'Closing note after sections.',
    '',
    '[1]: https://example.com/source',
].join('\n');

const validSections = [
    {
        start_line: 2,
        end_line: 7,
        kind: 'heading',
        title: 'Price action',
        summary: 'The previous swing high still caps the recovery.',
    },
    {
        start_line: 7,
        end_line: 12,
        kind: 'heading',
        title: 'Participation',
        summary: 'Buying participation has eased into the retest.',
        summary_markdown: '**Buying participation** has eased into the retest.',
    },
];

// 1. Validation passes on well-formed index
const validated = validateAnalysisSections(sampleText, validSections);
assert.ok(Array.isArray(validated) && validated.length === 2);

// 2. Segments preserve before, between/sections, after, and reference definitions
const segments = buildAnalysisSegments(sampleText, validSections);
assert.ok(Array.isArray(segments));
assert.strictEqual(segments[0].type, 'markdown');
assert.ok(segments[0].content.includes('Intro paragraph before sections.'));
assert.strictEqual(segments[1].type, 'section');
assert.strictEqual(segments[1].title, 'Price action');
assert.ok(segments[1].markdown.includes('Multiple tests of that level'));
assert.strictEqual(segments[2].type, 'section');
assert.strictEqual(segments[2].title, 'Participation');
assert.strictEqual(segments[2].summaryMarkdown, '**Buying participation** has eased into the retest.');
assert.ok(segments[2].markdown.includes('[1]: https://example.com/source'));
assert.strictEqual(segments[3].type, 'markdown');
assert.ok(segments[3].content.includes('Closing note after sections.'));

// 3. Rejects overlapping, out-of-bounds, unknown kind, empty summary, or non-integer ranges
assert.strictEqual(validateAnalysisSections(sampleText, [{ start_line: 2, end_line: 99, kind: 'heading', title: 'A', summary: 'B' }]), null);
assert.strictEqual(validateAnalysisSections(sampleText, [{ start_line: 2, end_line: 5, kind: 'unknown', title: 'A', summary: 'B' }]), null);
assert.strictEqual(validateAnalysisSections(sampleText, [{ start_line: 2, end_line: 5, kind: 'label', title: 'A', summary: '' }]), null);
assert.strictEqual(validateAnalysisSections(sampleText, [
    { start_line: 2, end_line: 6, kind: 'heading', title: 'A', summary: 'S1' },
    { start_line: 5, end_line: 9, kind: 'heading', title: 'B', summary: 'S2' },
]), null);

// 4. Reference definitions ignore fenced code blocks
const refText = '```\n[fake]: https://not-a-ref.com\n```\n[real]: https://example.com';
assert.strictEqual(extractReferenceDefinitions(refText), '[real]: https://example.com');

console.log('All analysisSectionsHelpers tests passed!');

