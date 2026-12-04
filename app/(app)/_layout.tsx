import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { SheetsProvider } from '@/components/job-sheets';
import { loadJob } from '@/lib/job-store';
import { JOB } from '@/lib/theme';

export default function AppLayout() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    loadJob().then(() => setReady(true));
  }, []);
  if (!ready) return null;
  return (
    <SheetsProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: JOB.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="focus" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
      </Stack>
    </SheetsProvider>
  );
}
