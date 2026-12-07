import React, { useState } from 'react';
import { X, Lock, Mail, ArrowRight } from 'lucide-react';
import { getSupabaseClient } from '../lib/supabaseClient';

export default function AuthModal({ onClose, onLoginSuccess, refreshAccess }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    if (!email.trim() || !password) { setError('이메일과 비밀번호를 입력해주세요.'); return; }
    setBusy(true);
    try {
      const { error: loginError } = await getSupabaseClient().auth.signInWithPassword({ email: email.trim(), password });
      if (loginError) throw new Error('로그인하지 못했습니다. 이메일과 비밀번호 또는 네트워크 상태를 확인해 주세요.');
      setPassword('');
      const access = await refreshAccess();
      if (!access.isAdmin) { setError('관리자 권한이 없는 계정입니다. 관리자 화면에 접근할 수 없습니다.'); return; }
      onLoginSuccess(access);
      onClose();
    } catch (error) { setError(error.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="jt-readable-dark fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-md glass-card rounded-3xl border border-indigo-500/40 p-6 sm:p-8 overflow-hidden shadow-2xl space-y-6">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-slate-800/60 text-slate-300 hover:text-white hover:bg-slate-700"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center space-y-1">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 to-amber-500 mx-auto flex items-center justify-center text-xl shadow-glass-glow mb-3">
            🔮
          </div>
          <h3 className="text-2xl font-bold text-white">
            관리자 로그인
          </h3>
          <p className="text-xs text-slate-400 font-mono">
            지니튜터클래스 통합 로그인 시스템
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs text-slate-300 font-mono">이메일 주소</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                type="email"
                aria-label="이메일 주소"
                autoComplete="username"
                required
                disabled={busy}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@naver.com"
                className="w-full bg-[#090d16] border border-indigo-500/30 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-400 font-mono"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs text-slate-300 font-mono">비밀번호</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                type="password"
                aria-label="비밀번호"
                autoComplete="current-password"
                required
                disabled={busy}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-[#090d16] border border-indigo-500/30 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-400 font-mono"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-bold text-xs shadow-md flex items-center justify-center space-x-1"
          >
            <span>{busy ? '확인 중...' : '로그인하기'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="text-center text-xs text-slate-400 font-mono pt-2 border-t border-indigo-500/15">
          등록된 관리자 계정으로 로그인해 주세요.
        </div>
        {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}

      </div>
    </div>
  );
}
