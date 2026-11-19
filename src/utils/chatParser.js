/**
 * Interface definition for ParsedChatMessage
 * @typedef {Object} ParsedChatMessage
 * @property {string} disclaimerHeader
 * @property {string} disclaimerFooter
 * @property {object|null} jsonData
 * @property {string} fallbackText
 */

import { formatTechnicalProse, isTechnicalJsonPayload } from './formatTechnicalProse.js';

/**
 * Strips emoji symbols (e.g. , , 🚀) and normalizes surrounding spaces and bold markers.
 */
export function stripEmojis(str) {
  if (!str || typeof str !== 'string') return str || '';
  return str
    .replace(/[\p{Extended_Pictographic}\uFE0E\uFE0F]/gu, '')
    // Strip Latin-1 / UTF-8 mojibake byte sequences like âšï¸ , âš, ï¸ , etc.
    .replace(/âš[\s\u00A0\uFE0E\uFE0F\u00EF\u00B8\u008F\uFFFD]*/g, '')
    .replace(/â€[¢•–—™œ]/g, '')
    .replace(/âœ[–—]?/g, '')
    .replace(/ï¸/g, '')
    // Strip C1 control codes (e.g. \u0080-\u009F which render as square boxes) and replacement chars
    .replace(/[\u0080-\u009F\uFFFD]/g, '')
    .replace(/[ \t]{2,}/g, ' ');
}

/**
 * Parses raw chat message text and extracts disclaimer header, footer,
 * embedded JSON analysis report, and clean fallback text.
 * 
 * @param {string|object} rawText
 * @param {string|object} [fullReport]
 * @returns {ParsedChatMessage}
 */
export function parseChatMessage(rawText, fullReport) {
  const result = {
    disclaimerHeader: '',
    disclaimerFooter: '',
    tapPrompt: '',
    jsonData: null,
    fallbackText: ''
  };

  if (!rawText && !fullReport) return result;

  const sourceText = typeof rawText === 'string' ? rawText : (rawText ? JSON.stringify(rawText) : '');
  const reportText = typeof fullReport === 'string' ? fullReport : (fullReport ? JSON.stringify(fullReport) : '');

  // 1. Extract Disclaimer Header if present (e.g">  **Disclaimer: ...**\n\n")
  const headerMatch = sourceText.match(/^(?:(?:\d+\.\s*)?>\s*[\s\S]*?\n\n)/i) ||
    sourceText.match(/^(?:(?:\d+\.\s*)?>\s*\[!WARNING\][\s\S]*?\n\n)/i) ||
    sourceText.match(/^(\*\*[^\n]*\*\*[\s\S]*?\n\n)/i) ||
    sourceText.match(/^(?:(?:\d+\.\s*)?>\s*\*\*Disclaimer:[\s\S]*?\n\n)/i);
  if (headerMatch) {
    const rawH = headerMatch[1] || headerMatch[0];
    let cleanH = stripEmojis(rawH).replace(/^\s*\d+\.\s*/, '').replace(/^[>\s]+/, '').trim();
    cleanH = cleanH.replace(/^[^a-zA-Z0-9*#>]+\s*/, '');
    cleanH = cleanH.replace(/^\*(?!\*)/, '').replace(/(?<!\*)\*$/, '').trim();
    cleanH = cleanH.replace(/^(Risk Notice|Disclaimer):?\s*/i, '**$1:** ');
    result.disclaimerHeader = cleanH;
  }

  // 2. Extract Disclaimer Footer if present (e.g. "\n\n***Disclaimer: ...***")
  const footerMatch = sourceText.match(/(\n\n\*\*\*Disclaimer:[\s\S]*?\*?)$/i) ||
    sourceText.match(/(\n\n\*\*Disclaimer:[\s\S]*?\*?)$/i) ||
    sourceText.match(/(\n\n>\s*(?:\*\*)?(?:Disclaimer|Risk Notice|Educational)[\s\S]*?)$/i) ||
    sourceText.match(/(\n\n\*(?:Educational research only|Disclaimer)[\s\S]*?\*?)$/i) ||
    sourceText.match(/(\n\n(?:Educational research only|Disclaimer)[\s\S]*?)$/i);
  if (footerMatch) {
    const rawF = footerMatch[1] || footerMatch[0];
    result.disclaimerFooter = stripEmojis(rawF.trim());
  }

  // 3. Try to extract JSON object from fullReport or sourceText
  const textToParse = reportText || sourceText;
  if (typeof textToParse === 'object' && textToParse !== null) {
    result.jsonData = textToParse;
  } else if (typeof textToParse === 'string') {
    const jsonMatch = textToParse.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        result.jsonData = JSON.parse(jsonMatch[0]);
      } catch (e) {
        console.warn("Could not parse embedded JSON in message:", e);
        result.jsonData = null;
      }
    }
  }

  // If reportText didn't give JSON, also check sourceText
  if (!result.jsonData && sourceText && sourceText !== textToParse) {
    const jsonMatchSource = sourceText.match(/\{[\s\S]*\}/);
    if (jsonMatchSource) {
      try {
        result.jsonData = JSON.parse(jsonMatchSource[0]);
      } catch (_) { }
    }
  }

  // 4. Extract Fallback Prose Text (Only strip JSON blocks if structured JSON was detected)
  let cleanText = sourceText;
  if (headerMatch) {
    cleanText = cleanText.replace(headerMatch[0], '');
  }
  if (footerMatch) {
    cleanText = cleanText.replace(footerMatch[0], '');
  }

  if (result.jsonData) {
    // Remove code fences ```json ... ```
    cleanText = cleanText.replace(/```(?:json)?[\s\S]*?```/gi, '');

    // Only strip pure JSON object if the message was predominantly a vision JSON envelope
    if (/^\s*\{[\s\S]*\"(?:overall_trend|market_structure|chart_sections|is_valid_chart)\"[\s\S]*\}\s*$/i.test(cleanText.trim())) {
      cleanText = '';
    } else if (isTechnicalJsonPayload(result.jsonData)) {
      cleanText = formatTechnicalProse(result.jsonData);
    }
  }

  cleanText = stripEmojis(cleanText.trim());

  // If cleanText is still raw JSON (e.g. indicator dump), format it
  if (cleanText && cleanText.startsWith('{') && cleanText.endsWith('}')) {
    try {
      const parsedObj = JSON.parse(cleanText);
      if (isTechnicalJsonPayload(parsedObj)) {
        cleanText = stripEmojis(formatTechnicalProse(parsedObj));
      }
    } catch (_) { }
  }

  // If cleanText was completely wiped but sourceText had content (and not raw JSON envelope)
  if (!cleanText && sourceText && !/^\s*\{[\s\S]*\}\s*$/.test(sourceText.trim())) {
    cleanText = stripEmojis(sourceText.trim());
  }

  // Extract "Please tap one of the options..." prompt line if present
  const tapPromptMatch = cleanText.match(/(?:^|\n)\s*(Please\s+(?:tap|select)\s+(?:one\s+of\s+the\s+options|one|any|your)[^\n]*)/i) ||
    cleanText.match(/(?:^|\n)\s*(Please\s+tap\s+[^\n]+)/i);
  if (tapPromptMatch) {
    result.tapPrompt = stripEmojis(tapPromptMatch[1].trim());
    cleanText = cleanText.replace(tapPromptMatch[0], '').trim();
  }

  result.fallbackText = stripEmojis(cleanText);

  return result;
}

export default parseChatMessage;
