import Link from 'next/link';
import styles from './landingFooterLinks.module.scss';

const navigation = [
  ['About', '/about-us'],
  ['Products', '#ecosystem-overview'],
  ['Brokers', '#ecosystem'],
  ['Partnerships', '/collaboration'],
  ['Policies', '/privacy-policy'],
  ['Contact', '/contact-us'],
];

const socials = [
  ['Telegram', 'https://t.me/lunarwolfai'],
  ['YouTube', 'https://www.youtube.com/@Lunarwolf_ai'],
  ['X (Twitter)', 'https://x.com/Lunarwolf_ai'],
  ['LinkedIn', process.env.NEXT_PUBLIC_LUNAR_WOLF_LINKEDIN_URL ||
    'https://www.linkedin.com/search/results/companies/?keywords=Lunar%20Wolf'],
];

export default function LandingFooterLinks() {
  return (
    <div className={styles.links}>
      <nav aria-label="Lunar Wolf ecosystem">
        {navigation.map(([label, href]) => <Link key={label} href={href}>{label}</Link>)}
      </nav>
      <nav aria-label="Lunar Wolf social media">
        {socials.map(([label, href]) => (
          <a key={label} href={href} target="_blank" rel="noopener noreferrer">{label}</a>
        ))}
      </nav>
      <p><strong>Risk Disclaimer</strong> — Automated trading involves risk, losses are possible, and past performance does not guarantee future results.</p>
    </div>
  );
}
