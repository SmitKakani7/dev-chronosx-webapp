export const ARBITRAGE_COURSES = [
  {
    slug: 'spread-mechanics',
    title: 'Spread Mechanics',
    shortDescription: 'See how related prices drift apart, what it costs to trade the gap, and why it may not close.',
    categorySlug: 'arbitrage',
    level: 'intermediate',
    outcomes: [
      'Distinguish pure from statistical arbitrage',
      'Calculate a gap using executable prices',
      'Measure how unusual a spread is',
      'Define when a relationship has broken',
    ],
    sections: [
      {
        title: 'Finding the gap',
        lessons: [
          {
            slug: 'types-of-arbitrage',
            title: 'Types of arbitrage',
            summary: 'The same word covers trades with very different risks.',
            body: [
              'Pure arbitrage buys and sells the same asset at different prices at the same moment. In liquid markets these gaps are brief, small and heavily contested.',
              'Triangular arbitrage compares three currency pairs. If EUR/USD and USD/JPY imply one EUR/JPY price and the market shows another, a gap exists in theory. Costs usually consume it.',
              'Statistical arbitrage trades assets that have tended to move together. It relies on a relationship continuing, so it carries market risk and should never be described as risk-free.',
            ],
            keyPoints: ['Pure gaps are brief and contested', 'Triangular gaps must exceed three sets of costs', 'Statistical arbitrage carries real risk'],
            practice: 'Multiply EUR/USD by USD/JPY and compare the result with quoted EUR/JPY at five different times.',
          },
          {
            slug: 'executable-prices',
            title: 'Executable prices',
            summary: 'A gap between mid-prices is often no gap at all.',
            body: [
              'You buy at the ask and sell at the bid. To test a gap between two venues, compare the bid on the expensive one with the ask on the cheaper one. Anything else overstates the opportunity.',
              'Subtract commission on both sides, financing if you hold overnight, and transfer costs if funds must move. What remains is the net gap.',
              'Then consider size. The best quoted price may cover only a small volume, and larger orders fill at worse prices. A gap that works for a small order can vanish for a larger one.',
            ],
            keyPoints: ['Compare bid with ask, not mid with mid', 'Subtract costs on both legs', 'Check the volume available'],
            practice: 'Record bid and ask from two sources for the same asset and calculate the net gap after commission.',
          },
        ],
      },
      {
        title: 'Trading the relationship',
        lessons: [
          {
            slug: 'measuring-a-spread',
            title: 'Measuring a spread',
            summary: 'Describe how far a spread has moved relative to its own history.',
            body: [
              'For two related assets, build a spread by subtracting one price from the other after scaling by a hedge ratio. Then measure its average and standard deviation over a recent window.',
              'A z-score is the current spread minus the average, divided by the standard deviation. A reading of two means the spread is two standard deviations above its recent average.',
              'This tells you the spread is unusual, not that it must return. Price spreads often have more extreme moves than a normal distribution suggests.',
            ],
            keyPoints: ['Scale the legs with a hedge ratio', 'Z-score measures distance from average', 'Unusual does not mean about to reverse'],
            practice: 'Calculate a 60-day z-score for two related assets and mark every reading beyond two.',
          },
          {
            slug: 'when-it-breaks',
            title: 'When the relationship breaks',
            summary: 'Decide in advance what would convince you the link has gone.',
            body: [
              'Relationships end for real reasons: a central bank changes policy, a company is acquired, an index changes its members. The spread then moves to a new level and stays there.',
              'Adding to a losing spread because it looks even more attractive is how small losses become large ones. Set a maximum distance and a maximum holding time before you enter.',
              'Re-estimate the hedge ratio on a schedule, and watch for drift. A ratio that keeps changing suggests the relationship was never stable enough to trade.',
            ],
            keyPoints: ['Use both a distance stop and a time stop', 'Do not add without a limit', 'Watch the hedge ratio for drift'],
            practice: 'Write an exit rule for a spread trade that covers distance, time and one fundamental event.',
          },
        ],
      },
    ],
  },
  {
    slug: 'latency-and-hedging',
    title: 'Latency and Hedging',
    shortDescription: 'Measure the delay between seeing a price and filling an order, and manage the exposure in between.',
    categorySlug: 'arbitrage',
    level: 'advanced',
    outcomes: [
      'Break total delay into measurable parts',
      'Judge latency by its worst cases',
      'Control the risk of a half-filled trade',
      'Hedge exposure and account for what remains',
    ],
    sections: [
      {
        title: 'Latency',
        lessons: [
          {
            slug: 'where-time-goes',
            title: 'Where the time goes',
            summary: 'Total delay is a chain, and only some links are yours to shorten.',
            body: [
              'Delay builds up as a quote travels to you, your software decides, the order travels back and the venue processes it. Timestamp each stage, or you will end up improving the wrong one.',
              'Distance sets a floor. Light in fibre covers roughly 200 kilometres per millisecond, so a venue 5,600 kilometres away needs at least 56 milliseconds for a round trip, before any processing.',
              'For most retail strategies, hosting near the broker’s server matters more than faster code. If your strategy needs to beat professional firms on speed alone, reconsider the strategy.',
            ],
            keyPoints: ['Timestamp every stage', 'Distance sets a hard minimum', 'Do not compete on speed alone'],
            practice: 'Measure the round-trip time to your trading server 100 times at different hours.',
          },
          {
            slug: 'worst-case-latency',
            title: 'Worst-case latency',
            summary: 'Averages hide the moments that cost you money.',
            body: [
              'Sort your measurements and look at the 95th and 99th percentiles. An average of 40 milliseconds means little if one order in a hundred takes 900.',
              'Slow responses tend to arrive together with fast markets, because everyone is sending orders at once. That is when a delayed fill does most damage.',
              'Set a maximum acceptable age for a quote. If the price you are acting on is older than that, skip the trade. Missing an opportunity costs less than trading on a price that no longer exists.',
            ],
            keyPoints: ['Track the 95th and 99th percentiles', 'Delays cluster in volatile markets', 'Reject stale quotes'],
            practice: 'Find the 50th, 95th and 99th percentiles of your measurements and choose a quote-age limit from them.',
          },
        ],
      },
      {
        title: 'Hedging',
        lessons: [
          {
            slug: 'leg-risk',
            title: 'Leg risk',
            summary: 'Between the first fill and the second, you hold a position you did not want.',
            body: [
              'A two-sided trade is only hedged once both sides are filled. If the first fills and the second is rejected, you have an open directional position.',
              'Trade the harder side first. If the less liquid leg fails, nothing has happened. If it fills, the liquid side should be easier to complete.',
              'Decide beforehand what to do when the second leg fails: retry up to a price limit, then close the first leg. Accept the small loss instead of waiting for the market to rescue the trade.',
            ],
            keyPoints: ['Unmatched legs are directional risk', 'Fill the less liquid side first', 'Predefine the unwind'],
            practice: 'Draw a flow chart covering every outcome of a two-leg order, including partial fills.',
          },
          {
            slug: 'residual-exposure',
            title: 'Residual exposure',
            summary: 'A hedge reduces one risk and usually leaves others behind.',
            body: [
              'Hedging with a related but different asset leaves basis risk, the chance that the two stop moving together. Hedging across currencies leaves currency risk. Two venues leave you exposed to either one failing.',
              'Margin needs attention too. Gains on one venue cannot always cover losses on another, so one leg can be closed by a margin call while the overall trade is level.',
              'List what remains after each hedge, estimate a bad day for each item, and size the trade on that total.',
            ],
            keyPoints: ['Hedged does not mean risk-free', 'Margin is separate on each venue', 'Size on what remains'],
            practice: 'Take one hedged idea and list every remaining exposure with an estimated worst-day loss.',
          },
        ],
      },
    ],
  },
];
