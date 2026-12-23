'use client';

import { usePathname } from 'next/navigation';
import { stripLocalePrefix } from '@/components/sidebar/sidebarNavConfig';
import { ARENA, ARENA_WALLET, statusOf, tournaments } from './arenaData';
import { useArenaPreview } from './arenaPreview';
import { ArenaLink, Icon, WalletChip, useArenaClock } from './arenaUi';
import styles from './lunarArena.module.scss';

export default function ArenaLayout({ children }) {
  const path = stripLocalePrefix(usePathname());
  const active = path.startsWith(ARENA + '/tournaments/') ? ARENA : path;
  const { entries, origin } = useArenaPreview();
  const now = useArenaClock();

  const liveCount = tournaments.filter((t) => statusOf(t, now, origin) === 'live').length;
  const joinedEntries = tournaments.filter((t) => {
    const entry = entries[t.id];
    return entry && entry.status !== 'failed';
  });
  const blockedCount = joinedEntries.filter((t) => {
    const status = statusOf(t, now, origin);
    return status === 'live' && ['blocked', 'blocking', 'unblocking'].includes(entries[t.id]?.status);
  }).length;

  const modules = [
    { href: ARENA, label: 'Tournaments', icon: 'trophy', count: liveCount > 0 ? liveCount : null },
    {
      href: ARENA + '/my-tournaments',
      label: 'My tournaments',
      icon: 'users',
      count: joinedEntries.length > 0 ? joinedEntries.length : null,
      tone: blockedCount > 0 ? 'negative' : undefined,
    },
    { href: ARENA + '/leaderboard', label: 'Leaderboard', icon: 'leaderboard' },
    { href: ARENA_WALLET, label: 'Wallet', icon: 'wallet' },
  ];

  return (
    <main className={styles.arena}>
      <header className={styles.masthead}>
        <div className={styles.mastheadBrand}>
          <span className={styles.iconBox}><Icon name="trophy" /></span>
          <div>
            <h1>Lunar Arena</h1>
            <p>Compete on MT5 demo accounts, track live rankings, and manage tournament prizes.</p>
          </div>
        </div>
        <div className={styles.mastheadActions}>
          <span className={styles.preview}>Demo preview</span>
          <span className={styles.mobileWalletOnly}><WalletChip /></span>
        </div>
      </header>
      <nav className={styles.modules} aria-label="Lunar Arena">
        {modules.map(({ href, label, icon, count, tone }) => (
          <ArenaLink key={href} href={href} aria-current={active === href ? 'page' : undefined}>
            <Icon name={icon} />
            <span>{label}</span>
            {count !== null && count !== undefined && (
              <span className={styles.navCount} data-tone={tone} aria-label={tone === 'negative' ? `${blockedCount} blocked` : undefined}>
                {count}
              </span>
            )}
          </ArenaLink>
        ))}
      </nav>
      {children}
    </main>
  );
}
