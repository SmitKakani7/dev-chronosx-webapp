import { toast } from '@/components/toast';
import { tr, formatTime } from '@/lib/i18n';
import { cleanUserPromptText, formatHistoryTimestamp } from '@/utils/chatParser';
import { renderRadarSvgHtml, renderCandlestickSvgHtml } from './pdfChartGenerators';
import {
    renderRiskNoticePdf,
    renderOverviewStripPdf,
    renderExecutiveSummaryPdf,
    renderTradeDecisionPdf,
    renderLiveIndicatorsPdf,
    renderPatternsAndLevelsPdf,
    renderForexWidgetsPdf,
    renderRiskFlagsPdf,
    renderMacroNewsPdf,
    renderCalendarPdf
} from './pdfSectionRenderers';
import { renderVisionSectionCard } from './pdfVisionSectionRenderers';

/**
 * Universal White-Theme PDF Exporter for Lunar Wolf AI Assistant
 * Exports any chat message (Vision Analysis, Deep Analysis, Markdown, or Technical Advice)
 * strictly formatted in institutional white-theme with cover header, proper margins, and zero line cutting.
 */
export async function exportAssistantMessageToPdf(msg, defaultPair = 'XAU/USD', sourceDomElement = null) {
    if (!msg) return;

    try {
        toast(tr('aiAssistant.exportAssistantPdf.generating', 'Generating institutional white-theme PDF report...'));

        // Dynamically import html2pdf and logo helper
        const html2pdf = (await import('html2pdf.js')).default;
        const { getPdfLogoDataUrl } = await import('@/lib/pdfLogoHelper');
        const logoDataUrl = getPdfLogoDataUrl(false);

        // Resolve clean question text for instrument lookup & PDF Question section
        const rawQuestion = msg.user_prompt || msg.prompt || msg.question || msg.userMsgText || '';
        const cleanQuestion = cleanUserPromptText(rawQuestion);
        const promptText = String(cleanQuestion).toUpperCase();
        const promptMatch = promptText.match(/\b(XAUUSD|XAU\/USD|GOLD|EURUSD|EUR\/USD|GBPUSD|GBP\/USD|USDJPY|USD\/JPY|AUDUSD|AUD\/USD|USDCAD|USD\/CAD|USDCHF|USD\/CHF|NZDUSD|NZD\/USD|GBPJPY|GBP\/JPY|EURJPY|EUR\/JPY|EURGBP|EUR\/GBP|BTCUSD|BTC\/USD|ETHUSD|ETH\/USD|US30|NAS100)\b/i);

        let pair = 'XAU/USD';
        if (promptMatch) {
            let sym = promptMatch[1].toUpperCase().replace('GOLD', 'XAU/USD');
            if (sym.length === 6 && !sym.includes('/')) sym = `${sym.slice(0, 3)}/${sym.slice(3)}`;
            pair = sym;
        } else if (defaultPair && defaultPair !== 'No Pair' && defaultPair !== 'NO_PAIR' && defaultPair !== 'MARKET' && defaultPair !== 'none') {
            pair = defaultPair;
        } else if (msg.pair && msg.pair !== 'No Pair' && msg.pair !== 'NO_PAIR') {
            pair = msg.pair;
        } else {
            const contentText = String(msg.content || msg.fullReport || msg.textSummary || '').toUpperCase();
            const contentMatch = contentText.match(/\b(XAUUSD|XAU\/USD|GOLD|EURUSD|EUR\/USD|GBPUSD|GBP\/USD|USDJPY|USD\/JPY|AUDUSD|AUD\/USD|USDCAD|USD\/CAD|USDCHF|USD\/CHF|NZDUSD|NZD\/USD|GBPJPY|GBP\/JPY|EURJPY|EUR\/JPY|EURGBP|EUR\/GBP|BTCUSD|BTC\/USD|ETHUSD|ETH\/USD|US30|NAS100)\b/i);
            if (contentMatch) {
                let sym = contentMatch[1].toUpperCase().replace('GOLD', 'XAU/USD');
                if (sym.length === 6 && !sym.includes('/')) sym = `${sym.slice(0, 3)}/${sym.slice(3)}`;
                pair = sym;
            } else if (/\b(?:41[0-9]{2}|42[0-9]{2}|27[0-9]{2}|26[0-9]{2})\b/.test(contentText)) {
                pair = 'XAU/USD';
            } else if (msg.detected_pair && msg.detected_pair !== 'No Pair') {
                let sym = msg.detected_pair.toUpperCase();
                if (sym.length === 6 && !sym.includes('/')) sym = `${sym.slice(0, 3)}/${sym.slice(3)}`;
                pair = sym;
            } else {
                pair = 'XAU/USD';
            }
        }

        const cleanPair = String(pair).replace(/[^A-Za-z0-9]/g, '').toUpperCase() || 'XAUUSD';
        const dateStr = new Date().toISOString().split('T')[0];
        const timeStr = formatTime(new Date(), {});

        // Helper: format markdown inline
        function parseInline(text) {
            if (!text) return '';
            return String(text)
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                .replace(/__(.*?)__/g, '<strong>$1</strong>')
                .replace(/\*(.*?)\*/g, '<em>$1</em>')
                .replace(/`(.*?)`/g, '<code style="background: #F1F5F9; color: #0F172A; padding: 1px 4px; border-radius: 3px; font-size: 10px;">$1</code>');
        }

        // Helper: format full markdown with tables, widgets, and heading protections
        function formatMarkdownToHtml(markdown) {
            if (!markdown) return '';
            const rawLines = String(markdown).split('\n');
            const lines = [];

            for (let i = 0; i < rawLines.length; i++) {
                let line = rawLines[i];
                const trimmed = line.trim();

                // If table row, preserve as is
                if ((trimmed.startsWith('|') && trimmed.endsWith('|')) || /^\|?[\s-:]+(\|[\s-:]+)+\|?$/.test(trimmed)) {
                    lines.push(line);
                    continue;
                }

                if (/^[-*+•]\s*$/.test(trimmed) || /^(\*\*|\*|__|_)\s*$/.test(trimmed) || /^[–—]\s*$/.test(trimmed)) continue;

                // For normal lines, normalize inline section headers only when separated by pipes, punctuation, or newlines
                line = line
                    .replace(/\s*\|\s*(\*{0,2}(?:Intraday Bias|Swing Bias|Conviction|Forecast Horizon|Trade Thesis):\s*)/gi, '\n- $1')
                    .replace(/(?<=[.:!]\s*|\n|\*\*)\s*(?:\*{0,2}Final Bias:?\*{0,2})\s*/gi, '\n\n**Final Bias:**\n')
                    .replace(/(?<=[.:!]\s*|\n)\s*(?:\*{0,2}Trade Thesis:?\*{0,2})\s*/gi, '\n\n**Trade Thesis:** ')
                    .replace(/(?<=[.:!|\n]\s*|\*\*)\s*[-*•]?\s*(?:\*{0,2}Forecast Horizon:?\*{0,2})\s*/gi, '\n- Forecast Horizon: ')
                    .replace(/(?<=[.:!|\n]\s*)\s*[-*•]?\s*(?:\*{0,2}Conviction:?\*{0,2})\s*(High|Moderate|Low|Strong|Weak|\d+)/gi, '\n- Conviction: $1')
                    .replace(/(?<=[.:!|\n]\s*)\s*[-*•]?\s*(?:\*{0,2}Intraday Bias:?\*{0,2})\s*/gi, '\n- Intraday Bias: ')
                    .replace(/(?<=[.:!|\n]\s*)\s*[-*•]?\s*(?:\*{0,2}Swing Bias:?\*{0,2})\s*/gi, '\n- Swing Bias: ');

                const subLines = line.split('\n');
                for (const sub of subLines) {
                    const subTrimmed = sub.trim();
                    if (/^[-*+•]\s*$/.test(subTrimmed) || /^(\*\*|\*|__|_)\s*$/.test(subTrimmed)) continue;

                    let cleanedSub = sub
                        .replace(/\s+\*{2,}$/, '')
                        .replace(/^-\s+\*{2,}\s+/, '- ')
                        .replace(/\*\*\s*\*\*/g, ' ')
                        .replace(/\*{4,}/g, '**');

                    const bulletMatch = cleanedSub.match(/^([ \t]*[-*•]\s*)\*{0,2}([A-Za-z0-9\s()/-]+:)\*{0,2}\s*(.*?)$/);
                    if (bulletMatch) {
                        const prefix = bulletMatch[1];
                        const key = bulletMatch[2].trim();
                        let val = bulletMatch[3].trim();

                        val = val
                            .replace(/^\*{1,2}\s*/, '')
                            .replace(/\s*\*{1,2}$/, '')
                            .replace(/\*\*\s*\*\*/g, '')
                            .replace(/^(Intraday|Swing|Bullish|Bearish|Neutral|Moderate|High|Low)\b/i, '**$1**')
                            .trim();

                        cleanedSub = `${prefix}**${key}** ${val}`;
                    }

                    lines.push(cleanedSub);
                }
            }

            const result = [];
            let inTable = false;
            let tableRows = [];

            const flushTable = () => {
                if (!tableRows.length) return;
                let html = '<div class="pdfBlock" style="page-break-inside: avoid; break-inside: avoid; margin: 10px 0 14px 0;"><table class="pdfTable" style="width: 100%; border-collapse: collapse; font-size: 10px;"><thead><tr>';
                const headerCols = tableRows[0];
                headerCols.forEach(col => {
                    html += `<th style="background: #F8FAFC; color: #0F172A; font-weight: 700; text-align: left; padding: 7px 10px; border: 1px solid #CBD5E1; font-size: 10px;">${parseInline(col.trim())}</th>`;
                });
                html += '</tr></thead><tbody>';

                for (let i = 1; i < tableRows.length; i++) {
                    html += '<tr>';
                    tableRows[i].forEach(col => {
                        html += `<td style="padding: 6px 10px; border: 1px solid #E2E8F0; color: #334155; font-size: 10px;">${parseInline(col.trim())}</td>`;
                    });
                    html += '</tr>';
                }
                html += '</tbody></table></div>';
                result.push(html);
                tableRows = [];
                inTable = false;
            };

            for (let i = 0; i < lines.length; i++) {
                let line = lines[i].trim();

                // Check for embedded widget shortcodes e.g. [WIDGET:SENTIMENT_RADAR:XAUUSD] or [WIDGET:CANDLESTICK:XAUUSD]
                const widgetMatch = line.match(/\[WIDGET:([A-Z_]+)(?::([A-Z0-9/_-]+))?\]/i);
                if (widgetMatch) {
                    if (inTable) flushTable();
                    const widgetType = widgetMatch[1].toUpperCase();
                    const widgetSym = widgetMatch[2] || pair || 'XAUUSD';
                    if (widgetType === 'SENTIMENT_RADAR' || widgetType === 'RADAR') {
                        result.push(renderRadarSvgHtml(widgetSym, msg.visualData, sourceDomElement, pair));
                    } else if (widgetType === 'CANDLESTICK') {
                        result.push(renderCandlestickSvgHtml(widgetSym, msg.visualData, sourceDomElement, pair));
                    }
                    continue;
                }

                // Table row: | col1 | col2 |
                if (line.startsWith('|') && line.endsWith('|')) {
                    if (/^\|[\s-:]+(\|[\s-:]+)+\|$/.test(line)) {
                        continue;
                    }
                    const cols = line.slice(1, -1).split('|');
                    tableRows.push(cols);
                    inTable = true;
                    continue;
                } else if (inTable) {
                    flushTable();
                }

                if (!line) {
                    continue;
                }

                // Headings
                if (line.startsWith('#')) {
                    const level = line.match(/^#+/)[0].length;
                    const text = line.replace(/^#+\s*/, '');
                    const fontSize = level === 1 ? '14px' : level === 2 ? '12.5px' : '11.5px';
                    result.push(`<div class="pdfBlock" style="margin-top: 14px; margin-bottom: 6px; font-size: ${fontSize}; font-weight: 800; color: #0F172A; text-transform: uppercase; letter-spacing: -0.2px; border-bottom: 1.5px solid #E2E8F0; padding-bottom: 3px; page-break-inside: avoid; break-inside: avoid;">${parseInline(text)}</div>`);
                    continue;
                }

                // Lists
                if (line.startsWith('- ') || line.startsWith('* ') || line.startsWith('• ')) {
                    const text = line.replace(/^[-*•]\s*/, '');
                    result.push(`<div class="pdfBlock" style="display: flex; gap: 6px; margin-bottom: 4px; font-size: 10px; line-height: 1.5; color: #334155; page-break-inside: avoid; break-inside: avoid;"><span style="color: #10B981; font-weight: bold; flex-shrink: 0;">•</span><span>${parseInline(text)}</span></div>`);
                    continue;
                }

                // Paragraphs
                result.push(`<div class="pdfBlock" style="margin-bottom: 8px; font-size: 10px; line-height: 1.55; color: #334155; page-break-inside: avoid; break-inside: avoid;">${parseInline(line)}</div>`);
            }

            if (inTable) flushTable();
            return result.join('\n');
        }

        // Helper: format vision section cards
        const isVisionAnalysis = Boolean(msg.chart_sections || (msg.analysis_results && typeof msg.analysis_results === 'object'));
        const sections = msg.chart_sections;

        // Build main content
        const reportType = isVisionAnalysis ? tr('aiAssistant.exportAssistantPdf.reportTypeVision', 'Technical Vision & Price Action Audit') : tr('aiAssistant.exportAssistantPdf.reportTypeAdvisory', 'AI Copilot Market Advisory');
        const contentText = msg.fullReport || msg.content || '';
        const riskNoticeHtml = renderRiskNoticePdf(msg.disclaimer_header, parseInline);
        const overviewStripHtml = renderOverviewStripPdf(msg.analysis_results, msg.market_assessment, msg.detected_pair || pair, msg.detected_timeframe);
        const executiveSummaryHtml = renderExecutiveSummaryPdf(msg.short_response, parseInline);
        const tradeDecisionHtml = renderTradeDecisionPdf(msg.trade_decision, parseInline);
        const liveIndicatorsHtml = renderLiveIndicatorsPdf(msg.live_indicators, parseInline);
        const patternsAndLevelsHtml = renderPatternsAndLevelsPdf(msg.patterns_detected, parseInline);
        const forexWidgetsHtml = renderForexWidgetsPdf(msg.widgets || { key_levels: msg.key_levels, technical_signals: msg.technical_signals }, parseInline);
        const riskFlagsHtml = renderRiskFlagsPdf(msg.risk_flags, parseInline);
        const newsHtml = renderMacroNewsPdf(msg.news, parseInline);
        const calendarHtml = renderCalendarPdf(msg.economic_calendar, parseInline);

        const escapePdfHtml = (text) => String(text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');

        const questionTimeStr = formatHistoryTimestamp(msg.user_time, { timeOnly: true });
        const answerTimeStr = formatHistoryTimestamp(msg.time || msg.created_at, { timeOnly: true });
        const questionHtml = cleanQuestion ? `
            <div class="pdfBlock pdfQuestionCard" style="background: #F8FAFC; border: 1px solid #CBD5E1; border-left: 3.5px solid #0284C7; border-radius: 8px; padding: 10px 14px; margin-bottom: 12px; page-break-inside: avoid; break-inside: avoid; width: 100%; box-sizing: border-box;">
                <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 5px;">
                    <span style="display: inline-block; background: #E0F2FE; color: #0369A1; border: 1px solid #BAE6FD; font-size: 8.5px; font-weight: 800; padding: 2px 7px; border-radius: 4px; text-transform: uppercase; letter-spacing: 0.5px;">
                        ${tr('aiAssistant.exportAssistantPdf.questionLabel', 'Question')}
                    </span>
                    ${questionTimeStr ? `<span style="font-size: 8.5px; color: #64748B; font-weight: 500;">${escapePdfHtml(questionTimeStr)}</span>` : ''}
                </div>
                <div style="font-size: 10.5px; line-height: 1.55; color: #0F172A; font-weight: 600;">
                    ${escapePdfHtml(cleanQuestion).replace(/\r?\n/g, '<br />')}
                </div>
            </div>
        ` : '';

        const answerHeaderHtml = `
            <div class="pdfBlock" style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 2px 0 8px 0; page-break-inside: avoid; break-inside: avoid; width: 100%;">
                <span style="display: inline-block; background: #ECFDF5; color: #047857; border: 1px solid #A7F3D0; font-size: 8.5px; font-weight: 800; padding: 2px 7px; border-radius: 4px; text-transform: uppercase; letter-spacing: 0.5px;">
                    ${tr('aiAssistant.exportAssistantPdf.answerLabel', 'Answer')}
                </span>
                ${answerTimeStr ? `<span style="font-size: 8.5px; color: #64748B; font-weight: 500;">${escapePdfHtml(answerTimeStr)}</span>` : ''}
            </div>
        `;

        let mainBodyContent = '';
        if (isVisionAnalysis && sections) {
            mainBodyContent = `
                ${questionHtml}
                ${questionHtml ? answerHeaderHtml : ''}
                ${riskNoticeHtml}
                ${overviewStripHtml}
                ${executiveSummaryHtml || ((sections.overall_summary || msg.textSummary) ? `
                <div class="pdfBlock" style="background: #F0FDF4; border: 1.5px solid #10B981; border-radius: 6px; padding: 10px 14px; margin-bottom: 12px; page-break-inside: avoid; break-inside: avoid;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                        <span style="font-size: 11px; font-weight: 800; color: #065F46; text-transform: uppercase; letter-spacing: 0.3px;">${tr('aiAssistant.exportAssistantPdf.executiveAnalysisSummary', 'Executive Analysis Summary')}</span>
                        <span style="background: #10B981; color: #FFFFFF; font-size: 8.5px; font-weight: 800; padding: 2px 6px; border-radius: 3px;">${tr('aiAssistant.exportAssistantPdf.verified', 'VERIFIED')}</span>
                    </div>
                    <div style="font-size: 10.5px; color: #064E3B; line-height: 1.55;">${parseInline(sections.overall_summary || msg.textSummary)}</div>
                </div>
                ` : '')}

                <!-- FLOWABLE SECTION CARDS (FLAT ROWS FOR ACCURATE PDF PAGINATION) -->
                <div class="pdfVisionRow" style="display: flex; gap: 8px; width: 100%; margin-bottom: 6px; page-break-inside: avoid; break-inside: avoid;">
                    <div style="flex: 1 1 0; min-width: 0; width: calc(50% - 4px); box-sizing: border-box;">${renderVisionSectionCard(tr('aiAssistant.exportAssistantPdf.sectionOverallTrend', 'Overall Trend'), 'overall_trend', sections.overall_trend, parseInline)}</div>
                    <div style="flex: 1 1 0; min-width: 0; width: calc(50% - 4px); box-sizing: border-box;">${renderVisionSectionCard(tr('aiAssistant.exportAssistantPdf.sectionMarketStructure', 'Market Structure'), 'market_structure', sections.market_structure, parseInline)}</div>
                </div>
                <div class="pdfVisionRow" style="display: flex; gap: 8px; width: 100%; margin-bottom: 6px; page-break-inside: avoid; break-inside: avoid;">
                    <div style="flex: 1 1 0; min-width: 0; width: calc(50% - 4px); box-sizing: border-box;">${renderVisionSectionCard(tr('aiAssistant.exportAssistantPdf.sectionSupportResistance', 'Support & Resistance'), 'support_and_resistance', sections.support_and_resistance, parseInline)}</div>
                    <div style="flex: 1 1 0; min-width: 0; width: calc(50% - 4px); box-sizing: border-box;">${renderVisionSectionCard(tr('aiAssistant.exportAssistantPdf.sectionSupplyDemandZones', 'Supply & Demand Zones'), 'supply_and_demand_zones', sections.supply_and_demand_zones, parseInline)}</div>
                </div>
                <div class="pdfVisionRow" style="width: 100%; margin-bottom: 6px; page-break-inside: avoid; break-inside: avoid;">
                    ${renderVisionSectionCard(tr('aiAssistant.exportAssistantPdf.sectionTraderActionableZonesTradePlan', 'Trader Actionable Zones (Trade Plan)'), 'trader_actionable_zones', sections.trader_actionable_zones, parseInline)}
                </div>
                <div class="pdfVisionRow" style="display: flex; gap: 8px; width: 100%; margin-bottom: 6px; page-break-inside: avoid; break-inside: avoid;">
                    <div style="flex: 1 1 0; min-width: 0; width: calc(50% - 4px); box-sizing: border-box;">${renderVisionSectionCard(tr('aiAssistant.exportAssistantPdf.sectionVolatilityPriceBehavior', 'Volatility & Price Behavior'), 'volatility_and_price_behavior', sections.volatility_and_price_behavior, parseInline)}</div>
                    <div style="flex: 1 1 0; min-width: 0; width: calc(50% - 4px); box-sizing: border-box;">${renderVisionSectionCard(tr('aiAssistant.exportAssistantPdf.sectionSessionBehavior', 'Session Behavior'), 'session_behavior', sections.session_behavior, parseInline)}</div>
                </div>
                <div class="pdfVisionRow" style="display: flex; gap: 8px; width: 100%; margin-bottom: 6px; page-break-inside: avoid; break-inside: avoid;">
                    <div style="flex: 1 1 0; min-width: 0; width: calc(50% - 4px); box-sizing: border-box;">${renderVisionSectionCard(tr('aiAssistant.exportAssistantPdf.sectionMarketMoodSentiment', 'Market Mood & Sentiment'), 'market_mood', sections.market_mood, parseInline)}</div>
                    <div style="flex: 1 1 0; min-width: 0; width: calc(50% - 4px); box-sizing: border-box;">${renderVisionSectionCard(tr('aiAssistant.exportAssistantPdf.sectionCandlestickBehavior', 'Candlestick Behavior'), 'candlestick_behavior', sections.candlestick_behavior, parseInline)}</div>
                </div>
                <div class="pdfVisionRow" style="width: 100%; margin-bottom: 6px; page-break-inside: avoid; break-inside: avoid;">
                    ${renderVisionSectionCard(tr('aiAssistant.exportAssistantPdf.sectionChartPatternsStructuralFormations', 'Chart Patterns & Structural Formations'), 'chart_patterns', sections.chart_patterns, parseInline)}
                </div>
                ${tradeDecisionHtml}
                ${liveIndicatorsHtml}
                ${patternsAndLevelsHtml}
                ${forexWidgetsHtml}
                ${riskFlagsHtml}
                ${newsHtml}
                ${calendarHtml}
            `;
        } else {
            const hasStructuredBlocks = Boolean(riskNoticeHtml || overviewStripHtml || executiveSummaryHtml || tradeDecisionHtml || liveIndicatorsHtml || patternsAndLevelsHtml);
            mainBodyContent = `
                ${questionHtml}
                ${(questionHtml && (!contentText || hasStructuredBlocks)) ? answerHeaderHtml : ''}
                ${riskNoticeHtml}
                ${overviewStripHtml}
                ${executiveSummaryHtml}
                ${tradeDecisionHtml}
                ${liveIndicatorsHtml}
                ${patternsAndLevelsHtml}
                ${contentText ? `
                <div class="pdfSectionCard" style="background: #FFFFFF; border: 1px solid #E2E8F0; border-left: 3.5px solid #10B981; border-radius: 8px; padding: 12px 14px; margin-bottom: 12px; width: 100%; box-sizing: border-box;">
                    ${!hasStructuredBlocks ? `
                    <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 7px;">
                        <span style="display: inline-block; background: #ECFDF5; color: #047857; border: 1px solid #A7F3D0; font-size: 8.5px; font-weight: 800; padding: 2px 7px; border-radius: 4px; text-transform: uppercase; letter-spacing: 0.5px;">
                            ${tr('aiAssistant.exportAssistantPdf.answerLabel', 'Answer')}
                        </span>
                        ${answerTimeStr ? `<span style="font-size: 8.5px; color: #64748B; font-weight: 500;">${escapePdfHtml(answerTimeStr)}</span>` : ''}
                    </div>
                    ` : ''}
                    <div class="pdfNarrativeText">${formatMarkdownToHtml(contentText)}</div>
                </div>
                ` : ''}
                ${forexWidgetsHtml}
                ${riskFlagsHtml}
                ${newsHtml}
                ${calendarHtml}
            `;
        }

        // Build container
        const exportContainer = document.createElement('div');
        exportContainer.className = 'aiAssistantPdfReport';
        exportContainer.style.cssText = `
            width: 100%;
            max-width: 720px;
            background-color: #FFFFFF;
            color: #0F172A;
            font-family: "Roboto", "Roboto Fallback", sans-serif;
            padding: 10px 12px;
            box-sizing: border-box;
            margin: 0 auto;
            overflow: visible;
        `;

        exportContainer.innerHTML = `
            <style>
                .aiAssistantPdfReport,
                .aiAssistantPdfReport * {
                    box-sizing: border-box;
                    word-break: break-word;
                    overflow-wrap: break-word;
                    color: #0F172A;
                }
                .aiAssistantPdfReport .pdfBlock,
                .aiAssistantPdfReport .pdfNewsItem,
                .aiAssistantPdfReport .pdfCalendarRow,
                .aiAssistantPdfReport .pdfVisionRow {
                    page-break-inside: avoid;
                    break-inside: avoid;
                }
                .aiAssistantPdfReport p,
                .aiAssistantPdfReport li,
                .aiAssistantPdfReport .pdfNarrativeText {
                    text-align: justify;
                    text-justify: inter-word;
                }
            </style>

            <!-- INSTITUTIONAL COVER HEADER -->
            <div class="pdfBlock" style="border-bottom: 2px solid #0F172A; padding-bottom: 10px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center; page-break-inside: avoid; break-inside: avoid; width: 100%;">
                <div>
                    <div style="margin-bottom: 6px;">
                        <img src="${logoDataUrl || '/assets/logo/darklogo.png'}" alt="Lunar Wolf" style="height: 28px; width: auto; max-width: 150px; object-fit: contain; display: block;" />
                    </div>
                    <div style="font-size: 15px; font-weight: 900; color: #0F172A; margin: 0; letter-spacing: -0.3px;">${reportType}</div>
                    <div style="font-size: 9.5px; color: #64748B; margin-top: 2px;">
                        ${tr('aiAssistant.exportAssistantPdf.instrument', 'Instrument:')} <strong style="color: #0F172A;">${pair}</strong> • ${tr('aiAssistant.exportAssistantPdf.auditDate', 'Audit Date:')} <strong style="color: #0F172A;">${dateStr} ${timeStr}</strong>
                    </div>
                </div>
                <div style="text-align: right;">
                    <div style="background: #F0FDF4; border: 1px solid #10B981; color: #047857; font-size: 9px; font-weight: 800; padding: 3px 8px; border-radius: 4px; text-transform: uppercase; letter-spacing: 0.5px; display: inline-block;">
                        ${tr('aiAssistant.exportAssistantPdf.institutionalGrade', 'INSTITUTIONAL GRADE')}
                    </div>
                    <div style="font-size: 8px; color: #94A3B8; margin-top: 3px; font-weight: 600;">${tr('aiAssistant.exportAssistantPdf.confidentialAudit', 'CONFIDENTIAL AUDIT')}</div>
                </div>
            </div>

            <!-- MAIN BODY -->
            ${mainBodyContent}

            <!-- FOOTER -->
            <div class="pdfBlock" style="border-top: 1px solid #E2E8F0; padding-top: 8px; margin-top: 10px; display: flex; justify-content: space-between; font-size: 8px; color: #94A3B8; page-break-inside: avoid; break-inside: avoid; width: 100%;">
                <span>${tr('aiAssistant.exportAssistantPdf.footerEngine', 'Lunar Wolf Quantitative AI Engine • Execution Reference Only')}</span>
                <span>${tr('aiAssistant.exportAssistantPdf.footerAudit', 'Institutional Audit • Continuous Stream')}</span>
            </div>
        `;

        const opt = {
            margin: [6, 6, 6, 6],
            filename: `LunarWolf_AI_Assistant_${cleanPair}_${dateStr}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: {
                scale: 2,
                useCORS: true,
                allowTaint: true,
                backgroundColor: '#FFFFFF',
                scrollX: 0,
                scrollY: 0,
                logging: false,
            },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
            pagebreak: {
                mode: ['css', 'legacy'],
                avoid: ['.pdfBlock', '.pdfNewsItem', '.pdfCalendarRow', '.pdfVisionRow']
            }
        };

        await html2pdf().set(opt).from(exportContainer).save();
        toast.success(tr('aiAssistant.exportAssistantPdf.downloaded', 'AI Assistant PDF report downloaded successfully!'));
    } catch (err) {
        console.error('Failed to export AI assistant PDF:', err);
        toast.error(tr('aiAssistant.exportAssistantPdf.failed', 'Failed to generate PDF report. Please try again.'));
    }
}
