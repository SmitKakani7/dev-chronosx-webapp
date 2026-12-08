/**
 * Pure helpers for normalizing and safely rendering Deep Research activity progress.
 */

const STAGE_LABEL_MAP = {
    planning: 'Understanding your request…',
    plan_ready: 'Research plan ready',
    mt5_fetching: 'Fetching MT5 market data…',
    research_started: 'Starting web research…',
    source_discovery: 'Discovering sources…',
    searching: 'Searching for sources',
    searching_sources: 'Searching for sources',
    searching_for_sources: 'Searching for sources',
    search: 'Searching for sources',
    reading: 'Reading sources',
    reading_sources: 'Reading sources',
    read_sources: 'Reading sources',
    verifying: 'Verifying evidence',
    verifying_basis: 'Verifying evidence',
    verifying_evidence: 'Verifying evidence',
    verify_evidence: 'Verifying evidence',
    verification: 'Verifying evidence',
    fallback_search: 'Searching fallback sources…',
    writing: 'Preparing your answer…',
    writing_report: 'Preparing your answer…',
    writing_the_report: 'Preparing your answer…',
    synthesizing: 'Preparing your answer…',
    synthesis: 'Preparing your answer…',
    streaming_answer: 'Writing your answer…',
    finalizing_answer: 'Finalizing your answer…',
    completed: 'Answer ready',
};

const ACTIVITY_SOURCE_MAP = {
    gemini: 'Gemini',
    mt5: 'MT5',
    parallel: 'Parallel AI',
};

/**
 * Validate that a URL uses http: or https: protocol.
 * @param {string} rawUrl
 * @returns {string|null} Normalized href or null if invalid/unsafe.
 */
export function validateHttpUrl(rawUrl) {
    if (typeof rawUrl !== 'string' || !rawUrl.trim()) return null;
    try {
        const parsed = new URL(rawUrl.trim());
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
            return null;
        }
        return parsed.href;
    } catch {
        return null;
    }
}

/**
 * Extract clean display domain from a validated URL.
 * @param {string} url
 * @returns {string}
 */
export function extractDomainLabel(url) {
    try {
        const parsed = new URL(url);
        return parsed.hostname.replace(/^www\./i, '');
    } catch {
        return '';
    }
}

/**
 * Map progress.activity_source to a user-facing badge label, omitting backend/unknown values.
 * @param {string|null|undefined} source
 * @returns {string|null}
 */
export function resolveActivitySourceLabel(source) {
    if (typeof source !== 'string' || !source.trim()) return null;
    const key = source.trim().toLowerCase();
    return ACTIVITY_SOURCE_MAP[key] || null;
}

/**
 * Resolve a stable human-readable stage label from sub_stage and activity_label.
 * Falls back to activity_label for unfamiliar sub_stage values, or "Starting research…".
 * @param {string|null|undefined} subStage
 * @param {string|null|undefined} activityLabel
 * @returns {string}
 */
export function resolveStageLabel(subStage, activityLabel) {
    if (typeof subStage === 'string' && subStage.trim()) {
        const key = subStage.trim().toLowerCase().replace(/[\s-]+/g, '_');
        if (STAGE_LABEL_MAP[key]) {
            return STAGE_LABEL_MAP[key];
        }
        if (typeof activityLabel === 'string' && activityLabel.trim()) {
            return activityLabel.trim();
        }
        return subStage.trim();
    }
    if (typeof activityLabel === 'string' && activityLabel.trim()) {
        return activityLabel.trim();
    }
    return 'Starting research…';
}

/**
 * Deduplicate source entries by URL, validate http(s) URLs, and group by domain.
 * @param {Array<string|Object>} entries
 * @returns {{ groups: Array<{ domain: string, primaryUrl: string, urls: Array<{ url: string, title: string|null }> }>, totalCount: number }}
 */
export function dedupeAndGroupSources(entries) {
    if (!Array.isArray(entries) || entries.length === 0) {
        return { groups: [], totalCount: 0 };
    }

    const seenUrls = new Set();
    const domainMap = new Map();

    for (const item of entries) {
        const rawUrl = typeof item === 'string' ? item : (item?.url || item?.href || item?.link || '');
        const validUrl = validateHttpUrl(rawUrl);
        if (!validUrl || seenUrls.has(validUrl)) continue;
        seenUrls.add(validUrl);

        const rawDomain = typeof item === 'object' && item?.domain
            ? String(item.domain).trim().replace(/^www\./i, '')
            : extractDomainLabel(validUrl);
        const domain = rawDomain || extractDomainLabel(validUrl);
        if (!domain) continue;

        const title = typeof item === 'object' && typeof item?.title === 'string' && item.title.trim()
            ? item.title.trim()
            : null;

        if (!domainMap.has(domain)) {
            domainMap.set(domain, {
                domain,
                primaryUrl: validUrl,
                urls: [],
            });
        }
        domainMap.get(domain).urls.push({ url: validUrl, title });
    }

    return {
        groups: Array.from(domainMap.values()),
        totalCount: seenUrls.size,
    };
}

function normalizeResearchContext(ctx) {
    if (!ctx || typeof ctx !== 'object') return null;

    const instruments = Array.isArray(ctx.instruments)
        ? ctx.instruments.filter((v) => typeof v === 'string' && v.trim()).map((v) => v.trim())
        : [];
    const domains = Array.isArray(ctx.domains)
        ? ctx.domains.filter((v) => typeof v === 'string' && v.trim()).map((v) => v.trim())
        : [];
    const timeframes = Array.isArray(ctx.timeframes)
        ? ctx.timeframes.filter((v) => typeof v === 'string' && v.trim()).map((v) => v.trim())
        : [];
    const timeframe = typeof ctx.timeframe === 'string' && ctx.timeframe.trim() ? ctx.timeframe.trim() : null;
    const analysisPeriod = typeof ctx.analysis_period === 'string' && ctx.analysis_period.trim()
        ? ctx.analysis_period.trim().replace(/_/g, ' ')
        : null;

    if (
        instruments.length === 0 &&
        domains.length === 0 &&
        timeframes.length === 0 &&
        !timeframe &&
        !analysisPeriod
    ) {
        return null;
    }

    return {
        instruments,
        domains,
        timeframe,
        timeframes,
        analysisPeriod,
    };
}

function normalizeRecentActivity(items) {
    if (!Array.isArray(items) || items.length === 0) return [];
    return items
        .slice(-12)
        .map((entry, idx) => {
            if (typeof entry === 'string') {
                const text = entry.trim();
                return text ? { id: `ra_${idx}`, label: text, sourceLabel: null } : null;
            }
            if (entry && typeof entry === 'object') {
                const text = String(entry.activity_label || entry.label || entry.message || '').trim();
                if (!text) return null;
                return {
                    id: entry.id || `ra_${idx}`,
                    label: text,
                    sourceLabel: resolveActivitySourceLabel(entry.activity_source),
                    subStage: typeof entry.sub_stage === 'string' ? entry.sub_stage : null,
                };
            }
            return null;
        })
        .filter(Boolean);
}

/**
 * Normalize backend progress object safely, tolerating missing or partial fields.
 * @param {Object|null|undefined} progress
 * @returns {Object}
 */
export function normalizeResearchProgress(progress) {
    if (!progress || typeof progress !== 'object') {
        return {
            hasProgress: false,
            subStage: null,
            activityLabel: 'Starting research…',
            stageLabel: 'Starting research…',
            activitySourceLabel: null,
            researchContext: null,
            recentActivity: [],
            activeSourceGroups: [],
            activeSourceCount: 0,
            sourcesConsidered: null,
            sourcesRead: null,
            sourcesReadGroups: [],
            sourcesReadDisplayedCount: 0,
            sourcesFoundGroups: [],
            sourcesFoundCount: 0,
            verifiedSourceGroups: [],
            verifiedSourceCount: 0,
            progressPct: null,
        };
    }

    const subStage = typeof progress.sub_stage === 'string' && progress.sub_stage.trim()
        ? progress.sub_stage.trim()
        : null;
    const rawActivityLabel = typeof progress.activity_label === 'string' && progress.activity_label.trim()
        ? progress.activity_label.trim()
        : null;
    const stageLabel = resolveStageLabel(subStage, rawActivityLabel);
    const activityLabel = rawActivityLabel || stageLabel;
    const activitySourceLabel = resolveActivitySourceLabel(progress.activity_source);
    const researchContext = normalizeResearchContext(progress.research_context);
    const recentActivity = normalizeRecentActivity(progress.recent_activity);

    const stats = progress.stats && typeof progress.stats === 'object' ? progress.stats : {};
    const rawConsidered = Number(stats.sources_considered);
    const rawRead = Number(stats.sources_read);
    const sourcesConsidered = Number.isFinite(rawConsidered) && rawConsidered > 0 ? Math.floor(rawConsidered) : null;
    const sourcesRead = Number.isFinite(rawRead) && rawRead > 0 ? Math.floor(rawRead) : null;

    const active = dedupeAndGroupSources(progress.active_sources);
    const readSample = dedupeAndGroupSources(progress.sources_read_sample);
    const found = dedupeAndGroupSources(progress.sources_found);
    const verified = dedupeAndGroupSources(progress.verified_sources);

    const rawPct = Number(progress.progress_pct);
    const progressPct = Number.isFinite(rawPct) && rawPct >= 0 && rawPct <= 100
        ? Math.round(rawPct)
        : null;

    return {
        hasProgress: true,
        subStage,
        activityLabel,
        stageLabel,
        activitySourceLabel,
        researchContext,
        recentActivity,
        activeSourceGroups: active.groups,
        activeSourceCount: active.totalCount,
        sourcesConsidered,
        sourcesRead,
        sourcesReadGroups: readSample.groups,
        sourcesReadDisplayedCount: readSample.totalCount,
        sourcesFoundGroups: found.groups,
        sourcesFoundCount: found.totalCount,
        verifiedSourceGroups: verified.groups,
        verifiedSourceCount: verified.totalCount,
        progressPct,
    };
}
