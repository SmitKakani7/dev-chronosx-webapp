"use client";
import React from 'react';
import { motion } from 'framer-motion';
import SectionHeader from '@/components/sectionHeader';
import styles from '../customBotBuilder.module.scss';
import { useLanguage } from '@/context/LanguageContext';

const getConfigLayers = (t) => [
  {
    layer: t('customBotBuilder.configurableLayersSection.market', 'Market'),
    control: t('customBotBuilder.configurableLayersSection.symbolMarketTimeframe', 'Symbol, market & timeframe')
  },
  {
    layer: t('customBotBuilder.configurableLayersSection.indicators', 'Indicators'),
    control: t('customBotBuilder.configurableLayersSection.emaRsiMacdBollinger', 'EMA, RSI, MACD, Bollinger Bands & more')
  },
  {
    layer: t('customBotBuilder.configurableLayersSection.entryLogic', 'Entry Logic'),
    control: t('customBotBuilder.configurableLayersSection.multipleTechnicalConditionsConfirmations', 'Multiple technical conditions & confirmations')
  },
  {
    layer: t('customBotBuilder.configurableLayersSection.exitLogic', 'Exit Logic'),
    control: t('customBotBuilder.configurableLayersSection.takeProfitStopLoss', 'Take Profit, Stop Loss & Trailing Stop')
  },
  {
    layer: t('customBotBuilder.configurableLayersSection.risk', 'Risk'),
    control: t('customBotBuilder.configurableLayersSection.riskParametersRiskReward', 'Risk parameters & risk-reward structure')
  },
  {
    layer: t('customBotBuilder.configurableLayersSection.positionSize', 'Position Size'),
    control: t('customBotBuilder.configurableLayersSection.customLotSizeSizing', 'Custom lot-size / sizing formulas')
  },
  {
    layer: t('customBotBuilder.configurableLayersSection.execution', 'Execution'),
    control: t('customBotBuilder.configurableLayersSection.tradeDirectionAndExecution', 'Trade direction and execution conditions')
  }
];

export default function ConfigurableLayersSection() {
  const { t } = useLanguage();
  const CONFIG_LAYERS = getConfigLayers(t);
  return (
    <section className={styles.configurableLayersSection}>
      <div className="container">
        <SectionHeader
          badge={t('customBotBuilder.configurableLayersSection.section06WhatYou', 'SECTION 06 — WHAT YOU CAN CONFIGURE')}
          title1={t('customBotBuilder.configurableLayersSection.everythingBehindTheStrategy', 'Everything Behind the Strategy,')}
          title2={t('customBotBuilder.configurableLayersSection.inOnePlace', 'In One Place')}
          description={t('customBotBuilder.configurableLayersSection.totalControlOverEvery', 'Total control over every algorithmic component of your trading system — without touching a line of code.')}
        />

        <motion.div
          className={styles.tableWrapper}
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <table className={styles.layersTable}>
            <thead>
              <tr>
                <th>{t('customBotBuilder.configurableLayersSection.strategyLayer', 'Strategy Layer')}</th>
                <th>{t('customBotBuilder.configurableLayersSection.whatYouControl', 'What You Control')}</th>
              </tr>
            </thead>
            <tbody>
              {CONFIG_LAYERS.map((item, idx) => (
                <tr key={idx}>
                  <td className={styles.layerCell}>
                    <span className={styles.layerBadge}>{item.layer}</span>
                  </td>
                  <td className={styles.controlCell}>
                    {item.control}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </motion.div>
      </div>
    </section>
  );
}
