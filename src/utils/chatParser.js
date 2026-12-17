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

/**
 * Resolves the creation/message timestamp across both legacy and new chat history formats:
 * - Legacy format: items inside `messages` or `chats` array with `time` or `created_at`
 * - New format: root `time`, `created_at`, or `response.time` / `response.created_at`
 *
 * @param {object} item
 * @returns {string|null}
 */
export function getHistoryItemTime(item) {
  if (!item) return null;
  if (item.time) return String(item.time);
  if (item.created_at) return String(item.created_at);
  if (item.response?.time) return String(item.response.time);
  if (item.response?.created_at) return String(item.response.created_at);

  if (Array.isArray(item.messages) && item.messages.length > 0) {
    const lastMsg = item.messages[item.messages.length - 1];
    if (lastMsg?.time) return String(lastMsg.time);
    if (lastMsg?.created_at) return String(lastMsg.created_at);
    const firstMsg = item.messages[0];
    if (firstMsg?.time) return String(firstMsg.time);
    if (firstMsg?.created_at) return String(firstMsg.created_at);
  }

  if (Array.isArray(item.chats) && item.chats.length > 0) {
    const lastChat = item.chats[item.chats.length - 1];
    if (lastChat?.time) return String(lastChat.time);
    if (lastChat?.created_at) return String(lastChat.created_at);
    const firstChat = item.chats[0];
    if (firstChat?.time) return String(firstChat.time);
    if (firstChat?.created_at) return String(firstChat.created_at);
  }

  return item.timestamp || item.createdAt || item.date || item.updated_at || null;
}

/**
 * Formats an ISO or date-like string into a clean, human-readable timestamp (e.g. "Nov 23, 06:05 AM" or "06:05 AM")
 *
 * @param {string|number|Date} dateStr
 * @param {object} [options]
 * @returns {string}
 */
export function formatHistoryTimestamp(dateStr, options = {}) {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    if (options.timeOnly || isToday) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (_) {
    return '';
  }
}

/**
 * Strips internal UI mode bracket prefixes from a user prompt while keeping plain labels intact.
 *
 * @param {string} raw
 * @returns {string}
 */
export function cleanUserPromptText(raw) {
  if (typeof raw !== 'string') return raw ? String(raw) : '';
  const tagMatch = raw.match(/^\[(?:Deep Market Analysis|Macro News & Events)[^\]]*\]\s*(.+)$/i);
  if (tagMatch) {
    return tagMatch[1].trim();
  }
  return raw.replace(/^\[((?:Deep Market Analysis|Macro News & Events)[^\]]*)\]$/i, '$1').trim();
}

/**
 * Resolves the nearest preceding user question message and cleaned prompt text for an assistant reply.
 *
 * @param {Array} messages
 * @param {number} index
 * @param {object} assistantMsg
 * @param {Function} [isErrorFn]
 * @returns {{ userMsg: object|null, userPrompt: string }}
 */
export function resolvePrecedingUserQuestion(messages = [], index = -1, assistantMsg = null, isErrorFn = null) {
  let userMsg = null;
  if (Array.isArray(messages) && index > 0) {
    for (let i = index - 1; i >= 0; i--) {
      const candidate = messages[i];
      if (!candidate) continue;
      if (candidate.role === 'user') {
        userMsg = candidate;
        break;
      }
      const isErr = typeof isErrorFn === 'function' ? isErrorFn(candidate) : Boolean(candidate.isError);
      if (candidate.role === 'assistant' && !isErr) {
        break;
      }
    }
  }
  const fallbackText = userMsg ? (userMsg.content || userMsg.text || '') : '';
  const rawPrompt = assistantMsg?.user_prompt || assistantMsg?.prompt || assistantMsg?.question || assistantMsg?.userMsgText || fallbackText;
  return {
    userMsg,
    userPrompt: cleanUserPromptText(rawPrompt),
  };
}

export default parseChatMessage;
