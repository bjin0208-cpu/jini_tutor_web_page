import { useCallback, useEffect, useRef, useState } from 'react';
import { getSupabaseClient } from '../lib/supabaseClient';
import { readAdminAccess } from '../lib/adminAccess';

export default function useAdminAuth() {
  const [access, setAccess] = useState({ user: null, isAdmin: false, loading: true, error: '' });
  const revision = useRef(0);
  const refreshAccess = useCallback(async () => {
    const current = ++revision.current;
    setAccess(previous => ({ ...previous, isAdmin: false, loading: true, error: '' }));
    try {
      const result = await readAdminAccess(getSupabaseClient());
      if (current === revision.current) setAccess({ ...result, loading: false, error: '' });
      return result;
    } catch (error) {
      if (current === revision.current) setAccess({ user: null, isAdmin: false, loading: false, error: error.message });
      throw error;
    }
  }, []);

  useEffect(() => {
    let timer;
    let subscription;
    try {
      subscription = getSupabaseClient().auth.onAuthStateChange((event) => {
        if (event === 'SIGNED_OUT') {
          ++revision.current;
          setAccess({ user: null, isAdmin: false, loading: false, error: '' });
        }
        // Do not await another Supabase call inside the auth event lock.
        clearTimeout(timer);
        timer = setTimeout(() => { refreshAccess().catch(() => {}); }, 0);
      }).data.subscription;
      refreshAccess().catch(() => {});
    } catch (error) {
      setAccess({ user: null, isAdmin: false, loading: false, error: error.message });
    }
    return () => { clearTimeout(timer); subscription?.unsubscribe(); ++revision.current; };
  }, [refreshAccess]);

  const signOut = useCallback(async () => {
    const { error } = await getSupabaseClient().auth.signOut({ scope: 'local' });
    if (error) throw new Error('로그아웃하지 못했습니다. 다시 시도해 주세요.');
    ++revision.current;
    setAccess({ user: null, isAdmin: false, loading: false, error: '' });
  }, []);

  return { ...access, refreshAccess, signOut };
}
