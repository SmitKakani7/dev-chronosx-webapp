'use client';
import { usePathname } from 'next/navigation';
import { EDUCATION_ROUTES, ROUTES } from '../constants';

/** Links stay in the section the visitor is in: the public Education pages or the dashboard. */
export function useClassRoutes() {
    const pathname = usePathname() || '';
    return /\/education(\/|$)/.test(pathname) ? EDUCATION_ROUTES : ROUTES;
}
