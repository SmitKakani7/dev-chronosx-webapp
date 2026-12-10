import { tr } from '@/lib/i18n';
/**
 * Vision Analysis Section Renderers for AI Assistant PDF Exports
 * Provides structured, institutional-grade cards for all 10 chart vision sections:
 * - Overall Trend
 * - Market Structure & Swing Sequence
 * - Support & Resistance Levels (with interaction history & observations)
 * - Supply & Demand Zones (with acceptance/rejection evidence & FVGs)
 * - Trader Actionable Zones (Entry Zone, Stop Loss, Target Zone)
 * - Volatility & Price Behavior
 * - Session Behavior (Opening, Mid, Late Session phases)
 * - Market Mood & Sentiment
 * - Candlestick Behavior (individual observations & context)
 * - Chart Patterns & Structural Formations
 */

export function renderVisionSectionCard(title, sectionKey, sectionData, parseInline = (s) => s) {
    if (!sectionData) return '';
    let bodyHtml = '';

    if (typeof sectionData === 'string') {
        bodyHtml = `<div style="font-size: 8.5px; line-height: 1.45; color: #334155;">${parseInline(sectionData)}</div>`;
    } else if (typeof sectionData === 'object') {
        switch (sectionKey) {
            case 'overall_trend': {
                const trendType = sectionData.trend_type || tr('aiAssistant.pdfVisionSectionRenderers.ranging', 'Ranging');
                const trendStrength = sectionData.trend_strength || '';
                const desc = sectionData.description || '';
                const obs = sectionData.key_observation || '';
                const tLower = String(trendType).toLowerCase();
                const isBull = tLower.includes('bull');
                const isBear = tLower.includes('bear');
                const badgeBg = isBull ? '#ECFDF5' : (isBear ? '#FEF2F2' : '#FFFBEB');
                const badgeColor = isBull ? '#047857' : (isBear ? '#DC2626' : '#B45309');
                const badgeBorder = isBull ? '#A7F3D0' : (isBear ? '#FECACA' : '#FDE68A');

                bodyHtml = `
                    <div style="display: flex; gap: 5px; align-items: center; margin-bottom: 5px; flex-wrap: wrap;">
                        <span style="background: ${badgeBg}; color: ${badgeColor}; border: 1px solid ${badgeBorder}; font-size: 8px; font-weight: 800; padding: 2px 6px; border-radius: 3px; text-transform: uppercase;">${parseInline(trendType)}</span>
                        ${trendStrength ? `<span style="background: #F1F5F9; color: #475569; border: 1px solid #CBD5E1; font-size: 8px; font-weight: 700; padding: 2px 6px; border-radius: 3px;">${tr('aiAssistant.pdfVisionSectionRenderers.strength', 'Strength: {{v}}', { v: parseInline(trendStrength) })}</span>` : ''}
                    </div>
                    ${desc ? `<div style="font-size: 8.5px; line-height: 1.4; color: #334155; margin-bottom: 4px;">${parseInline(desc)}</div>` : ''}
                    ${obs ? `<div style="font-size: 8px; line-height: 1.35; color: #0369A1; background: #F0F9FF; border-left: 2.5px solid #0284C7; padding: 3px 6px;"><strong>${tr('aiAssistant.pdfVisionSectionRenderers.observation', 'Observation:')}</strong> ${parseInline(obs)}</div>` : ''}
                `;
                break;
            }

            case 'market_structure': {
                const state = sectionData.structure_state || '';
                const swing = sectionData.swing_sequence || {};
                const swingHigh = swing.recent_swing_high || sectionData.recent_swing_high || '';
                const swingLow = swing.recent_swing_low || sectionData.recent_swing_low || '';
                const pattern = swing.higher_high_lower_high_pattern || sectionData.pattern || '';
                const desc = sectionData.description || '';

                bodyHtml = `
                    ${state ? `
                        <div style="margin-bottom: 5px;">
                            <span style="background: #FFFBEB; color: #B45309; border: 1px solid #FDE68A; font-size: 8px; font-weight: 800; padding: 2px 6px; border-radius: 3px; text-transform: uppercase;">${tr('aiAssistant.pdfVisionSectionRenderers.structure', 'Structure: {{v}}', { v: parseInline(state) })}</span>
                        </div>
                    ` : ''}
                    ${(swingHigh || swingLow) ? `
                        <div style="display: flex; gap: 5px; margin-bottom: 5px;">
                            ${swingHigh ? `<div style="flex: 1; background: #FEF2F2; border: 1px solid #FECACA; border-radius: 3px; padding: 3px 5px; font-size: 8px;"><span style="color: #991B1B; font-weight: 700;">${tr('aiAssistant.pdfVisionSectionRenderers.swingHigh', 'Swing High:')}</span> <strong style="color: #DC2626;">${parseInline(String(swingHigh))}</strong></div>` : ''}
                            ${swingLow ? `<div style="flex: 1; background: #ECFDF5; border: 1px solid #A7F3D0; border-radius: 3px; padding: 3px 5px; font-size: 8px;"><span style="color: #065F46; font-weight: 700;">${tr('aiAssistant.pdfVisionSectionRenderers.swingLow', 'Swing Low:')}</span> <strong style="color: #059669;">${parseInline(String(swingLow))}</strong></div>` : ''}
                        </div>
                    ` : ''}
                    ${pattern ? `<div style="font-size: 8px; color: #047857; margin-bottom: 3px;"><strong>${tr('aiAssistant.pdfVisionSectionRenderers.pattern', 'Pattern:')}</strong> ${parseInline(pattern)}</div>` : ''}
                    ${desc ? `<div style="font-size: 8.5px; line-height: 1.4; color: #334155;">${parseInline(desc)}</div>` : ''}
                `;
                break;
            }

            case 'support_and_resistance': {
                const supports = Array.isArray(sectionData.support_levels) ? sectionData.support_levels : [];
                const resistances = Array.isArray(sectionData.resistance_levels) ? sectionData.resistance_levels : [];

                if (supports.length > 0 || resistances.length > 0) {
                    bodyHtml = `
                        <div style="display: flex; flex-direction: column; gap: 5px;">
                            ${supports.map((sup) => {
                                const label = sup.level_description || sup.price || sup.level || tr('aiAssistant.pdfVisionSectionRenderers.support', 'Support');
                                const beh = sup.behavior_type || '';
                                const hist = sup.interaction_history || '';
                                const obs = sup.observations || '';
                                return `
                                    <div style="background: #ECFDF5; border: 1px solid #A7F3D0; border-left: 2.5px solid #10B981; border-radius: 4px; padding: 4px 6px;">
                                        <div style="display: flex; gap: 4px; align-items: center; margin-bottom: 2px;">
                                            <span style="background: #10B981; color: #FFFFFF; font-size: 7.5px; font-weight: 800; padding: 1px 4px; border-radius: 2px;">${tr('aiAssistant.pdfVisionSectionRenderers.support', 'SUPPORT: {{v}}', { v: parseInline(String(label)) })}</span>
                                            ${beh ? `<span style="background: rgba(16, 185, 129, 0.2); color: #047857; font-size: 7px; font-weight: 700; padding: 1px 3px; border-radius: 2px;">${parseInline(beh)}</span>` : ''}
                                        </div>
                                        ${hist ? `<div style="font-size: 7.5px; color: #334155; line-height: 1.3;"><strong>${tr('aiAssistant.pdfVisionSectionRenderers.interaction', 'Interaction:')}</strong> ${parseInline(hist)}</div>` : ''}
                                        ${obs ? `<div style="font-size: 7.5px; color: #334155; line-height: 1.3;"><strong>${tr('aiAssistant.pdfVisionSectionRenderers.observation', 'Observation:')}</strong> ${parseInline(obs)}</div>` : ''}
                                    </div>
                                `;
                            }).join('')}
                            ${resistances.map((res) => {
                                const label = res.level_description || res.price || res.level || tr('aiAssistant.pdfVisionSectionRenderers.resistance', 'Resistance');
                                const beh = res.behavior_type || '';
                                const hist = res.interaction_history || '';
                                const obs = res.observations || '';
                                return `
                                    <div style="background: #FEF2F2; border: 1px solid #FECACA; border-left: 2.5px solid #EF4444; border-radius: 4px; padding: 4px 6px;">
                                        <div style="display: flex; gap: 4px; align-items: center; margin-bottom: 2px;">
                                            <span style="background: #EF4444; color: #FFFFFF; font-size: 7.5px; font-weight: 800; padding: 1px 4px; border-radius: 2px;">${tr('aiAssistant.pdfVisionSectionRenderers.resistance', 'RESISTANCE: {{v}}', { v: parseInline(String(label)) })}</span>
                                            ${beh ? `<span style="background: rgba(239, 68, 68, 0.2); color: #991B1B; font-size: 7px; font-weight: 700; padding: 1px 3px; border-radius: 2px;">${parseInline(beh)}</span>` : ''}
                                        </div>
                                        ${hist ? `<div style="font-size: 7.5px; color: #334155; line-height: 1.3;"><strong>${tr('aiAssistant.pdfVisionSectionRenderers.interaction', 'Interaction:')}</strong> ${parseInline(hist)}</div>` : ''}
                                        ${obs ? `<div style="font-size: 7.5px; color: #334155; line-height: 1.3;"><strong>${tr('aiAssistant.pdfVisionSectionRenderers.observation', 'Observation:')}</strong> ${parseInline(obs)}</div>` : ''}
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    `;
                } else {
                    bodyHtml = renderGenericFallback(sectionData, parseInline);
                }
                break;
            }

            case 'supply_and_demand_zones': {
                const demands = Array.isArray(sectionData.demand_zones) ? sectionData.demand_zones : [];
                const supplies = Array.isArray(sectionData.supply_zones) ? sectionData.supply_zones : [];
                const fvgs = Array.isArray(sectionData.fair_value_gaps) ? sectionData.fair_value_gaps : [];

                if (demands.length > 0 || supplies.length > 0 || fvgs.length > 0) {
                    bodyHtml = `
                        <div style="display: flex; flex-direction: column; gap: 5px;">
                            ${demands.map((dz) => `
                                <div style="background: #ECFDF5; border: 1px solid #A7F3D0; border-left: 2.5px solid #10B981; border-radius: 4px; padding: 4px 6px;">
                                    <div style="font-size: 8px; font-weight: 700; color: #047857;">${tr('aiAssistant.pdfVisionSectionRenderers.demandZone', 'Demand Zone: {{v}}', { v: parseInline(dz.zone_location || dz.price_range || tr('aiAssistant.pdfVisionSectionRenderers.active', 'Active')) })}</div>
                                    ${dz.acceptance_evidence ? `<div style="font-size: 7.5px; color: #334155; line-height: 1.3;"><strong>${tr('aiAssistant.pdfVisionSectionRenderers.evidence', 'Evidence:')}</strong> ${parseInline(dz.acceptance_evidence)}</div>` : ''}
                                    <div style="display: flex; gap: 4px; margin-top: 2px;">
                                        <span style="font-size: 7px; background: rgba(16, 185, 129, 0.2); color: #047857; padding: 1px 4px; border-radius: 2px; font-weight: 600;">${tr('aiAssistant.pdfVisionSectionRenderers.status', 'Status: {{v}}', { v: parseInline(dz.current_status || tr('aiAssistant.pdfVisionSectionRenderers.active', 'Active')) })}</span>
                                        ${dz.interaction_count ? `<span style="font-size: 7px; background: #F1F5F9; color: #475569; padding: 1px 4px; border-radius: 2px;">${parseInline(String(dz.interaction_count))} Tests</span>` : ''}
                                    </div>
                                </div>
                            `).join('')}
                            ${supplies.map((sz) => `
                                <div style="background: #FEF2F2; border: 1px solid #FECACA; border-left: 2.5px solid #EF4444; border-radius: 4px; padding: 4px 6px;">
                                    <div style="font-size: 8px; font-weight: 700; color: #991B1B;">${tr('aiAssistant.pdfVisionSectionRenderers.supplyZone', 'Supply Zone: {{v}}', { v: parseInline(sz.zone_location || sz.price_range || tr('aiAssistant.pdfVisionSectionRenderers.active', 'Active')) })}</div>
                                    ${sz.rejection_evidence ? `<div style="font-size: 7.5px; color: #334155; line-height: 1.3;"><strong>${tr('aiAssistant.pdfVisionSectionRenderers.evidence', 'Evidence:')}</strong> ${parseInline(sz.rejection_evidence)}</div>` : ''}
                                    <div style="display: flex; gap: 4px; margin-top: 2px;">
                                        <span style="font-size: 7px; background: rgba(239, 68, 68, 0.2); color: #991B1B; padding: 1px 4px; border-radius: 2px; font-weight: 600;">${tr('aiAssistant.pdfVisionSectionRenderers.status', 'Status: {{v}}', { v: parseInline(sz.current_status || tr('aiAssistant.pdfVisionSectionRenderers.active', 'Active')) })}</span>
                                        ${sz.interaction_count ? `<span style="font-size: 7px; background: #F1F5F9; color: #475569; padding: 1px 4px; border-radius: 2px;">${parseInline(String(sz.interaction_count))} Tests</span>` : ''}
                                    </div>
                                </div>
                            `).join('')}
                            ${fvgs.map((fvg) => `
                                <div style="background: #F0FDF4; border: 1px dashed #10B981; border-radius: 3px; padding: 3px 5px;">
                                    <div style="font-size: 7.5px; font-weight: 700; color: #065F46;">${tr('aiAssistant.pdfVisionSectionRenderers.fvg', 'FVG: {{v}}', { v: parseInline(fvg.location || tr('aiAssistant.pdfVisionSectionRenderers.imbalance', 'Imbalance')) })}</div>
                                    <div style="display: flex; gap: 4px; margin-top: 2px;">
                                        ${fvg.gap_direction ? `<span style="font-size: 7px; background: #DBEAFE; color: #1D4ED8; padding: 1px 3px; border-radius: 2px;">${parseInline(fvg.gap_direction)}</span>` : ''}
                                        ${fvg.probable_fill_direction ? `<span style="font-size: 7px; background: #F1F5F9; color: #475569; padding: 1px 3px; border-radius: 2px;">${tr('aiAssistant.pdfVisionSectionRenderers.fill', 'Fill: {{v}}', { v: parseInline(fvg.probable_fill_direction) })}</span>` : ''}
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    `;
                } else {
                    bodyHtml = renderGenericFallback(sectionData, parseInline);
                }
                break;
            }

            case 'trader_actionable_zones': {
                const entry = sectionData.entry_zone || {};
                const stopLoss = sectionData.stop_loss_zone || {};
                const target = sectionData.target_imbalance_zone || sectionData.target_zone || {};

                if (entry.level_range || stopLoss.level || target.level_range) {
                    bodyHtml = `
                        <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                            ${entry.level_range ? `
                                <div style="flex: 1 1 0; min-width: 120px; background: #ECFDF5; border: 1px solid #A7F3D0; border-left: 2.5px solid #10B981; border-radius: 4px; padding: 4px 6px;">
                                    <div style="font-size: 8px; font-weight: 800; color: #047857;">${tr('aiAssistant.pdfVisionSectionRenderers.entryZoneUpper', 'ENTRY ZONE')}</div>
                                    <div style="font-size: 10px; font-weight: 800; color: #065F46; margin: 2px 0;">${parseInline(entry.level_range)}</div>
                                    ${entry.trigger_condition ? `<div style="font-size: 7.5px; color: #334155; line-height: 1.3;"><strong>${tr('aiAssistant.pdfVisionSectionRenderers.trigger', 'Trigger:')}</strong> ${parseInline(entry.trigger_condition)}</div>` : ''}
                                    ${entry.confluence_factors ? `<div style="font-size: 7px; color: #64748B; margin-top: 1px;"><strong>${tr('aiAssistant.pdfVisionSectionRenderers.confluence', 'Confluence:')}</strong> ${parseInline(entry.confluence_factors)}</div>` : ''}
                                </div>
                            ` : ''}
                            ${stopLoss.level ? `
                                <div style="flex: 1 1 0; min-width: 120px; background: #FEF2F2; border: 1px solid #FECACA; border-left: 2.5px solid #EF4444; border-radius: 4px; padding: 4px 6px;">
                                    <div style="font-size: 8px; font-weight: 800; color: #DC2626;">${tr('aiAssistant.pdfVisionSectionRenderers.stopLossUpper', 'STOP LOSS')}</div>
                                    <div style="font-size: 10px; font-weight: 800; color: #991B1B; margin: 2px 0;">${parseInline(stopLoss.level)}</div>
                                    ${stopLoss.invalidation_reason ? `<div style="font-size: 7.5px; color: #334155; line-height: 1.3;"><strong>${tr('aiAssistant.pdfVisionSectionRenderers.invalidation', 'Invalidation:')}</strong> ${parseInline(stopLoss.invalidation_reason)}</div>` : ''}
                                </div>
                            ` : ''}
                            ${target.level_range ? `
                                <div style="flex: 1 1 0; min-width: 120px; background: #F0FDF4; border: 1px solid #86EFAC; border-left: 2.5px solid #16A34A; border-radius: 4px; padding: 4px 6px;">
                                    <div style="font-size: 8px; font-weight: 800; color: #16A34A;">${tr('aiAssistant.pdfVisionSectionRenderers.targetZoneUpper', 'TARGET ZONE')}</div>
                                    <div style="font-size: 10px; font-weight: 800; color: #14532D; margin: 2px 0;">${parseInline(target.level_range)}</div>
                                    ${target.target_type ? `<div style="font-size: 7.5px; color: #334155; line-height: 1.3;"><strong>${tr('aiAssistant.pdfVisionSectionRenderers.type', 'Type:')}</strong> ${parseInline(target.target_type)}</div>` : ''}
                                </div>
                            ` : ''}
                        </div>
                    `;
                } else {
                    bodyHtml = renderGenericFallback(sectionData, parseInline);
                }
                break;
            }

            case 'volatility_and_price_behavior': {
                const vState = sectionData.volatility_state || '';
                const phase = sectionData.expansion_contraction_phase || '';
                const character = sectionData.price_movement_character || '';
                const desc = sectionData.description || '';

                bodyHtml = `
                    <div style="display: flex; gap: 4px; flex-wrap: wrap; margin-bottom: 4px;">
                        ${vState ? `<span style="background: #FFFBEB; color: #B45309; border: 1px solid #FDE68A; font-size: 7.5px; font-weight: 700; padding: 1px 5px; border-radius: 3px;">${tr('aiAssistant.pdfVisionSectionRenderers.volatility', 'Volatility: {{v}}', { v: parseInline(vState) })}</span>` : ''}
                        ${phase ? `<span style="background: #EFF6FF; color: #1D4ED8; border: 1px solid #BFDBFE; font-size: 7.5px; font-weight: 700; padding: 1px 5px; border-radius: 3px;">${parseInline(phase)}</span>` : ''}
                        ${character ? `<span style="background: #F1F5F9; color: #475569; border: 1px solid #CBD5E1; font-size: 7.5px; font-weight: 700; padding: 1px 5px; border-radius: 3px;">${parseInline(character)}</span>` : ''}
                    </div>
                    ${desc ? `<div style="font-size: 8.5px; line-height: 1.4; color: #334155;">${parseInline(desc)}</div>` : ''}
                `;
                break;
            }

            case 'session_behavior': {
                const op = sectionData.opening_phase || '';
                const mid = sectionData.mid_session || '';
                const late = sectionData.late_session || '';
                const desc = sectionData.description || '';

                bodyHtml = `
                    ${(op || mid || late) ? `
                        <div style="display: flex; flex-direction: column; gap: 3px; margin-bottom: 4px;">
                            ${op ? `<div style="font-size: 8px; background: #FFFFFF; border: 1px solid #E2E8F0; padding: 2px 5px; border-radius: 3px;"><strong style="color: #64748B;">${tr('aiAssistant.pdfVisionSectionRenderers.openingPhase', 'Opening Phase:')}</strong> <span style="color: #0F172A; font-weight: 600;">${parseInline(op)}</span></div>` : ''}
                            ${mid ? `<div style="font-size: 8px; background: #FFFFFF; border: 1px solid #E2E8F0; padding: 2px 5px; border-radius: 3px;"><strong style="color: #64748B;">${tr('aiAssistant.pdfVisionSectionRenderers.midSession', 'Mid Session:')}</strong> <span style="color: #0F172A; font-weight: 600;">${parseInline(mid)}</span></div>` : ''}
                            ${late ? `<div style="font-size: 8px; background: #FFFFFF; border: 1px solid #E2E8F0; padding: 2px 5px; border-radius: 3px;"><strong style="color: #64748B;">${tr('aiAssistant.pdfVisionSectionRenderers.lateSession', 'Late Session:')}</strong> <span style="color: #0F172A; font-weight: 600;">${parseInline(late)}</span></div>` : ''}
                        </div>
                    ` : ''}
                    ${desc ? `<div style="font-size: 8.5px; line-height: 1.4; color: #334155;">${parseInline(desc)}</div>` : ''}
                `;
                break;
            }

            case 'market_mood': {
                const sent = sectionData.sentiment || '';
                const part = sectionData.participation_behavior || '';
                const desc = sectionData.description || '';
                const sLower = String(sent).toLowerCase();
                const isBull = sLower.includes('bull') || sLower.includes('on');
                const isBear = sLower.includes('bear') || sLower.includes('off');
                const sBg = isBull ? '#ECFDF5' : (isBear ? '#FEF2F2' : '#FFFBEB');
                const sColor = isBull ? '#047857' : (isBear ? '#DC2626' : '#B45309');

                bodyHtml = `
                    <div style="display: flex; gap: 4px; flex-wrap: wrap; margin-bottom: 4px;">
                        ${sent ? `<span style="background: ${sBg}; color: ${sColor}; border: 1px solid #CBD5E1; font-size: 7.5px; font-weight: 700; padding: 1px 5px; border-radius: 3px; text-transform: uppercase;">${tr('aiAssistant.pdfVisionSectionRenderers.sentiment', 'Sentiment: {{v}}', { v: parseInline(sent) })}</span>` : ''}
                        ${part ? `<span style="background: #F1F5F9; color: #475569; border: 1px solid #CBD5E1; font-size: 7.5px; font-weight: 700; padding: 1px 5px; border-radius: 3px;">${tr('aiAssistant.pdfVisionSectionRenderers.participation', 'Participation: {{v}}', { v: parseInline(part) })}</span>` : ''}
                    </div>
                    ${desc ? `<div style="font-size: 8.5px; line-height: 1.4; color: #334155;">${parseInline(desc)}</div>` : ''}
                `;
                break;
            }

            case 'candlestick_behavior': {
                const candles = Array.isArray(sectionData) ? sectionData : (sectionData.observations || [sectionData]);
                const valid = candles.filter(c => c && (typeof c === 'string' || c.observation || c.market_participation));

                if (valid.length > 0) {
                    bodyHtml = `
                        <div style="display: flex; flex-direction: column; gap: 4px;">
                            ${valid.map((c, idx) => {
                                if (typeof c === 'string') {
                                    return `<div style="font-size: 8px; color: #334155; line-height: 1.35;">• ${parseInline(c)}</div>`;
                                }
                                const obs = c.observation || `Pattern #${idx + 1}`;
                                const loc = c.location_context || '';
                                const part = c.market_participation || '';
                                const sig = c.structural_significance || '';
                                return `
                                    <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-left: 2.5px solid #0284C7; border-radius: 3px; padding: 3px 6px;">
                                        <div style="display: flex; gap: 4px; align-items: center; margin-bottom: 2px;">
                                            <span style="font-size: 8px; font-weight: 700; color: #0284C7;">${parseInline(obs)}</span>
                                            ${loc ? `<span style="font-size: 7px; background: #F1F5F9; color: #64748B; padding: 1px 3px; border-radius: 2px;">${parseInline(loc)}</span>` : ''}
                                        </div>
                                        ${part ? `<div style="font-size: 7.5px; color: #334155; line-height: 1.3;"><strong>${tr('aiAssistant.pdfVisionSectionRenderers.participation', 'Participation:')}</strong> ${parseInline(part)}</div>` : ''}
                                        ${sig ? `<div style="font-size: 7.5px; color: #334155; line-height: 1.3;"><strong>${tr('aiAssistant.pdfVisionSectionRenderers.significance', 'Significance:')}</strong> ${parseInline(sig)}</div>` : ''}
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    `;
                } else {
                    bodyHtml = renderGenericFallback(sectionData, parseInline);
                }
                break;
            }

            case 'chart_patterns': {
                const patterns = Array.isArray(sectionData) ? sectionData : (sectionData.patterns || [sectionData]);
                const valid = patterns.filter(p => p && (typeof p === 'string' || p.structure_description || p.swing_composition));

                if (valid.length > 0) {
                    bodyHtml = `
                        <div style="display: flex; flex-direction: column; gap: 4px;">
                            ${valid.map((p, idx) => {
                                if (typeof p === 'string') {
                                    return `<div style="font-size: 8px; color: #334155; line-height: 1.35;">• ${parseInline(p)}</div>`;
                                }
                                const desc = p.structure_description || `Pattern #${idx + 1}`;
                                const comp = p.swing_composition || '';
                                const zones = p.rejection_acceptance_zones || '';
                                return `
                                    <div style="background: #FFFBEB; border: 1px solid #FDE68A; border-left: 2.5px solid #D97706; border-radius: 3px; padding: 3px 6px;">
                                        <div style="font-size: 8px; font-weight: 800; color: #B45309; margin-bottom: 1px;">${parseInline(desc)}</div>
                                        ${comp ? `<div style="font-size: 7.5px; color: #334155; line-height: 1.3;"><strong>${tr('aiAssistant.pdfVisionSectionRenderers.composition', 'Composition:')}</strong> ${parseInline(comp)}</div>` : ''}
                                        ${zones ? `<div style="font-size: 7.5px; color: #334155; line-height: 1.3;"><strong>${tr('aiAssistant.pdfVisionSectionRenderers.zones', 'Zones:')}</strong> ${parseInline(zones)}</div>` : ''}
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    `;
                } else {
                    bodyHtml = renderGenericFallback(sectionData, parseInline);
                }
                break;
            }

            default:
                bodyHtml = renderGenericFallback(sectionData, parseInline);
                break;
        }
    }

    if (!bodyHtml || !bodyHtml.trim()) return '';

    return `
        <div class="pdfSectionCard" style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 8px 10px; margin-bottom: 8px; page-break-inside: avoid; break-inside: avoid; height: 100%; box-sizing: border-box;">
            <div style="font-size: 9.5px; font-weight: 800; color: #0F172A; text-transform: uppercase; margin-bottom: 6px; display: flex; align-items: center; gap: 5px; border-bottom: 1px solid #E2E8F0; padding-bottom: 3px;">
                <span style="color: #10B981; font-size: 10px;">◆</span>
                <span>${title}</span>
            </div>
            ${bodyHtml}
        </div>
    `;
}

function renderGenericFallback(sectionData, parseInline) {
    if (!sectionData || typeof sectionData !== 'object') return '';
    const rows = [];
    Object.entries(sectionData).forEach(([key, val]) => {
        if (!val) return;
        const sVal = typeof val === 'object' ? JSON.stringify(val) : String(val);
        if (sVal.length > 35 || key.includes('desc') || key.includes('summary')) {
            rows.push(`
                <div style="margin-bottom: 3px; font-size: 8px; line-height: 1.35; color: #334155;">
                    <strong style="color: #64748B; text-transform: uppercase;">${key.replace(/_/g, ' ')}:</strong> ${parseInline(sVal)}
                </div>
            `);
        } else {
            rows.push(`
                <div style="display: flex; justify-content: space-between; font-size: 8px; padding: 2px 0; border-bottom: 1px dotted #E2E8F0;">
                    <span style="color: #64748B; font-weight: 600; text-transform: uppercase;">${key.replace(/_/g, ' ')}:</span>
                    <span style="color: #0F172A; font-weight: 700;">${parseInline(sVal)}</span>
                </div>
            `);
        }
    });
    return rows.join('');
}

