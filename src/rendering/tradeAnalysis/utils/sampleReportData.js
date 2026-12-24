import { sampleTrades } from './sampleTrades';

export const SAMPLE_REPORT_DATA = {
    success: true,
    message: 'Institutional statement analysis complete for Demo Report.xlsx',
    is_sample: true,
    file_name: 'Demo Report.xlsx',
    broker_metadata: {
        platform: 'MetaTrader 5 (EC Markets Ltd.)',
        account: 'Demo123',
        currency: 'USD',
        statement_date: '2026.07.07 10:38'
    },
    summary: {
        total_trades: 81,
        winning_trades: 56,
        losing_trades: 25,
        win_rate_percent: 69.14,
        net_profit: 59.39,
        total_net_pnl: 59.39,
        profit_factor: 1.08,
        average_profit_per_trade: 0.73,
        average_winning_trade: 14.35,
        average_losing_trade: -29.77,
        best_trade: 69.36,
        worst_trade: -332.80,
        max_consecutive_wins: 7,
        max_consecutive_losses: 3,
        average_holding_time: '34m',
        quick_analysis: {
            overall_explanation: 'Your 81-trade sequence on EC Markets exhibits a strong 69.1% baseline win rate across XAUUSD and EURUSD. Profitability was tempered primarily by an outsized tail loss (-$332.80) on an unhedged position which skewed expectancy. With tight stop-loss guardrails, this dataset demonstrates clear institutional edge.',
            key_insights: [
                'Consistent execution frequency across London and early New York sessions',
                'High win-rate pattern recognition on short-duration XAUUSD scalps (56 profitable round trips)',
                'Outsized risk outlier on trade #4507321 (-$332.80) eroded compound gains',
                'Zero broker commissions with minimal overnight swap exposure'
            ],
            assessment: {
                summary_description: 'Overall trading discipline is evaluated at Grade B+ (78.5/100). Momentum validation is solid with 56 winning setups. Hard dollar-risk limits per setup will immediately optimize compounding.',
                actionable_recommendations: [
                    'Cap maximum loss per trade to 1.5% of equity (avoid >$50 single trade drawdowns)',
                    'Maintain current gold volatility scaling rule across liquid morning hours',
                    'Lock trailing stop at break-even once price clears 1.5R'
                ]
            },
            key_takeaway: 'Execution accuracy is high (69% win rate). Tightening risk cutoff rules will convert your positive trade expectancy into consistent portfolio compounding.'
        },
        time_insights: {
            fact_loss_distribution: 'Peak adverse trades occurred between 11:00 and 11:35 GMT during London-New York overlap transition.',
            peak_frequency_time: '10:00 - 12:00 GMT (High Liquidity Overlap)',
            cutoff_recommendation: 'Avoid adding secondary positions when spread widens ahead of high-impact releases.'
        },
        entry_analysis: {
            assessment: 'Gold order flow entries between 3974.00 and 3988.00 demonstrated sharp liquidity timing with minimal adverse excursion.',
            avg_trade_duration: '34m',
            possible_chasing_trades: 2
        }
    },
    scorecard: {
        overallScore: 78.5,
        grade: 'B+',
        tier: 'STRONG',
        profitScore: 76,
        riskScore: 72,
        consistencyScore: 84,
        disciplineScore: 82,
        metrics: [
            { name: 'Profitability & Expectancy', score: 76, benchmark: 70, status: 'GOOD' },
            { name: 'Risk Management & SL Discipline', score: 72, benchmark: 75, status: 'AVERAGE' },
            { name: 'Consistency & Win Rate', score: 84, benchmark: 65, status: 'EXCELLENT' },
            { name: 'Execution Timing & Discipline', score: 82, benchmark: 70, status: 'GOOD' }
        ]
    },
    report: `### Executive Performance Overview: Demo Report.xlsx

Your 81-trade sequence on **MetaTrader 5 (EC Markets Ltd.)** exhibits a strong **69.1% baseline win rate** across **XAU/USD** and **EUR/USD**. Overall net profitability closed at **+$59.39 USD**, supported by 56 winning setups against 25 losing setups.

### Key Performance Insights
* **High Baseline Accuracy:** 69.14% of historical executions reached their intended profit targets.
* **Profit Factor (1.08):** Gains were diluted by an outsized -$332.80 single tail loss on trade #4507321.
* **Session Liquidity Focus:** Highest execution concentration and win rates occurred between 10:00 and 12:00 GMT during the London / New York overlap.
* **Low Overhead:** Zero broker commissions recorded with negligible overnight financing drag.

### Behavioral Edge & Leak Audit
1. **Outlier Risk Leak:** The -$332.80 loss accounted for more than all cumulative gains. Setting a hard stop at -$45 would have elevated net profit from **+$59.39** to **+$347.19**.
2. **Gold Scalping Edge:** Short-duration XAU/USD momentum trades between 3974 and 3988 captured consistent liquidity sweeps.
3. **Holding Discipline:** Average trade duration was 34 minutes, showing strong intraday execution without chronic overnight drift.

### Actionable Rule Recommendations
1. **Cap Loss Limit:** Enforce a strict 1.5% equity hard-stop rule to eliminate outsized single-trade drawdowns.
2. **Move to Break-Even:** Once a position achieves 1.5R, lock stops to eliminate risk on the remaining position volume.
3. **Preserve Morning Edge:** Concentrate active discretionary entries within high-liquidity volume blocks (10:00–12:00 GMT).`,
    trades: sampleTrades
};

export const isSampleStatementFile = (fileName = '') => {
    if (!fileName || typeof fileName !== 'string') return false;
    const lower = fileName.toLowerCase().trim();
    return lower.includes('demo report') || lower.includes('demo_report') || lower.includes('sample') || lower === 'demo report.xlsx';
};
