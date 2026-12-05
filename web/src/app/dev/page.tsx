'use client';
// 개발 확인용 화면: localhost:3000/dev
// DB 없이 단기예보 + 규칙 결과를 눈으로 확인한다. (배포 환경에서는 API가 404를 돌려준다)
import { useEffect, useMemo, useState } from 'react';
import regions from '@/features/regions/seoul.json';

type Region = { code: string; gu: string; dong: string; nx: number; ny: number };
type Card = { category: string; topicKey: string; title: string; body?: string; priority: number };
type Preview =
  | { ok: false; mode: string; error: string }
  | {
      ok: true;
      mode: string;
      grid: { nx: number; ny: number };
      baseAt: string;
      hourlyCount: number;
      summary: { nowTemp: number | null; todayMin: number | null; todayMax: number | null; headline: string; level: string };
      freeze: { level: string; minTemp: number | null; subZeroHours: number };
      series: { hour: number; tmp: number | null }[];
      daily: { date: string; tmn: number | null; tmx: number | null }[];
      cards: { home: Card[]; health: Card[] };
      checkup: null | { year: number; eligibleThisYear: boolean; parity: string; nextYear: number | null; dday: number; cervicalScreening: boolean };
      today: Card[];
    };

const ALL = regions as Region[];
const GUS = [...new Set(ALL.map((r) => r.gu))];
const TAG: Record<string, string> = { health: '의', food: '식', home: '주' };

const ink = '#2E3A63';
const box: React.CSSProperties = { background: '#fff', border: '1px solid #DDE3F0', borderRadius: 18, padding: 16 };
const label: React.CSSProperties = { fontSize: 13, fontWeight: 700, color: '#4C5A85' };
const input: React.CSSProperties = { height: 40, borderRadius: 10, border: '1px solid #D5DBEA', padding: '0 10px', fontSize: 15, color: ink, background: '#fff' };

function CardRow({ c }: { c: Card }) {
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '10px 0', borderTop: '1px solid #EEF1F7' }}>
      <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 7px', borderRadius: 6, background: '#E8ECF6', color: '#3B4770' }}>{TAG[c.category]}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700 }}>{c.title}</div>
        {c.body && <div style={{ fontSize: 13, color: '#5E6A8A' }}>{c.body}</div>}
      </div>
      <code style={{ fontSize: 12, color: '#5E6A8A' }}>{c.topicKey} · {c.priority}</code>
    </div>
  );
}

export default function DevPage() {
  const [gu, setGu] = useState('성북구');
  const dongs = useMemo(() => ALL.filter((r) => r.gu === gu), [gu]);
  const [code, setCode] = useState(() => ALL.find((r) => r.dong === '안암동')?.code ?? ALL[0].code);
  const region = ALL.find((r) => r.code === code) ?? dongs[0];
  const [birthYear, setBirthYear] = useState('2004');
  const [gender, setGender] = useState('female');
  const [mode, setMode] = useState('live');
  // 불러온 결과에 요청 키를 같이 저장해서, 키가 다르면 '불러오는 중'으로 본다.
  // (effect 안에서 setState를 바로 부르지 않기 위해: react-hooks/set-state-in-effect)
  const [nonce, setNonce] = useState(0);
  const [result, setResult] = useState<{ key: string; data: Preview } | null>(null);
  const qs = new URLSearchParams({ nx: String(region.nx), ny: String(region.ny), birthYear, gender, mode }).toString();
  const key = `${qs}#${nonce}`;
  const loading = result?.key !== key;
  const data = result?.data ?? null;

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/dev/preview?${qs}`)
      .then((res) => res.json() as Promise<Preview>)
      .catch((e): Preview => ({ ok: false, mode, error: String(e) }))
      .then((d) => { if (!cancelled) setResult({ key, data: d }); });
    return () => { cancelled = true; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const load = () => setNonce((n) => n + 1);

  const maxAbs = data?.ok ? Math.max(1, ...data.series.map((s) => Math.abs(s.tmp ?? 0))) : 1;

  return (
    <main style={{ maxWidth: 480, margin: '0 auto', padding: '24px 16px 60px', fontFamily: 'system-ui, sans-serif', color: ink, background: '#EEF1F7', minHeight: '100vh', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <h1 style={{ margin: 0, fontSize: 22 }}>B 기능 확인 (dev)</h1>

      <section style={{ ...box, display: 'grid', gap: 10 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <label style={{ display: 'grid', gap: 4 }}><span style={label}>구</span>
            <select style={input} value={gu} onChange={(e) => { setGu(e.target.value); setCode(ALL.find((r) => r.gu === e.target.value)!.code); }}>
              {GUS.map((g) => <option key={g}>{g}</option>)}
            </select>
          </label>
          <label style={{ display: 'grid', gap: 4 }}><span style={label}>동</span>
            <select style={input} value={code} onChange={(e) => setCode(e.target.value)}>
              {dongs.map((d) => <option key={d.code} value={d.code}>{d.dong}</option>)}
            </select>
          </label>
          <label style={{ display: 'grid', gap: 4 }}><span style={label}>출생연도</span>
            <input style={input} inputMode="numeric" value={birthYear} onChange={(e) => setBirthYear(e.target.value)} />
          </label>
          <label style={{ display: 'grid', gap: 4 }}><span style={label}>성별</span>
            <select style={input} value={gender} onChange={(e) => setGender(e.target.value)}>
              <option value="female">여성</option><option value="male">남성</option><option value="">선택 안 함</option>
            </select>
          </label>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {[['live', '실제 예보'], ['sample-cold', '샘플: 한파'], ['sample-mild', '샘플: 포근']].map(([v, t]) => (
            <button key={v} type="button" onClick={() => setMode(v)}
              style={{ height: 36, padding: '0 12px', borderRadius: 999, border: mode === v ? 0 : '1px solid #D5DBEA', background: mode === v ? ink : '#fff', color: mode === v ? '#fff' : ink, fontWeight: 700, cursor: 'pointer' }}>{t}</button>
          ))}
          <button type="button" onClick={load} style={{ marginLeft: 'auto', height: 36, padding: '0 14px', borderRadius: 10, border: 0, background: '#DDE3F0', color: ink, fontWeight: 700, cursor: 'pointer' }}>
            {loading ? '불러오는 중…' : '다시 불러오기'}
          </button>
        </div>
        <div style={{ fontSize: 12, color: '#5E6A8A' }}>격자 nx={region.nx}, ny={region.ny} · 행정구역코드 {region.code}</div>
      </section>

      {data && !data.ok && (
        <section style={{ ...box, borderColor: '#F0B4A8', background: '#FFF4F1' }}>
          <div style={{ fontWeight: 700, color: '#9B2C17' }}>불러오기 실패 ({data.mode})</div>
          <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12, margin: '8px 0 0' }}>{data.error}</pre>
          <div style={{ fontSize: 13, marginTop: 8 }}>키가 아직 동작 전이면 &lsquo;샘플: 한파&rsquo;로 규칙부터 확인하세요. .env.local 의 KMA_SERVICE_KEY 를 바꿨다면 dev 서버를 다시 켜야 해요.</div>
        </section>
      )}

      {data && data.ok && (
        <>
          <section style={{ ...box, background: ink, color: '#fff', border: 0 }}>
            <div style={{ fontSize: 13, color: '#C9D3EC' }}>{region.gu} {region.dong} · {data.mode === 'live' ? `발표 ${new Date(data.baseAt).toLocaleString('ko-KR')}` : '샘플 예보'}</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
              <div style={{ fontSize: 18, fontWeight: 800 }}>{data.summary.headline}</div>
              <div style={{ fontSize: 28, fontWeight: 900 }}>{data.summary.nowTemp ?? '-'}°</div>
            </div>
            <div style={{ fontSize: 12, color: '#C9D3EC', marginTop: 4 }}>
              동파 {data.freeze.level} · 최저 {data.freeze.minTemp ?? '-'}° · 영하 {data.freeze.subZeroHours}시간 · 배너 단계 {data.summary.level}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6, alignItems: 'end', height: 90, marginTop: 14 }}>
              {data.series.map((s, i) => (
                <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <span style={{ fontSize: 12, fontWeight: 700 }}>{s.tmp ?? '-'}°</span>
                  <div style={{ width: '100%', borderRadius: 6, background: (s.tmp ?? 0) < 0 ? '#8EA3CF' : '#E8B98A', height: 6 + Math.round((Math.abs(s.tmp ?? 0) / maxAbs) * 40) }} />
                  <span style={{ fontSize: 11, color: '#B9C7E6' }}>{s.hour}시</span>
                </div>
              ))}
            </div>
          </section>

          <section style={box}>
            <div style={{ fontWeight: 800, marginBottom: 4 }}>오늘 카드 (최종 3개)</div>
            {data.today.map((c) => <CardRow key={c.topicKey} c={c} />)}
          </section>

          <section style={box}>
            <div style={{ fontWeight: 800 }}>주 카드 ({data.cards.home.length})</div>
            {data.cards.home.length === 0 && <div style={{ fontSize: 13, color: '#5E6A8A', marginTop: 6 }}>조건에 맞는 날씨 카드가 없어요</div>}
            {data.cards.home.map((c) => <CardRow key={c.topicKey} c={c} />)}
          </section>

          <section style={box}>
            <div style={{ fontWeight: 800 }}>의 카드 ({data.cards.health.length})</div>
            {data.checkup && (
              <div style={{ fontSize: 13, color: '#4C5A85', margin: '6px 0' }}>
                {data.checkup.year}년 {data.checkup.eligibleThisYear ? `대상 (${data.checkup.parity}년생, D-${data.checkup.dday})` : `대상 아님 · 다음 대상 ${data.checkup.nextYear}년`}
                {data.checkup.cervicalScreening ? ' · 자궁경부암 검진 안내' : ''}
              </div>
            )}
            {data.cards.health.map((c) => <CardRow key={c.topicKey} c={c} />)}
          </section>

          <details style={box}>
            <summary style={{ cursor: 'pointer', fontWeight: 700 }}>일별 최저·최고 / 원본 응답</summary>
            <ul style={{ fontSize: 13 }}>{data.daily.map((d) => <li key={d.date}>{d.date}: 최저 {d.tmn ?? '-'}° / 최고 {d.tmx ?? '-'}°</li>)}</ul>
            <pre style={{ fontSize: 11, whiteSpace: 'pre-wrap', maxHeight: 300, overflow: 'auto' }}>{JSON.stringify(data, null, 2)}</pre>
          </details>
        </>
      )}
    </main>
  );
}
