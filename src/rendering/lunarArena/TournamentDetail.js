'use client';

import { useState } from 'react';
import { ARENA, ARENA_WALLET, BLOCK_PERCENT, MAX_UNBLOCKS, UNBLOCK_FEE, HOUR, blockLevel, money, scheduleDate, statusOf, totalPrizes } from './arenaData';
import { useArenaPreview } from './arenaPreview';
import { ArenaLink, Countdown, Icon, StatCards, StatusBadge, useArenaClock } from './arenaUi';
import { AccountCard, BlockedCard, CredentialsBox, CredentialsToggle } from './TournamentAccount';
import { FinalResults, Leaderboard } from './Standings';
import EntryDialog from './EntryDialog';
import styles from './lunarArena.module.scss';

const placements = ['1st', '2nd', '3rd', '4th', '5th'];

function PreStart({ tournament, entry, status, origin, showLogin, onLogin, onJoin }) {
  const full = tournament.capacity && tournament.joined >= tournament.capacity;
  const canJoin = status === 'open' && !full;
  const closes = origin && origin + tournament.start - HOUR / 2;
  const joined = entry?.status === 'active';

  return (
    <>
      <div className={styles.joinBar}>
        <div>
          <p>{status === 'starting' ? 'Entries are closed' : 'Entries close ' + scheduleDate(closes)}</p>
          {entry?.status === 'failed' && (
            <p data-tone="negative" role="status">We couldn’t create your account. Your fee was refunded.</p>
          )}
          {joined && <p data-tone="positive" role="status">You’re in</p>}
        </div>
        {joined ? (
          <CredentialsToggle visible={showLogin} onToggle={onLogin} />
        ) : (
          <button className={styles.primary} type="button" disabled={!canJoin || entry?.status === 'provisioning'} onClick={onJoin}>
            {entry?.status === 'provisioning' ? (
              <><span className={styles.spinner} />Creating your demo account…</>
            ) : canJoin ? (
              entry?.status === 'failed' ? 'Try again' : 'Join for ' + money(tournament.fee)
            ) : full ? 'Tournament full' : 'Entries closed'}
          </button>
        )}
      </div>

      <StatCards items={[
        ['Total prizes', money(totalPrizes(tournament)), 'trophy', 'gold'],
        ['Demo balance', money(tournament.demo), 'wallet'],
        ['Entry fee', money(tournament.fee), 'activity'],
        ['Joined', tournament.joined + Number(joined && entry.local === true), 'users', 'positive'],
      ]} />

      {joined && showLogin && <CredentialsBox live={false} />}

      <div className={styles.split}>
        <section className={styles.panel}>
          <h3>Prizes</h3>
          <dl className={styles.summary}>
            {tournament.prizes.map((prize, index) => (
              <div key={index}>
                <dt>
                  <span className={styles.prizeRank}>
                    <span className={styles.rankChip} data-rank={index + 1 <= 3 ? index + 1 : undefined}>{index + 1}</span>
                    {placements[index] ?? `${index + 1}th`} place
                  </span>
                </dt>
                <dd>{money(prize)}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={styles.panel}>
          <h3>Rules</h3>
          <ul className={styles.rules}>
            <li>Final rankings are based on profit from the original {money(tournament.demo)} demo balance.</li>
            <li>Blocked at {money(blockLevel(tournament.demo))} equity ({BLOCK_PERCENT}% loss) — open trades are closed.</li>
            <li>Pay {money(UNBLOCK_FEE)} to continue with your remaining balance, up to {MAX_UNBLOCKS} times.</li>
            <li>Unblocking adds no balance. Your ranking still counts from {money(tournament.demo)}.</li>
            <li>Accounts still blocked at the end are ineligible for prizes.</li>
          </ul>
        </section>
      </div>
    </>
  );
}

export default function TournamentDetail({ tournament }) {
  const { balance, origin, entries } = useArenaPreview();
  const now = useArenaClock();
  const [dialog, setDialog] = useState(null);
  const [showLogin, setShowLogin] = useState(false);
  const { id, title, start, end, days, marketClosed } = tournament;
  const status = statusOf(tournament, now, origin);
  const entry = entries[id];
  const before = ['open', 'starting'].includes(status);
  const live = status === 'live';
  const active = entry?.status === 'active';
  const blocked = ['blocked', 'blocking', 'unblocking'].includes(entry?.status);
  const quoteAge = (entry?.initialQuoteAge ?? 12) + (now && origin ? Math.max(0, Math.floor((now - origin) / 1000)) : 0);
  const toggleLogin = () => setShowLogin((visible) => !visible);

  return (
    <section className={styles.stack} aria-labelledby="tournament-title">
      <div className={styles.breadcrumbs}>
        <ArenaLink className={styles.backLink} href={ARENA}>
          <Icon name="back" />
          Tournaments
        </ArenaLink>
        <div className={styles.inline}>
          <ArenaLink className={styles.backLink} href={ARENA + '/my-tournaments'}>My tournaments</ArenaLink>
          <ArenaLink className={styles.backLink} href={ARENA_WALLET}>Wallet</ArenaLink>
        </div>
      </div>

      <div className={styles.detailHero}>
        <div className={styles.heroTop}>
          <div className={styles.stack} style={{ gap: '10px' }}>
            <div className={styles.inline}>
              <StatusBadge status={status} />
              {live && marketClosed && <span className={styles.preview}>Market closed</span>}
              {entry && entry.status !== 'failed' && (
                <StatusBadge
                  status={
                    blocked
                      ? 'blocked'
                      : entry.status === 'refunded'
                        ? 'refunded'
                        : entry.status === 'finished'
                          ? 'finished'
                          : 'joined'
                  }
                />
              )}
            </div>
            <h2 id="tournament-title">{title}</h2>
            {(before || live) && (
              <p className={styles.heroSchedule}>
                <Icon name="calendar" />
                <span>{scheduleDate(origin && origin + start)} → {scheduleDate(origin && origin + end)} · {days} trading days</span>
              </p>
            )}
          </div>
          {(before || live) && (
            <Countdown
              label={live ? 'Ends in' : 'Starts in'}
              duration={(live ? end : start) - (now && origin ? now - origin : 0)}
            />
          )}
        </div>
      </div>

      {before && (
        <PreStart
          tournament={tournament}
          entry={entry}
          status={status}
          origin={origin}
          showLogin={showLogin}
          onLogin={toggleLogin}
          onJoin={() => setDialog('join')}
        />
      )}

      {live && (
        <>
          {active && (
            <AccountCard
              entry={entry}
              tournament={tournament}
              quoteAge={quoteAge}
              showLogin={showLogin}
              onLogin={toggleLogin}
            />
          )}
          {active && showLogin && <CredentialsBox live />}
          {blocked && <BlockedCard entry={entry} onUnblock={() => setDialog('unblock')} />}
          <Leaderboard tournament={tournament} entry={entry} />
        </>
      )}

      {status === 'completed' && <FinalResults tournament={tournament} entry={entry} />}

      {status === 'settling' && (
        <div className={styles.notice} data-tone="warning" role="status">
          Calculating final results. This can take a few minutes.
        </div>
      )}

      {status === 'cancelled' && (
        <div className={styles.panel}>
          <h3>Tournament cancelled</h3>
          {tournament.reason && <p>{tournament.reason}</p>}
          {entry && <p data-tone="positive">Your fees were refunded to your wallet.</p>}
          <div className={styles.inline}>
            {entry && <ArenaLink className={styles.secondary} href={ARENA_WALLET}>Open wallet<Icon name="arrow" /></ArenaLink>}
            <ArenaLink className={styles.primary} href={ARENA}>Browse tournaments</ArenaLink>
          </div>
        </div>
      )}

      {dialog && (
        <EntryDialog
          kind={dialog}
          tournament={tournament}
          entry={entry}
          balance={balance}
          onClose={() => setDialog(null)}
        />
      )}
    </section>
  );
}
