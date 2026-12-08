/**
 * Helpers for validating and segmenting backend-indexed `analysis_sections`
 * against the exact finalized Markdown `text`.
 */

const VALID_KINDS = new Set(['heading', 'label']);

/**
 * Extract document-level Markdown reference link definitions (e.g. `[ref]: https://...`)
 * so sliced section Markdown can still resolve reference links.
 * @param {string} text
 * @returns {string}
 */
export function extractReferenceDefinitions(text) {
    if (typeof text !== 'string' || !text) return '';
    const lines = text.split('\n');
    const defs = [];
    let inFence = false;

    for (const line of lines) {
        if (/^\s*(?:```|~~~)/.test(line)) {
            inFence = !inFence;
            continue;
        }
        if (!inFence && /^\s{0,3}\[[^\]]+\]:\s+\S+/.test(line)) {
            defs.push(line);
        }
    }

    return defs.join('\n');
}

/**
 * Validate the entire `analysis_sections` index against `text`.
 * Returns normalized sections if all entries are valid, increasing, and non-overlapping;
 * otherwise returns null so the caller falls back to full Markdown rendering.
 *
 * @param {string} text
 * @param {Array<Object>} sections
 * @returns {Array<Object>|null}
 */
export function validateAnalysisSections(text, sections) {
    if (typeof text !== 'string' || !text.length) return null;
    if (!Array.isArray(sections) || sections.length === 0) return null;

    const lines = text.split('\n');
    const totalLines = lines.length;
    let prevEndLine = 0;
    const validated = [];

    for (const sec of sections) {
        if (!sec || typeof sec !== 'object') return null;

        const kind = typeof sec.kind === 'string' ? sec.kind.trim().toLowerCase() : '';
        if (!VALID_KINDS.has(kind)) return null;

        const title = typeof sec.title === 'string' ? sec.title.trim() : '';
        const summary = typeof sec.summary === 'string' ? sec.summary.trim() : '';
        const summaryMarkdown = typeof sec.summary_markdown === 'string' && sec.summary_markdown.trim()
            ? sec.summary_markdown.trim()
            : summary;
        if (!title || !summaryMarkdown) return null;

        const startLine = sec.start_line;
        const endLine = sec.end_line;
        if (!Number.isInteger(startLine) || !Number.isInteger(endLine)) return null;
        if (startLine < prevEndLine || startLine < 0 || startLine >= endLine || endLine > totalLines) {
            return null;
        }

        const sliceText = lines.slice(startLine, endLine).join('\n');
        if (!sliceText.trim()) return null;

        validated.push({
            start_line: startLine,
            end_line: endLine,
            kind,
            title,
            summary: summary || summaryMarkdown,
            summary_markdown: summaryMarkdown,
            rawSlice: sliceText,
        });
        prevEndLine = endLine;
    }

    return validated;
}

/**
 * Split `text` into ordered uncovered Markdown segments and collapsible section segments.
 * Returns null if `sections` fails validation.
 *
 * @param {string} text
 * @param {Array<Object>} sections
 * @returns {Array<Object>|null}
 */
export function buildAnalysisSegments(text, sections) {
    const validated = validateAnalysisSections(text, sections);
    if (!validated) return null;

    const lines = text.split('\n');
    const refDefs = extractReferenceDefinitions(text);
    const segments = [];
    let cursor = 0;

    for (const sec of validated) {
        if (sec.start_line > cursor) {
            const before = lines.slice(cursor, sec.start_line).join('\n');
            if (before.trim()) {
                segments.push({
                    type: 'markdown',
                    key: `md_${cursor}_${sec.start_line}`,
                    content: refDefs ? `${before}\n\n${refDefs}` : before,
                });
            }
        }

        const sectionContent = refDefs && !sec.rawSlice.includes(refDefs)
            ? `${sec.rawSlice}\n\n${refDefs}`
            : sec.rawSlice;

        segments.push({
            type: 'section',
            key: `sec_${sec.start_line}`,
            startLine: sec.start_line,
            endLine: sec.end_line,
            kind: sec.kind,
            title: sec.title,
            summary: sec.summary,
            summaryMarkdown: sec.summary_markdown,
            markdown: sectionContent,
        });

        cursor = sec.end_line;
    }

    if (cursor < lines.length) {
        const after = lines.slice(cursor).join('\n');
        if (after.trim()) {
            segments.push({
                type: 'markdown',
                key: `md_${cursor}_${lines.length}`,
                content: refDefs ? `${after}\n\n${refDefs}` : after,
            });
        }
    }

    return segments;
}

