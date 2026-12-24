/**
 * AI Response Markdown Normalization Layer for Lunar Wolf
 *
 * Provides idempotent, deterministic normalization for AI-generated Markdown
 * across Deep Analysis, Quick Chat, and Markdown-based response formats.
 *
 * Key Capabilities:
 * - Fenced code block & inline code protection (preserves code content untouched)
 * - Heading normalization (preserves wording; standardizes bold & numbered pseudo-headings)
 * - Table normalization (unpacks collapsed rows, cleans delimiter rows, joins interrupted rows)
 * - Pseudo-table conversion (turns pipe-separated bullets into standard GFM tables)
 * - List indentation & bullet symbol standardization (*, • -> -)
 * - Financial notation & URL preservation (decimals, ratios, currency pairs, percentages)
 * - Component & widget marker protection ([WIDGET:...])
 * - Strictly idempotent: normalize(normalize(text)) === normalize(text)
 */

/**
 * Normalizes an AI-generated Markdown string into clean, standard GFM Markdown.
 *
 * @param {string} text - Raw Markdown content from the assistant
 * @returns {string} - Clean, standardized GFM Markdown
 */
export function normalizeAiMarkdown(text = '') {
    if (!text || typeof text !== 'string') return '';

    // ─── 1. Protect Fenced Code Blocks (```...``` or ~~~...~~~) ─────────────
    const codeBlocks = [];
    let processed = text.replace(/(^|\n)(```[^\n]*\n[\s\S]*?\n```|~~~[^\n]*\n[\s\S]*?\n~~~)/g, (match, prefix, block) => {
        const token = `@@CHRONOS_CODE_BLOCK_${codeBlocks.length}@@`;
        codeBlocks.push(block);
        return prefix + token;
    });

    // ─── 2. Protect Inline Code (`...`) ─────────────────────────────────────
    const inlineCodes = [];
    processed = processed.replace(/`([^`\n]+)`/g, (match) => {
        const token = `@@CHRONOS_INLINE_CODE_${inlineCodes.length}@@`;
        inlineCodes.push(match);
        return token;
    });

    // ─── 3. Protect Component / Widget tags ([WIDGET:...]) ──────────────────
    const widgetTags = [];
    processed = processed.replace(/\[WIDGET:[A-Z0-9_]+(?::[A-Z0-9/_-]+)?\]/gi, (match) => {
        const token = `@@CHRONOS_WIDGET_TAG_${widgetTags.length}@@`;
        widgetTags.push(match);
        return token;
    });

    // ─── 4. Normalize Full-Width Characters ─────────────────────────────────
    processed = processed.replace(/｜/g, '|');

    // ─── 5. Convert Pipe-Separated Pseudo-Tables (e.g. bullets with pipes) ──
    processed = processed.replace(/(?:^|\n)((?:[ \t]*[-*•]\s*[^|\r\n]+(?:\|[^|\r\n]+)+\n?){2,})/g, (match, block) => {
        const bLines = block.trim().split('\n');
        const rows = bLines.map((l) => {
            let rowContent = l.trim().replace(/^[ \t]*[-*•]\s*/, '').trim();
            if (!rowContent.startsWith('|')) rowContent = '| ' + rowContent;
            if (!rowContent.endsWith('|')) rowContent = rowContent + ' |';
            return rowContent;
        });

        const colCount = Math.max(1, (rows[0].match(/\|/g) || []).length - 1);
        const delimiter = '|' + Array(colCount).fill(' --- ').join('|') + '|';
        return '\n\n' + rows[0] + '\n' + delimiter + '\n' + rows.slice(1).join('\n') + '\n\n';
    });

    // Separate leading heading or bullet label directly attached to an inline table
    processed = processed.replace(/(?:^|\n)([ \t]*[-*•]?\s*(?:\*\*)?[A-Za-z0-9\s()&/._-]{2,45}:?(?:\*\*)?)\s*(\|(?:\s*[^|\r\n]+\s*\|){2,})/g, (match, prefix, tablePart) => {
        let cleanPrefix = prefix.trim();
        if (cleanPrefix.startsWith('•') || cleanPrefix.startsWith('*') || cleanPrefix.startsWith('-')) {
            cleanPrefix = '- ' + cleanPrefix.replace(/^[-*•]\s*/, '');
        }
        if (cleanPrefix && !cleanPrefix.endsWith(':') && !cleanPrefix.includes('.') && cleanPrefix.length < 35) {
            cleanPrefix += ':';
        }
        return '\n\n' + cleanPrefix + '\n\n' + tablePart;
    });

    // Unpack collapsed table rows on a single line: '| |' -> '|\n| '
    processed = processed.replace(/\|\s*\|\s*(?=[^|\r\n]+\|)/g, '|\n| ');

    // ─── Table Helper Utilities ─────────────────────────────────────────────
    const isDelimiter = (t) => /^\|?[\s\-–—:]+(\|[\s\-–—:]+)+\|?$/.test(t);
    const isTableRow = (t) => {
        if (!t) return false;
        if (isDelimiter(t)) return true;
        if (t.startsWith('|') && t.endsWith('|') && (t.match(/\|/g) || []).length >= 3) return true;
        if ((t.match(/\|/g) || []).length >= 2 && !t.includes('\n')) return true;
        return false;
    };

    const standardizeRow = (t) => {
        if (isDelimiter(t)) {
            const cells = t.trim().split('|');
            const norm = cells.map((cell) => {
                const c = cell.trim();
                if (!c) return '';
                const l = c.startsWith(':');
                const r = c.endsWith(':');
                if (l && r) return ' :---: ';
                if (l) return ' :--- ';
                if (r) return ' ---: ';
                return ' --- ';
            });
            let res = norm.join('|').trim();
            if (!res.startsWith('|')) res = '|' + res;
            if (!res.endsWith('|')) res = res + '|';
            return res;
        }
        let res = t.trim();
        if (!res.startsWith('|')) res = '| ' + res;
        if (!res.endsWith('|')) res = res + ' |';
        return res;
    };

    // ─── Heading Helper Utilities ───────────────────────────────────────────
    const detectHeading = (trimmed) => {
        if (/^#{1,6}\s+/.test(trimmed)) return null;

        // Bold pseudo heading: **1. Market Trend:** or **Market Trend:** or **1. Market Trend**
        const boldMatch = trimmed.match(/^\*\*([A-Za-z0-9\s()&/._-]{3,80}:?)\*\*$/);
        if (boldMatch) {
            const title = boldMatch[1].trim();
            if (title.length >= 3) return title;
        }

        // Numbered section heading: 1. Market Trend: or 1. Market Trend
        const numMatch = trimmed.match(/^(\d+\.)\s+(?:\*\*)?([A-Za-z0-9\s()&/._-]{3,80}:?)(?:\*\*)?$/);
        if (numMatch) {
            const prefix = numMatch[1];
            const title = numMatch[2].trim();
            if (title.endsWith(':')) {
                return `${prefix} ${title}`;
            }
            if (!title.endsWith('.') && !title.endsWith(',') && !/\b(buy|sell|wait|place|ensure|verify|enter|exit|stop|watch|check)\b/i.test(title) && title.length <= 40) {
                return `${prefix} ${title}`;
            }
        }

        // Named all-caps section headers (e.g. EXECUTIVE SUMMARY:, KEY LEVELS:)
        const upperMatch = trimmed.match(/^(?:###\s*)?(?:\*\*)?([A-Z0-9\s()&/_-]{4,80}:?)(?:\*\*)?:?$/);
        if (upperMatch && upperMatch[1] === upperMatch[1].toUpperCase() && !upperMatch[1].includes('HTTP')) {
            const uTitle = upperMatch[1].replace(/[:*]/g, '').trim();
            if (uTitle.length >= 4) return `${uTitle}:`;
        }

        return null;
    };

    // ─── 6. Line-by-Line Normalization ──────────────────────────────────────
    const rawLines = processed.split('\n');
    const cleanLines = [];
    let inTable = false;
    let tableHeaderIdx = -1;

    for (let i = 0; i < rawLines.length; i++) {
        const line = rawLines[i];
        const trimmed = line.trim();

        // 6A. Existing Markdown Headings: ensure preceding clean line
        if (/^#{1,6}\s+/.test(trimmed)) {
            if (inTable) inTable = false;
            if (cleanLines.length > 0 && cleanLines[cleanLines.length - 1].trim() !== '') {
                cleanLines.push('');
            }
            cleanLines.push(trimmed);
            continue;
        }

        // 6B. Detect & Normalize Pseudo-Headings (not bullet items)
        if (!trimmed.startsWith('- ') && !trimmed.startsWith('* ') && !trimmed.startsWith('• ')) {
            const headingText = detectHeading(trimmed);
            if (headingText) {
                if (inTable) inTable = false;
                if (cleanLines.length > 0 && cleanLines[cleanLines.length - 1].trim() !== '') {
                    cleanLines.push('');
                }
                cleanLines.push(`### ${headingText}`);
                continue;
            }
        }

        // 6C. Table Rows & Delimiters
        if (isTableRow(trimmed)) {
            const stdRow = standardizeRow(trimmed);
            if (inTable) {
                // Eliminate empty lines between table rows to keep table contiguous
                while (cleanLines.length > 0 && cleanLines[cleanLines.length - 1].trim() === '') {
                    cleanLines.pop();
                }
            } else {
                if (cleanLines.length > 0 && cleanLines[cleanLines.length - 1].trim() !== '') {
                    cleanLines.push('');
                }
                inTable = true;
                tableHeaderIdx = cleanLines.length;
            }

            cleanLines.push(stdRow);

            // Auto-inject delimiter row if header row is followed by body row without delimiter
            if (cleanLines.length === tableHeaderIdx + 1 && !isDelimiter(trimmed)) {
                let nextIdx = i + 1;
                while (nextIdx < rawLines.length && rawLines[nextIdx].trim() === '') nextIdx++;
                if (nextIdx < rawLines.length) {
                    const nextTrimmed = rawLines[nextIdx].trim();
                    if (isTableRow(nextTrimmed) && !isDelimiter(nextTrimmed)) {
                        const colCount = Math.max(1, (stdRow.match(/\|/g) || []).length - 1);
                        cleanLines.push('|' + Array(colCount).fill(' --- ').join('|') + '|');
                    }
                }
            }
            continue;
        }

        // Exiting table boundary
        if (inTable && trimmed !== '') {
            inTable = false;
            tableHeaderIdx = -1;
            if (cleanLines.length > 0 && cleanLines[cleanLines.length - 1].trim() !== '') {
                cleanLines.push('');
            }
        }

        // 6D. Standardize List Indentation & Bullet Symbols (*, • -> -)
        const bulletMatch = line.match(/^([ \t]*)([-*•])(\s+.*)$/);
        if (bulletMatch) {
            const indentStr = bulletMatch[1];
            const content = bulletMatch[3];

            let spaces = 0;
            for (const ch of indentStr) {
                spaces += (ch === '\t' ? 2 : 1);
            }

            let normIndent = '';
            if (spaces >= 1 && spaces <= 3) normIndent = '  ';
            else if (spaces >= 4 && spaces <= 6) normIndent = '    ';
            else if (spaces >= 7) normIndent = '      ';

            cleanLines.push(`${normIndent}-${content}`);
            continue;
        }

        cleanLines.push(line);
    }

    let result = cleanLines.join('\n');

    // ─── 7. Repair Split Numbers / Figures (preserve values) ────────────────
    result = result.replace(/(\d+)\.\s+(\d+)/g, '$1.$2');
    result = result.replace(/(\d+)\s*,\s*(\d{3})/g, '$1,$2');
    result = result.replace(/(\d+)\s*:\s*(\d+(?:\.\d+)?)/g, '$1:$2');
    result = result.replace(/\b([A-Z]{3,6})\s*\/\s*([A-Z]{3,6})\b/g, '$1/$2');
    result = result.replace(/(\d+(?:\.\d+)?)\s*%/g, '$1%');

    // ─── 8. Spacing: Collapse 3+ Newlines to Clean Double Newlines ──────────
    result = result.replace(/\n{3,}/g, '\n\n');

    // ─── 9. Restore Protected Tokens ────────────────────────────────────────
    result = result.replace(/@@CHRONOS_WIDGET_TAG_(\d+)@@/g, (match, idx) => widgetTags[Number(idx)] || match);
    result = result.replace(/@@CHRONOS_INLINE_CODE_(\d+)@@/g, (match, idx) => inlineCodes[Number(idx)] || match);
    result = result.replace(/@@CHRONOS_CODE_BLOCK_(\d+)@@/g, (match, idx) => codeBlocks[Number(idx)] || match);

    return result.trim();
}

export default normalizeAiMarkdown;
