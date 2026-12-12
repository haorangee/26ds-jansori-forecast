import type { Metadata } from 'next';
import { AuthPage } from '@/features/auth/AuthPage';

export const metadata: Metadata = { title: '로그인 | 잔소리 예보' };

export default function LoginPage() {
  return <AuthPage mode="login" />;
}
