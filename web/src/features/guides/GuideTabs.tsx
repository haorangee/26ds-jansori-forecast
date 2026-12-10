'use client';
// 해결 가이드: '미리 준비' / '이미 생겼을 때' 탭
import { useState } from 'react';
import type { Guide } from './fallback';

export function GuideTabs({ guide, prepLabel = '미리 준비', actionLabel = '이미 생겼을 때' }: { guide: Guide; prepLabel?: string; actionLabel?: string }) {
  const [tab, setTab] = useState<'prep' | 'action'>('prep');
  const steps = tab === 'prep' ? guide.prepareSteps : guide.actionSteps;
  return (
    <section className="card lg" aria-labelledby={`guide-${guide.slug}`} style={{ padding: '16px 18px' }}>
      <h2 id={`guide-${guide.slug}`} className="h2" style={{ marginBottom: 10 }}>{guide.title}</h2>
      <div className="segment" role="tablist" aria-label="가이드 종류">
        <button type="button" role="tab" aria-selected={tab === 'prep'} onClick={() => setTab('prep')}>{prepLabel}</button>
        <button type="button" role="tab" aria-selected={tab === 'action'} onClick={() => setTab('action')}>{actionLabel}</button>
      </div>
      <ol className="steps">
        {steps.map((s, i) => (
          <li key={s}>
            <span className="num sm">{i + 1}</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
      {guide.sourceUrl && (
        <p className="tiny" style={{ marginTop: 12 }}>
          출처: <a href={guide.sourceUrl} target="_blank" rel="noopener noreferrer">{new URL(guide.sourceUrl).hostname}</a>
        </p>
      )}
    </section>
  );
}
