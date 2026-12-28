'use client';

import { useCallback, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { stripLocalePrefix } from '@/components/sidebar/sidebarNavConfig';
import { tournamentApi } from '@/services/tournamentApi';
import { useArenaWallet } from '@/hooks/useArenaWallet';
import { useTournamentNotifications } from '@/hooks/useTournamentNotifications';
import {
  ARENA,
  ARENA_LEADERBOARD,
  ARENA_MY_TOURNAMENTS,
  ARENA_WALLET,
  extractList,
  isBlockedStatus,
  normalizeStatus,
} from '@/lib/tournamentHelpers';
import { ArenaLink, Icon, WalletChip } from './arenaUi';
import styles from './lunarArena.module.scss';

export default function ArenaLayout({ children }) {
  const path = stripLocalePrefix(usePathname());
  const active = path.startsWith(`${ARENA}/tournaments/`) ? ARENA : path;
  const { refetch: refetchWallet } = useArenaWallet();
  const [counts, setCounts] = useState({ live: null, joined: null, blocked: 0 });

  const loadCounts = useCallback(async () => {
    if (typeof window === 'undefined' || !localStorage.getItem('access_token')) return;
    try {
      const [tournamentsRes, entriesRes] = await Promise.allSettled([
        tournamentApi.listTournaments(),
        tournamentApi.getMyEntries(),
      ]);

      let live = null;
      if (tournamentsRes.status === 'fulfilled') {
        const list = extractList(tournamentsRes.value, ['items', 'tournaments', 'results']);
        live = list.filter((t) => normalizeStatus(t.status) === 'LIVE').length;
      }

      let joined = null;
      let blocked = 0;
      if (entriesRes.status === 'fulfilled') {
        const entries = extractList(entriesRes.value, ['items', 'entries', 'results']);
        const activeEntries = entries.filter(
          (e) => !['CANCELLED', 'FAILED'].includes(normalizeStatus(e.status))
        );
        joined = activeEntries.length;
        blocked = activeEntries.filter((e) => {
          const tStatus = normalizeStatus(e.tournament_status || e.tournament?.status);
          const isLive = !tStatus || tStatus === 'LIVE';
          return isLive && isBlockedStatus(e.status);
        }).length;
      }

      setCounts({ live, joined, blocked });
    } catch {
      /* Badge counts are non-critical */
    }
  }, []);

  useEffect(() => {
    loadCounts();
    const handleRefresh = () => loadCounts();
    window.addEventListener('arena:entries:refresh', handleRefresh);
    return () => window.removeEventListener('arena:entries:refresh', handleRefresh);
  }, [loadCounts]);

  useTournamentNotifications({
    onWalletRefresh: refetchWallet,
    onListRefresh: loadCounts,
  });

  const modules = [
    { href: ARENA, label: 'Tournaments', icon: 'trophy', count: counts.live > 0 ? counts.live : null },
    {
      href: ARENA_MY_TOURNAMENTS,
      label: 'My tournaments',
      icon: 'users',
      count: counts.joined > 0 ? counts.joined : null,
      tone: counts.blocked > 0 ? 'negative' : undefined,
    },
    { href: ARENA_LEADERBOARD, label: 'Leaderboard', icon: 'leaderboard' },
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
          <span className={styles.mobileWalletOnly}><WalletChip /></span>
        </div>
      </header>
      <nav className={styles.modules} aria-label="Lunar Arena">
        {modules.map(({ href, label, icon, count, tone }) => (
          <ArenaLink key={href} href={href} aria-current={active === href ? 'page' : undefined}>
            <Icon name={icon} />
            <span>{label}</span>
            {count !== null && count !== undefined && (
              <span
                className={styles.navCount}
                data-tone={tone}
                aria-label={tone === 'negative' ? `${counts.blocked} blocked` : undefined}
              >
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
