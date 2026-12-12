// 개인정보 처리방침 (MVP 사용자 테스트용 요약)
import type { Metadata } from 'next';
import { BackLink } from '@/components/BackLink';

export const metadata: Metadata = { title: '개인정보 처리방침 | 잔소리 예보' };

const ITEMS: [string, string][] = [
  ['모으는 정보', '이름(닉네임), 사는 동네, 태어난 해, 성별(선택), 지금 하는 일, 아이디(만든 경우), 그리고 잔소리 카드를 받고 "했어요"를 누른 기록이에요. 비밀번호는 암호화해서만 보관해 원래 값은 저희도 볼 수 없어요.'],
  ['쓰는 곳', '동네 날씨·건강검진·약국·착한가격가게처럼 나에게 맞는 잔소리를 고르는 데 써요. 사용자 테스트 기간에는 서비스 개선을 위해 이름을 뺀 사용 기록(완료율 등)을 통계로 살펴봐요.'],
  ['위치 정보', '"지금 문 연 약국"에서 내 위치를 허용하면 그 화면에서 가까운 약국을 찾는 데만 쓰고 저장하지 않아요.'],
  ['보관 기간', '사용자 테스트가 끝나면(2027년 1월 말) 개인을 알아볼 수 있는 정보는 지워요. 그 전에라도 요청하면 바로 지워 드려요.'],
  ['맡기는 곳', '데이터는 Supabase(데이터베이스)와 Vercel(웹 호스팅)에 보관돼요. 다른 곳에 팔거나 넘기지 않아요.'],
  ['문의', '삭제·열람 요청은 잔소리 예보 팀(HamBuck)에게 연락해 주세요.'],
];

export default function PrivacyPage() {
  return (
    <main className="app" style={{ paddingBottom: 32 }}>
      <div className="page" style={{ gap: 14 }}>
        <div className="title-row">
          <BackLink href="/profile" label="내 정보로" />
          <h1 className="h1-sm">개인정보 처리방침</h1>
        </div>
        <p className="sub">잔소리 예보 MVP 사용자 테스트 기준 · 2026년 12월</p>
        {ITEMS.map(([t, d]) => (
          <section key={t} className="card" style={{ padding: '14px 16px' }}>
            <h2 className="h2" style={{ fontSize: 15 }}>{t}</h2>
            <p style={{ marginTop: 6, fontSize: 14, lineHeight: 1.65, color: '#3B4770' }}>{d}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
