import React from 'react';
import { Metadata } from 'next';
import { AdminProviders } from '@/components/Admin/AdminProviders';

export const metadata: Metadata = {
  title: '접근 로그',
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminProviders>{children}</AdminProviders>;
}
