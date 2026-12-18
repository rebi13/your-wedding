import '@mantine/core/styles.css';
import '@mantine/notifications/styles.css';
import '@mantine/dates/styles.css';
import '@mantine/carousel/styles.css';
import '@/app/global.css';

import React from 'react';
import { Metadata } from 'next';
import { ColorSchemeScript, mantineHtmlProps } from '@mantine/core';
import { GyeonggiCheonnyeon } from '@/fonts/gyeonggiFont';

export const metadata: Metadata = {
  title: process.env.NEXT_TITLE,
  description: process.env.NEXT_OG_DESC,
  robots: { index: false, follow: false }, // 개인 청첩장이므로 검색 결과에 노출하지 않는다.
  icons: {
    icon: '/favicon.svg',
  },
  openGraph: {
    title: process.env.NEXT_OG_TITLE,
    description: process.env.NEXT_OG_DESC,
    siteName: 'For Your Wedding',
    images: [
      {
        url: `${process.env.NEXT_PUBLIC_SUPABASE_URL!}/storage/v1/object/public/${process.env.NEXT_PUBLIC_STORAGE_BUCKET!}/opengraph.jpg?v=2`,
        width: 800,
        height: 400,
      },
    ],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" {...mantineHtmlProps} className={GyeonggiCheonnyeon.className}>
      <head>
        <ColorSchemeScript />
        <link rel="shortcut icon" href="/favicon.svg" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
