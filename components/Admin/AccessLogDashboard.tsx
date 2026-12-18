'use client';

import dayjs from 'dayjs';
import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Alert,
  Badge,
  Button,
  Card,
  Chip,
  Container,
  Group,
  LoadingOverlay,
  Paper,
  ScrollArea,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Switch,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { logoutAdmin } from '@/actions/admin.actions';
import {
  AccessLogReportRow,
  findQuietPeriods,
  findRepeatVisitors,
  getKnownSource,
  REPORT_DAYS,
  ReportDays,
  summarizeAccessLog,
} from '@/lib/accessLogReport';
import { AccessLogSummary } from './AccessLogSummary';

const PAGE_SIZE = 100;

const TYPE_COLORS: Record<string, string> = {
  '사람 가능성 높음': 'teal',
  '조작 없음(판단 보류)': 'yellow',
  'JS 미실행(봇 가능성 높음)': 'orange',
  '봇(자동화 브라우저)': 'red',
  '봇(자기 신고)': 'gray',
};

// 뷰의 visited_at_kst는 시간대 없는 KST 값이라 그대로 읽어 표시한다.
const formatKst = (value: string | null) => (value ? dayjs(value).format('MM.DD HH:mm:ss') : '-');
const formatLocation = (row: AccessLogReportRow) =>
  [row.country, row.city].filter(Boolean).join(' ') || '-';
const formatSeconds = (value: number | null) => (value === null ? '-' : `${value}초`);

type Props = {
  rows: AccessLogReportRow[];
  days: ReportDays;
  truncated: boolean;
  myVisitorId: string | null;
  loadedAt: number;
};

export const AccessLogDashboard = ({ rows, days, truncated, myVisitorId, loadedAt }: Props) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [hideKnown, setHideKnown] = useState(true);
  const [hideMine, setHideMine] = useState(false);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const isMine = (row: AccessLogReportRow) =>
    myVisitorId !== null && row.visitor_id === myVisitorId;

  // 유형 필터를 고르기 전 단계. 유형별 건수는 여기서 센다.
  const baseRows = useMemo(
    () =>
      rows.filter(
        (row) =>
          !(hideKnown && getKnownSource(row)) &&
          !(hideMine && myVisitorId !== null && row.visitor_id === myVisitorId)
      ),
    [rows, hideKnown, hideMine, myVisitorId]
  );
  const typeCounts = useMemo(() => {
    const counts = new Map<string, number>();
    baseRows.forEach((row) => {
      const type = row.visitor_type ?? '미분류';
      counts.set(type, (counts.get(type) ?? 0) + 1);
    });
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [baseRows]);
  const filteredRows = useMemo(
    () =>
      selectedTypes.length === 0
        ? baseRows
        : baseRows.filter((row) => selectedTypes.includes(row.visitor_type ?? '미분류')),
    [baseRows, selectedTypes]
  );
  const repeatVisitors = useMemo(() => findRepeatVisitors(filteredRows), [filteredRows]);
  const uniqueIps = useMemo(
    () => new Set(filteredRows.map((row) => row.ip).filter(Boolean)).size,
    [filteredRows]
  );
  const summary = useMemo(() => summarizeAccessLog(baseRows, myVisitorId), [baseRows, myVisitorId]);
  // DB가 쉰 시간을 보려는 것이므로 숨긴 접근까지 모두 센다.
  const quiet = useMemo(() => findQuietPeriods(rows, loadedAt), [rows, loadedAt]);
  const periodLabel = days === 1 ? '24시간' : `${days}일`;
  const humanCount = filteredRows.filter((row) => row.visitor_type === '사람 가능성 높음').length;
  const shownRows = filteredRows.slice(0, visibleCount);

  const changeDays = (value: string) => {
    setVisibleCount(PAGE_SIZE);
    startTransition(() => router.push(`/admin?days=${value}`));
  };

  const badges = (row: AccessLogReportRow) => {
    const known = getKnownSource(row);
    return (
      <Group gap={4} wrap="wrap">
        <Badge size="sm" variant="light" color={TYPE_COLORS[row.visitor_type ?? ''] ?? 'gray'}>
          {row.visitor_type ?? '미분류'}
        </Badge>
        {known && (
          <Badge size="sm" variant="outline" color="gray">
            {known}
          </Badge>
        )}
        {isMine(row) && (
          <Badge size="sm" variant="outline" color="blue">
            이 기기
          </Badge>
        )}
      </Group>
    );
  };

  return (
    <Container size="xl" px={{ base: 'sm', sm: 'md' }} py="md" pos="relative">
      <LoadingOverlay visible={isPending} />
      <Stack gap="md">
        <Group justify="space-between" align="center">
          <Title order={2}>접근 로그</Title>
          <form action={logoutAdmin}>
            <Button type="submit" variant="subtle" size="xs" color="gray">
              로그아웃
            </Button>
          </form>
        </Group>

        <SegmentedControl
          fullWidth
          value={String(days)}
          onChange={changeDays}
          data={REPORT_DAYS.map((option) => ({
            value: String(option),
            label: option === 1 ? '24시간' : `${option}일`,
          }))}
          maw={{ sm: 400 }}
        />

        <Group gap="lg">
          <Switch
            label="배포 캡처·테스트 숨기기"
            checked={hideKnown}
            onChange={(event) => setHideKnown(event.currentTarget.checked)}
          />
          <Switch
            label="이 기기 숨기기"
            disabled={myVisitorId === null}
            checked={hideMine}
            onChange={(event) => setHideMine(event.currentTarget.checked)}
          />
        </Group>

        <AccessLogSummary
          summary={summary}
          quiet={quiet}
          periodLabel={periodLabel}
          hasMyDevice={myVisitorId !== null}
        />

        {truncated && (
          <Alert color="yellow" variant="light">
            기간 안의 기록이 많아 최근 {rows.length}건만 불러왔습니다.
          </Alert>
        )}

        <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="sm">
          <Stat label="접근" value={filteredRows.length} />
          <Stat label="고유 IP" value={uniqueIps} />
          <Stat label="사람 가능성 높음" value={humanCount} />
          <Stat label="반복 접근 IP" value={repeatVisitors.length} />
        </SimpleGrid>

        <Chip.Group
          multiple
          value={selectedTypes}
          onChange={(value) => {
            setSelectedTypes(value);
            setVisibleCount(PAGE_SIZE);
          }}
        >
          <Group gap="xs">
            {typeCounts.map(([type, count]) => (
              <Chip key={type} value={type} size="xs" color={TYPE_COLORS[type] ?? 'gray'}>
                {type} {count}
              </Chip>
            ))}
          </Group>
        </Chip.Group>

        <Stack gap="xs">
          <Title order={4}>반복 접근 (같은 IP·브라우저 3회 이상)</Title>
          <Text size="xs" c="dimmed">
            간격의 표준편차가 작을수록 정해진 주기로 오는 자동 접근일 가능성이 큽니다.
          </Text>
          {repeatVisitors.length === 0 ? (
            <Text size="sm" c="dimmed">
              해당하는 접근이 없습니다.
            </Text>
          ) : (
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="sm">
              {repeatVisitors.map((visitor) => (
                <Card key={`${visitor.ip}\n${visitor.userAgent}`} withBorder padding="sm">
                  <Group justify="space-between" wrap="nowrap">
                    <Text fw={600} size="sm" style={{ wordBreak: 'break-all' }}>
                      {visitor.ip}
                    </Text>
                    <Badge variant="light">{visitor.visits}회</Badge>
                  </Group>
                  <Text size="sm">
                    평균 간격 {visitor.avgGapHours}시간 · 표준편차{' '}
                    {visitor.gapStddevHours === null ? '-' : `${visitor.gapStddevHours}시간`}
                  </Text>
                  <Text size="xs" c="dimmed">
                    마지막 {formatKst(visitor.lastVisitKst)}
                  </Text>
                  <Text size="xs" c="dimmed" lineClamp={2} style={{ wordBreak: 'break-all' }}>
                    {visitor.userAgent}
                  </Text>
                </Card>
              ))}
            </SimpleGrid>
          )}
        </Stack>

        <Stack gap="xs">
          <Title order={4}>접근 기록</Title>

          {/* 모바일: 카드 목록 */}
          <Stack gap="xs" hiddenFrom="md">
            {shownRows.map((row) => (
              <Card key={row.visit_id} withBorder padding="sm">
                <Stack gap={4}>
                  <Group justify="space-between" wrap="nowrap" align="flex-start">
                    <Text size="sm" fw={600}>
                      {formatKst(row.visited_at_kst)}
                    </Text>
                    <Text size="sm">{formatSeconds(row.visible_seconds)}</Text>
                  </Group>
                  {badges(row)}
                  <Text size="sm" style={{ wordBreak: 'break-all' }}>
                    {row.method} {row.path}
                    {row.search}
                  </Text>
                  <Text size="xs" c="dimmed" style={{ wordBreak: 'break-all' }}>
                    {row.ip} · {formatLocation(row)}
                  </Text>
                  {row.referer && (
                    <Text size="xs" c="dimmed" style={{ wordBreak: 'break-all' }}>
                      유입 {row.referer}
                    </Text>
                  )}
                  <Text size="xs" c="dimmed" lineClamp={2} style={{ wordBreak: 'break-all' }}>
                    {row.user_agent}
                  </Text>
                </Stack>
              </Card>
            ))}
          </Stack>

          {/* 넓은 화면: 표 */}
          <Paper withBorder visibleFrom="md">
            <ScrollArea>
              <Table striped highlightOnHover fz="sm" miw={1000}>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>시각(KST)</Table.Th>
                    <Table.Th>유형</Table.Th>
                    <Table.Th>경로</Table.Th>
                    <Table.Th>IP · 위치</Table.Th>
                    <Table.Th>체류</Table.Th>
                    <Table.Th>유입</Table.Th>
                    <Table.Th>User-Agent</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {shownRows.map((row) => (
                    <Table.Tr key={row.visit_id}>
                      <Table.Td style={{ whiteSpace: 'nowrap' }}>
                        {formatKst(row.visited_at_kst)}
                      </Table.Td>
                      <Table.Td miw={140}>{badges(row)}</Table.Td>
                      <Table.Td style={{ wordBreak: 'break-all' }}>
                        {row.method} {row.path}
                        {row.search}
                      </Table.Td>
                      <Table.Td style={{ wordBreak: 'break-all' }}>
                        {row.ip}
                        <Text size="xs" c="dimmed">
                          {formatLocation(row)}
                        </Text>
                      </Table.Td>
                      <Table.Td style={{ whiteSpace: 'nowrap' }}>
                        {formatSeconds(row.visible_seconds)}
                      </Table.Td>
                      <Table.Td maw={200} style={{ wordBreak: 'break-all' }}>
                        {row.referer ?? '-'}
                      </Table.Td>
                      <Table.Td maw={320}>
                        <Text size="xs" lineClamp={2} style={{ wordBreak: 'break-all' }}>
                          {row.user_agent}
                        </Text>
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </ScrollArea>
          </Paper>

          {filteredRows.length === 0 && (
            <Text size="sm" c="dimmed">
              기록이 없습니다.
            </Text>
          )}
          {filteredRows.length > visibleCount && (
            <Button variant="light" onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}>
              더 보기 ({visibleCount}/{filteredRows.length})
            </Button>
          )}
        </Stack>
      </Stack>
    </Container>
  );
};

const Stat = ({ label, value }: { label: string; value: number }) => (
  <Paper withBorder p="sm" radius="md">
    <Text size="xs" c="dimmed">
      {label}
    </Text>
    <Text size="xl" fw={700}>
      {value.toLocaleString()}
    </Text>
  </Paper>
);
