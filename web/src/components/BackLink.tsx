// 화면 왼쪽 위 뒤로 가기 링크 (A·B 공용)
import Link from 'next/link';

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link className="icon-btn start" href={href} aria-label={label}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2E3A63" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M15 6l-6 6 6 6" />
      </svg>
    </Link>
  );
}
