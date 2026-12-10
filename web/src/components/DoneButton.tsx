'use client';
// "했어요" 류 버튼 (홈트 했어요, 가봤어요 등).
// TODO(A 연결): 누르면 A의 체크 API(POST /api/missions/{cardId}/check)를 부르도록 바꾼다.
//               지금은 화면에서만 상태가 바뀐다.
import { useState } from 'react';

export function DoneButton({ off, on, variant = 'outline' }: { off: string; on: string; variant?: 'outline' | 'ghost-light' }) {
  const [done, setDone] = useState(false);
  const base = variant === 'outline' ? 'btn md outline' : 'btn ghost-light';
  return (
    <button
      type="button"
      className={`${base}${done ? ' is-on' : ''}`}
      style={variant === 'outline' ? { marginTop: 14, width: '100%' } : { flex: 'none' }}
      aria-pressed={done}
      onClick={() => setDone((d) => !d)}
    >
      {done ? on : off}
    </button>
  );
}
