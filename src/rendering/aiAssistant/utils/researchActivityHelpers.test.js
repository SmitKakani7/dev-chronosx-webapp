import assert from 'assert';
import {
    validateHttpUrl,
    extractDomainLabel,
    resolveStageLabel,
    dedupeAndGroupSources,
    normalizeResearchProgress,
} from './researchActivityHelpers.js';

// 2. URL validation
assert.strictEqual(validateHttpUrl('https://www.bankofcanada.ca/rates/'), 'https://www.bankofcanada.ca/rates/');
assert.strictEqual(validateHttpUrl('http://example.com/a'), 'http://example.com/a');
assert.strictEqual(validateHttpUrl('javascript:alert(1)'), null);
assert.strictEqual(validateHttpUrl('data:text/html,<script>'), null);
assert.strictEqual(validateHttpUrl('not-a-url'), null);
assert.strictEqual(extractDomainLabel('https://www.bankofcanada.ca/rates/'), 'bankofcanada.ca');

// 3. Stage label resolution
assert.strictEqual(resolveStageLabel('searching_for_sources', 'Searching...'), 'Searching for sources');
assert.strictEqual(resolveStageLabel('reading_sources', 'Reading pages'), 'Reading sources');
assert.strictEqual(resolveStageLabel('verifying_evidence', 'Checking'), 'Verifying evidence');
assert.strictEqual(resolveStageLabel('writing_report', 'Drafting'), 'Preparing your answer…');
assert.strictEqual(resolveStageLabel('custom_unknown_stage', 'Analyzing central bank minutes'), 'Analyzing central bank minutes');
assert.strictEqual(resolveStageLabel(null, null), 'Starting research…');

// 4. Source deduplication & domain grouping
const grouped = dedupeAndGroupSources([
    'https://www.bankofcanada.ca/page1',
    'https://www.bankofcanada.ca/page1', // duplicate
    'https://www.bankofcanada.ca/page2', // same domain, different URL
    { url: 'https://www.federalreserve.gov/fomc', title: 'FOMC' },
    'javascript:void(0)', // unsafe protocol filtered out
]);
assert.strictEqual(grouped.totalCount, 3);
assert.strictEqual(grouped.groups.length, 2);
assert.strictEqual(grouped.groups[0].domain, 'bankofcanada.ca');
assert.strictEqual(grouped.groups[0].urls.length, 2);
assert.strictEqual(grouped.groups[1].domain, 'federalreserve.gov');

// 5. Missing / partial progress tolerance
const missing = normalizeResearchProgress(null);
assert.strictEqual(missing.hasProgress, false);
assert.strictEqual(missing.stageLabel, 'Starting research…');
assert.strictEqual(missing.activityLabel, 'Starting research…');
assert.strictEqual(missing.sourcesConsidered, null);
assert.strictEqual(missing.sourcesRead, null);

// 6. Counts without URLs & partial URL list
const partial = normalizeResearchProgress({
    sub_stage: 'reading_sources',
    activity_label: 'Reading 6 central bank publications',
    stats: { sources_considered: 12, sources_read: 6 },
    sources_read_sample: [
        'https://bankofcanada.ca/a',
        'https://federalreserve.gov/b',
        'https://statcan.gc.ca/c',
    ],
    verified_sources: ['https://bankofcanada.ca/a'],
    progress_pct: 55,
});
assert.strictEqual(partial.sourcesConsidered, 12);
assert.strictEqual(partial.sourcesRead, 6);
assert.strictEqual(partial.sourcesReadDisplayedCount, 3);
assert.strictEqual(partial.verifiedSourceCount, 1);
assert.strictEqual(partial.progressPct, 55);

// 7. research_context, active_sources, sources_found, recent_activity (without provider badges)
const rich = normalizeResearchProgress({
    sub_stage: 'streaming_answer',
    activity_label: 'Writing your answer…',
    activity_source: 'gemini',
    research_context: {
        instruments: ['USD/CAD'],
        domains: ['technical', 'fundamental'],
        timeframes: ['D1', 'H1'],
        analysis_period: 'short_term',
    },
    active_sources: ['https://www.reuters.com/markets/usdcad'],
    sources_found: ['https://www.fxstreet.com/rates'],
    recent_activity: Array.from({ length: 15 }, (_, i) => ({
        id: `step_${i}`,
        activity_label: `Step ${i}`,
        activity_source: i % 2 === 0 ? 'mt5' : 'backend',
        sources: i === 14 ? ['https://www.ecb.europa.eu/stats'] : [],
    })),
});
assert.strictEqual(rich.activitySourceLabel, undefined);
assert.deepStrictEqual(rich.researchContext.instruments, ['USD/CAD']);
assert.deepStrictEqual(rich.researchContext.timeframes, ['D1', 'H1']);
assert.strictEqual(rich.researchContext.analysisPeriod, 'short term');
assert.strictEqual(rich.activeSourceCount, 1);
assert.strictEqual(rich.sourcesFoundCount, 1);
assert.strictEqual(rich.recentActivity.length, 12);
assert.strictEqual(rich.recentActivity[0].label, 'Step 3');
assert.strictEqual(rich.recentActivity[0].sourceLabel, undefined);
assert.strictEqual(rich.recentActivity[11].sourceGroups[0].domain, 'ecb.europa.eu');

console.log('All Deep Research frontend helper & payload tests passed!');
