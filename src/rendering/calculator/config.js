export const PAIRS_CONFIG = {
    'XAU/USD': { contractSize: 100, pipSize: 0.01, defaultPrice: 4015.00, base: 'XAU', quote: 'USD', type: 'metal' },
    'EUR/USD': { contractSize: 100000, pipSize: 0.0001, defaultPrice: 1.12110, base: 'EUR', quote: 'USD', type: 'forex' },
    'GBP/USD': { contractSize: 100000, pipSize: 0.0001, defaultPrice: 1.33480, base: 'GBP', quote: 'USD', type: 'forex' },
    'GBP/JPY': { contractSize: 100000, pipSize: 0.01, defaultPrice: 201.450, base: 'GBP', quote: 'JPY', type: 'jpy' },
    'EUR/JPY': { contractSize: 100000, pipSize: 0.01, defaultPrice: 168.250, base: 'EUR', quote: 'JPY', type: 'jpy' },
    'USD/CAD': { contractSize: 100000, pipSize: 0.0001, defaultPrice: 1.38120, base: 'USD', quote: 'CAD', type: 'forex' },
};

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'AED', 'JPY', 'CAD', 'AUD', 'CHF', 'NZD'];

export const RATES_TO_USD = {
    USD: 1.0,
    EUR: 1.08450,
    GBP: 1.29200,
    AUD: 0.65400,
    NZD: 0.59800,
    CAD: 1 / 1.38500,
    CHF: 1 / 0.88400,
    JPY: 1 / 154.200,
    AED: 1 / 3.6725,
    XAU: 4308.18,
    BTC: 94250.00,
    ETH: 2780.00,
};

export const LEVERAGES = [
    { label: '1:1 (No Leverage)', value: 1 },
    { label: '1:10', value: 10 },
    { label: '1:20', value: 20 },
    { label: '1:30', value: 30 },
    { label: '1:50', value: 50 },
    { label: '1:100', value: 100 },
    { label: '1:200', value: 200 },
    { label: '1:400', value: 400 },
    { label: '1:500', value: 500 },
    { label: '1:1000', value: 1000 },
];
