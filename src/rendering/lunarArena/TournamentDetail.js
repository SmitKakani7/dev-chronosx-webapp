'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { tournamentApi } from '@/services/tournamentApi';
import { useArenaWallet } from '@/hooks/useArenaWallet';
import { useServerCountdown } from '@/hooks/useServerCountdown';
import { useTournamentNotifications } from '@/hooks/useTournamentNotifications';
import {
  ARENA,
  ARENA_MY_TOURNAMENTS,
  ARENA_WALLET,
  CREDENTIALS_UNLOCK_BEFORE_START_MS,
  formatFee,
  formatLocalDate,
  formatMoney,
  getPrizesTotal,
  getReservedPlacesRule,
  getServerOffsetMs,
  getTournamentCountdownPhase,
  hasNumber,
  hasReservedPositions,
  isBlockedStatus,
  isBlockRuleEnabled,
  isFreeFee,
  LIVE_POLL_MS,
  normalizePrizeAmount,
  normalizeStatus,
  placementLabel,
  previewBlockLevel,
  PROVISIONING_POLL_DELAYS_MS,
} from '@/lib/tournamentHelpers';
import {
  ArenaLink,
  Countdown,
  ErrorState,
  Icon,
  ReconnectingBanner,
  StatCards,
  StatusBadge,
} from './arenaUi';
import { AccountCard, BlockedCard, CredentialsBox, CredentialsToggle, LockedCredentialsBox } from './TournamentAccount';
import EntryTradesPanel from './EntryTradesPanel';
import DirectPaymentBanner from './DirectPaymentBanner';
import { FinalResults, Leaderboard } from './Standings';
import EntryDialog from './EntryDialog';
import { useCommunityGateContext, ARENA_CHANNEL_SLUG } from '@/context/CommunityGateContext';
import styles from './lunarArena.module.scss';

function PreStartSection({
  tournament,
  entry,
  showLogin,
  remainingMs,
  isRegUpcoming,
  credentialsUnlocked,
  credentialsVersion,
  provisioningSlow,
  provisioningPaused,
  onCheckStatus,
  onToggleLogin,
  onJoin,
}) {
  const entryStatus = normalizeStatus(entry?.status);
  const isFull =
    Boolean(tournament.max_entries) &&
    Number(tournament.entries_count) >= Number(tournament.max_entries);
  const canJoin = Boolean(tournament.entry_open) && !entry;
  const isActive = entryStatus === 'ACTIVE';
  const isProvisioning = entryStatus === 'PROVISIONING';
  const isFailed = entryStatus === 'FAILED';
  const isDisqualified = entryStatus === 'DISQUALIFIED';
  const prizes = Array.isArray(tournament.prizes) ? tournament.prizes : [];
  const blockEnabled = isBlockRuleEnabled(tournament);
  const blockThreshold = blockEnabled
    ? previewBlockLevel(tournament.demo_balance, tournament.block_percent)
    : null;

  const entryStatusText = isRegUpcoming
    ? `Entries open ${formatLocalDate(tournament.reg_start_at)}`
    : tournament.entry_open === false
      ? 'Entries are closed'
      : `Entries close ${formatLocalDate(tournament.reg_end_at)}`;

  return (
    <>
      <StatCards items={[
        ['Total prizes', formatMoney(getPrizesTotal(tournament)), 'trophy', 'gold'],
        ['Demo balance', formatMoney(tournament.demo_balance), 'wallet'],
        ['Entry fee', formatFee(tournament.entry_fee), 'activity'],
        ['Joined', tournament.entries_count ?? 0, 'users', 'positive'],
      ]} />

      {!entry && hasReservedPositions(tournament) && (
        <div className={styles.notice} data-tone="info" role="note">
          {getReservedPlacesRule(tournament.reserved_positions)}
        </div>
      )}

      {isActive && entry?.id ? (
        credentialsUnlocked ? (
          showLogin ? (
            <CredentialsBox
              entryId={entry.id}
              live={false}
              credentialsVersion={credentialsVersion}
              statusText={`${entryStatusText} · Trading opens at the start.`}
              headerActions={(
                <>
                  <span className={styles.badge} data-tone="positive">
                    <span className={styles.dot} />
                    You’re in
                  </span>
                  <CredentialsToggle visible={showLogin} onToggle={onToggleLogin} />
                </>
              )}
            />
          ) : (
            <section className={styles.panel} aria-labelledby="active-entry-creds-title">
              <div className={styles.sectionHeading}>
                <div>
                  <h3 id="active-entry-creds-title">Your MT5 demo account</h3>
                  <p>{entryStatusText} · Trading opens at the start.</p>
                </div>
                <div className={styles.inline}>
                  <span className={styles.badge} data-tone="positive">
                    <span className={styles.dot} />
                    You’re in
                  </span>
                  <CredentialsToggle visible={showLogin} onToggle={onToggleLogin} />
                </div>
              </div>
              {entry?.trading_locked && (
                <p data-tone="warning" role="status">
                  Trading is paused on your account while it is under review.
                </p>
              )}
            </section>
          )
        ) : (
          <LockedCredentialsBox
            statusText={entryStatusText}
            unlockInMs={Math.max(0, (remainingMs || 0) - CREDENTIALS_UNLOCK_BEFORE_START_MS)}
            unlockAtIso={
              tournament.start_at && Number.isFinite(Date.parse(tournament.start_at))
                ? new Date(Date.parse(tournament.start_at) - CREDENTIALS_UNLOCK_BEFORE_START_MS).toISOString()
                : null
            }
          />
        )
      ) : (
        <div className={styles.joinBar}>
          <div>
            <p>{entryStatusText}</p>
            {isFailed && (
              <p data-tone="negative" role="status">
                The tournament ended before your demo account could be created.
              </p>
            )}
            {isProvisioning && provisioningPaused && (
              <p data-tone="warning" role="status">
                Account setup is taking longer than expected. We paused auto-checks — click Check status or check back shortly.
              </p>
            )}
            {isProvisioning && provisioningSlow && !provisioningPaused && (
              <p data-tone="warning" role="status">
                Taking longer than usual. Your account will be created automatically once the broker responds.
              </p>
            )}
            {entry?.trading_locked && (
              <p data-tone="warning" role="status">
                Trading is paused on your account while it is under review.
              </p>
            )}
            {isDisqualified && (
              <p data-tone="negative" role="status">Your entry has been disqualified.</p>
            )}
          </div>
          {isProvisioning ? (
            provisioningPaused ? (
              <button className={styles.secondary} type="button" onClick={onCheckStatus}>
                <Icon name="refresh" />Check status
              </button>
            ) : (
              <button className={styles.primary} type="button" disabled>
                <span className={styles.spinner} />Creating your demo account…
              </button>
            )
          ) : isDisqualified || isFailed ? null : (
            <button className={styles.primary} type="button" disabled={!canJoin} onClick={onJoin}>
              {canJoin
                ? isFreeFee(tournament.entry_fee)
                  ? 'Join for free'
                  : `Join for ${formatMoney(tournament.entry_fee)}`
                : isRegUpcoming
                  ? 'Entries opening soon'
                  : isFull ? 'Tournament full' : 'Entries closed'}
            </button>
          )}
        </div>
      )}

      <div className={styles.split}>
        <section className={styles.panel}>
          <h3>Prizes</h3>
          <dl className={styles.summary}>
            {prizes.map((item, index) => (
              <div key={index}>
                <dt>
                  <span className={styles.prizeRank}>
                    <span className={styles.rankChip} data-rank={index + 1 <= 3 ? index + 1 : undefined}>
                      {index + 1}
                    </span>
                    {placementLabel(index + 1)} place
                  </span>
                </dt>
                <dd>{formatMoney(normalizePrizeAmount(item))}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={styles.panel}>
          <h3>Rules</h3>
          <ul className={styles.rules}>
            {hasReservedPositions(tournament) && (
              <li>{getReservedPlacesRule(tournament.reserved_positions)}</li>
            )}
            <li>
              Final rankings are based on profit from the {formatMoney(tournament.demo_balance)} demo balance
              {tournament.leverage ? ` (1:${tournament.leverage} leverage)` : ''}.
            </li>
            {blockEnabled ? (
              <>
                {blockThreshold !== null && hasNumber(tournament.block_percent) && (
                  <li>Blocked at {formatMoney(blockThreshold)} equity ({tournament.block_percent}% loss) — open trades are closed.</li>
                )}
                {Number(tournament.max_unblocks) > 0 ? (
                  <>
                    <li>
                      {isFreeFee(tournament.unblock_fee)
                        ? `Get a new demo account with ${formatMoney(tournament.demo_balance)} for free, up to ${tournament.max_unblocks} times.`
                        : `Pay ${formatMoney(tournament.unblock_fee)} to get a new demo account with ${formatMoney(tournament.demo_balance)}, up to ${tournament.max_unblocks} times.`}
                    </li>
                    <li>After an unblock, only the new account counts and your MT5 login changes.</li>
                  </>
                ) : (
                  <li>Blocked accounts cannot be unblocked in this tournament.</li>
                )}
                <li>Blocked accounts stay on the leaderboard and still count for the prizes.</li>
              </>
            ) : (
              <li>No block rule: your account stays open until the end.</li>
            )}
          </ul>
        </section>
      </div>
    </>
  );
}

function MyTradesSection({ entryId, showTrades, onToggle, refreshTick }) {
  return (
    <div className={styles.stack}>
      <button
        type="button"
        className={`${styles.tradesToggleCard} ${showTrades ? styles.tradesToggleOpen : ''}`}
        aria-expanded={showTrades}
        onClick={onToggle}
      >
        <div className={styles.tradesToggleLeft}>
          <span className={styles.tradesToggleIcon} aria-hidden="true">
            <Icon name="activity" />
          </span>
          <div className={styles.tradesToggleText}>
            <strong>My Executed Trades</strong>
            <span>Inspect your entry/exit prices, lot sizes, and trade-by-trade P&amp;L.</span>
          </div>
        </div>
        <span className={styles.tradesToggleAction}>
          <span>{showTrades ? 'Hide my trades' : 'View my trades'}</span>
          <svg
            className={styles.tradesToggleChevron}
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </span>
      </button>
      {showTrades && <EntryTradesPanel entryId={entryId} refreshTick={refreshTick} />}
    </div>
  );
}

export default function TournamentDetail({ tournamentId }) {
  const { available, loaded: walletLoaded, refetch: refetchWallet } = useArenaWallet();
  const { requireCommunityAccess } = useCommunityGateContext();
  const [tournament, setTournament] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reconnecting, setReconnecting] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [showLogin, setShowLogin] = useState(false);
  const [showTrades, setShowTrades] = useState(false);
  const [reopenedMessage, setReopenedMessage] = useState('');
  const [leaderboardTick, setLeaderboardTick] = useState(0);
  const [pollAttempts, setPollAttempts] = useState(0);
  const [pollPaused, setPollPaused] = useState(false);
  const loadedRef = useRef(false);
  const inFlightRef = useRef(false);
  const lastFetchedAtRef = useRef(0);
  const autoShownCredsKeyRef = useRef('');

  const loadDetail = useCallback(async ({ silent = false, force = false } = {}) => {
    if (silent && inFlightRef.current) return;
    if (silent && !force && Date.now() - lastFetchedAtRef.current < 2000) return;
    inFlightRef.current = true;
    if (!silent && !loadedRef.current) setLoading(true);
    try {
      const data = await tournamentApi.getTournament(tournamentId);
      lastFetchedAtRef.current = Date.now();
      setTournament(data);
      loadedRef.current = true;
      setError('');
      setReconnecting(false);
    } catch (err) {
      const msg = err?.data?.message || err?.message || "We couldn't load this tournament.";
      if (loadedRef.current) setReconnecting(true);
      else setError(msg);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  }, [tournamentId]);

  useEffect(() => {
    loadedRef.current = false;
    autoShownCredsKeyRef.current = '';
    setTournament(null);
    loadDetail();
  }, [loadDetail]);

  const status = normalizeStatus(tournament?.status);
  const entry = tournament?.my_entry || null;
  const entryStatus = normalizeStatus(entry?.status);
  const isOpen = status === 'OPEN';
  const isLive = status === 'LIVE';
  const isSettling = status === 'SETTLING';
  const isCompleted = status === 'COMPLETED';
  const isCancelled = status === 'CANCELLED';
  const isProvisioning = entryStatus === 'PROVISIONING';
  const isUnblockPending = Boolean(entry?.unblock_pending);
  const isActiveEntry = entryStatus === 'ACTIVE';
  const blockEnabled = isBlockRuleEnabled(tournament);
  const isBlockedEntry = blockEnabled && isBlockedStatus(entryStatus);
  const isDisqualified = entryStatus === 'DISQUALIFIED';
  const isFailed = entryStatus === 'FAILED';
  const credentialsVersion = entry?.unblocks_used ?? 0;

  const initialServerOffsetMs = getServerOffsetMs(tournament?.server_time);
  const countdownPhase = getTournamentCountdownPhase(tournament, initialServerOffsetMs);
  const { remainingMs, isZero, serverOffsetMs } = useServerCountdown({
    serverTime: tournament?.server_time,
    targetTime: countdownPhase?.targetTime || null,
    enabled: Boolean(countdownPhase?.targetTime),
    onZeroRefetch: () => loadDetail({ silent: true }),
  });

  // Dedicated countdown to start_at so the 5-min MT5 credentials unlock stays accurate
  // even while the hero timer counts down to reg_start_at / reg_end_at.
  const { remainingMs: startRemainingMs, remainingMsOrNull: startRemainingMsOrNull } = useServerCountdown({
    serverTime: tournament?.server_time,
    targetTime: isOpen ? tournament?.start_at : null,
    enabled: Boolean(tournament && isOpen && tournament.start_at),
  });

  // Unlock MT5 credentials only when LIVE or within 5 minutes of start_at (server-time adjusted).
  const credentialsUnlocked = Boolean(
    isLive ||
    (isOpen &&
      startRemainingMsOrNull !== null &&
      startRemainingMsOrNull <= CREDENTIALS_UNLOCK_BEFORE_START_MS)
  );
  const credentialsAutoKey = entry?.id ? `${entry.id}:${credentialsVersion}` : '';

  useEffect(() => {
    if (!credentialsUnlocked) {
      autoShownCredsKeyRef.current = '';
      if (showLogin) setShowLogin(false);
      return;
    }
    if (isActiveEntry && credentialsAutoKey && autoShownCredsKeyRef.current !== credentialsAutoKey) {
      autoShownCredsKeyRef.current = credentialsAutoKey;
      setShowLogin(true);
    }
  }, [credentialsUnlocked, isActiveEntry, credentialsAutoKey, showLogin]);

  // Gentle bounded polling while PROVISIONING or unblock_pending:
  // 5s -> 10s -> 15s (3 calls max), then pause and wait for WS or manual Check status.
  const needsProvisionPoll = isProvisioning || isUnblockPending;

  useEffect(() => {
    if (!needsProvisionPoll) {
      setPollAttempts(0);
      setPollPaused(false);
      return undefined;
    }
    if (pollPaused) return undefined;

    if (pollAttempts >= PROVISIONING_POLL_DELAYS_MS.length) {
      setPollPaused(true);
      return undefined;
    }

    const delay = PROVISIONING_POLL_DELAYS_MS[pollAttempts];
    const timer = window.setTimeout(async () => {
      if (typeof document === 'undefined' || document.visibilityState !== 'hidden') {
        await loadDetail({ silent: true, force: true });
      }
      setPollAttempts((n) => n + 1);
    }, delay);

    return () => window.clearTimeout(timer);
  }, [needsProvisionPoll, pollAttempts, pollPaused, loadDetail]);

  const handleManualCheckStatus = useCallback(() => {
    setPollPaused(false);
    setPollAttempts(0);
    loadDetail({ silent: true, force: true });
  }, [loadDetail]);

  // Poll every 15s while LIVE or SETTLING (stops when COMPLETED/CANCELLED; pauses when tab is hidden)
  useEffect(() => {
    if (!isLive && !isSettling) return undefined;
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      loadDetail({ silent: true });
    }, LIVE_POLL_MS);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') loadDetail({ silent: true });
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isLive, isSettling, loadDetail]);

  useTournamentNotifications({
    tournamentId,
    onDetailRefresh: () => loadDetail({ silent: true }),
    onLeaderboardRefresh: () => setLeaderboardTick((n) => n + 1),
    onWalletRefresh: refetchWallet,
  });

  async function handleDialogSuccess(result, kind) {
    if (kind === 'unblock') {
      if (result?.unblock_pending) {
        setReopenedMessage('Payment received. Your new demo account will be ready shortly.');
      } else {
        setReopenedMessage('Your new account is ready. Fetch your updated MT5 login below.');
      }
      setShowLogin(true);
    }
    await Promise.allSettled([loadDetail({ silent: true, force: true }), refetchWallet()]);
    setLeaderboardTick((n) => n + 1);
  }

  if (loading) {
    return (
      <section className={styles.stack} aria-label="Loading tournament">
        <div className={styles.skeleton} />
        <div className={styles.skeleton} />
      </section>
    );
  }

  if (error || !tournament) {
    return (
      <section className={styles.stack}>
        <div className={styles.breadcrumbs}>
          <ArenaLink className={styles.backLink} href={ARENA}><Icon name="back" />Tournaments</ArenaLink>
        </div>
        <ErrorState message={error || 'Tournament not found.'} onRetry={() => loadDetail()} />
      </section>
    );
  }

  const canViewTrades = Boolean(entry?.id && !isProvisioning && !isFailed && entryStatus !== 'CANCELLED' && (isLive || isCompleted || isSettling));

  return (
    <section className={styles.stack} aria-labelledby="tournament-title">
      <div className={styles.breadcrumbs}>
        <ArenaLink className={styles.backLink} href={ARENA}>
          <Icon name="back" />
          Tournaments
        </ArenaLink>
        <div className={styles.inline}>
          <ArenaLink className={styles.backLink} href={ARENA_MY_TOURNAMENTS}>My tournaments</ArenaLink>
          <ArenaLink className={styles.backLink} href={ARENA_WALLET}>Wallet</ArenaLink>
        </div>
      </div>

      <DirectPaymentBanner
        onResolved={() => {
          loadDetail({ silent: true, force: true });
          refetchWallet();
          setLeaderboardTick((n) => n + 1);
        }}
        onRetry={() => {
          if (isBlockedEntry) setDialog('unblock');
          else if (isOpen && tournament.entry_open && !entry) setDialog('join');
        }}
      />

      {reconnecting && <ReconnectingBanner />}

      <div className={styles.detailHero}>
        <div className={styles.heroTop}>
          <div className={styles.stack} style={{ gap: '10px' }}>
            <div className={styles.inline}>
              <StatusBadge
                status={status}
                entryOpen={tournament.entry_open}
                labelOverride={countdownPhase?.phase === 'reg_open' ? 'Entries opening soon' : undefined}
              />
              {entry && !['CANCELLED', 'FAILED'].includes(entryStatus) && (
                <StatusBadge
                  status={
                    isBlockedEntry
                      ? entryStatus
                      : isDisqualified
                        ? 'DISQUALIFIED'
                        : isProvisioning
                          ? 'PROVISIONING'
                          : isCompleted
                            ? 'FINISHED'
                            : 'JOINED'
                  }
                />
              )}
              {entry?.trading_locked && <StatusBadge status="TRADING_LOCKED" />}
            </div>
            <h2 id="tournament-title">{tournament.title}</h2>
            {tournament.description && <p>{tournament.description}</p>}
            {(isOpen || isLive) && (
              <p className={styles.heroSchedule}>
                <Icon name="calendar" />
                <span>
                  {formatLocalDate(tournament.start_at)} → {formatLocalDate(tournament.end_at)} ·{' '}
                  {tournament.trading_days} trading days
                </span>
              </p>
            )}
          </div>
          {countdownPhase && (
            <Countdown
              label={countdownPhase.label}
              duration={remainingMs}
              isZero={isZero}
              zeroLabel={countdownPhase.zeroLabel}
              marketClosed={isLive && tournament.market_open === false}
            />
          )}
        </div>
      </div>

      {isDisqualified && (
        <div className={styles.notice} data-tone="negative" role="status">
          Your entry in this tournament has been disqualified.
        </div>
      )}

      {isFailed && !isOpen && (
        <div className={styles.notice} data-tone="negative" role="status">
          The tournament ended before your demo account could be created.
        </div>
      )}

      {isOpen && (
        <PreStartSection
          tournament={tournament}
          entry={entry}
          showLogin={showLogin}
          remainingMs={startRemainingMs}
          isRegUpcoming={countdownPhase?.phase === 'reg_open'}
          credentialsUnlocked={credentialsUnlocked}
          credentialsVersion={credentialsVersion}
          provisioningSlow={pollAttempts >= 2}
          provisioningPaused={pollPaused}
          onCheckStatus={handleManualCheckStatus}
          onToggleLogin={() => setShowLogin((v) => !v)}
          onJoin={() =>
            requireCommunityAccess(
              () => setDialog('join'),
              { requiredSlug: ARENA_CHANNEL_SLUG, featureName: 'Lunar Arena' }
            )
          }
        />
      )}

      {isLive && (
        <>
          {!entry && (
            <div className={styles.notice} data-tone="info" role="status">
              Entries are closed. Watch the live standings below.
            </div>
          )}
          {isProvisioning && (
            <div className={styles.notice} data-tone={pollPaused ? 'warning' : 'info'} role="status">
              <div className={styles.sectionHeading}>
                <span className={styles.inline}>
                  {!pollPaused && <span className={styles.spinner} />}
                  {pollPaused
                    ? 'Account setup is taking longer than expected. We paused auto-checks.'
                    : 'Creating your demo account…'}
                </span>
                {pollPaused && (
                  <button type="button" className={styles.secondary} onClick={handleManualCheckStatus}>
                    <Icon name="refresh" />Check status
                  </button>
                )}
              </div>
            </div>
          )}
          {isActiveEntry && (
            <AccountCard
              entry={entry}
              tournament={tournament}
              serverOffsetMs={serverOffsetMs}
              showLogin={showLogin}
              onLogin={() => setShowLogin((v) => !v)}
              reopenedMessage={reopenedMessage}
            />
          )}
          {isActiveEntry && showLogin && entry?.id && (
            <CredentialsBox
              entryId={entry.id}
              live
              credentialsVersion={credentialsVersion}
            />
          )}
          {isBlockedEntry && (
            <BlockedCard
              entry={entry}
              tournament={tournament}
              onUnblock={() => setDialog('unblock')}
            />
          )}
          {canViewTrades && (
            <MyTradesSection
              entryId={entry.id}
              showTrades={showTrades}
              onToggle={() => setShowTrades((v) => !v)}
              refreshTick={leaderboardTick}
            />
          )}
          <Leaderboard
            tournament={tournament}
            entry={entry}
            refreshTick={leaderboardTick}
          />
        </>
      )}

      {isSettling && (
        <>
          <div className={styles.settlingCard} role="status" aria-live="polite">
            <div className={styles.settlingVisual} aria-hidden="true">
              <span className={styles.settlingRingOuter} />
              <span className={styles.settlingRingInner} />
              <span className={styles.settlingIconCore}>
                <Icon name="trophy" />
              </span>
            </div>

            <div className={styles.settlingText}>
              <h3>
                {tournament.awaiting_distribution
                  ? 'Final Results Under Review'
                  : 'Calculating Final Results'}
              </h3>
              <p>
                {tournament.awaiting_distribution
                  ? 'Tournament has ended. Final rankings are being verified and prizes will be distributed shortly.'
                  : 'We are syncing final MT5 balances and ranking all traders. This usually takes a few minutes.'}
              </p>
            </div>

            <div className={styles.settlingProgressTrack} aria-hidden="true">
              <span className={styles.settlingProgressBar} />
            </div>

            <div className={styles.settlingSteps}>
              <span className={styles.settlingStepDone}>
                <span className={styles.settlingStepDot} />
                Trades closed
              </span>
              <span className={styles.settlingStepDivider} aria-hidden="true" />
              <span className={tournament.awaiting_distribution ? styles.settlingStepDone : styles.settlingStepActive}>
                <span className={styles.settlingStepDot} />
                Calculating ranks
              </span>
              <span className={styles.settlingStepDivider} aria-hidden="true" />
              <span className={tournament.awaiting_distribution ? styles.settlingStepActive : styles.settlingStepIdle}>
                <span className={styles.settlingStepDot} />
                Prize payout
              </span>
            </div>
          </div>
          {canViewTrades && (
            <MyTradesSection
              entryId={entry.id}
              showTrades={showTrades}
              onToggle={() => setShowTrades((v) => !v)}
              refreshTick={leaderboardTick}
            />
          )}
        </>
      )}

      {isCompleted && (
        <>
          <FinalResults
            tournament={tournament}
            entry={entry}
            refreshTick={leaderboardTick}
          />
          {canViewTrades && (
            <MyTradesSection
              entryId={entry.id}
              showTrades={showTrades}
              onToggle={() => setShowTrades((v) => !v)}
              refreshTick={leaderboardTick}
            />
          )}
        </>
      )}

      {isCancelled && (
        <div className={styles.panel}>
          <h3>Tournament cancelled</h3>
          {tournament.cancel_reason && <p>{tournament.cancel_reason}</p>}
          {entry && <p data-tone="positive">Your fees were refunded to your wallet.</p>}
          <div className={styles.inline}>
            {entry && (
              <ArenaLink className={styles.secondary} href={ARENA_WALLET}>
                Open wallet<Icon name="arrow" />
              </ArenaLink>
            )}
            <ArenaLink className={styles.primary} href={ARENA}>Browse tournaments</ArenaLink>
          </div>
        </div>
      )}

      {dialog && (
        <EntryDialog
          kind={dialog}
          tournament={tournament}
          entry={entry}
          balance={available}
          walletLoaded={walletLoaded}
          onClose={() => setDialog(null)}
          onSuccess={handleDialogSuccess}
          onRefetch={() => loadDetail({ silent: true })}
        />
      )}
    </section>
  );
}
