'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  ADMIN_COOKIE,
  ADMIN_SESSION_SECONDS,
  createAdminSession,
  getAdminConfig,
  verifyAdminPassword,
} from '@/lib/adminAuth';

const FAILED_LOGIN_DELAY_MS = 1000;

export const loginAdmin = async (formData: FormData) => {
  const config = getAdminConfig();
  const password = formData.get('password');
  if (!config || typeof password !== 'string' || password.length > 200) {
    redirect('/admin?error=1');
  }

  if (!(await verifyAdminPassword(password, config.passwordHash))) {
    // 비밀번호를 빠르게 대입해 보는 시도를 늦춘다.
    await new Promise((resolve) => setTimeout(resolve, FAILED_LOGIN_DELAY_MS));
    redirect('/admin?error=1');
  }

  (await cookies()).set(ADMIN_COOKIE, createAdminSession(config.sessionSecret), {
    path: '/admin',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: ADMIN_SESSION_SECONDS,
  });
  redirect('/admin');
};

export const logoutAdmin = async () => {
  (await cookies()).delete({ name: ADMIN_COOKIE, path: '/admin' });
  redirect('/admin');
};
