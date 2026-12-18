'use client';

import dayjs from 'dayjs';
import { Paper, Stack, Text, Title } from '@mantine/core';
import { AccessLogSummary as Summary } from '@/lib/accessLogReport';

const formatHours = (hours: number) =>
  hours >= 48 ? `${Math.round((hours / 24) * 10) / 10}일` : `${Math.round(hours * 10) / 10}시간`;

type Props = {
  summary: Summary;
  quiet: { longestGapHours: number; sinceLastHours: number } | null;
  periodLabel: string;
  hasMyDevice: boolean;
};

// 화면을 훑지 않아도 기간 안에서 볼 만한 것만 문장으로 보여 준다.
export const AccessLogSummary = ({ summary, quiet, periodLabel, hasMyDevice }: Props) => {
  const { bots, regularVisitors } = summary;

  return (
    <Paper withBorder radius="md" p="md" bg="var(--mantine-color-gray-0)">
      <Stack gap={8}>
        <Title order={4}>최근 {periodLabel} 요약</Title>

        <Text size="sm">
          사람으로 보이는 방문 <b>{summary.humanVisits}건</b>
          {hasMyDevice && ' (이 기기 제외)'}
          {summary.lastHumanVisitKst &&
            `, 마지막 ${dayjs(summary.lastHumanVisitKst).format('MM.DD HH:mm')}`}
          {summary.undecidedVisits > 0 && ` · 판단 보류 ${summary.undecidedVisits}건`}
        </Text>

        <Text size="sm">
          봇 접근{' '}
          {bots.length === 0 ? '없음' : bots.map((bot) => `${bot.name} ${bot.visits}`).join(' · ')}
        </Text>

        {regularVisitors.length === 0 ? (
          <Text size="sm">일정한 주기로 반복되는 접근은 없습니다.</Text>
        ) : (
          <Stack gap={2}>
            <Text size="sm" c="orange.8" fw={600}>
              일정한 주기로 반복되는 접근 {regularVisitors.length}곳
            </Text>
            {regularVisitors.map((visitor) => (
              <Text key={`${visitor.ip}\n${visitor.userAgent}`} size="sm" c="orange.8">
                · {visitor.ip}: {visitor.visits}회, 약 {formatHours(visitor.avgGapHours)} 간격
              </Text>
            ))}
          </Stack>
        )}

        {summary.unknownPathRequests > 0 && (
          <Text size="sm">
            청첩장에 없는 경로를 찾는 요청 <b>{summary.unknownPathRequests}건</b> (IP{' '}
            {summary.unknownPathIps}개)
          </Text>
        )}

        {quiet && (
          <Text size="sm" c="dimmed">
            접근이 끊긴 가장 긴 시간 {formatHours(quiet.longestGapHours)} · 마지막 접근{' '}
            {formatHours(quiet.sinceLastHours)} 전 (숨긴 접근 포함)
          </Text>
        )}
      </Stack>
    </Paper>
  );
};
