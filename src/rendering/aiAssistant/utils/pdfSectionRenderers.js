import { tr } from '@/lib/i18n';

/**
 * Section HTML Renderers for AI Assistant Institutional PDF Exports
 * Provides modular HTML templates for all assistant response formats:
 * - Risk Notice Banner
 * - Instrument Overview Strip
 * - Executive Summary Callout
 * - Actionable Trade Signals
 * - Indicator Confluence
 * - Detected Patterns & Key Levels
 * - Technical Key Levels & Pivot Breakdown (Forex Widgets)
 * - Technical Indicators Signals Summary (Forex Widgets)
 * - Risk & Volatility Warnings
 * - Macro News Feed & Catalysts
 * - Economic Calendar Events
 */

export function renderRiskNoticePdf(disclaimerHeader, parseInline = (s) => s) {
    if (!disclaimerHeader) return '';
    const clean = String(disclaimerHeader).replace(/^[>\s*#]+/, '').trim();
    if (!clean) return '';
    return `
        <div class="pdfBlock" style="background: #FEF2F2; border: 1px solid #FECACA; border-left: 3.5px solid #DC2626; border-radius: 6px; padding: 7px 10px; margin-bottom: 10px; page-break-inside: avoid; break-inside: avoid; display: flex; align-items: center; gap: 8px;">
            <span style="font-size: 11px; color: #DC2626;">⚠️</span>
            <div style="font-size: 9px; color: #991B1B; line-height: 1.45;">
                <strong style="color: #DC2626;">${tr('aiAssistant.pdfSectionRenderers.riskNotice', 'Risk Notice:')}</strong> ${parseInline(clean.replace(/^(Risk Notice|Disclaimer):?\s*/i, ''))}
            </div>
        </div>
    `;
}

export function renderOverviewStripPdf(analysisResults, marketAssessment, detectedPair, detectedTimeframe) {
    if (!analysisResults && !marketAssessment) return '';
    const sym = (analysisResults?.symbol || detectedPair || 'MARKET').toUpperCase();
    const tf = (analysisResults?.timeframe || detectedTimeframe || '15M').toUpperCase();
    const price = analysisResults?.price || null;
    const change = analysisResults?.change || null;
    const vol = analysisResults?.volume && analysisResults.volume !== '-' ? analysisResults.volume : null;
    const verdict = marketAssessment?.verdict || null;
    const confidence = marketAssessment?.confidence && marketAssessment.confidence !== '-' ? marketAssessment.confidence : null;
    const momentum = marketAssessment?.momentum && marketAssessment.momentum !== '-' ? marketAssessment.momentum : null;
    const strength = marketAssessment?.strength && marketAssessment.strength !== '-' ? marketAssessment.strength : null;

    return `
        <div class="pdfBlock" style="background: #F8FAFC; border: 1.5px solid #CBD5E1; border-radius: 8px; padding: 10px 14px; margin-bottom: 12px; page-break-inside: avoid; break-inside: avoid;">
            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #E2E8F0; padding-bottom: 6px; margin-bottom: 6px;">
                <span style="background: rgba(16, 185, 129, 0.15); color: #047857; font-weight: 800; font-size: 11px; padding: 3px 8px; border-radius: 4px; border: 1px solid rgba(16, 185, 129, 0.3);">
                    ⚡ ${sym} • ${tf}
                </span>
                <div style="display: flex; gap: 14px; font-size: 10px;">
                    ${price ? `<div><span style="color: #64748B;">${tr('aiAssistant.pdfSectionRenderers.price', 'PRICE:')}</span> <strong style="color: #0F172A;">${price}</strong></div>` : ''}
                    ${change ? `<div><span style="color: #64748B;">${tr('aiAssistant.pdfSectionRenderers.change', 'CHANGE:')}</span> <strong style="color: ${String(change).startsWith('-') ? '#DC2626' : '#059669'};">${change}</strong></div>` : ''}
                    ${vol ? `<div><span style="color: #64748B;">${tr('aiAssistant.pdfSectionRenderers.volume', 'VOLUME:')}</span> <strong style="color: #0F172A;">${vol}</strong></div>` : ''}
                </div>
            </div>
            ${(verdict || momentum || strength) ? `
            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 10px;">
                ${verdict ? `<span style="font-weight: 800; text-transform: uppercase; padding: 2px 8px; border-radius: 9999px; background: ${String(verdict).toLowerCase().includes('bull') ? '#ECFDF5; color: #047857; border: 1px solid #81D9FF;' : String(verdict).toLowerCase().includes('bear') ? '#FEF2F2; color: #991B1B; border: 1px solid #FECACA;' : '#EFF6FF; color: #1D4ED8; border: 1px solid #BFDBFE;'}">${verdict}${confidence ? ` (${confidence})` : ''}</span>` : ''}
                <div style="display: flex; gap: 14px;">
                    ${momentum ? `<div><span style="color: #64748B;">${tr('aiAssistant.pdfSectionRenderers.momentum', 'MOMENTUM:')}</span> <strong style="color: #0F172A;">${momentum}</strong></div>` : ''}
                    ${strength ? `<div><span style="color: #64748B;">${tr('aiAssistant.pdfSectionRenderers.strength', 'STRENGTH:')}</span> <strong style="color: #0F172A;">${strength}</strong></div>` : ''}
                </div>
            </div>` : ''}
        </div>
    `;
}

export function renderExecutiveSummaryPdf(summaryText, parseInline = (s) => s) {
    if (!summaryText || typeof summaryText !== 'string' || !summaryText.trim()) return '';
    return `
        <div class="pdfBlock" style="background: #F0FDF4; border: 1.5px solid #10B981; border-radius: 8px; padding: 10px 14px; margin-bottom: 12px; page-break-inside: avoid; break-inside: avoid;">
            <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 6px;">
                <span style="background: #10B981; color: #FFFFFF; font-weight: 900; font-size: 9.5px; padding: 2px 7px; border-radius: 4px; text-transform: uppercase; letter-spacing: 0.5px;">${tr('aiAssistant.pdfSectionRenderers.executiveSummary', 'Executive Summary')}</span>
                <span style="font-size: 9px; color: #047857; font-weight: 600;">${tr('aiAssistant.pdfSectionRenderers.coreMarketTakeaways', 'Core Market Takeaways')}</span>
            </div>
            <div style="font-size: 10.5px; line-height: 1.6; color: #064E3B; font-weight: 500;">
                ${parseInline(summaryText.trim())}
            </div>
        </div>
    `;
}

function safePdfVal(val) {
    if (val === null || val === undefined) return '—';
    if (typeof val === 'object') {
        if (val.price !== undefined) return String(val.price);
        if (val.entry_price !== undefined) return String(val.entry_price);
        if (val.value !== undefined) return String(val.value);
        if (val.label !== undefined) return String(val.label);
        if (val.message !== undefined) return String(val.message);
        return Object.values(val).map(v => (typeof v === 'object' ? safePdfVal(v) : v)).join(' ');
    }
    return String(val);
}

export function renderTradeDecisionPdf(decision, parseInline = (s) => s) {
    if (!decision) return '';
    const action = safePdfVal(decision.action || 'BUY').toUpperCase();
    const isBuy = action.includes('BUY');
    const entryPrice = safePdfVal(decision.entry_zone?.entry_price || decision.entry_zone || decision.entry || tr('aiAssistant.pdfSectionRenderers.marketPrice', 'Market Price'));
    const stopLoss = safePdfVal(decision.stop_loss?.price || decision.stop_loss || '—');
    const slReason = safePdfVal(decision.stop_loss?.invalidation_reason || decision.stop_loss?.reason || '');
    const rawTargets = decision.take_profit_targets || decision.targets || {};
    let tp1 = '—', tp2 = '—', tp3 = '—';
    if (Array.isArray(rawTargets)) {
        if (rawTargets[0]) tp1 = safePdfVal(rawTargets[0]);
        if (rawTargets[1]) tp2 = safePdfVal(rawTargets[1]);
        if (rawTargets[2]) tp3 = safePdfVal(rawTargets[2]);
    } else if (typeof rawTargets === 'object') {
        tp1 = safePdfVal(rawTargets.tp1 || rawTargets.target1 || rawTargets.TP1 || Object.values(rawTargets)[0] || '—');
        tp2 = safePdfVal(rawTargets.tp2 || rawTargets.target2 || rawTargets.TP2 || Object.values(rawTargets)[1] || '—');
        tp3 = safePdfVal(rawTargets.tp3 || rawTargets.target3 || rawTargets.TP3 || Object.values(rawTargets)[2] || '—');
    }
    const rrr = safePdfVal(decision.risk_reward_ratio || decision.risk_reward || '1:2.0');
    const rationale = safePdfVal(decision.rationale || '');

    return `
        <div class="pdfBlock" style="background: #FFFFFF; border: 1.5px solid #CBD5E1; border-radius: 8px; padding: 12px 14px; margin-bottom: 12px; page-break-inside: avoid; break-inside: avoid;">
            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #E2E8F0; padding-bottom: 8px; margin-bottom: 10px;">
                <span style="background: ${isBuy ? '#ECFDF5; color: #047857; border: 1px solid #81D9FF;' : '#FEF2F2; color: #991B1B; border: 1px solid #FECACA;'}; font-size: 13px; font-weight: 900; padding: 5px 12px; border-radius: 6px;">
                    ${action.includes('SIGNAL') ? action : tr('aiAssistant.pdfSectionRenderers.actionSignal', '{{action}} SIGNAL', { action })}
                </span>
                <div style="text-align: right;">
                    <div style="font-size: 9px; color: #64748B; font-weight: 700;">${tr('aiAssistant.pdfSectionRenderers.riskReward', 'RISK : REWARD')}</div>
                    <div style="font-size: 15px; font-weight: 900; color: #0F172A;">${rrr}</div>
                </div>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 10px;">
                <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 8px;">
                    <div style="font-size: 9px; font-weight: 700; color: #64748B; text-transform: uppercase;">${tr('aiAssistant.pdfSectionRenderers.entryZone', 'Entry Zone')}</div>
                    <div style="font-size: 14px; font-weight: 800; color: #0F172A; margin-top: 2px;">${entryPrice}</div>
                </div>
                <div style="background: #FEF2F2; border: 1px solid #FECACA; border-radius: 6px; padding: 8px;">
                    <div style="font-size: 9px; font-weight: 700; color: #DC2626; text-transform: uppercase;">${tr('aiAssistant.pdfSectionRenderers.stopLossSL', 'Stop Loss (SL)')}</div>
                    <div style="font-size: 14px; font-weight: 800; color: #DC2626; margin-top: 2px;">${stopLoss}</div>
                    ${slReason ? `<div style="font-size: 8.5px; color: #991B1B; margin-top: 2px;">${parseInline(slReason)}</div>` : ''}
                </div>
            </div>
            <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 8px; margin-bottom: 10px;">
                <div style="font-size: 9.5px; font-weight: 800; color: #047857; text-transform: uppercase; margin-bottom: 6px;">${tr('aiAssistant.pdfSectionRenderers.takeProfitTargets', 'Take Profit Targets')}</div>
                <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px;">
                    <div style="background: #FFFFFF; border: 1px solid #BBF7D0; border-radius: 4px; padding: 6px; text-align: center;">
                        <div style="font-size: 8.5px; color: #64748B;">${tr('aiAssistant.pdfSectionRenderers.tp1Conservative', 'TP 1 (Conservative)')}</div>
                        <div style="font-size: 12px; font-weight: 800; color: #047857; margin-top: 2px;">${tp1}</div>
                    </div>
                    <div style="background: #FFFFFF; border: 1px solid #BBF7D0; border-radius: 4px; padding: 6px; text-align: center;">
                        <div style="font-size: 8.5px; color: #64748B;">${tr('aiAssistant.pdfSectionRenderers.tp2Target', 'TP 2 (Target)')}</div>
                        <div style="font-size: 12px; font-weight: 800; color: #047857; margin-top: 2px;">${tp2}</div>
                    </div>
                    <div style="background: #FFFFFF; border: 1px solid #BBF7D0; border-radius: 4px; padding: 6px; text-align: center;">
                        <div style="font-size: 8.5px; color: #64748B;">${tr('aiAssistant.pdfSectionRenderers.tp3Extended', 'TP 3 (Extended)')}</div>
                        <div style="font-size: 12px; font-weight: 800; color: #047857; margin-top: 2px;">${tp3}</div>
                    </div>
                </div>
            </div>
            ${rationale ? `
            <div style="background: #F0FDF4; border: 1px solid #81D9FF; border-radius: 6px; padding: 8px 10px; font-size: 9.5px; color: #065F46; line-height: 1.5;">
                <strong style="color: #047857;">${tr('aiAssistant.pdfSectionRenderers.tradeRationale', 'Trade Rationale:')}</strong> ${parseInline(rationale)}
            </div>` : ''}
        </div>
    `;
}

export function renderLiveIndicatorsPdf(indicators, parseInline = (s) => s) {
    if (!indicators || typeof indicators !== 'object') return '';
    const entries = Object.entries(indicators).filter(([k, v]) => v !== null && v !== undefined && v !== '');
    if (!entries.length) return '';

    return `
        <div class="pdfBlock" style="background: #FFFFFF; border: 1.5px solid #CBD5E1; border-radius: 8px; padding: 10px 14px; margin-bottom: 12px; page-break-inside: avoid; break-inside: avoid;">
            <div style="font-size: 10.5px; font-weight: 800; color: #475569; text-transform: uppercase; margin-bottom: 8px; border-bottom: 1px solid #E2E8F0; padding-bottom: 4px; display: flex; align-items: center; gap: 5px;">
                <span style="color: #64748B;">📊</span>
                <span>${tr('aiAssistant.pdfSectionRenderers.liveIndicatorsConfluence', 'Live Indicators Confluence')}</span>
            </div>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 8px;">
                ${entries.map(([k, v]) => {
                    let name = k.replace(/_/g, ' ').toUpperCase();
                    let val = '—';
                    let label = '';

                    if (typeof v === 'object' && v !== null) {
                        const period = v.period ? ` (${v.period})` : '';
                        name = `${k.toUpperCase()}${period}`;
                        val = v.value ?? '—';
                        label = v.label || v.signal || '';
                    } else {
                        val = String(v);
                    }

                    const lLower = String(label).toLowerCase();
                    const isBull = lLower.includes('bull') || lLower.includes('buy') || lLower.includes('above') || lLower.includes('oversold');
                    const isBear = lLower.includes('bear') || lLower.includes('sell') || lLower.includes('below') || lLower.includes('overbought');
                    const labelColor = isBull ? '#059669' : (isBear ? '#DC2626' : '#64748B');

                    return `
                        <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 8px 10px; display: flex; flex-direction: column; gap: 3px;">
                            <div style="font-size: 8.5px; font-weight: 700; color: #64748B; text-transform: uppercase;">${parseInline(name)}</div>
                            <div style="font-size: 13px; font-weight: 800; color: #0F172A; margin: 1px 0;">${parseInline(String(val))}</div>
                            ${label ? `<div style="font-size: 9px; font-weight: 800; color: ${labelColor};">${parseInline(label)}</div>` : ''}
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `;
}

export function renderPatternsAndLevelsPdf(patternsDetected, parseInline = (s) => s) {
    if (!patternsDetected || typeof patternsDetected !== 'object') return '';
    const supportLevels = Array.isArray(patternsDetected.support_levels) ? patternsDetected.support_levels : [];
    const resistanceLevels = Array.isArray(patternsDetected.resistance_levels) ? patternsDetected.resistance_levels : [];
    const chartPatterns = Array.isArray(patternsDetected.chart_patterns) ? patternsDetected.chart_patterns : [];

    if (!supportLevels.length && !resistanceLevels.length && !chartPatterns.length) return '';

    return `
        <div class="pdfBlock" style="background: #FFFFFF; border: 1.5px solid #CBD5E1; border-radius: 8px; padding: 10px 14px; margin-bottom: 12px; page-break-inside: avoid; break-inside: avoid;">
            <div style="font-size: 10.5px; font-weight: 800; color: #475569; text-transform: uppercase; margin-bottom: 8px; border-bottom: 1px solid #E2E8F0; padding-bottom: 4px; display: flex; align-items: center; gap: 5px;">
                <span style="color: #D97706;">📐</span>
                <span>${tr('aiAssistant.pdfSectionRenderers.keyStructureDetectedPatterns', 'Key Structure & Detected Patterns')}</span>
            </div>
            <div style="display: flex; flex-wrap: wrap; gap: 6px;">
                ${supportLevels.map((lvl) => {
                    const txt = typeof lvl === 'object' ? (lvl.price_zone || lvl.price || lvl.level || lvl.name || lvl.text || '') : String(lvl);
                    return `<span style="background: #ECFDF5; border: 1px solid #81D9FF; color: #047857; font-size: 8.5px; font-weight: 700; padding: 4px 8px; border-radius: 5px;">▲ Support: ${parseInline(txt)}</span>`;
                }).join('')}
                ${resistanceLevels.map((lvl) => {
                    const txt = typeof lvl === 'object' ? (lvl.price_zone || lvl.price || lvl.level || lvl.name || lvl.text || '') : String(lvl);
                    return `<span style="background: #FEF2F2; border: 1px solid #FECACA; color: #991B1B; font-size: 8.5px; font-weight: 700; padding: 4px 8px; border-radius: 5px;">▼ Resistance: ${parseInline(txt)}</span>`;
                }).join('')}
                ${chartPatterns.map((pat) => {
                    const txt = typeof pat === 'object' ? (pat.name || pat.pattern || pat.text || '') : String(pat);
                    return `<span style="background: #ECFDF5; border: 1px solid #81D9FF; color: #047857; font-size: 8.5px; font-weight: 700; padding: 4px 8px; border-radius: 5px;">◆ Pattern: ${parseInline(txt)}</span>`;
                }).join('')}
            </div>
        </div>
    `;
}

// ─── Technical Key Levels & Pivot Breakdown + Indicators Summary (Forex Widgets) ─────
export function renderForexWidgetsPdf(widgets, parseInline = (s) => s) {
    if (!widgets || typeof widgets !== 'object') return '';
    const keyLevels = widgets.key_levels?.levels || (Array.isArray(widgets.key_levels) ? widgets.key_levels : null);
    const technicalSignals = widgets.technical_signals?.signals || (Array.isArray(widgets.technical_signals) ? widgets.technical_signals : null);

    if ((!keyLevels || !keyLevels.length) && (!technicalSignals || !technicalSignals.length)) return '';

    let keyLevelsHtml = '';
    if (keyLevels && keyLevels.length > 0) {
        keyLevelsHtml = `
            <div class="pdfBlock" style="background: #FFFFFF; border: 1.5px solid #CBD5E1; border-radius: 8px; padding: 10px 14px; margin-bottom: 12px; page-break-inside: avoid; break-inside: avoid;">
                <div style="font-size: 10px; font-weight: 800; color: #475569; text-transform: uppercase; margin-bottom: 8px; border-bottom: 1px solid #E2E8F0; padding-bottom: 4px; display: flex; align-items: center; gap: 5px;">
                    <span style="color: #64748B;">⚡</span>
                    <span>${tr('aiAssistant.pdfSectionRenderers.technicalKeyLevelsPivotBreakdown', 'Technical Key Levels & Pivot Breakdown')}</span>
                </div>
                <div style="display: flex; flex-wrap: wrap; gap: 6px;">
                    ${keyLevels.map((lvl) => {
                        const type = lvl.type || tr('aiAssistant.pdfSectionRenderers.pivot', 'Pivot');
                        const price = lvl.price_zone || lvl.price || lvl.level || '—';
                        const rationale = lvl.rationale ? ` (${lvl.rationale})` : '';
                        const tLower = type.toLowerCase();
                        const isSupport = tLower.includes('support') || tLower.includes('s1') || tLower.includes('s2') || tLower.includes('s3');
                        const isPivot = tLower.includes('pivot') || tLower.includes('pp');

                        const bg = isSupport ? '#ECFDF5' : (isPivot ? '#FFFBEB' : '#FEF2F2');
                        const border = isSupport ? '#81D9FF' : (isPivot ? '#FDE68A' : '#FECACA');
                        const text = isSupport ? '#047857' : (isPivot ? '#B45309' : '#991B1B');

                        return `
                            <span style="background: ${bg}; border: 1px solid ${border}; color: ${text}; font-size: 8.5px; font-weight: 600; padding: 4px 8px; border-radius: 5px; line-height: 1.35; display: inline-block;">
                                <strong>${parseInline(type)}:</strong> ${price}${rationale ? `<span style="font-size: 8px; opacity: 0.85;">${parseInline(rationale)}</span>` : ''}
                            </span>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    }

    let signalsHtml = '';
    if (technicalSignals && technicalSignals.length > 0) {
        signalsHtml = `
            <div class="pdfBlock" style="background: #FFFFFF; border: 1.5px solid #CBD5E1; border-radius: 8px; padding: 10px 14px; margin-bottom: 12px; page-break-inside: avoid; break-inside: avoid;">
                <div style="font-size: 10px; font-weight: 800; color: #475569; text-transform: uppercase; margin-bottom: 8px; border-bottom: 1px solid #E2E8F0; padding-bottom: 4px; display: flex; align-items: center; gap: 5px;">
                    <span style="color: #64748B;">📊</span>
                    <span>${tr('aiAssistant.pdfSectionRenderers.technicalIndicatorsSignalsSummary', 'Technical Indicators Signals Summary')}</span>
                </div>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 8px;">
                    ${technicalSignals.map((sig) => {
                        const indicator = sig.indicator || tr('aiAssistant.pdfSectionRenderers.indicator', 'Indicator');
                        const val = sig.value ?? '—';
                        const signal = sig.signal || '';
                        const sLower = signal.toLowerCase();
                        const isBull = sLower.includes('bull') || sLower.includes('above') || sLower.includes('buy');
                        const isBear = sLower.includes('bear') || sLower.includes('below') || sLower.includes('sell');
                        const sigColor = isBull ? '#059669' : (isBear ? '#DC2626' : '#64748B');

                        return `
                            <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 8px 10px; display: flex; flex-direction: column; gap: 3px;">
                                <div style="font-size: 8.5px; font-weight: 700; color: #64748B; text-transform: uppercase;">${parseInline(indicator)}</div>
                                <div style="font-size: 13px; font-weight: 800; color: #0F172A; margin: 1px 0;">${parseInline(String(val))}</div>
                                ${signal ? `<div style="font-size: 9px; font-weight: 800; color: ${sigColor};">${parseInline(signal)}</div>` : ''}
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    }

    return `${keyLevelsHtml}${signalsHtml}`;
}

export function renderRiskFlagsPdf(riskFlags, parseInline = (s) => s) {
    if (!riskFlags || !Array.isArray(riskFlags) || !riskFlags.length) return '';

    return `
        <div class="pdfBlock" style="background: #FFFBEB; border: 1.5px solid #FCD34D; border-radius: 8px; padding: 10px 14px; margin-bottom: 12px; page-break-inside: avoid; break-inside: avoid;">
            <div style="font-size: 11px; font-weight: 800; color: #92400E; text-transform: uppercase; margin-bottom: 6px; display: flex; align-items: center; gap: 6px;">
                <span>⚠️</span>
                <span>${tr('aiAssistant.pdfSectionRenderers.riskVolatilityAdvisories', 'Risk & Volatility Advisories')}</span>
            </div>
            <div style="display: flex; flex-direction: column; gap: 4px;">
                ${riskFlags.map((flag) => {
                    const txt = typeof flag === 'object' ? (flag.message || flag.flag || flag.description || JSON.stringify(flag)) : String(flag);
                    return `
                        <div style="font-size: 9.5px; color: #78350F; line-height: 1.4;">
                            • ${parseInline(txt)}
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `;
}

export function renderMacroNewsPdf(news, parseInline = (s) => s) {
    if (!news) return '';
    let items = [];
    let answer = '';

    if (Array.isArray(news)) {
        items = news;
    } else if (typeof news === 'object') {
        answer = news.answer || news.synthesis || news.summary || '';
        if (Array.isArray(news.articles)) {
            items = news.articles;
        } else if (Array.isArray(news.results)) {
            items = news.results;
        } else if (Array.isArray(news.news)) {
            items = news.news;
        } else if (Array.isArray(news.results_content)) {
            items = news.results_content.map((c, i) => {
                const txt = typeof c === 'string' ? c : JSON.stringify(c);
                let src = tr('aiAssistant.pdfSectionRenderers.macroIntelligence', 'Macro Intelligence');
                const m = txt.match(/Source:\s*([^\n\(\)]+)/i);
                if (m) src = m[1].trim();
                const clean = txt
                    .replace(/Source:\s*[^\n\(\)]+/gi, '')
                    .replace(/\(click to enlarge\)/gi, '')
                    .replace(/\\n/g, ' ')
                    .trim();
                const first = clean.split(/\.\s+/)[0];
                const title = first.length > 95 ? first.slice(0, 92) + '...' : first;

                let sentiment = 'Neutral';
                const lower = clean.toLowerCase();
                if (lower.includes('advancing') || lower.includes('gain') || lower.includes('bullish') || lower.includes('rally') || lower.includes('higher') || lower.includes('strong')) {
                    sentiment = 'Bullish';
                } else if (lower.includes('decline') || lower.includes('fall') || lower.includes('bearish') || lower.includes('lower') || lower.includes('drop') || lower.includes('weak') || lower.includes('pressure')) {
                    sentiment = 'Bearish';
                }

                return {
                    title: title || `Market Catalyst #${i + 1}`,
                    source: src,
                    sentiment,
                    summary: clean,
                    url: null
                };
            });
        }
    }

    if (!items.length && !answer) return '';

    return `
        <div class="pdfSectionCard" style="background: #FFFFFF; border: 1.5px solid #E2E8F0; border-radius: 8px; padding: 12px 14px; margin-bottom: 12px;">
            <div style="font-size: 12px; font-weight: 800; color: #0F172A; text-transform: uppercase; margin-bottom: 8px; border-bottom: 1px solid #E2E8F0; padding-bottom: 6px; display: flex; align-items: center; gap: 6px;">
                <span style="color: #10B981;">📰</span>
                <span>${tr('aiAssistant.pdfSectionRenderers.macroFundamentalMarketNews', 'Macro & Fundamental Market News')}</span>
            </div>
            ${answer ? `<div class="pdfBlock" style="background: #F0FDF4; border: 1px solid #BBF7D0; border-radius: 6px; padding: 8px 10px; margin-bottom: 10px; font-size: 10px; color: #065F46; line-height: 1.5; page-break-inside: avoid; break-inside: avoid;"><strong style="color: #047857;">${tr('aiAssistant.pdfSectionRenderers.catalystSynthesis', 'Catalyst Synthesis:')}</strong> ${parseInline(answer)}</div>` : ''}
            ${items.map((it, idx) => {
                const title = it.title || it.headline || it.name || tr('aiAssistant.pdfSectionRenderers.marketCatalystN', 'Market Catalyst #{{n}}', { n: idx + 1 });
                const source = it.source || it.publisher || it.site || tr('aiAssistant.pdfSectionRenderers.financialFeed', 'Financial Feed');
                const sentiment = it.sentiment || 'Neutral';
                const summary = it.summary || it.snippet || it.description || it.content || it.body || '';
                const url = it.url || it.link || '';
                const sLower = String(sentiment).toLowerCase();
                const sentimentColor = sLower.includes('bear') ? '#DC2626' : (sLower.includes('bull') ? '#059669' : '#475569');
                const sentimentBg = sLower.includes('bear') ? '#FEF2F2' : (sLower.includes('bull') ? '#ECFDF5' : '#F1F5F9');
                const sentimentBorder = sLower.includes('bear') ? '#FECACA' : (sLower.includes('bull') ? '#81D9FF' : '#E2E8F0');

                return `
                    <div class="pdfNewsItem" style="border-bottom: 1px solid #F1F5F9; padding-bottom: 9px; margin-bottom: 9px; page-break-inside: avoid; break-inside: avoid;">
                        <div style="display: flex; justify-content: space-between; align-items: center; font-size: 9px; margin-bottom: 4px;">
                            <span style="font-weight: 700; color: #64748B; text-transform: uppercase;">${parseInline(source)}</span>
                            <span style="font-weight: 800; font-size: 8.5px; color: ${sentimentColor}; background: ${sentimentBg}; border: 1px solid ${sentimentBorder}; padding: 1px 6px; border-radius: 4px; text-transform: uppercase;">${sentiment}</span>
                        </div>
                        <div style="font-size: 11px; font-weight: 800; color: #0F172A; margin-bottom: 4px; line-height: 1.4;">
                            ${url ? `<a href="${url}" style="color: #0F172A; text-decoration: none;">${parseInline(title)} ↗</a>` : parseInline(title)}
                        </div>
                        ${summary ? `<div style="font-size: 9.5px; color: #334155; line-height: 1.55;">${parseInline(summary)}</div>` : ''}
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

export function renderCalendarPdf(cal, parseInline = (s) => s) {
    if (!cal) return '';
    const events = Array.isArray(cal) ? cal : (Array.isArray(cal?.data) ? cal.data : []);
    if (!events.length) return '';

    return `
        <div class="pdfSectionCard" style="background: #FFFFFF; border: 1.5px solid #E2E8F0; border-radius: 8px; padding: 12px 14px; margin-bottom: 12px;">
            <div style="font-size: 12px; font-weight: 800; color: #0F172A; text-transform: uppercase; margin-bottom: 8px; border-bottom: 1px solid #E2E8F0; padding-bottom: 6px; display: flex; align-items: center; gap: 6px;">
                <span style="color: #3B82F6;">📅</span>
                <span>${tr('aiAssistant.pdfSectionRenderers.highImpactEconomicCalendarEvents', 'High-Impact Economic Calendar Events')}</span>
            </div>
            <table class="pdfTable" style="width: 100%; border-collapse: collapse; font-size: 9.5px;">
                <thead>
                    <tr style="background: #F8FAFC; border-bottom: 1.5px solid #CBD5E1;">
                        <th style="padding: 6px 8px; text-align: left; color: #475569; font-size: 8.5px; font-weight: 700;">${tr('aiAssistant.pdfSectionRenderers.timeDate', 'TIME / DATE')}</th>
                        <th style="padding: 6px 8px; text-align: left; color: #475569; font-size: 8.5px; font-weight: 700;">${tr('aiAssistant.pdfSectionRenderers.impact', 'IMPACT')}</th>
                        <th style="padding: 6px 8px; text-align: left; color: #475569; font-size: 8.5px; font-weight: 700;">${tr('aiAssistant.pdfSectionRenderers.event', 'EVENT')}</th>
                        <th style="padding: 6px 8px; text-align: left; color: #475569; font-size: 8.5px; font-weight: 700;">${tr('aiAssistant.pdfSectionRenderers.currency', 'CURRENCY')}</th>
                        <th style="padding: 6px 8px; text-align: right; color: #475569; font-size: 8.5px; font-weight: 700;">${tr('aiAssistant.pdfSectionRenderers.actual', 'ACTUAL')}</th>
                        <th style="padding: 6px 8px; text-align: right; color: #475569; font-size: 8.5px; font-weight: 700;">${tr('aiAssistant.pdfSectionRenderers.forecast', 'FORECAST')}</th>
                        <th style="padding: 6px 8px; text-align: right; color: #475569; font-size: 8.5px; font-weight: 700;">${tr('aiAssistant.pdfSectionRenderers.previous', 'PREVIOUS')}</th>
                    </tr>
                </thead>
                <tbody>
                    ${events.map(ev => {
                        const time = ev.time || ev.date || '—';
                        const impact = String(ev.impact || 'Medium').toUpperCase();
                        const isHigh = impact.includes('HIGH');
                        const isMed = impact.includes('MED');
                        const impactColor = isHigh ? '#DC2626' : (isMed ? '#D97706' : '#2563EB');
                        const impactBg = isHigh ? '#FEF2F2' : (isMed ? '#FFFBEB' : '#EFF6FF');
                        const eventName = ev.event || ev.title || ev.name || tr('aiAssistant.pdfSectionRenderers.economicRelease', 'Economic Release');
                        const country = ev.country || ev.currency || '—';
                        const actual = ev.actual ?? '—';
                        const forecast = ev.forecast ?? '—';
                        const previous = ev.previous ?? '—';

                        return `
                            <tr class="pdfCalendarRow" style="border-bottom: 1px solid #F1F5F9; page-break-inside: avoid; break-inside: avoid;">
                                <td style="padding: 5px 8px; color: #64748B;">${parseInline(time)}</td>
                                <td style="padding: 5px 8px;"><span style="background: ${impactBg}; color: ${impactColor}; font-weight: 800; font-size: 8px; padding: 2px 5px; border-radius: 3px;">${impact}</span></td>
                                <td style="padding: 5px 8px; color: #0F172A; font-weight: 700;">${parseInline(eventName)}</td>
                                <td style="padding: 5px 8px; color: #475569; font-weight: 600;">${country}</td>
                                <td style="padding: 5px 8px; text-align: right; color: #0F172A; font-weight: 800;">${actual}</td>
                                <td style="padding: 5px 8px; text-align: right; color: #64748B;">${forecast}</td>
                                <td style="padding: 5px 8px; text-align: right; color: #64748B;">${previous}</td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        </div>
    `;
}
