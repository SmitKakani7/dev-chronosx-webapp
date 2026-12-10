/**
 * Localised display copy for the SAMPLE_TRADES presets.
 * Keeps the sample data (ids / numbers) untouched and only swaps visible text.
 */
export function localizeSampleTrade(trade, t) {
    if (!trade || typeof t !== 'function') return trade;
    switch (trade.id) {
        case 'eurusd-loss':
            return {
                ...trade,
                title: t('aiPastTradeAnalyzer.sampleTradesCopy.eurusdTitle', 'EUR/USD Short Breakout'),
                result: t('aiPastTradeAnalyzer.sampleTradesCopy.resultLoss', 'LOSS'),
                verdict: t('aiPastTradeAnalyzer.sampleTradesCopy.eurusdVerdict', 'Premature breakout entry into 1H supply zone without confirmation.'),
                mistakes: [
                    t('aiPastTradeAnalyzer.sampleTradesCopy.eurusdMistake1', 'Entered before confirmation of structure break'),
                    t('aiPastTradeAnalyzer.sampleTradesCopy.eurusdMistake2', 'No clear trend direction on higher timeframe'),
                    t('aiPastTradeAnalyzer.sampleTradesCopy.eurusdMistake3', 'SL placed too tight in a volatile zone'),
                    t('aiPastTradeAnalyzer.sampleTradesCopy.eurusdMistake4', 'Poor risk to reward ratio'),
                ],
                improvements: [
                    t('aiPastTradeAnalyzer.sampleTradesCopy.eurusdFix1', 'Wait for market confirmation before entering'),
                    t('aiPastTradeAnalyzer.sampleTradesCopy.eurusdFix2', 'Follow higher timeframe trend alignment'),
                    t('aiPastTradeAnalyzer.sampleTradesCopy.eurusdFix3', 'Place SL beyond key structural levels'),
                    t('aiPastTradeAnalyzer.sampleTradesCopy.eurusdFix4', 'Look for setups offering a minimum 1:2.5 R:R'),
                ],
            };
        case 'gbpjpy-fomo':
            return {
                ...trade,
                title: t('aiPastTradeAnalyzer.sampleTradesCopy.gbpjpyTitle', 'GBP/JPY Long Impulse'),
                result: t('aiPastTradeAnalyzer.sampleTradesCopy.resultLoss', 'LOSS'),
                verdict: t('aiPastTradeAnalyzer.sampleTradesCopy.gbpjpyVerdict', 'Chased green expansion candle into 4H major liquidity resistance.'),
                mistakes: [
                    t('aiPastTradeAnalyzer.sampleTradesCopy.gbpjpyMistake1', 'Chased aggressive green candle into 4H resistance'),
                    t('aiPastTradeAnalyzer.sampleTradesCopy.gbpjpyMistake2', 'Entered on extended RSI divergence (>82)'),
                    t('aiPastTradeAnalyzer.sampleTradesCopy.gbpjpyMistake3', 'Over-leveraged position with no liquidity sweep'),
                    t('aiPastTradeAnalyzer.sampleTradesCopy.gbpjpyMistake4', 'Ignored macroeconomic high-impact news window'),
                ],
                improvements: [
                    t('aiPastTradeAnalyzer.sampleTradesCopy.gbpjpyFix1', 'Never enter at the top of an extended impulsive leg'),
                    t('aiPastTradeAnalyzer.sampleTradesCopy.gbpjpyFix2', 'Wait for 4H retracement into optimal order block'),
                    t('aiPastTradeAnalyzer.sampleTradesCopy.gbpjpyFix3', 'Size position strictly according to account 1% risk rule'),
                    t('aiPastTradeAnalyzer.sampleTradesCopy.gbpjpyFix4', 'Check economic calendar before high-impact releases'),
                ],
            };
        case 'xauusd-win':
            return {
                ...trade,
                title: t('aiPastTradeAnalyzer.sampleTradesCopy.xauusdTitle', 'XAU/USD Gold Retracement'),
                result: t('aiPastTradeAnalyzer.sampleTradesCopy.resultWinPremature', 'WIN (Premature Exit)'),
                verdict: t('aiPastTradeAnalyzer.sampleTradesCopy.xauusdVerdict', 'Solid technical direction but exited full volume prematurely before daily liquidity target.'),
                mistakes: [
                    t('aiPastTradeAnalyzer.sampleTradesCopy.xauusdMistake1', 'Exited full position prematurely before key liquidity pool'),
                    t('aiPastTradeAnalyzer.sampleTradesCopy.xauusdMistake2', 'Sub-optimal entry on minor wick pullback'),
                    t('aiPastTradeAnalyzer.sampleTradesCopy.xauusdMistake3', 'Cut winners short due to emotional anxiety'),
                ],
                improvements: [
                    t('aiPastTradeAnalyzer.sampleTradesCopy.xauusdFix1', 'Implement partial take-profits to capture full daily target'),
                    t('aiPastTradeAnalyzer.sampleTradesCopy.xauusdFix2', 'Use trailing stop-loss behind market structure'),
                    t('aiPastTradeAnalyzer.sampleTradesCopy.xauusdFix3', 'Stick to pre-defined risk-reward roadmap without emotion'),
                ],
            };
        default:
            return trade;
    }
}
