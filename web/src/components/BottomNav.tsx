'use client';
// 하단 탭 (A·B 공용). 지금 주소에 맞춰 현재 탭을 표시한다.
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
  {
    href: '/prototype/home.html', // TODO(A): 진짜 홈이 생기면 '/' 로
    label: '홈',
    match: (p: string) => p === '/',
    icon: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  },
  {
    href: '/prototype/todo.html', // TODO(A): 진짜 할 일 화면이 생기면 '/todo' 로
    label: '할 일',
    match: (p: string) => p.startsWith('/todo'),
    icon: (
      <>
        <rect x="4" y="4" width="16" height="16" rx="4" />
        <path d="M8 12l3 3 5-6" />
      </>
    ),
  },
  {
    href: '/info',
    label: '정보',
    match: (p: string) => p.startsWith('/info'),
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v6M12 7.5v.5" />
      </>
    ),
  },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="nav" aria-label="하단 메뉴">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={t.match(pathname) ? 'page' : undefined}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {t.icon}
          </svg>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
