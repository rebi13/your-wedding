import React from 'react';
import Script from 'next/script';
import { VisitTracker } from '@/components/VisitTracker';

declare global {
  interface Window {
    Kakao: any;
  }
}

// 청첩장 화면 전용. 지도·카카오 SDK와 접근 기록은 관리자 페이지에 필요 없다.
export default function InvitationLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* <Script
        strategy="afterInteractive"
        src={`https://openapi.map.naver.com/openapi/v3/maps.js?ncpClientId=${process.env.NEXT_MAP_CLIENT_ID}`}
      />
      <Script
        strategy="afterInteractive"
        src={`https://openapi.map.naver.com/openapi/v3/maps.js?ncpClientId=${process.env.NEXT_MAP_CLIENT_ID}=geocoder`}
      /> */}
      <Script
        strategy="afterInteractive"
        src={`https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${process.env.NEXT_MAP_CLIENT_ID}`}
      />
      <Script strategy="afterInteractive" src="https://developers.kakao.com/sdk/js/kakao.js" />
      <VisitTracker />
      {children}
    </>
  );
}
