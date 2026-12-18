// The worked example in the lesson preview: a real EUR/USD uptrend, its swings, and the rule they show.
// Four-hour candles from 28 April to 8 May 2026, resampled from Yahoo Finance hourly data.
export const MARKET = { symbol: 'EUR/USD', interval: '4H', period: '28 Apr – 8 May 2026' };

export const CHART = { width: 640, height: 262 };
// The plot holds the candles. Prices sit to its right and dates below it.
export const PLOT = { width: 578, height: 240 };

// [open, high, low, close]
const OHLC = [
  [1.1716, 1.1719, 1.1690, 1.1701],
  [1.1701, 1.1711, 1.1686, 1.1686],
  [1.1685, 1.1719, 1.1682, 1.1716],
  [1.1716, 1.1721, 1.1710, 1.1712],
  [1.1714, 1.1722, 1.1714, 1.1722],
  [1.1723, 1.1725, 1.1710, 1.1710],
  [1.1710, 1.1712, 1.1701, 1.1710],
  [1.1708, 1.1712, 1.1699, 1.1705],
  [1.1705, 1.1711, 1.1688, 1.1699],
  [1.1699, 1.1701, 1.1667, 1.1680],
  [1.1680, 1.1689, 1.1671, 1.1689],
  [1.1692, 1.1693, 1.1666, 1.1669],
  [1.1670, 1.1685, 1.1659, 1.1682],
  [1.1684, 1.1722, 1.1678, 1.1708],
  [1.1708, 1.1738, 1.1688, 1.1733],
  [1.1732, 1.1744, 1.1727, 1.1740],
  [1.1738, 1.1741, 1.1733, 1.1733],
  [1.1733, 1.1741, 1.1729, 1.1736],
  [1.1734, 1.1748, 1.1723, 1.1738],
  [1.1740, 1.1761, 1.1736, 1.1755],
  [1.1756, 1.1788, 1.1748, 1.1761],
  [1.1759, 1.1761, 1.1722, 1.1723],
  [1.1723, 1.1726, 1.1721, 1.1723],
  [1.1733, 1.1740, 1.1721, 1.1723],
  [1.1719, 1.1726, 1.1693, 1.1697],
  [1.1696, 1.1721, 1.1696, 1.1701],
  [1.1701, 1.1705, 1.1685, 1.1699],
  [1.1697, 1.1703, 1.1690, 1.1696],
  [1.1696, 1.1697, 1.1684, 1.1688],
  [1.1688, 1.1699, 1.1680, 1.1695],
  [1.1693, 1.1699, 1.1686, 1.1692],
  [1.1692, 1.1716, 1.1689, 1.1711],
  [1.1710, 1.1711, 1.1697, 1.1699],
  [1.1699, 1.1727, 1.1689, 1.1718],
  [1.1718, 1.1729, 1.1715, 1.1721],
  [1.1721, 1.1747, 1.1719, 1.1738],
  [1.1743, 1.1799, 1.1737, 1.1773],
  [1.1773, 1.1773, 1.1750, 1.1756],
  [1.1756, 1.1759, 1.1747, 1.1752],
  [1.1750, 1.1756, 1.1748, 1.1751],
  [1.1752, 1.1766, 1.1750, 1.1752],
  [1.1752, 1.1772, 1.1750, 1.1770],
  [1.1770, 1.1781, 1.1766, 1.1773],
  [1.1774, 1.1781, 1.1767, 1.1767],
  [1.1766, 1.1769, 1.1738, 1.1738],
  [1.1737, 1.1747, 1.1727, 1.1734],
  [1.1736, 1.1738, 1.1729, 1.1733],
  [1.1734, 1.1751, 1.1732, 1.1747],
  [1.1747, 1.1777, 1.1747, 1.1769],
  [1.1769, 1.1790, 1.1763, 1.1777],
  [1.1777, 1.1787, 1.1774, 1.1784],
  [1.1783, 1.1791, 1.1783, 1.1790],
];

const PRICE_TOP = 1.1822;
const PRICE_BOTTOM = 1.1638;
const STEP = PLOT.width / (OHLC.length + 1);
export const BODY_WIDTH = STEP * 0.68;

const toX = (index) => STEP * (index + 1);
const toY = (price) => ((PRICE_TOP - price) / (PRICE_TOP - PRICE_BOTTOM)) * PLOT.height;
export const formatPrice = (price) => price.toFixed(4);

export const CANDLES = OHLC.map(([open, high, low, close], i) => ({
  x: toX(i),
  isUp: close >= open,
  top: toY(Math.max(open, close)),
  height: Math.max(1, Math.abs(toY(open) - toY(close))),
  high: toY(high),
  low: toY(low),
  closeY: toY(close),
  prices: { O: open, H: high, L: low, C: close },
}));

export const PRICE_TICKS = [1.18, 1.175, 1.17, 1.165].map((price) => ({ label: formatPrice(price), y: toY(price) }));

// `candle` is the first candle of that day (UTC).
export const DATE_TICKS = [
  { candle: 5, label: '29 Apr' },
  { candle: 11, label: '30 Apr' },
  { candle: 17, label: '1 May' },
  { candle: 23, label: '4 May' },
  { candle: 28, label: '5 May' },
  { candle: 34, label: '6 May' },
  { candle: 40, label: '7 May' },
  { candle: 46, label: '8 May' },
].map(({ candle, label }) => ({ label, x: toX(candle) }));

// A swing needs this many candles after it before it counts, so a label never appears early.
const CONFIRM_CANDLES = 3;
const SWING_POINTS = [
  { candle: 5, label: 'High', side: 'high' },
  { candle: 12, label: 'Low', side: 'low' },
  { candle: 20, label: 'Higher high', side: 'high' },
  { candle: 29, label: 'Higher low', side: 'low' },
  { candle: 36, label: 'Higher high', side: 'high' },
  { candle: 45, label: 'Higher low', side: 'low' },
];

export const SWINGS = SWING_POINTS.map((swing) => ({
  ...swing,
  at: swing.candle + CONFIRM_CANDLES + 1,
  x: CANDLES[swing.candle].x,
  y: CANDLES[swing.candle][swing.side],
}));
