export const AI_COURSES = [
  {
    slug: 'ai-chart-reading',
    title: 'AI Chart Reading',
    shortDescription: 'Interpret AI chart analysis across timeframes, and check its claims against the price in front of you.',
    categorySlug: 'ai',
    level: 'beginner',
    isFeatured: true,
    outcomes: [
      'Give an AI model a chart it can read well',
      'Combine several timeframes into one view',
      'Tell a confirmed breakout from an attempt',
      'Verify each AI claim before acting on it',
    ],
    sections: [
      {
        title: 'Getting a useful reading',
        lessons: [
          {
            slug: 'what-the-model-sees',
            title: 'What the model sees',
            summary: 'A model reading a chart image knows only what is visible in it.',
            body: [
              'An image-based model works from the candles, labels and lines in your screenshot. It does not know the news, your account size or the price action outside the frame unless you provide it.',
              'Help it by showing the symbol, timeframe and price axis clearly. Include enough history to show the current structure, often 100 to 200 candles, and remove indicators you are not using.',
              'Models can state a wrong price level with complete confidence. Treat every number as a claim to check against your own chart.',
            ],
            keyPoints: ['Show symbol, timeframe and price axis', 'Remove clutter', 'Check every number yourself'],
            practice: 'Submit the same chart twice, once cluttered and once clean, and compare the levels you get back.',
          },
          {
            slug: 'multiple-timeframes',
            title: 'Multiple timeframes',
            summary: 'Use a higher timeframe for direction and a lower one for timing.',
            body: [
              'Pick two or three timeframes separated by a factor of about four to six, such as daily, four-hour and one-hour. Ask for a reading of each before asking for a combined view.',
              'Confluence means independent observations agree. A one-hour uptrend inside a daily uptrend is a simpler picture than one pushing against it. Three momentum indicators agreeing is not confluence, because they measure much the same thing.',
              'When timeframes conflict, the useful conclusion is often to wait. Asking the model again until it agrees with you defeats the purpose.',
            ],
            keyPoints: ['Higher for direction, lower for timing', 'Confluence needs independent evidence', 'Conflict is a reason to wait'],
            practice: 'Write your own reading of three timeframes first, then compare it with the AI version and note the differences.',
          },
        ],
      },
      {
        title: 'Acting on it',
        lessons: [
          {
            slug: 'breakout-confirmation',
            title: 'Breakout confirmation',
            summary: 'Decide what counts as a breakout before asking whether one happened.',
            body: [
              'Price trading beyond a level is an attempt. Confirmation needs a rule, such as a candle closing beyond the level on your chosen timeframe, or a retest that holds.',
              'State the rule in your question. “Has the four-hour candle closed above this level?” can be checked. “Is this a breakout?” invites opinion.',
              'Make sure the candle has actually closed. A reading taken halfway through a candle can change completely before it ends.',
            ],
            keyPoints: ['Define confirmation first', 'Ask questions that can be checked', 'Wait for the close'],
            practice: 'Find ten breakouts on one pair and record how many satisfied your rule and then continued.',
          },
          {
            slug: 'verification-checklist',
            title: 'A verification checklist',
            summary: 'A short routine catches many errors before they cost money.',
            body: [
              'Check four things: the levels exist on your chart, the stated trend matches your swing definition, the invalidation point makes sense, and no major news is due during the trade.',
              'Ask for the strongest argument against the idea. If the model raises a point you had missed, look into it before continuing.',
              'Then calculate the position size yourself. The model’s confidence is not a probability of profit and should never change how much you risk.',
            ],
            keyPoints: ['Check levels, trend, invalidation and news', 'Ask for the opposing case', 'Confidence never sets position size'],
            practice: 'Use the checklist on your next five AI readings and count the errors you find.',
          },
        ],
      },
    ],
  },
  {
    slug: 'signal-filtering-and-validation',
    title: 'Signal Filtering and Validation',
    shortDescription: 'Judge whether a model’s signals add anything, filter the weak ones, and notice when performance fades.',
    categorySlug: 'ai',
    level: 'advanced',
    outcomes: [
      'Compare signals with a simple baseline',
      'Choose a threshold using net results',
      'Spot information leaking from the future',
      'Monitor live signals against expectations',
    ],
    sections: [
      {
        title: 'Filtering',
        lessons: [
          {
            slug: 'beat-the-baseline',
            title: 'Beat the baseline',
            summary: 'A signal is useful only if it improves on something simpler.',
            body: [
              'Before judging a model, build a baseline: a moving-average rule, random entries with the same exits, or holding the asset. Run it over the same period with the same costs.',
              'Accuracy on its own can mislead. A model that is right 70% of the time still loses money if its average loss is three times its average win. Use expectancy: win rate times average win, minus loss rate times average loss.',
              'If the model cannot beat the baseline after costs, the extra complexity is not earning its place.',
            ],
            keyPoints: ['Compare on equal periods and costs', 'Expectancy matters more than accuracy', 'Complexity has to earn its place'],
            practice: 'Calculate expectancy for one signal source and for a simple moving-average rule over the same months.',
          },
          {
            slug: 'choosing-a-threshold',
            title: 'Choosing a threshold',
            summary: 'Filtering trades fewer signals for, ideally, better ones.',
            body: [
              'Group past signals by confidence score and calculate the net result of each group. If higher scores do not give better results, the score is not useful as a filter.',
              'Raising the threshold reduces the number of trades, and small samples are unreliable. Twenty excellent trades are weaker evidence than two hundred decent ones.',
              'Choose the threshold on development data and confirm it on data you held back. Picking the best value from the full history is overfitting in another form.',
            ],
            keyPoints: ['Check that the score ranks outcomes', 'Watch the sample size', 'Confirm on unseen data'],
            practice: 'Split past signals into five groups by score and chart the average net result of each.',
          },
        ],
      },
      {
        title: 'Validation',
        lessons: [
          {
            slug: 'data-leakage',
            title: 'Data leakage',
            summary: 'Results that look too good often contain information from the future.',
            body: [
              'Leakage happens when a model learns from data it could not have had at the time. Common causes are using a candle’s close to trade at its open, scaling with the average of the full dataset, and using economic figures that were revised later.',
              'Randomly shuffling time-series data also leaks, because the model trains on days either side of the one it is tested on. Split by date, and leave a gap when trades overlap the boundary.',
              'For each input, ask when it would actually have been available. If you cannot answer, leave it out.',
            ],
            keyPoints: ['Every input needs an availability time', 'Split by date, never at random', 'Be suspicious of excellent results'],
            practice: 'List every input to one model with the exact moment it becomes available.',
          },
          {
            slug: 'monitoring-live-signals',
            title: 'Monitoring live signals',
            summary: 'Markets change, so a validated signal needs continued checking.',
            body: [
              'Run new signals on a demo account or at minimal size first. You are checking that live fills, costs and signal frequency match the test.',
              'Write down the expected range for win rate, average trade and drawdown. Review after a fixed number of trades, such as 50, and not after a bad afternoon.',
              'Define in advance what reduces size and what stops the strategy. Going beyond the worst drawdown in testing is a reasonable point to stop and investigate.',
            ],
            keyPoints: ['Start small and compare with the test', 'Review on a schedule', 'Set the stop condition in advance'],
            practice: 'Write a one-page monitoring plan with three metrics, their expected ranges and the action if each is breached.',
          },
        ],
      },
    ],
  },
];
