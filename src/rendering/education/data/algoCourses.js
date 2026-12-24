export const ALGO_COURSES = [
  {
    slug: 'expert-advisor-architecture',
    title: 'Expert Advisor Architecture for MT5',
    shortDescription: 'Structure an Expert Advisor so signals, risk and execution can be tested and changed separately.',
    categorySlug: 'algo',
    level: 'intermediate',
    outcomes: [
      'Explain the MT5 event model',
      'Separate signal, risk and execution code',
      'Handle order errors and partial state safely',
      'Prepare an advisor to recover after a restart',
    ],
    sections: [
      {
        title: 'Design',
        lessons: [
          {
            slug: 'event-model',
            title: 'The MT5 event model',
            summary: 'An Expert Advisor reacts to events, so know which ones fire and when.',
            body: [
              'MetaTrader 5 calls your code through handlers. OnInit runs when the advisor starts, OnTick runs when a new quote arrives for the chart symbol, and OnDeinit runs when it stops. OnTimer is available when you need work done on a schedule.',
              'Ticks do not queue indefinitely. If OnTick is still running when another quote arrives, that quote may not trigger its own call. Keep the handler short and never assume you will see every price.',
              'Most strategies only need a decision once per bar. Store the opening time of the last processed bar, compare it on each tick, and return early when it has not changed.',
            ],
            keyPoints: ['Create indicator handles once, in OnInit', 'OnTick may miss quotes while busy', 'Detect new bars explicitly'],
            practice: 'Write an advisor that logs one message per new bar and nothing else. Confirm the count in the tester.',
          },
          {
            slug: 'separate-the-concerns',
            title: 'Separate the concerns',
            summary: 'Three small modules are easier to trust than one large handler.',
            body: [
              'Let a signal module answer one question: buy, sell or nothing. Let a risk module turn a signal and stop distance into a volume, or refuse the trade. Let an execution module send the order and report what happened.',
              'This division pays off in testing. You can check position sizing with fixed inputs and no market data, and you can replace the signal without touching the code that handles money.',
              'Pass values between modules explicitly. Shared global variables make it hard to see why a trade was taken.',
            ],
            keyPoints: ['Signal, risk and execution stay apart', 'Risk can always say no', 'Pass values, avoid hidden globals'],
            practice: 'Take an existing advisor and highlight each line as signal, risk or execution. Note where they are tangled.',
          },
        ],
      },
      {
        title: 'Running it',
        lessons: [
          {
            slug: 'order-handling',
            title: 'Order handling',
            summary: 'A request to trade is not a trade until the server confirms it.',
            body: [
              'Check the symbol’s minimum volume, volume step and minimum stop distance before sending an order. Requests that break these rules are rejected, and the limits differ between brokers.',
              'After sending, read the return code. Some failures, such as a changed price, may justify a limited number of retries. Others, such as insufficient margin, should stop the attempt. Never retry in an endless loop.',
              'Give each advisor its own magic number so it manages only the positions it opened. Without one, two advisors on the same account can interfere with each other.',
            ],
            keyPoints: ['Validate against symbol limits first', 'Treat retryable and final errors differently', 'Use a unique magic number'],
            practice: 'List the return codes your advisor handles today and decide whether each should retry, stop or alert.',
          },
          {
            slug: 'recovery',
            title: 'Restart and recovery',
            summary: 'Terminals close and connections drop. The advisor should resume without guessing.',
            body: [
              'Variables in memory disappear when a terminal restarts. On start, rebuild state from the account: read open positions, filter by magic number and symbol, and work out what the advisor should be doing.',
              'Place protective stops on the server with the order where possible. A stop that exists only inside your code offers no protection while the terminal is offline.',
              'Log each decision with its inputs. When something unexpected happens, a useful log tells you what the advisor saw, what it decided and how the server replied.',
            ],
            keyPoints: ['Rebuild state from live positions', 'Keep stops on the server', 'Log inputs alongside decisions'],
            practice: 'On a demo account, restart the terminal with a position open and confirm the advisor still manages it.',
          },
        ],
      },
    ],
  },
  {
    slug: 'backtesting-without-overfitting',
    title: 'Backtesting Without Overfitting',
    shortDescription: 'Run tests that can fail, and learn to tell a real edge from settings that simply fit the past.',
    categorySlug: 'algo',
    level: 'intermediate',
    isFeatured: true,
    outcomes: [
      'Check historical data before you trust it',
      'Model spread, commission and slippage',
      'Hold back data for an honest final test',
      'Run a walk-forward analysis',
    ],
    sections: [
      {
        title: 'A fair test',
        lessons: [
          {
            slug: 'data-quality',
            title: 'Data quality',
            summary: 'A backtest can only be as reliable as the prices it reads.',
            body: [
              'Look for missing periods, duplicate candles and isolated price spikes before testing. One false spike can create a trade that never could have happened.',
              'Bar data records open, high, low and close, but not the order in which the high and low occurred. If your target and stop both sit inside one bar, the test has to assume which came first. Tick data reduces that uncertainty.',
              'Include different conditions. A trend strategy tested only on a trending year tells you about the year, not the strategy.',
            ],
            keyPoints: ['Inspect data before testing', 'Bars hide the order of events', 'Cover several market regimes'],
            practice: 'Chart the number of candles per day in your dataset and investigate every day that differs from normal.',
          },
          {
            slug: 'realistic-costs',
            title: 'Realistic costs',
            summary: 'Costs are small per trade and decisive over hundreds of them.',
            body: [
              'Include spread, commission, overnight financing and slippage. A strategy averaging three pips per trade before costs loses a third of its edge to a one-pip spread.',
              'Spread is not constant. It can widen around news and rollover, which is when some strategies trade most. Use variable spreads if you have them, or test with a deliberately cautious fixed value.',
              'Then raise your cost assumption by half and run it again. If the result collapses, the edge was too thin to depend on.',
            ],
            keyPoints: ['Model every cost', 'Assume spreads widen at bad moments', 'Stress costs before trusting profit'],
            practice: 'Re-run one test at 1×, 1.5× and 2× costs and compare the average result per trade.',
          },
        ],
      },
      {
        title: 'Guarding against luck',
        lessons: [
          {
            slug: 'in-and-out-of-sample',
            title: 'In-sample and out-of-sample',
            summary: 'Develop on one part of the data and judge on another you have not touched.',
            body: [
              'Reserve a recent portion of your data, perhaps the last 30%, and leave it alone while you develop. Choose rules and settings on the earlier portion only.',
              'When you are finished, run the reserved portion once. Some decline is normal. A complete collapse suggests the rules described noise.',
              'The reserved data loses its value each time you use it to make a change. If you adjust the strategy after seeing the result, it has become part of development and you need fresh data.',
            ],
            keyPoints: ['Split before you start', 'Expect some decline', 'Each look at reserved data uses it up'],
            practice: 'Split your data, record the split date, and commit in writing to a single final run.',
          },
          {
            slug: 'walk-forward',
            title: 'Walk-forward analysis',
            summary: 'Repeat the develop-then-test cycle through time to see whether results persist.',
            body: [
              'Optimise on one window, test on the period straight after it, then move both windows forward and repeat. Joining the test periods gives a record in which every result came from data the settings had not seen.',
              'Look at consistency as well as the total. One excellent window and several poor ones is weaker evidence than modest results throughout.',
              'Check the neighbours of your chosen setting too. If a 20-period average works but 19 and 21 both fail, the result is probably an accident. A broad area of similar results is more convincing.',
            ],
            keyPoints: ['Always test on the next unseen period', 'Prefer consistency over a large total', 'Trust plateaus, not isolated peaks'],
            practice: 'Run at least four walk-forward windows and record the result of each test period separately.',
          },
        ],
      },
    ],
  },
];
