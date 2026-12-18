'use client';

import { Alert, Button, Center, Paper, PasswordInput, Stack, Text, Title } from '@mantine/core';
import { loginAdmin } from '@/actions/admin.actions';

type Props = { disabled?: boolean; failed?: boolean };

export const AdminLogin = ({ disabled = false, failed = false }: Props) => (
  <Center mih="100dvh" p="md">
    <Paper withBorder radius="md" p="lg" w="100%" maw={360}>
      <form action={loginAdmin}>
        <Stack>
          <Title order={3}>접근 로그</Title>
          {disabled ? (
            <Text size="sm" c="dimmed">
              관리자 환경 변수(ADMIN_PASSWORD_HASH, ADMIN_SESSION_SECRET)가 설정되지 않았습니다.
            </Text>
          ) : (
            <>
              {failed && (
                <Alert color="red" variant="light" p="xs">
                  비밀번호가 맞지 않습니다.
                </Alert>
              )}
              <PasswordInput
                name="password"
                label="비밀번호"
                autoComplete="current-password"
                required
                autoFocus
              />
              <Button type="submit" fullWidth>
                로그인
              </Button>
            </>
          )}
        </Stack>
      </form>
    </Paper>
  </Center>
);
