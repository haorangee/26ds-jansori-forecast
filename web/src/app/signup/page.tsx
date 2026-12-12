import type { Metadata } from 'next';
import { AuthPage } from '@/features/auth/AuthPage';

export const metadata: Metadata = { title: '아이디 만들기 | 잔소리 예보' };

export default function SignupPage() {
  return <AuthPage mode="signup" />;
}
