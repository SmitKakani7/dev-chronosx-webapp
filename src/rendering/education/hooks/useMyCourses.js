"use client";
import { useEffect, useMemo, useState } from 'react';
import { useApiData } from '@/rendering/recordedClasses/hooks/useApiData';
import { hasSession } from '@/services/recordedClasses/client';
import { studentClassesApi } from '@/services/recordedClasses/studentApi';

const PAGE_LIMIT = 20;
const MAX_PAGES = 10;

async function loadAll(options) {
  const items = [];
  let meta = null;
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const result = await studentClassesApi.mine({ page, limit: PAGE_LIMIT }, options);
    items.push(...(result.data || []));
    meta = result.meta;
    if (page >= (meta?.pages || 0)) break;
  }
  return { data: items, meta };
}

/**
 * The visitor's enrollments. Guests get an empty list without a request.
 * On public pages an expired session must not send the visitor to login, so that is opt-in.
 */
export function useMyCourses({ requireLogin = false } = {}) {
  // Null until the browser's session is known, which keeps the first render equal to the server's.
  const [isSignedIn, setIsSignedIn] = useState(null);
  useEffect(() => { setIsSignedIn(hasSession()); }, []);

  const { data, error, loading, reload, refresh } = useApiData(
    isSignedIn ? 'my-courses' : null,
    () => loadAll({ loginOn401: requireLogin }),
  );
  const items = useMemo(() => data || [], [data]);
  const byId = useMemo(() => Object.fromEntries(items.map((item) => [item.class.id, item])), [items]);

  return { items, byId, isSignedIn, isLoading: isSignedIn === null || (isSignedIn && loading), error, reload, refresh };
}
