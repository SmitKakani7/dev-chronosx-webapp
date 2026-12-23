'use client';

import { useSyncExternalStore } from 'react';
import { initialEntries, roundMoney, blockLevel, UNBLOCK_FEE, MAX_UNBLOCKS, statusOf } from './arenaData';

const initial = {
  origin: 0,
  balance: 40,
  entries: initialEntries,
  transactions: [
    { id: 'sample-entry', type: 'Entry fee', detail: 'Lunar Sprint', amount: -10, balance: 40, date: '14 Dec, 2:10 PM' },
    { id: 'sample-deposit', type: 'Deposit', detail: 'USDT · TRC20', amount: 50, balance: 50, date: '14 Dec, 1:55 PM', status: 'completed' },
    { id: 'sample-approved', type: 'Withdrawal', detail: 'USDT · TRC20', amount: -250, balance: 0, date: '2 Dec, 1:00 PM', status: 'approved', hash: 'demo-tx-01' },
    { id: 'sample-rejected', type: 'Withdrawal', detail: 'USDT · ERC20', amount: -25, balance: 250, date: '1 Dec, 9:00 AM', status: 'rejected', reason: 'The sample address did not match the selected network.' },
    { id: 'sample-prize', type: 'Prize', detail: 'November Cup', amount: 250, balance: 250, date: '30 Nov, 1:30 PM' },
  ],
};
let preview = initial;
let transactionSequence = 0;
const listeners = new Set();

function update(patch) {
  preview = { ...preview, ...patch };
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  if (!preview.origin) update({ origin: Date.now() });
  return () => listeners.delete(listener);
}

export function useArenaPreview() {
  return useSyncExternalStore(subscribe, () => preview, () => initial);
}

function addTransaction(type, detail, amount, status, extra) {
  const balance = roundMoney(preview.balance + amount);
  const record = { id: 'preview-' + ++transactionSequence, date: Date.now(), type, detail, amount, balance, status, ...extra };
  update({ balance, transactions: [record, ...preview.transactions] });
  return record.id;
}

function setEntry(id, entry) {
  update({ entries: { ...preview.entries, [id]: entry } });
}

const delay = () => new Promise((resolve) => window.setTimeout(resolve, 650));

export async function joinPreview(tournament) {
  const existing = preview.entries[tournament.id];
  if (existing && existing.status !== 'failed') throw new Error('You already have an entry for this tournament.');
  if (statusOf(tournament, Date.now(), preview.origin) !== 'open') throw new Error('Entries are closed.');
  if (tournament.capacity && tournament.joined >= tournament.capacity) throw new Error('Tournament full.');
  if (preview.balance < tournament.fee) throw new Error('Your demo wallet balance is too low.');
  setEntry(tournament.id, { status: 'provisioning' });
  addTransaction('Entry fee', tournament.title, -tournament.fee);
  await delay();
  setEntry(tournament.id, { status: 'active', equity: tournament.demo, block: blockLevel(tournament.demo), unblocks: 0, local: true });
}

export async function unblockPreview(tournament) {
  const entry = preview.entries[tournament.id];
  if (statusOf(tournament, Date.now(), preview.origin) !== 'live' || entry?.status !== 'blocked' || entry.unblocks >= MAX_UNBLOCKS) {
    throw new Error('This account cannot be unblocked.');
  }
  if (preview.balance < UNBLOCK_FEE) throw new Error('Your demo wallet balance is too low.');
  setEntry(tournament.id, { ...entry, status: 'unblocking' });
  addTransaction('Unblock fee', tournament.title, -UNBLOCK_FEE);
  await delay();
  if (tournament.previewUnblockFailure) {
    addTransaction('Refund', tournament.title, UNBLOCK_FEE);
    setEntry(tournament.id, entry);
    throw new Error('We couldn’t unblock your account. Your $5 was refunded.');
  }
  setEntry(tournament.id, { ...entry, status: 'active', block: blockLevel(entry.equity), unblocks: entry.unblocks + 1, reopened: true });
}

export function depositPreview(amount, network) {
  const id = addTransaction('Deposit', 'USDT · ' + network, 0, 'confirming', { requestedAmount: amount });
  window.setTimeout(() => {
    const balance = roundMoney(preview.balance + amount);
    update({
      balance,
      transactions: preview.transactions.map((record) => record.id === id ? { ...record, date: Date.now(), amount, balance, status: 'completed' } : record)
        .sort((a, b) => (Number(b.date) || 0) - (Number(a.date) || 0)),
    });
  }, 1100);
}

export function withdrawPreview(amount, network, address) {
  if (amount > preview.balance) throw new Error('That amount exceeds your available balance.');
  addTransaction('Withdrawal', 'USDT · ' + network, -amount, 'pending', { address });
}
