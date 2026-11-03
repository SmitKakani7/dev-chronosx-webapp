'use client';

import React from 'react';
import styles from '../aiCockpit.module.scss';
import { TradingViewChart } from '@/components/tradingView/TradingViewChart';

export default function AiCockpitLiveChart() {
  return (
    <div
      className={styles.lightweightChartWrapper}
      style={{
        width: '100%',
        flex: '1 1 auto',
        height: '100%',
        minHeight: '520px',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      <TradingViewChart
        symbol="OANDA:XAUUSD"
        interval="60"
        height="100%"
        hideTopToolbar={true}
        hideSideToolbar={true}
        hideLegend={true}
        allowSymbolChange={false}
        style={{
          borderRadius: '0 0 18px 18px',
          flex: 1
        }}
      />
    </div>
  );
}
