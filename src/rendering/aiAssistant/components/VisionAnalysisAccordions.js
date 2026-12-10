'use client';

import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { useLanguage } from '@/context/LanguageContext';
import styles from '../aiAssistant.module.scss';
import { bidiMarkdownComponents } from '@/lib/bidi';
import {
    WarningIcon,
    ChevronDownIcon,
    ZonesIcon
} from '@/icons/visionIcons';
import {
    parseAnalysisReport,
    VisionBadge as Badge,
    ACCORDION_SECTIONS
} from './visionAnalysisUtils';
import { stripEmojis } from '@/utils/chatParser';

export default function VisionAnalysisAccordions({ chartSections, textSummary, imageWarning, rawReportText, data, disclaimerHeader, disclaimerFooter }) {
    const { t } = useLanguage();
    // If data or rawReportText is provided, parse it
    const rawData = data || chartSections || (rawReportText ? parseAnalysisReport(rawReportText) : null);
    const sections = rawData?.chart_sections || rawData;

    // Keep ALL available accordions open by default as requested
    const [openKeys, setOpenKeys] = useState(() => new Set(ACCORDION_SECTIONS.map(s => s.key)));

    // Clean summary text to guarantee NO JSON leaks into the UI
    let cleanSummary = textSummary;
    if (typeof cleanSummary === 'string') {
        if (/^\s*\{|\"is_valid_chart\"|\"detected_pair\"|\"overall_trend\"/i.test(cleanSummary)) {
            cleanSummary = '';
        } else {
            cleanSummary = stripEmojis(cleanSummary.replace(/```(?:json)?[\s\S]*?```/gi, '').replace(/\{[\s\S]*/g, '').trim());
        }
    }

    const safeImageWarning = imageWarning ? stripEmojis(imageWarning.replace(/^[\s*]+/, '')) : '';

    // If cleanSummary is identical to overall_summary, suppress duplicate box
    if (cleanSummary && sections?.overall_summary && cleanSummary.trim() === sections.overall_summary.trim()) {
        cleanSummary = '';
    }

    if (!sections || typeof sections !== "object") {
        if (rawReportText) {
            return (
                <div className={styles.chatMarkdown}>
                    <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]} components={bidiMarkdownComponents}>
                        {rawReportText}
                    </ReactMarkdown>
                </div>
            );
        }
        return null;
    }

    const toggleAccordion = (key) => {
        setOpenKeys(prev => {
            const next = new Set(prev);
            if (next.has(key)) {
                next.delete(key);
            } else {
                next.add(key);
            }
            return next;
        });
    };

    const renderFormattedValue = (val) => {
        if (!val) return null;
        if (typeof val === 'string') {
            return (
                <div className={styles.chatMarkdown}>
                    <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]} components={bidiMarkdownComponents}>
                        {val}
                    </ReactMarkdown>
                </div>
            );
        }
        if (Array.isArray(val)) {
            return (
                <ul className={styles.visionList}>
                    {val.map((item, i) => (
                        <li key={i}>{typeof item === 'object' ? JSON.stringify(item) : String(item)}</li>
                    ))}
                </ul>
            );
        }
        if (typeof val === 'object') {
            return (
                <div className={styles.visionObjectGrid}>
                    {Object.entries(val).map(([k, v]) => (
                        <div key={k} className={styles.visionFieldRow}>
                            <span className={styles.visionFieldKey}>
                                {k.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}:
                            </span>
                            <span className={styles.visionFieldValue}>
                                {typeof v === 'object' ? JSON.stringify(v) : String(v)}
                            </span>
                        </div>
                    ))}
                </div>
            );
        }
        return <span>{String(val)}</span>;
    };

    // Render Specific Section Contents
    const renderSectionContent = (key, sectionData) => {
        if (!sectionData) return null;

        if (typeof sectionData === 'string') {
            return (
                <div className={styles.chatMarkdown}>
                    <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]} components={bidiMarkdownComponents}>
                        {sectionData}
                    </ReactMarkdown>
                </div>
            );
        }

        switch (key) {
            // 1. Overall Trend
            case 'overall_trend': {
                const trendStr = String(sectionData.trend_type || "").toLowerCase();
                const trendColor = trendStr.includes('bull') ? 'green' : trendStr.includes('bear') || trendStr.includes('down') ? 'red' : 'amber';
                return (
                    <div className={styles.visionSectionDetails}>
                        <div className={styles.visionBadgesRow}>
                            <Badge text={sectionData.trend_type || t('aiAssistant.visionAnalysisAccordions.ranging', 'Ranging')} color={trendColor} />
                            {sectionData.trend_strength && (
                                <Badge text={t('aiAssistant.visionAnalysisAccordions.strengthBadge', 'Strength: {{value}}', { value: sectionData.trend_strength })} color="slate" />
                            )}
                        </div>
                        {sectionData.description && (
                            <p className={styles.visionDescText}>{sectionData.description}</p>
                        )}
                        {sectionData.key_observation && (
                            <p className={styles.visionObservationText}>
                                <strong>{t('aiAssistant.visionAnalysisAccordions.observation', 'Observation:')}</strong> {sectionData.key_observation}
                            </p>
                        )}
                    </div>
                );
            }

            // 2. Market Structure
            case 'market_structure': {
                const swing = sectionData.swing_sequence || {};
                return (
                    <div className={styles.visionSectionDetails}>
                        {sectionData.structure_state && (
                            <div className={styles.visionBadgesRow}>
                                <Badge text={sectionData.structure_state} color="amber" />
                            </div>
                        )}
                        {(swing.recent_swing_high || swing.recent_swing_low || sectionData.recent_swing_high || sectionData.recent_swing_low) && (
                            <div className={styles.visionSwingGrid}>
                                <div className={styles.visionSwingBox}>
                                    <span className={styles.visionSwingLabel}>{t('aiAssistant.visionAnalysisAccordions.swingHigh', 'Swing High:')}</span>
                                    <Badge text={swing.recent_swing_high || sectionData.recent_swing_high || t('aiAssistant.visionAnalysisAccordions.notAvailable', 'N/A')} color="red" />
                                </div>
                                <div className={styles.visionSwingBox}>
                                    <span className={styles.visionSwingLabel}>{t('aiAssistant.visionAnalysisAccordions.swingLow', 'Swing Low:')}</span>
                                    <Badge text={swing.recent_swing_low || sectionData.recent_swing_low || t('aiAssistant.visionAnalysisAccordions.notAvailable', 'N/A')} color="green" />
                                </div>
                            </div>
                        )}
                        {(swing.higher_high_lower_high_pattern || sectionData.pattern) && (
                            <p className={styles.visionPatternText}>
                                <strong>{t('aiAssistant.visionAnalysisAccordions.pattern', 'Pattern:')}</strong> {swing.higher_high_lower_high_pattern || sectionData.pattern}
                            </p>
                        )}
                        {sectionData.description && (
                            <p className={styles.visionDescText}>{sectionData.description}</p>
                        )}
                    </div>
                );
            }

            // 3. Support & Resistance Levels
            case 'support_and_resistance': {
                const supports = sectionData.support_levels || [];
                const resistances = sectionData.resistance_levels || [];
                const hasLevels = supports.length > 0 || resistances.length > 0;
                return (
                    <div className={styles.visionSectionDetails}>
                        {hasLevels && (
                            <div className={styles.visionLevelsGrid}>
                                {/* Support Levels (Green) */}
                                {supports.length > 0 && (
                                    <div className={styles.visionLevelsGroup}>
                                        <h5 className={styles.visionGroupTitleGreen}>{t('aiAssistant.visionAnalysisAccordions.supportLevels', 'Support Levels')}</h5>
                                        <div className={styles.visionCardsCol}>
                                            {supports.map((sup, idx) => (
                                                <div key={idx} className={styles.visionLevelCardGreen}>
                                                    <div className={styles.visionBadgesRow}>
                                                        <Badge text={sup.level_description || sup.price || sup.level} color="green" />
                                                        {sup.behavior_type && <Badge text={sup.behavior_type} color="green" />}
                                                    </div>
                                                    {sup.interaction_history && (
                                                        <p className={styles.visionLevelInfo}><strong>{t('aiAssistant.visionAnalysisAccordions.interactionHistory', 'Interaction History:')}</strong> {sup.interaction_history}</p>
                                                    )}
                                                    {sup.observations && (
                                                        <p className={styles.visionLevelInfo}><strong>{t('aiAssistant.visionAnalysisAccordions.observations', 'Observations:')}</strong> {sup.observations}</p>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Resistance Levels (Red) */}
                                {resistances.length > 0 && (
                                    <div className={styles.visionLevelsGroup}>
                                        <h5 className={styles.visionGroupTitleRed}>{t('aiAssistant.visionAnalysisAccordions.resistanceLevels', 'Resistance Levels')}</h5>
                                        <div className={styles.visionCardsCol}>
                                            {resistances.map((res, idx) => (
                                                <div key={idx} className={styles.visionLevelCardRed}>
                                                    <div className={styles.visionBadgesRow}>
                                                        <Badge text={res.level_description || res.price || res.level} color="red" />
                                                        {res.behavior_type && <Badge text={res.behavior_type} color="red" />}
                                                    </div>
                                                    {res.interaction_history && (
                                                        <p className={styles.visionLevelInfo}><strong>{t('aiAssistant.visionAnalysisAccordions.interactionHistory', 'Interaction History:')}</strong> {res.interaction_history}</p>
                                                    )}
                                                    {res.observations && (
                                                        <p className={styles.visionLevelInfo}><strong>{t('aiAssistant.visionAnalysisAccordions.observations', 'Observations:')}</strong> {res.observations}</p>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {!hasLevels && (
                            <div className={styles.visionDescText}>{renderFormattedValue(sectionData)}</div>
                        )}
                    </div>
                );
            }

            // 4. Supply & Demand Zones
            case 'supply_and_demand_zones': {
                const demands = sectionData.demand_zones || [];
                const supplies = sectionData.supply_zones || [];
                const fvgs = sectionData.fair_value_gaps || [];
                const hasZones = demands.length > 0 || supplies.length > 0;
                return (
                    <div className={styles.visionSectionDetails}>
                        {hasZones && (
                            <div className={styles.visionLevelsGrid}>
                                {/* Demand Zones (Green) */}
                                {demands.length > 0 && (
                                    <div className={styles.visionLevelsGroup}>
                                        <h5 className={styles.visionGroupTitleGreen}>{t('aiAssistant.visionAnalysisAccordions.demandZones', 'Demand Zones')}</h5>
                                        <div className={styles.visionCardsCol}>
                                            {demands.map((dz, idx) => (
                                                <div key={idx} className={styles.visionZoneCardGreen}>
                                                    <p className={styles.visionZoneText}><strong>{t('aiAssistant.visionAnalysisAccordions.zoneLocation', 'Zone Location:')}</strong> {dz.zone_location || dz.price_range}</p>
                                                    {dz.acceptance_evidence && (
                                                        <p className={styles.visionZoneText}><strong>{t('aiAssistant.visionAnalysisAccordions.acceptanceEvidence', 'Acceptance Evidence:')}</strong> {dz.acceptance_evidence}</p>
                                                    )}
                                                    <div className={styles.visionBadgesRow}>
                                                        <Badge text={t('aiAssistant.visionAnalysisAccordions.statusBadge', 'Status: {{value}}', { value: dz.current_status || t('aiAssistant.visionAnalysisAccordions.active', 'Active') })} color="green" />
                                                        {dz.interaction_count && (
                                                            <span className={styles.visionCountBadge}>{dz.interaction_count} Interactions</span>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Supply Zones (Red) */}
                                {supplies.length > 0 && (
                                    <div className={styles.visionLevelsGroup}>
                                        <h5 className={styles.visionGroupTitleRed}>{t('aiAssistant.visionAnalysisAccordions.supplyZones', 'Supply Zones')}</h5>
                                        <div className={styles.visionCardsCol}>
                                            {supplies.map((sz, idx) => (
                                                <div key={idx} className={styles.visionZoneCardRed}>
                                                    <p className={styles.visionZoneText}><strong>{t('aiAssistant.visionAnalysisAccordions.zoneLocation', 'Zone Location:')}</strong> {sz.zone_location || sz.price_range}</p>
                                                    {sz.rejection_evidence && (
                                                        <p className={styles.visionZoneText}><strong>{t('aiAssistant.visionAnalysisAccordions.rejectionEvidence', 'Rejection Evidence:')}</strong> {sz.rejection_evidence}</p>
                                                    )}
                                                    <div className={styles.visionBadgesRow}>
                                                        <Badge text={t('aiAssistant.visionAnalysisAccordions.statusBadge', 'Status: {{value}}', { value: sz.current_status || t('aiAssistant.visionAnalysisAccordions.active', 'Active') })} color="red" />
                                                        {sz.interaction_count && (
                                                            <span className={styles.visionCountBadge}>{sz.interaction_count} Interactions</span>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Fair Value Gaps */}
                        {fvgs.length > 0 && (
                            <div className={styles.visionLevelsGroup}>
                                <h5 className={styles.visionGroupTitleGreen} style={{ color: '#18C98B', display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <ZonesIcon size={14} /> {t('aiAssistant.visionAnalysisAccordions.fairValueGaps', 'Fair Value Gaps (FVG)')}
                                </h5>
                                <div className={styles.visionCardsGrid}>
                                    {fvgs.map((fvg, idx) => (
                                        <div key={idx} className={styles.visionLevelCardGreen}>
                                            <p className={styles.visionZoneText}><strong>{t('aiAssistant.visionAnalysisAccordions.location', 'Location:')}</strong> {fvg.location}</p>
                                            <div className={styles.visionBadgesRow}>
                                                {fvg.gap_direction && <Badge text={fvg.gap_direction} color="blue" />}
                                                {fvg.probable_fill_direction && <Badge text={t('aiAssistant.visionAnalysisAccordions.fillBadge', 'Fill: {{value}}', { value: fvg.probable_fill_direction })} color="slate" />}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {!hasZones && fvgs.length === 0 && (
                            <div className={styles.visionDescText}>{renderFormattedValue(sectionData)}</div>
                        )}
                    </div>
                );
            }

            // 5. Trader Actionable Zones
            case 'trader_actionable_zones': {
                const entry = sectionData.entry_zone || {};
                const stopLoss = sectionData.stop_loss_zone || {};
                const target = sectionData.target_imbalance_zone || sectionData.target_zone || {};
                const hasActionCards = entry.level_range || stopLoss.level || target.level_range;
                return (
                    <div className={styles.visionSectionDetails}>
                        {hasActionCards && (
                            <div className={styles.visionActionsGrid}>
                                {entry.level_range && (
                                    <div className={styles.visionActionCardGreen}>
                                        <h5 className={styles.visionActionTitleGreen}>{t('aiAssistant.visionAnalysisAccordions.entryZone', 'Entry Zone: {{range}}', { range: entry.level_range })}</h5>
                                        {entry.trigger_condition && (
                                            <p className={styles.visionActionText}><strong>{t('aiAssistant.visionAnalysisAccordions.triggerCondition', 'Trigger Condition:')}</strong> {entry.trigger_condition}</p>
                                        )}
                                        {entry.confluence_factors && (
                                            <p className={styles.visionActionSub}><strong>{t('aiAssistant.visionAnalysisAccordions.confluenceFactors', 'Confluence Factors:')}</strong> {entry.confluence_factors}</p>
                                        )}
                                    </div>
                                )}
                                {stopLoss.level && (
                                    <div className={styles.visionActionCardRed}>
                                        <h5 className={styles.visionActionTitleRed}>{t('aiAssistant.visionAnalysisAccordions.stopLoss', 'Stop Loss: {{level}}', { level: stopLoss.level })}</h5>
                                        {stopLoss.invalidation_reason && (
                                            <p className={styles.visionActionText}><strong>{t('aiAssistant.visionAnalysisAccordions.invalidationReason', 'Invalidation Reason:')}</strong> {stopLoss.invalidation_reason}</p>
                                        )}
                                    </div>
                                )}
                                {target.level_range && (
                                    <div className={styles.visionActionCardGreen} style={{ borderColor: 'rgba(24, 201, 139, 0.4)', background: 'rgba(24, 201, 139, 0.08)' }}>
                                        <h5 className={styles.visionActionTitleGreen} style={{ color: '#18C98B' }}>{t('aiAssistant.visionAnalysisAccordions.targetZone', 'Target Zone: {{range}}', { range: target.level_range })}</h5>
                                        {target.target_type && (
                                            <p className={styles.visionActionText}><strong>{t('aiAssistant.visionAnalysisAccordions.targetType', 'Target Type:')}</strong> {target.target_type}</p>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                        {!hasActionCards && (
                            <div className={styles.visionDescText}>{renderFormattedValue(sectionData)}</div>
                        )}
                    </div>
                );
            }

            // 6. Volatility & Price Behavior
            case 'volatility_and_price_behavior': {
                return (
                    <div className={styles.visionSectionDetails}>
                        <div className={styles.visionBadgesRow}>
                            {sectionData.volatility_state && (
                                <Badge text={t('aiAssistant.visionAnalysisAccordions.volatilityBadge', 'Volatility: {{value}}', { value: sectionData.volatility_state })} color="amber" />
                            )}
                            {sectionData.expansion_contraction_phase && (
                                <Badge text={sectionData.expansion_contraction_phase} color="blue" />
                            )}
                            {sectionData.price_movement_character && (
                                <Badge text={sectionData.price_movement_character} color="slate" />
                            )}
                        </div>
                        {sectionData.description && (
                            <p className={styles.visionDescText}>{sectionData.description}</p>
                        )}
                    </div>
                );
            }

            // 7. Session Behavior
            case 'session_behavior': {
                const hasSessionPhases = sectionData.opening_phase || sectionData.mid_session || sectionData.late_session;
                return (
                    <div className={styles.visionSectionDetails}>
                        {hasSessionPhases && (
                            <div className={styles.visionCardsGrid}>
                                {sectionData.opening_phase && (
                                    <div className={styles.visionLevelCardGreen}>
                                        <p className={styles.visionLevelInfo}><strong>{t('aiAssistant.visionAnalysisAccordions.openingPhase', 'Opening Phase:')}</strong> {sectionData.opening_phase}</p>
                                    </div>
                                )}
                                {sectionData.mid_session && (
                                    <div className={styles.visionLevelCardGreen}>
                                        <p className={styles.visionLevelInfo}><strong>{t('aiAssistant.visionAnalysisAccordions.midSession', 'Mid Session:')}</strong> {sectionData.mid_session}</p>
                                    </div>
                                )}
                                {sectionData.late_session && (
                                    <div className={styles.visionLevelCardGreen}>
                                        <p className={styles.visionLevelInfo}><strong>{t('aiAssistant.visionAnalysisAccordions.lateSession', 'Late Session:')}</strong> {sectionData.late_session}</p>
                                    </div>
                                )}
                            </div>
                        )}
                        {sectionData.description && (
                            <p className={styles.visionDescText}>{sectionData.description}</p>
                        )}
                    </div>
                );
            }

            // 8. Market Mood
            case 'market_mood': {
                const sentimentStr = String(sectionData.sentiment || "").toLowerCase();
                const sentimentColor = sentimentStr.includes('bull') || sentimentStr.includes('on') ? 'green' : sentimentStr.includes('bear') || sentimentStr.includes('off') ? 'red' : 'amber';
                return (
                    <div className={styles.visionSectionDetails}>
                        <div className={styles.visionBadgesRow}>
                            {sectionData.sentiment && (
                                <Badge text={t('aiAssistant.visionAnalysisAccordions.sentimentBadge', 'Sentiment: {{value}}', { value: sectionData.sentiment })} color={sentimentColor} />
                            )}
                            {sectionData.participation_behavior && (
                                <Badge text={sectionData.participation_behavior} color="slate" />
                            )}
                        </div>
                        {sectionData.description && (
                            <p className={styles.visionDescText}>{sectionData.description}</p>
                        )}
                    </div>
                );
            }

            // 9. Candlestick Behavior
            case 'candlestick_behavior': {
                const candles = Array.isArray(sectionData) ? sectionData : (sectionData.observations || [sectionData]);
                return (
                    <div className={styles.visionSectionDetails}>
                        <div className={styles.visionCardsCol}>
                            {candles.map((c, idx) => (
                                <div key={idx} className={styles.visionLevelCardGreen}>
                                    <div className={styles.visionBadgesRow}>
                                        <Badge text={c.observation || t('aiAssistant.visionAnalysisAccordions.candlePatternN', 'Candle Pattern #{{n}}', { n: idx + 1 })} color="blue" />
                                        {c.location_context && <Badge text={c.location_context} color="slate" />}
                                    </div>
                                    {c.market_participation && (
                                        <p className={styles.visionLevelInfo}><strong>{t('aiAssistant.visionAnalysisAccordions.participation', 'Participation:')}</strong> {c.market_participation}</p>
                                    )}
                                    {c.structural_significance && (
                                        <p className={styles.visionLevelInfo}><strong>{t('aiAssistant.visionAnalysisAccordions.significance', 'Significance:')}</strong> {c.structural_significance}</p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                );
            }

            // 10. Chart Patterns
            case 'chart_patterns': {
                const patterns = Array.isArray(sectionData) ? sectionData : (sectionData.patterns || [sectionData]);
                return (
                    <div className={styles.visionSectionDetails}>
                        <div className={styles.visionCardsCol}>
                            {patterns.map((p, idx) => (
                                <div key={idx} className={styles.visionLevelCardGreen}>
                                    <div className={styles.visionBadgesRow}>
                                        <Badge text={p.structure_description || t('aiAssistant.visionAnalysisAccordions.patternN', 'Pattern #{{n}}', { n: idx + 1 })} color="amber" />
                                    </div>
                                    {p.swing_composition && (
                                        <p className={styles.visionLevelInfo}><strong>{t('aiAssistant.visionAnalysisAccordions.composition', 'Composition:')}</strong> {p.swing_composition}</p>
                                    )}
                                    {p.rejection_acceptance_zones && (
                                        <p className={styles.visionLevelInfo}><strong>{t('aiAssistant.visionAnalysisAccordions.zones', 'Zones:')}</strong> {p.rejection_acceptance_zones}</p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                );
            }

            default:
                if (Array.isArray(sectionData)) {
                    return (
                        <div className={styles.visionSectionDetails}>
                            {sectionData.map((item, idx) => (
                                <div key={idx} className={styles.visionFieldBlock}>
                                    <div className={styles.visionBlockContent}>
                                        {renderFormattedValue(item)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    );
                }
                return (
                    <div className={styles.visionSectionDetails}>
                        {sectionData.description && (
                            <p className={styles.visionDescText}>{sectionData.description}</p>
                        )}
                        {sectionData.summary && (
                            <p className={styles.visionSummaryText}>{sectionData.summary}</p>
                        )}
                        {Object.entries(sectionData)
                            .filter(([k]) => !['description', 'summary', 'trend_type', 'trend_strength', 'structure_state', 'overall_summary'].includes(k))
                            .map(([k, v]) => (
                                <div key={k} className={styles.visionFieldBlock}>
                                    {!/^\d+$/.test(k) && (
                                        <span className={styles.visionBlockHeading}>
                                            {k.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                        </span>
                                    )}
                                    <div className={styles.visionBlockContent}>
                                        {renderFormattedValue(v)}
                                    </div>
                                </div>
                            ))}
                    </div>
                );
        }
    };

    const hasAnyAccordionSection = ACCORDION_SECTIONS.some(({ key }) => Boolean(sections[key]));
    if (!cleanSummary && !sections.overall_summary && !hasAnyAccordionSection) {
        const rawFallback = textSummary || (typeof rawData === 'string' ? rawData : (rawData?.response || rawData?.content || rawData?.message || ''));
        if (rawFallback) {
            return (
                <div className={styles.chatMarkdown}>
                    <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]} components={bidiMarkdownComponents}>
                        {rawFallback}
                    </ReactMarkdown>
                </div>
            );
        }
    }

    return (
        <div className={styles.visionAnalysisContainer}>
            {/* OPTIONAL DISCLAIMER HEADER */}
            {disclaimerHeader && (
                <div className={styles.visionWarningCard}>
                    <span className={styles.visionWarningIcon}>
                        <WarningIcon size={16} />
                    </span>
                    <div className={styles.chatMarkdown}>
                        <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]} components={bidiMarkdownComponents}>
                            {(() => {
                                let cleanH = stripEmojis(disclaimerHeader || '').replace(/^[>\s]+/, '').trim();
                                cleanH = cleanH.replace(/^[^a-zA-Z0-9*#>]+\s*/, '');
                                cleanH = cleanH.replace(/^\*(?!\*)/, '').replace(/(?<!\*)\*$/, '').trim();
                                cleanH = cleanH.replace(/^(Risk Notice|Disclaimer):?\s*/i, '**$1:** ');
                                return cleanH;
                            })()}
                        </ReactMarkdown>
                    </div>
                </div>
            )}

            {safeImageWarning && !disclaimerHeader && (
                <div className={styles.visionWarningCard}>
                    <span className={styles.visionWningIcon}>
                        <WarningIcon size={16} />
                    </span>
                    <span>{safeImageWarning}</span>
                </div>
            )}

            {/* 1. TOP SHORT EXECUTIVE SUMMARY (BULLETS) - Only rendered if valid clean text exists */}
            {cleanSummary && (
                <div className={styles.visionSummaryCard}>
                    <div className={styles.chatMarkdown}>
                        <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]} components={bidiMarkdownComponents}>
                            {cleanSummary}
                        </ReactMarkdown>
                    </div>
                </div>
            )}

            {/* 2. OVERVIEW SUMMARY TEXT */}
            {sections.overall_summary && (
                <div className={styles.visionOverviewCard}>
                    <p className={styles.visionOverviewText}>{sections.overall_summary}</p>
                </div>
            )}

            {/* 10 COLLAPSIBLE ACCORDION CARDS WITH PURE SVG ICONS */}
            <div className={styles.visionAccordionList}>
                {ACCORDION_SECTIONS.map(({ key, translationKey, title, Icon }) => {
                    const sectionData = sections[key];
                    if (!sectionData) return null;

                    const isOpen = openKeys.has(key);

                    return (
                        <div
                            key={key}
                            className={`${styles.visionAccordionCard} ${isOpen ? styles.visionAccordionOpen : ''}`}
                        >
                            {/* ACCORDION HEADER */}
                            <button
                                type="button"
                                onClick={() => toggleAccordion(key)}
                                className={styles.visionAccordionHeader}
                            >
                                <div className={styles.visionHeaderLeft}>
                                    <span className={styles.visionSectionIcon}>
                                        <Icon size={18} />
                                    </span>
                                    <span className={styles.visionSectionTitle}>
                                        {t(`aiAssistant.${translationKey || 'overallTrend'}`, title)}
                                    </span>

                                    {/* STATUS BADGES FOR OVERALL TREND IN HEADER */}
                                    {key === "overall_trend" && sectionData.trend_type && (
                                        <div className={styles.visionTrendBadges}>
                                            <Badge
                                                text={sectionData.trend_type}
                                                color={String(sectionData.trend_type).toLowerCase().includes('bull') ? 'green' : String(sectionData.trend_type).toLowerCase().includes('bear') || String(sectionData.trend_type).toLowerCase().includes('down') ? 'red' : 'amber'}
                                            />
                                            {sectionData.trend_strength && (
                                                <Badge text={t('aiAssistant.visionAnalysisAccordions.strengthBadge', 'Strength: {{value}}', { value: sectionData.trend_strength })} color="slate" />
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* EXPAND / COLLAPSE ARROW SVG ICON */}
                                <span className={`${styles.visionChevron} ${isOpen ? styles.visionChevronOpen : ''}`}>
                                    <ChevronDownIcon size={15} />
                                </span>
                            </button>

                            {/* SMOOTH COLLAPSIBLE ACCORDION BODY */}
                            <div className={`${styles.visionAccordionCollapse} ${isOpen ? styles.visionAccordionCollapseOpen : ''}`}>
                                <div className={styles.visionAccordionCollapseInner}>
                                    <div className={styles.visionAccordionBody}>
                                        {renderSectionContent(key, sectionData)}
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* OPTIONAL DISCLAIMER FOOTER */}
            {disclaimerFooter && (
                <div className={styles.visionOverviewCard} style={{ opacity: 0.85, fontSize: '11.5px', fontStyle: 'italic' }}>
                    <div className={styles.chatMarkdown}>
                        <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]} components={bidiMarkdownComponents}>
                            {stripEmojis(disclaimerFooter)}
                        </ReactMarkdown>
                    </div>
                </div>
            )}
        </div>
    );
}

// Export ChartAnalysisAccordions alias as requested
export const ChartAnalysisAccordions = VisionAnalysisAccordions;
