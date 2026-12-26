"use client";
import React from 'react';
import { createPortal } from 'react-dom';
import ConfirmModal from '@/components/confirmModal';
import EduIcon from '../EduIcon';
import { formatMoney, roundMoney } from '@/utils/recordedClasses';
import styles from './classPurchase.module.scss';

/** The payment and low-balance boxes. They sit on the body, because glass panels trap fixed boxes. */
export default function PurchaseDialogs({ title, purchase }) {
  const { step, price, balance, shortfall, amount, setAmount, error, isBusy, confirm, addMoney, close } = purchase;
  if (!step) return null;

  const shared = { isOpen: true, onClose: close, isLoading: isBusy, errorMessage: error, variant: 'info' };

  return createPortal(
    <div lang="en" dir="ltr">
      {step === 'confirm' ? (
        <ConfirmModal
          {...shared}
          icon={<EduIcon name="wallet" size={26} />}
          title={`Pay ${formatMoney(price)} from your wallet?`}
          description={balance === null
            ? 'Your balance could not be loaded. If it is too low, nothing is charged.'
            : `Balance after: ${formatMoney(roundMoney(balance - price))}`}
          itemLabel={title}
          confirmText={`Pay ${formatMoney(price)}`}
          loadingText="Paying…"
          onConfirm={confirm}
        />
      ) : (
        <ConfirmModal
          {...shared}
          icon={<EduIcon name="wallet" size={26} />}
          title={`You need ${formatMoney(shortfall.missing)} more`}
          description={(
            <>
              Your balance is {formatMoney(shortfall.balance)}. Nothing was charged.
              <label className={styles.amount}>
                Amount to add (USD)
                <input
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  disabled={isBusy}
                />
              </label>
              Come back here after the payment and buy the class again.
            </>
          )}
          confirmText="Add money"
          loadingText="Opening…"
          onConfirm={addMoney}
        />
      )}
    </div>,
    document.body,
  );
}
