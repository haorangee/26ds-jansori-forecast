'use client';
// 회원가입 · 로그인 공용 입력 폼 (온보딩과 같은 디자인)
import Link from 'next/link';
import { useActionState, useState, useTransition } from 'react';
import { checkLoginIdAvailable, logIn, signUp } from './actions';
import { normalizeLoginId } from './rules';
import type { AuthState } from './state';

export function AuthForm({ mode }: { mode: 'signup' | 'login' }) {
  const isSignup = mode === 'signup';
  const [state, action, pending] = useActionState<AuthState, FormData>(isSignup ? signUp : logIn, {});
  const red = { borderColor: '#C0492F' };

  // 아이디 중복 확인 (회원가입만). 확인한 뒤 아이디를 바꾸면 다시 확인해야 한다.
  const [loginId, setLoginId] = useState(state.loginId ?? '');
  const [checked, setChecked] = useState<{ id: string; ok: boolean; message: string } | null>(null);
  const [checking, startCheck] = useTransition();
  const checkedOk = !!checked && checked.ok && checked.id === normalizeLoginId(loginId);
  const [needCheck, setNeedCheck] = useState(false);

  function runCheck() {
    const id = loginId;
    startCheck(async () => {
      const r = await checkLoginIdAvailable(id);
      setChecked({ id: normalizeLoginId(id), ...r });
      setNeedCheck(false);
    });
  }

  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (isSignup && !checkedOk) {
          e.preventDefault();
          setNeedCheck(true);
        }
      }}
      style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 18, flex: 1 }}>
      <div className="field">
        <label className="label" htmlFor="auth-id">아이디</label>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            id="auth-id"
            name="loginId"
            className="input"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="영문 소문자·숫자 4~20자"
            value={loginId}
            onChange={(e) => setLoginId(e.target.value.toLowerCase().replace(/\s/g, ""))}
            style={{ flex: 1, minWidth: 0, ...(state.field === 'loginId' || (isSignup && checked && !checked.ok && checked.id === normalizeLoginId(loginId)) ? red : {}) }}
            required
          />
          {isSignup && (
            <button
              type="button"
              className="btn outline"
              onClick={runCheck}
              disabled={checking || !loginId.trim()}
              style={{ flex: '0 0 auto', width: 'auto', height: 52, padding: '0 14px', borderRadius: 14, fontSize: 14 }}
            >
              {checking ? '확인 중…' : '중복 확인'}
            </button>
          )}
        </div>
        {isSignup && checked && checked.id === normalizeLoginId(loginId) && (
          <span role="status" style={{ fontSize: 12, fontWeight: 700, color: checked.ok ? '#1F6B45' : '#9B2C17' }}>
            {checked.ok ? '✓ ' : ''}{checked.message}
          </span>
        )}
        {isSignup && needCheck && !checkedOk && (
          <span role="alert" style={{ fontSize: 12, fontWeight: 700, color: '#9B2C17' }}>아이디 중복 확인을 먼저 해 주세요</span>
        )}
      </div>

      <div className="field">
        <label className="label" htmlFor="auth-pw">비밀번호</label>
        <input
          id="auth-pw"
          name="password"
          type="password"
          className="input"
          autoComplete={isSignup ? 'new-password' : 'current-password'}
          placeholder={isSignup ? '영문과 숫자를 섞어 8자 이상' : '비밀번호'}
          style={state.field === 'password' ? red : undefined}
          required
        />
      </div>

      {isSignup && (
        <div className="field">
          <label className="label" htmlFor="auth-pw2">비밀번호 확인</label>
          <input
            id="auth-pw2"
            name="passwordConfirm"
            type="password"
            className="input"
            autoComplete="new-password"
            placeholder="한 번 더 입력"
            style={state.field === 'passwordConfirm' ? red : undefined}
            required
          />
        </div>
      )}

      {state.error && (
        <p role="alert" style={{ fontSize: 13, fontWeight: 700, color: '#9B2C17', background: '#FFE8E3', padding: '10px 12px', borderRadius: 12 }}>
          {state.error}
        </p>
      )}

      <div style={{ flex: 1, minHeight: 16 }} />
      <div>
        {isSignup && (
          <p className="small" style={{ marginBottom: 12, fontSize: 12, lineHeight: 1.6, textAlign: 'center' }}>
            아이디를 만들면 다른 기기에서 로그인해 지금 기록을 그대로 이어 쓸 수 있어요.
          </p>
        )}
        <button className="btn" type="submit" disabled={pending} style={{ width: '100%', opacity: pending ? 0.7 : 1 }}>
          {pending ? '잠시만요…' : isSignup ? '아이디 만들기' : '로그인'}
        </button>
        <p style={{ marginTop: 14, textAlign: 'center', fontSize: 14, color: '#3B4770' }}>
          {isSignup ? '다른 아이디가 이미 있어요 · ' : '처음이에요 · '}
          <Link href={isSignup ? '/login' : '/onboarding'} style={{ fontWeight: 700, color: '#2E3A63', textDecoration: 'underline' }}>
            {isSignup ? '로그인' : '바로 시작하기'}
          </Link>
        </p>
      </div>
    </form>
  );
}
