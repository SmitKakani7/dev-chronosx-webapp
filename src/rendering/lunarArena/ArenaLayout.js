'use client';

import { usePathname } from 'next/navigation';
import { stripLocalePrefix } from '@/components/sidebar/sidebarNavConfig';
import { useArenaWallet } from '@/hooks/useArenaWallet';
import { useTournamentNotifications } from '@/hooks/useTournamentNotifications';
import {
  ARENA,
  ARENA_LEADERBOARD,
  ARENA_MY_TOURNAMENTS,
} from '@/lib/tournamentHelpers';
import { ArenaLink, Icon, WalletChip } from './arenaUi';
import styles from './lunarArena.module.scss';

export default function ArenaLayout({ children }) {
  const path = stripLocalePrefix(usePathname());
  const active = path.startsWith(`${ARENA}/tournaments/`) ? ARENA : path;
  const { refetch: refetchWallet } = useArenaWallet();

  useTournamentNotifications({
    onWalletRefresh: refetchWallet,
  });

  const modules = [
    { href: ARENA, label: 'Tournaments', icon: 'trophy' },
    { href: ARENA_MY_TOURNAMENTS, label: 'My tournaments', icon: 'users' },
    { href: ARENA_LEADERBOARD, label: 'Leaderboard', icon: 'leaderboard' },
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
          <span className={styles.mobileWalletOnly}><WalletChip /></span>
        </div>
      </header>
      <nav className={styles.modules} aria-label="Lunar Arena">
        {modules.map(({ href, label, icon }) => (
          <ArenaLink key={href} href={href} aria-current={active === href ? 'page' : undefined}>
            <Icon name={icon} />
            <span>{label}</span>
          </ArenaLink>
        ))}
      </nav>
      {children}
    </main>
  );
}
