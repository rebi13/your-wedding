'use client';

import { useEffect } from 'react';
import { getCookie } from 'cookies-next';

const INTERACTION_EVENTS = ['pointerdown', 'touchstart', 'wheel', 'keydown'] as const;

// 처음 1분은 짧게, 이후에는 1분마다 중간 기록을 보낸다.
const PROGRESS_SECONDS = [5, 15, 30];
const PROGRESS_INTERVAL = 60;

// 화면에 보이지 않으며, 체류 시간과 본 구간을 접근 로그에 남긴다.
export const VisitTracker = () => {
  useEffect(() => {
    const visitId = getCookie('visit_id');
    if (!visitId) {
      return;
    }

    let visibleSeconds = 0;
    let interacted = false;
    const sections: Record<string, number> = {};

    const send = () => {
      navigator.sendBeacon(
        '/api/visit',
        JSON.stringify({
          visitId,
          webdriver: navigator.webdriver,
          touchPoints: navigator.maxTouchPoints,
          screen: `${window.screen.width}x${window.screen.height}`,
          language: navigator.language,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          interacted,
          visibleSeconds,
          sections,
        })
      );
    };

    const timer = setInterval(() => {
      if (document.visibilityState !== 'visible') {
        return;
      }
      visibleSeconds += 1;
      // 화면 중앙에 있는 구간을 보고 있는 것으로 센다.
      const section = document
        .elementFromPoint(window.innerWidth / 2, window.innerHeight / 2)
        ?.closest<HTMLElement>('[data-log-section]')?.dataset.logSection;
      if (section) {
        sections[section] = (sections[section] ?? 0) + 1;
      }
      // iOS에서는 탭을 바로 닫으면 이탈 이벤트가 오지 않을 수 있어 중간에도 보낸다.
      if (PROGRESS_SECONDS.includes(visibleSeconds) || visibleSeconds % PROGRESS_INTERVAL === 0) {
        send();
      }
    }, 1000);

    const handleInteraction = () => {
      interacted = true;
    };
    // 모바일에서는 unload가 보장되지 않아 화면이 가려질 때마다 누적값을 보낸다.
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        send();
      }
    };

    send();
    INTERACTION_EVENTS.forEach((name) =>
      window.addEventListener(name, handleInteraction, { passive: true })
    );
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', send);

    return () => {
      clearInterval(timer);
      INTERACTION_EVENTS.forEach((name) => window.removeEventListener(name, handleInteraction));
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', send);
    };
  }, []);

  return null;
};
