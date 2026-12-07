import React, { useEffect, useState } from 'react';
import { getSupabaseClient } from '../lib/supabaseClient';

// Start once even under React StrictMode; do not retain the URL or token in state.
let recoveryInitialization;
function initializeRecovery() {
  if (recoveryInitialization) return recoveryInitialization;
  const fragment = new URLSearchParams(window.location.hash.slice(1));
  const accessToken = fragment.get('access_token');
  const refreshToken = fragment.get('refresh_token');
  const validLink = fragment.get('type') === 'recovery' && accessToken && refreshToken && !fragment.has('error');
  window.history.replaceState(null, '', window.location.pathname);
  recoveryInitialization = (async () => {
    if (!validLink) throw new Error('재설정 링크가 유효하지 않거나 만료되었습니다. 새 재설정 메일을 요청해 주세요.');
    const client = getSupabaseClient();
    const { error } = await client.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
    if (error) throw new Error('재설정 링크가 유효하지 않거나 만료되었습니다. 새 재설정 메일을 요청해 주세요.');
    const { data, error: userError } = await client.auth.getUser();
    if (userError || !data.user) {
      await client.auth.signOut({ scope: 'local' });
      throw new Error('복구 세션을 확인하지 못했습니다. 새 재설정 메일을 요청해 주세요.');
    }
    return data.user.id;
  })();
  return recoveryInitialization;
}

export default function PasswordRecovery({ onFinish }) {
  const [status, setStatus] = useState('checking');
  const [userId, setUserId] = useState(null);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    initializeRecovery().then(id => { if (active) { setUserId(id); setStatus('ready'); } })
      .catch(() => { if (active) { setError('재설정 링크가 유효하지 않거나 만료되었습니다. 새 재설정 메일을 요청해 주세요.'); setStatus('invalid'); } });
    return () => { active = false; };
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (status !== 'ready') return;
    if (password.length < 8) { setError('비밀번호를 8자 이상 입력해 주세요.'); return; }
    if (password !== confirmation) { setError('비밀번호 확인이 일치하지 않습니다.'); return; }
    setError(''); setStatus('saving');
    try {
      const client = getSupabaseClient();
      const { data, error: userError } = await client.auth.getUser();
      if (userError || data.user?.id !== userId) throw new Error('복구 세션이 만료되었거나 변경되었습니다. 새 메일을 요청해 주세요.');
      const { error: updateError } = await client.auth.updateUser({ password });
      if (updateError) throw new Error('비밀번호를 변경하지 못했습니다. 링크 만료 여부와 비밀번호 조건을 확인해 주세요.');
      setPassword(''); setConfirmation('');
      const { error: signOutError } = await client.auth.signOut({ scope: 'local' });
      if (signOutError) { setError('비밀번호는 변경되었지만 복구 세션을 종료하지 못했습니다. 로그아웃 후 새 비밀번호로 로그인해 주세요.'); setStatus('signout_error'); return; }
      setStatus('success');
    } catch (err) { setError(err.message); setStatus('ready'); }
  }

  return <div className="jt-readable-dark fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
    <div className="w-full max-w-md glass-card rounded-3xl border border-indigo-500/40 p-6 sm:p-8 space-y-5 text-white">
      <div className="text-center space-y-2"><div className="text-3xl">🔮</div><h2 className="text-2xl font-bold">비밀번호 재설정</h2></div>
      {status === 'checking' && <p className="text-sm text-slate-300">복구 링크를 확인하고 있습니다.</p>}
      {(status === 'ready' || status === 'saving') && <form onSubmit={submit} className="space-y-4">
        <label className="block text-xs text-slate-300">새 비밀번호<input type="password" autoComplete="new-password" required minLength={8} value={password} onChange={e => setPassword(e.target.value)} disabled={status === 'saving'} className="mt-2 w-full bg-[#090d16] border border-indigo-500/30 rounded-xl px-3 py-3 text-white" /></label>
        <label className="block text-xs text-slate-300">새 비밀번호 확인<input type="password" autoComplete="new-password" required minLength={8} value={confirmation} onChange={e => setConfirmation(e.target.value)} disabled={status === 'saving'} className="mt-2 w-full bg-[#090d16] border border-indigo-500/30 rounded-xl px-3 py-3 text-white" /></label>
        <button disabled={status === 'saving'} className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 font-bold text-sm">{status === 'saving' ? '변경 중...' : '비밀번호 변경'}</button>
      </form>}
      {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
      {status === 'success' && <p role="status" className="text-sm text-purple-100">비밀번호가 변경되었습니다. 새 비밀번호로 다시 로그인해 주세요.</p>}
      {status === 'signout_error' && <button onClick={async () => { const { error: logoutError } = await getSupabaseClient().auth.signOut({ scope: 'local' }); if (!logoutError) { setError(''); setStatus('success'); } else setError('세션 종료에 실패했습니다. 다시 시도해 주세요.'); }} className="w-full py-3 rounded-xl bg-indigo-600 font-bold text-sm">세션 종료 다시 시도</button>}
      {(status === 'success' || status === 'invalid') && <button onClick={onFinish} className="w-full py-3 rounded-xl bg-indigo-600 font-bold text-sm">홈으로 돌아가기</button>}
    </div>
  </div>;
}
