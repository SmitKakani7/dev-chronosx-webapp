'use client';
import React, { useRef } from 'react';
import styles from './footer.module.scss';
import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';
import { useTabPermission } from '@/lib/useTabPermission';
import { useSocialLinks } from '@/services/socialLinksService';
import SocialIcon from './SocialIcon';

const DarkLogo = '/assets/logo/logo.png';
const LightLogo = '/assets/logo/darklogo.png';

export default function Footer({ children }) {
  const { t } = useLanguage();
  const { theme } = useTheme();
  const { socialLinks } = useSocialLinks();
  const hasPlansPermission = useTabPermission('Subscription Plans');
  const activeLogo = theme === 'light' ? LightLogo : DarkLogo;
  const containerRef = useRef(null);
  const spotlightRef = useRef(null);
  const rafRef = useRef(null);

  const handleMouseMove = (e) => {
    if (!containerRef.current || !spotlightRef.current) return;
    const clientX = e.clientX;
    const clientY = e.clientY;

    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      if (!containerRef.current || !spotlightRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      spotlightRef.current.style.setProperty('--cursor-x', `${x}px`);
      spotlightRef.current.style.setProperty('--cursor-y', `${y}px`);
    });
  };

  const handleMouseEnter = () => {
    if (spotlightRef.current) {
      spotlightRef.current.style.setProperty('--hover-opacity', '1');
    }
  };

  const handleMouseLeave = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (spotlightRef.current) {
      spotlightRef.current.style.setProperty('--hover-opacity', '0');
    }
  };

  return (
    <footer className={styles.footer}>
      <div className={styles.footerWolfBackdrop} aria-hidden="true">
        <div className={styles.footerWolfGlow} />
        <img
          src="/assets/images/wolf-footer-bg.webp"
          alt=""
          className={styles.footerWolfImg}
        />
      </div>
      <div className='container'>
        {/* Giant Interactive Brand Signature */}
        <div
          ref={containerRef}
          className={styles.brandSignatureSection}
          onMouseMove={handleMouseMove}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <h2 className={`${styles.signatureTypography} ${styles.baseLayer}`} aria-hidden="true">
            Lunar Wolf
          </h2>

          <h2
            ref={spotlightRef}
            className={`${styles.signatureTypography} ${styles.spotlightLayer}`}
          >
            Lunar Wolf
          </h2>
        </div>

        {/* Navigation & Company Links */}
        <div className={styles.topSection}>
          {/* Brand Info */}
          <div className={styles.brandCol}>
            <div className={styles.brandLogo}>
              <Link href="/" aria-label={t('footer.index.frontPageAria', 'Lunar Wolf FrontPage')}>
                <img src={activeLogo} alt={t('footer.index.logoAlt', 'Lunar Wolf Logo')} />
              </Link>
            </div>
            <p className={styles.brandDesc}>
              {t('footer.brandDesc', 'Institutional-grade AI trading intelligence, neural chart pattern detection, and quantitative execution models built for modern traders.')}
            </p>
            <div className={styles.statusBadge}>
              <span className={styles.statusDot} />
              <span>{t('footer.statusOnline', 'AI Trading Desk Online')}</span>
            </div>
          </div>

          {/* 1. Automate EA Column */}
          <div className={styles.navCol}>
            <h4>{t('header.automateEaTab', 'Automate EA')}</h4>
            <ul>
              <li><Link href="/ea-marketplace">{t('header.automateEa.ourEa.title', 'EA Marketplace')}</Link></li>
              <li><Link href="/collaboration">{t('header.automateEa.collaboration.title', 'Collaboration')}</Link></li>
            </ul>
          </div>

          {/* 2. Intelligence Column */}
          <div className={styles.navCol}>
            <h4>{t('header.intelligenceTab', 'Intelligence')}</h4>
            <ul>
              <li><Link href="/ai-chart-scanner">{t('header.products.chartScanner.title', 'AI Chart Scanner')}</Link></li>
              <li><Link href="/ai-market-assistant">{t('header.products.marketAssistant.title', 'AI Market Assistant')}</Link></li>
              <li><Link href="/ai-risk-management">{t('header.products.riskManagement.title', 'AI Risk Management')}</Link></li>
              <li><Link href="/ai-trading-signal">{t('header.products.strategyHub.title', 'AI Trading Signal')}</Link></li>
              <li><Link href="/ai-trade-advisor">{t('header.tradingTools.tradeAudit.title', 'AI Past Trade Analyzer')}</Link></li>
              <li><Link href="/custom-bot-builder">{t('header.tradingTools.strategyCreate.title', 'AI Trading Bot Builder')}</Link></li>
              <li><Link href="/backtesting">{t('footer.quantBacktesting', 'Backtesting')}</Link></li>
            </ul>
          </div>

          {/* 3. Company & Resources Column */}
          <div className={styles.navCol}>
            <h4>{t('footer.companyTitle', 'COMPANY')}</h4>
            <ul>
              <li><Link href="/about-us">{t('header.company.aboutUs.title', 'About Us')}</Link></li>
              <li><Link href="/affiliate-program">{t('header.company.affiliate.title', 'Affiliate Program')}</Link></li>
              <li><Link href="/economic-calendar">{t('header.company.economicCalendar.title', 'Economic Calendar')}</Link></li>
              <li><Link href="/market-news">{t('header.company.news.title', 'News')}</Link></li>
              <li><Link href="/forex-calculator">{t('header.company.forexCalculator.title', 'Forex Calculator')}</Link></li>
              <li><Link href="/blog">{t('header.company.blog.title', 'Blog')}</Link></li>
              <li><Link href="/contact-us">{t('footer.contactUs', 'Contact Us')}</Link></li>
              <li><Link href="/customer-support">{t('header.company.support.title', 'Customer Support')}</Link></li>
            </ul>
          </div>

          {/* 4. Community & Education Column */}
          {/* <div className={styles.navCol}>
            <h4>{t('footer.communityEducationTitle', 'Community & Education')}</h4>
            <ul>
              <li><Link href="/community">{t('header.communityTab', 'Community')}</Link></li>
              <li><Link href="/education">{t('header.educationTab', 'Education')}</Link></li>
            </ul>
          </div> */}

          {/* 5. Legal Column */}
          <div className={styles.navCol}>
            <h4>{t('footer.legalTitle', 'LEGAL')}</h4>
            <ul>
              <li><Link href="/privacy-policy">{t('footer.privacyPolicy', 'Privacy Policy')}</Link></li>
              <li><Link href="/terms-and-conditions">{t('footer.termsAndConditions', 'Terms & Conditions')}</Link></li>
              <li><Link href="/risk-disclosure">{t('footer.riskDisclosure', 'Risk Disclosure')}</Link></li>
              {/* No Refund Policy */}
              <li><Link href="/no-refund-policy">{t('footer.noRefundPolicy', 'No Refund Policy')}</Link></li>
            </ul>
          </div>
        </div>

        {children}
        <div className={styles.disclaimerSection}>
          <div className={styles.companyRegLine} dir="ltr">
            <strong>Lunar Wolf Financial Technologies FZ-LLC</strong> | {t('footer.index.companyAddress', 'Dubai Silicon Oasis, IFZA Business Park, Building A1, Dubai, United Arab Emirates (UAE).')} {t('footer.index.regNo', 'Reg No:')} FZ-LLC-2024-LW8901
          </div>
          <p>{t('footer.disclaimerP1', 'Trading and investing in leveraged financial markets—including Foreign Exchange (Forex), commodities, and global indices—involves substantial risk and can result in the loss of your invested capital. Leveraged trading magnifies both potential gains and potential losses. All automated chart evaluations, AI-generated technical scores, pattern detection models, market commentary, and analytical toolsets provided across Lunar Wolf are engineered strictly for informational and educational research purposes. Nothing on this platform constitutes or should be interpreted as financial, investment, legal, or trading advice. You are solely responsible for evaluating your risk tolerance and financial condition, and we strongly recommend consulting a certified, independent financial advisor before executing any trades. Past performance does not guarantee or predict future results.')}</p>
          <p>{t('footer.disclaimerP2', 'Hypothetical, backtested, and simulated algorithmic outputs have inherent limitations. Unlike real-world trading records, simulated outcomes do not represent live market transactions or actual account executions. Because simulated trades are not executed in live order books, results may not account for real-time market dynamics such as liquidity gaps, spread expansion, execution slippage, or sudden macroeconomic volatility. All historical backtests, neural pattern overlays, and quantitative metrics are modeled with historical datasets and should never be viewed as a promise or guarantee that any account will achieve comparable gains or avoid losses.')}</p>
          <p>{t('footer.disclaimerP3', 'Any user testimonials, case studies, or feedback presented on this platform depict individual experiences. Individual trading results vary widely based on risk parameters, personal discipline, market conditions, and experience. Past user experiences do not constitute a guarantee of future success or profitability.')}</p>
          <p>{t('footer.disclaimerP4', 'Lunar Wolf operates exclusively as an artificial intelligence technology and market research platform. Lunar Wolf is not a registered broker-dealer, financial custodian, exchange, or investment advisor. We do not hold client deposits, manage user capital, or execute orders on financial exchanges. We do not access individual user brokerage accounts, and we make no claims or representations regarding the comparative profitability or performance of users utilizing our platform features.')}</p>
          <p>{t('footer.disclaimerP5', 'All interactive candlestick charts, multi-timeframe pattern recognition overlays, and technical indicator engines accessible on the platform are powered by Lunar Wolf’s proprietary visual analytics architecture. Market telemetry and price data across currencies, digital assets, and commodities are sourced from institutional data feeds for analytical screening. Data is delivered on an "as-is" basis for technical research and should be independently validated prior to making trading decisions.')}</p>

          <p className={styles.fullDisclaimerLink}>
            {t('footer.disclaimerNotice', 'This statement serves as a summary notice and does not replace our complete legal framework. For exhaustive details on our operating terms and risk warnings, please review our full')}{' '}
            <Link href="/risk-disclosure">{t('footer.riskDisclosure', 'Risk Disclosure')}</Link> {t('common.and', 'and')}{' '}
            <Link href="/terms-and-conditions">{t('footer.termsAndConditions', 'Terms & Conditions')}</Link>.
          </p>
        </div>

        <div className={styles.divider} />

        {/* Bottom Bar */}
        <div className={styles.bottomSection}>
          <p>{t('footer.copyright', '© 2026 Lunar Wolf Financial Technologies FZ-LLC. All rights reserved.')}</p>

          <div className={styles.allsociallinks}>
            {socialLinks
              .filter((item) => {
                const p = String(item?.platform || '').toLowerCase().trim();
                const h = String(item?.href || '').toLowerCase().trim();
                if (!p || ['email', 'contact_email', 'support_email', 'phone', 'contact_phone', 'tel', 'address', 'contact_address', 'office_address', 'location'].includes(p)) return false;
                if (h.startsWith('mailto:') || h.startsWith('tel:')) return false;
                return true;
              })
              .map((item, index) => {
              const brandColor = theme === 'light'
                ? (item.lightColor || item.brandColor)
                : (item.darkColor || item.brandColor);

              return (
                <a
                  key={item.platform || index}
                  href={item.href}
                  aria-label={item.label}
                  data-platform={item.platform}
                  className={styles.sociallinks}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    '--brand-color': brandColor,
                    '--brand-hover-bg': item.hoverBg,
                    '--brand-glow': item.glow,
                  }}
                >
                  <SocialIcon
                    platform={item.platform}
                    className={styles.socialIcon}
                  />
                </a>
              );
            })}
          </div>
        </div>
      </div>
    </footer>
  );
}
