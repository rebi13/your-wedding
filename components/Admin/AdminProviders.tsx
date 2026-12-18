'use client';

import { MantineProvider } from '@mantine/core';
import { theme } from '@/theme';

export const AdminProviders = ({ children }: { children: React.ReactNode }) => (
  <MantineProvider theme={theme}>{children}</MantineProvider>
);
