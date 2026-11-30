'use client';

import React, { useState } from 'react';

// Country flag mapping for forex currencies
const CURRENCY_COUNTRY_MAP = {
    USD: 'US',
    EUR: 'EU',
    GBP: 'GB',
    JPY: 'JP',
    CHF: 'CH',
    AUD: 'AU',
    CAD: 'CA',
    NZD: 'NZ',
    CNH: 'CN',
    CNY: 'CN',
    SGD: 'SG',
    HKD: 'HK',
    SEK: 'SE',
    NOK: 'NO',
    MXN: 'MX',
    ZAR: 'ZA',
    TRY: 'TR',
    INR: 'IN'
};

// Single-asset logos (Metals, Commodities, Crypto, Indices)
const SPECIAL_ASSET_LOGOS = {
    XAU: 'https://s3-symbol-logo.tradingview.com/metal/gold.svg',
    GOLD: 'https://s3-symbol-logo.tradingview.com/metal/gold.svg',
    XAUUSD: 'https://s3-symbol-logo.tradingview.com/metal/gold.svg',
    XAG: 'https://s3-symbol-logo.tradingview.com/metal/silver.svg',
    SILVER: 'https://s3-symbol-logo.tradingview.com/metal/silver.svg',
    XAGUSD: 'https://s3-symbol-logo.tradingview.com/metal/silver.svg',
    USOIL: 'https://s3-symbol-logo.tradingview.com/crude-oil.svg',
    WTI: 'https://s3-symbol-logo.tradingview.com/crude-oil.svg',
    UKOIL: 'https://s3-symbol-logo.tradingview.com/crude-oil.svg',
    BRENT: 'https://s3-symbol-logo.tradingview.com/crude-oil.svg',
    OIL: 'https://s3-symbol-logo.tradingview.com/crude-oil.svg',
    BTC: 'https://s3-symbol-logo.tradingview.com/crypto/XTVCBTC.svg',
    BTCUSD: 'https://s3-symbol-logo.tradingview.com/crypto/XTVCBTC.svg',
    ETH: 'https://s3-symbol-logo.tradingview.com/crypto/XTVCETH.svg',
    ETHUSD: 'https://s3-symbol-logo.tradingview.com/crypto/XTVCETH.svg',
    SOL: 'https://s3-symbol-logo.tradingview.com/crypto/XTVCSOL.svg',
    SOLUSD: 'https://s3-symbol-logo.tradingview.com/crypto/XTVCSOL.svg',
    US30: 'https://s3-symbol-logo.tradingview.com/indices/dow-30.svg',
    DJ30: 'https://s3-symbol-logo.tradingview.com/indices/dow-30.svg',
    NAS100: 'https://s3-symbol-logo.tradingview.com/indices/nasdaq-100.svg',
    USTEC: 'https://s3-symbol-logo.tradingview.com/indices/nasdaq-100.svg',
    NDX: 'https://s3-symbol-logo.tradingview.com/indices/nasdaq-100.svg',
    GER40: 'https://s3-symbol-logo.tradingview.com/country/DE.svg',
    DAX: 'https://s3-symbol-logo.tradingview.com/country/DE.svg',
    UK100: 'https://s3-symbol-logo.tradingview.com/country/GB.svg',
    JPN225: 'https://s3-symbol-logo.tradingview.com/country/JP.svg'
};

function parseSymbol(rawSymbol = '') {
    const clean = String(rawSymbol).trim().toUpperCase().replace(/[^A-Z0-9]/g, '');

    // Check special assets first
    for (const key of Object.keys(SPECIAL_ASSET_LOGOS)) {
        if (clean === key || clean.startsWith(key)) {
            return { isSpecial: true, specialKey: key, clean };
        }
    }

    // 6-character forex pair (e.g. EURUSD, GBPJPY)
    if (clean.length === 6) {
        const base = clean.slice(0, 3);
        const quote = clean.slice(3, 6);
        return { isSpecial: false, base, quote, clean };
    }

    return { isSpecial: false, base: clean, quote: '', clean };
}

export default function TradingViewSymbolIcon({ symbol, size = 22, className = '' }) {
    const [img1Error, setImg1Error] = useState(false);
    const [img2Error, setImg2Error] = useState(false);

    const parsed = parseSymbol(symbol);

    // 1. Special single-asset (Gold, Silver, Oil, Crypto, Index)
    if (parsed.isSpecial) {
        const logoUrl = SPECIAL_ASSET_LOGOS[parsed.specialKey];
        const isMetalOrCrypto = parsed.specialKey.includes('XAU') || parsed.specialKey.includes('GOLD') ||
            parsed.specialKey.includes('XAG') || parsed.specialKey.includes('BTC') || parsed.specialKey.includes('ETH');

        // For gold/silver against USD, show the metal with US flag overlapping
        if (isMetalOrCrypto && parsed.clean.endsWith('USD')) {
            const circleSize = Math.round(size * 0.82);
            return (
                <div
                    className={className}
                    style={{
                        position: 'relative',
                        width: Math.round(size * 1.35),
                        height: size,
                        display: 'inline-flex',
                        alignItems: 'center',
                        flexShrink: 0
                    }}
                >
                    {/* Metal Logo */}
                    <div
                        style={{
                            width: circleSize,
                            height: circleSize,
                            borderRadius: '50%',
                            overflow: 'hidden',
                            background: '#1a1f26',
                            border: '1px solid rgba(255, 255, 255, 0.12)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            zIndex: 2,
                            position: 'relative'
                        }}
                    >
                        {!img1Error && logoUrl ? (
                            <img
                                src={logoUrl}
                                alt={symbol}
                                width={circleSize}
                                height={circleSize}
                                onError={() => setImg1Error(true)}
                                style={{ objectFit: 'cover', width: '100%', height: '100%' }}
                            />
                        ) : (
                            <span style={{ fontSize: 9, fontWeight: 800, color: '#f59e0b' }}>
                                {parsed.specialKey.slice(0, 3)}
                            </span>
                        )}
                    </div>
                    {/* US Quote Flag */}
                    <div
                        style={{
                            width: circleSize,
                            height: circleSize,
                            borderRadius: '50%',
                            overflow: 'hidden',
                            background: '#1a1f26',
                            border: '1px solid rgba(255, 255, 255, 0.12)',
                            position: 'absolute',
                            right: 0,
                            bottom: 0,
                            zIndex: 1
                        }}
                    >
                        {!img2Error ? (
                            <img
                                src="https://s3-symbol-logo.tradingview.com/country/US.svg"
                                alt="USD"
                                width={circleSize}
                                height={circleSize}
                                onError={() => setImg2Error(true)}
                                style={{ objectFit: 'cover', width: '100%', height: '100%' }}
                            />
                        ) : (
                            <span style={{ fontSize: 8, color: '#94a3b8' }}>$</span>
                        )}
                    </div>
                </div>
            );
        }

        // Single asset icon (Oil, Index, single token)
        return (
            <div
                className={className}
                style={{
                    width: size,
                    height: size,
                    borderRadius: '50%',
                    overflow: 'hidden',
                    background: '#1a1f26',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                }}
            >
                {!img1Error && logoUrl ? (
                    <img
                        src={logoUrl}
                        alt={symbol}
                        width={size}
                        height={size}
                        onError={() => setImg1Error(true)}
                        style={{ objectFit: 'cover', width: '100%', height: '100%' }}
                    />
                ) : (
                    <span style={{ fontSize: 9, fontWeight: 800, color: '#18C98B' }}>
                        {parsed.specialKey.slice(0, 3)}
                    </span>
                )}
            </div>
        );
    }

    // 2. Standard Forex Pair with Overlapping Country Flags
    const baseCountry = CURRENCY_COUNTRY_MAP[parsed.base];
    const quoteCountry = CURRENCY_COUNTRY_MAP[parsed.quote];

    if (baseCountry && quoteCountry) {
        const circleSize = Math.round(size * 0.82);
        return (
            <div
                className={className}
                style={{
                    position: 'relative',
                    width: Math.round(size * 1.35),
                    height: size,
                    display: 'inline-flex',
                    alignItems: 'center',
                    flexShrink: 0
                }}
            >
                {/* Base Currency Flag (left/top) */}
                <div
                    style={{
                        width: circleSize,
                        height: circleSize,
                        borderRadius: '50%',
                        overflow: 'hidden',
                        background: '#1a1f26',
                        border: '1px solid rgba(255, 255, 255, 0.15)',
                        zIndex: 2,
                        position: 'relative'
                    }}
                >
                    {!img1Error ? (
                        <img
                            src={`https://s3-symbol-logo.tradingview.com/country/${baseCountry}.svg`}
                            alt={parsed.base}
                            width={circleSize}
                            height={circleSize}
                            onError={() => setImg1Error(true)}
                            style={{ objectFit: 'cover', width: '100%', height: '100%' }}
                        />
                    ) : (
                        <span style={{ fontSize: 8, color: '#94a3b8' }}>{parsed.base}</span>
                    )}
                </div>

                {/* Quote Currency Flag (right/bottom) */}
                <div
                    style={{
                        width: circleSize,
                        height: circleSize,
                        borderRadius: '50%',
                        overflow: 'hidden',
                        background: '#1a1f26',
                        border: '1px solid rgba(255, 255, 255, 0.15)',
                        position: 'absolute',
                        right: 0,
                        bottom: 0,
                        zIndex: 1
                    }}
                >
                    {!img2Error ? (
                        <img
                            src={`https://s3-symbol-logo.tradingview.com/country/${quoteCountry}.svg`}
                            alt={parsed.quote}
                            width={circleSize}
                            height={circleSize}
                            onError={() => setImg2Error(true)}
                            style={{ objectFit: 'cover', width: '100%', height: '100%' }}
                        />
                    ) : (
                        <span style={{ fontSize: 8, color: '#94a3b8' }}>{parsed.quote}</span>
                    )}
                </div>
            </div>
        );
    }

    // Fallback: single country or generic badge
    const singleCountry = baseCountry || quoteCountry;
    return (
        <div
            className={className}
            style={{
                width: size,
                height: size,
                borderRadius: '50%',
                overflow: 'hidden',
                background: '#1a1f26',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
            }}
        >
            {singleCountry && !img1Error ? (
                <img
                    src={`https://s3-symbol-logo.tradingview.com/country/${singleCountry}.svg`}
                    alt={symbol}
                    width={size}
                    height={size}
                    onError={() => setImg1Error(true)}
                    style={{ objectFit: 'cover', width: '100%', height: '100%' }}
                />
            ) : (
                <span style={{ fontSize: 10, fontWeight: 800, color: '#18C98B' }}>
                    {parsed.clean.slice(0, 3)}
                </span>
            )}
        </div>
    );
}

export { TradingViewSymbolIcon as SymbolIcon };
