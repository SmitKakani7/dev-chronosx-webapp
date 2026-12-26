"use client";
import { useSyncExternalStore } from 'react';
import { isUserLoggedIn } from '@/lib/authRedirect';

const EVENTS = ['user:updated', 'auth:logout', 'storage'];

const subscribe = (notify) => {
  EVENTS.forEach((name) => window.addEventListener(name, notify));
  return () => EVENTS.forEach((name) => window.removeEventListener(name, notify));
};

/** True or false in the browser, and null until the page is ready to know. */
export const useIsLoggedIn = () => useSyncExternalStore(subscribe, isUserLoggedIn, () => null);
