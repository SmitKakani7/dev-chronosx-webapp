export const FOREX_COURSES = [
  {
    slug: 'reading-market-structure',
    title: 'Reading Market Structure',
    shortDescription: 'Identify trend, range and transition from price alone, then plan trades around where an idea is proven wrong.',
    categorySlug: 'forex',
    level: 'beginner',
    outcomes: [
      'Label swing highs and lows consistently',
      'Separate a pullback from a change in trend',
      'Mark liquidity zones before price reaches them',
      'Match a setup to the trading session it depends on',
    ],
    sections: [
      {
        title: 'Structure',
        lessons: [
          {
            slug: 'swings-and-trend',
            title: 'Swings and trend',
            summary: 'A trend is a sequence of swings, and you can define it without an indicator.',
            body: [
              'A swing high is a candle whose high is above the highs on either side of it. A swing low is the mirror image. Choose how many candles you require on each side, write it down, and use the same number every time. Two or three is common on intraday charts.',
              'An uptrend is a series of higher highs and higher lows. A downtrend is a series of lower highs and lower lows. When the sequence stops holding in either direction, you have a range until price proves otherwise.',
              'The value of a fixed definition is that it removes argument. If two people apply your rule to the same chart, they should mark the same swings.',
            ],
            keyPoints: ['Fix your swing definition before you open the chart', 'Trend is a sequence, not a slope', 'No clear sequence means range'],
            practice: 'Open a four-hour EUR/USD chart and mark the last ten swings using a three-candle rule. Then write one sentence describing the sequence.',
          },
          {
            slug: 'pullback-or-reversal',
            title: 'Pullback or reversal?',
            summary: 'Use the most recent swing that matters to tell a pause from a change of direction.',
            body: [
              'In an uptrend, the last higher low is the level that keeps the trend intact. Price falling towards it is a pullback. A close below it breaks the sequence and tells you the uptrend, as you defined it, has ended.',
              'A break does not mean a downtrend has begun. That needs a lower high followed by a lower low. Many losses come from treating the first break as a full reversal and entering too early.',
              'Decide in advance whether you act on a wick through the level or a candle close beyond it. Closes give fewer false signals, at the cost of a later reaction.',
            ],
            keyPoints: ['The last higher low protects an uptrend', 'A break ends one trend without starting the next', 'Choose wick or close, and keep to it'],
            practice: 'Find three points where a trend broke. For each, note whether a new trend followed or price moved into a range.',
          },
        ],
      },
      {
        title: 'Context',
        lessons: [
          {
            slug: 'liquidity-zones',
            title: 'Liquidity zones',
            summary: 'Stops and resting orders gather around obvious levels, which shapes how price behaves there.',
            body: [
              'Traders tend to place stops just beyond visible highs and lows. Those orders cluster, so price often moves quickly when it reaches the area. The level is better drawn as a zone than as a single line.',
              'Equal highs, equal lows and the previous day’s extremes are the simplest places to start. Mark them before the session opens, not after price has reacted.',
              'A zone is a place to pay attention, not a reason to trade. Wait for price to show acceptance beyond it or rejection back inside it before you act.',
            ],
            keyPoints: ['Draw zones, not lines', 'Mark levels before the session', 'Wait for acceptance or rejection'],
            practice: 'Mark the previous day’s high and low on one pair for five days. Record whether price accepted or rejected each level.',
          },
          {
            slug: 'sessions',
            title: 'Trading sessions',
            summary: 'The same pattern can behave differently depending on which financial centre is active.',
            body: [
              'Forex trades around the clock on weekdays, but activity is uneven. It generally rises as London opens and is often highest while London and New York overlap. The Asian session tends to be quieter for European pairs and more active for the yen and the Australian dollar.',
              'A breakout strategy needs participation, so it usually suits busier hours. A range strategy may suit quieter ones. Spreads commonly widen around the daily rollover, which can trigger tight stops without a real move.',
              'Session times shift when daylight saving changes, and regions do not all change on the same date. Check your platform’s server time against UTC.',
            ],
            keyPoints: ['Match the setup to the session', 'Expect wider spreads near rollover', 'Verify server time after clock changes'],
            practice: 'Measure the average hourly range of one pair over two weeks and note its three most active hours.',
          },
        ],
      },
    ],
  },
  {
    slug: 'position-sizing-and-drawdown',
    title: 'Position Sizing and Drawdown Control',
    shortDescription: 'Turn a stop distance into a position size, and set limits that keep a losing run survivable.',
    categorySlug: 'forex',
    level: 'beginner',
    isFeatured: true,
    outcomes: [
      'Calculate position size from risk, not conviction',
      'Place stops that reflect current volatility',
      'Understand why large drawdowns are hard to recover',
      'Write daily and weekly loss limits you can follow',
    ],
    sections: [
      {
        title: 'Sizing a trade',
        lessons: [
          {
            slug: 'risk-per-trade',
            title: 'Risk per trade',
            summary: 'Start with the amount you can lose, and let position size follow.',
            body: [
              'Position size is the money at risk divided by the loss per unit if the stop is hit. With a 10,000 US dollar account and 1% risk, the most you plan to lose is 100 dollars. If the stop is 50 pips away, each pip can be worth 2 dollars.',
              'On a standard EUR/USD lot, one pip is worth about 10 US dollars, so 2 dollars per pip is 0.20 lots. Pairs not quoted in your account currency need a conversion step.',
              'Notice what is missing: how confident you feel. Keeping risk constant means one poor decision cannot outweigh many good ones. Actual losses can still exceed the plan when price gaps or slips past a stop.',
            ],
            keyPoints: ['Size = money at risk ÷ loss per unit at the stop', 'Wider stop, smaller position', 'Slippage can make a loss larger than planned'],
            practice: 'Calculate the size for three trades with stops of 20, 50 and 120 pips at the same account risk.',
          },
          {
            slug: 'volatility-based-stops',
            title: 'Volatility-based stops',
            summary: 'Average True Range helps you keep a stop outside ordinary noise.',
            body: [
              'Average True Range, or ATR, measures how far price typically travels per candle, including gaps. A 14-period setting is a common default. It describes the size of movement and says nothing about direction.',
              'A stop placed at a multiple of ATR adapts to conditions. If ATR is 12 pips, a stop at twice ATR sits 24 pips away. When volatility doubles, the stop widens and the position shrinks, so the money at risk stays the same.',
              'Combine it with structure. Place the stop beyond the swing that invalidates the idea, then check that the distance is not smaller than normal noise.',
            ],
            keyPoints: ['ATR measures size, not direction', 'Let volatility set distance and risk set size', 'Structure decides where the idea is wrong'],
            practice: 'Review ten past trades. Express each stop as a multiple of ATR at entry and look for a pattern in the early exits.',
          },
        ],
      },
      {
        title: 'Protecting the account',
        lessons: [
          {
            slug: 'drawdown-arithmetic',
            title: 'Drawdown arithmetic',
            summary: 'Losses and the gains needed to recover them are not symmetrical.',
            body: [
              'Drawdown is the fall from an account’s highest value to a later low. A 10% drawdown needs a gain of about 11% to recover. A 25% drawdown needs about 33%, and a 50% drawdown needs 100%.',
              'Losing runs are normal. A strategy that wins half the time will produce a run of several losses sooner or later. At 1% risk, ten consecutive losses cost roughly 9.6% of the account. At 5% risk, the same run costs about 40%.',
              'This is why risk per trade matters more than any single entry. It decides whether you are still trading when conditions improve.',
            ],
            keyPoints: ['A 50% loss needs a 100% gain', 'Plan for losing runs, not averages', 'Small risk keeps recovery realistic'],
            practice: 'Work out the drawdown after eight straight losses at your current risk, then decide whether you would keep following the plan.',
          },
          {
            slug: 'loss-limits',
            title: 'Writing loss limits',
            summary: 'A limit only works if it was written before you needed it.',
            body: [
              'Set a daily loss limit, a weekly limit and a point at which you stop and review the strategy. A daily limit of two or three times your risk per trade is a workable starting point.',
              'Count open risk as well as closed losses. Three long positions on pairs that all contain the US dollar may behave like one larger trade, so cap your combined exposure.',
              'Define what happens at the limit in plain terms: close the platform, record the trades, return the next day. A vague instruction to be careful will not hold under pressure.',
            ],
            keyPoints: ['Write limits in advance', 'Include correlated open positions', 'Specify the action, not the feeling'],
            practice: 'Write a one-page risk plan with three limits and the exact action each one triggers.',
          },
        ],
      },
    ],
  },
];
