'use client';
// 브라우저 위치(GPS)를 한 번 받아서 주소에 ?lat=&lon= 으로 붙인다.
// 위치를 거절하면 내 동네(구) 기준 목록이 그대로 보인다.
import { useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

const ASKED = 'jansori-pharmacy-geo-asked';

export function LocateMe() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const hasCoords = params.has('lat') && params.has('lon');
  const [state, setState] = useState<'idle' | 'finding' | 'denied'>('idle');

  function locate() {
    if (!('geolocation' in navigator)) {
      setState('denied');
      return;
    }
    setState('finding');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(4);
        const lon = pos.coords.longitude.toFixed(4);
        setState('idle');
        router.replace(`${pathname}?lat=${lat}&lon=${lon}`, { scroll: false });
      },
      () => setState('denied'),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 5 * 60 * 1000 },
    );
  }

  useEffect(() => {
    if (hasCoords) return;
    let asked = false;
    try {
      asked = sessionStorage.getItem(ASKED) === '1';
      sessionStorage.setItem(ASKED, '1');
    } catch {
      /* 저장소를 못 쓰는 환경이면 매번 물어본다 */
    }
    if (!asked) locate();
    // 처음 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 4 }}>
      <p className="sub" style={{ fontSize: 13 }}>
        {state === 'finding' && '내 위치를 확인하는 중…'}
        {state === 'denied' && '위치를 못 받아서 내 동네 기준으로 보여 드려요'}
        {state === 'idle' && (hasCoords ? '지금 내 위치 기준' : '내 동네 기준')}
      </p>
      <button type="button" className="pill white" onClick={locate} style={{ cursor: 'pointer', fontSize: 13, padding: '6px 12px' }}>
        {hasCoords ? '위치 새로고침' : '내 위치로 찾기'}
      </button>
    </div>
  );
}
