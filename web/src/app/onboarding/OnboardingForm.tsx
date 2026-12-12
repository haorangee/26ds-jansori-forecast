'use client';
// 온보딩 입력 (디자인: public/prototype/onboarding.html 그대로)
import { useActionState, useMemo, useState } from 'react';
import { SEOUL_REGIONS, type Region } from '@/features/regions/regions';
import { saveOnboarding } from './actions';
import type { OnboardingState } from './state';

export interface OnboardingDefaults {
  name: string | null;
  regionCode: string | null;
  birthYear: number | null;
  gender: string | null;
  occupation: string | null;
}

const GENDER_OPTIONS = [
  ['female', '여성'],
  ['male', '남성'],
  ['prefer_not_to_say', '선택 안 함'],
] as const;
const OCCUPATION_OPTIONS = [
  ['student', '학생'],
  ['job_seeker', '취준'],
  ['employee', '직장'],
  ['other', '기타'],
] as const;

function searchRegions(q: string): Region[] {
  const s = q.replace(/\s+/g, '');
  if (!s) return [];
  return SEOUL_REGIONS.filter((r) => r.dong.includes(s) || `${r.gu}${r.dong}`.includes(s)).slice(0, 8);
}

export function OnboardingForm({ defaults, isEdit }: { defaults: OnboardingDefaults; isEdit: boolean }) {
  const initialRegion = SEOUL_REGIONS.find((r) => r.code === defaults.regionCode) ?? null;
  const [region, setRegion] = useState<Region | null>(initialRegion);
  const [query, setQuery] = useState(initialRegion ? `${initialRegion.gu} ${initialRegion.dong}` : '');
  const [open, setOpen] = useState(false);
  const [gender, setGender] = useState<string | null>(defaults.gender);
  const [occupation, setOccupation] = useState<string>(defaults.occupation ?? 'student');
  const [state, action, pending] = useActionState<OnboardingState, FormData>(saveOnboarding, {});
  const results = useMemo(() => searchRegions(query), [query]);

  return (
    <form id="onboarding-form" action={action} style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
      <input type="hidden" name="regionCode" value={region?.code ?? ''} />
      <input type="hidden" name="gender" value={gender ?? ''} />
      <input type="hidden" name="occupation" value={occupation} />

      <div className="field">
        <label className="label" htmlFor="ob-name">이름</label>
        <input
          id="ob-name"
          name="name"
          className="input"
          autoComplete="nickname"
          maxLength={10}
          placeholder="잔소리에서 불러 드릴 이름"
          defaultValue={defaults.name ?? ''}
          style={state.field === 'name' ? { borderColor: '#C0492F' } : undefined}
        />
      </div>

      <div className="field" style={{ position: 'relative' }}>
        <label className="label" htmlFor="ob-region">사는 동네</label>
        <div className="input-box" style={state.field === 'region' ? { borderColor: '#C0492F' } : undefined}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4C5A85" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
          <input
            id="ob-region"
            className="input"
            style={{ border: 0, padding: 0, height: 'auto', flex: 1, outline: 'none', background: 'transparent' }}
            placeholder="읍·면·동으로 검색 (예: 안암동)"
            autoComplete="off"
            role="combobox"
            aria-expanded={open && results.length > 0}
            aria-controls="ob-region-list"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setRegion(null);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
          />
          {region && <span style={{ fontSize: 12, fontWeight: 700, color: '#1F6B45' }}>✓</span>}
        </div>
        {open && !region && results.length > 0 && (
          <ul
            id="ob-region-list"
            role="listbox"
            style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 10, marginTop: 4, padding: 6, listStyle: 'none', background: '#fff', border: '1px solid #D5DBEA', borderRadius: 14, boxShadow: '0 8px 24px rgba(31,40,71,.12)' }}
          >
            {results.map((r) => (
              <li key={r.code} role="option" aria-selected={false}>
                <button
                  type="button"
                  onClick={() => {
                    setRegion(r);
                    setQuery(`${r.gu} ${r.dong}`);
                    setOpen(false);
                  }}
                  style={{ width: '100%', textAlign: 'left', padding: '10px 12px', border: 0, borderRadius: 10, background: 'transparent', fontSize: 15, cursor: 'pointer' }}
                >
                  <strong>{r.dong}</strong> <span style={{ color: '#5E6A8A', fontSize: 13 }}>서울 {r.gu}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {open && !region && query.trim() && results.length === 0 && (
          <span className="small" style={{ fontSize: 12 }}>서울 안의 동 이름으로 찾아 주세요 (예: 동선동, 쌍문1동)</span>
        )}
      </div>

      <div className="field">
        <label className="label" htmlFor="ob-year">태어난 해</label>
        <input
          id="ob-year"
          name="birthYear"
          className="input"
          inputMode="numeric"
          maxLength={4}
          placeholder="예: 2004"
          defaultValue={defaults.birthYear ?? ''}
          style={state.field === 'birthYear' ? { borderColor: '#C0492F' } : undefined}
        />
        <span className="small" style={{ fontSize: 12 }}>건강검진 대상 연도를 알려드릴 때 써요</span>
      </div>

      <div className="field">
        <span className="label">성별 <span style={{ fontWeight: 500, color: '#5E6A8A' }}>(선택)</span></span>
        <div className="grid-3" role="group" aria-label="성별">
          {GENDER_OPTIONS.map(([v, label]) => (
            <button key={v} type="button" className="choice" aria-pressed={gender === v} onClick={() => setGender(gender === v ? null : v)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <span className="label">지금 나는</span>
        <div className="grid-4" role="group" aria-label="직업">
          {OCCUPATION_OPTIONS.map(([v, label]) => (
            <button key={v} type="button" className="choice" aria-pressed={occupation === v} onClick={() => setOccupation(v)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {state.error && (
        <p role="alert" style={{ fontSize: 13, fontWeight: 700, color: '#9B2C17', background: '#FFE8E3', padding: '10px 12px', borderRadius: 12 }}>
          {state.error}
        </p>
      )}

      <div style={{ marginTop: 12 }}>
        <p className="small" style={{ marginBottom: 12, fontSize: 12, lineHeight: 1.6, textAlign: 'center' }}>
          시작하면 개인정보 수집·이용에 동의하게 돼요. 입력한 정보는 잔소리를 고르는 데만 써요.
        </p>
        <button className="btn" type="submit" disabled={pending} style={{ width: '100%', opacity: pending ? 0.7 : 1 }}>
          {pending ? '저장하는 중…' : isEdit ? '저장하기' : '잔소리 받기 시작'}
        </button>
      </div>
    </form>
  );
}
