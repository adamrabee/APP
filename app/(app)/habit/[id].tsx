import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Enter, JEmpty, WEEK_LETTERS } from '@/components/job';
import { Btn } from '@/components/job-sheets';
import { dlab } from '@/components/task-row';
import { confirm, T, tap } from '@/components/ui';
import { addDays, parseYmd, today, weekStart } from '@/lib/dates';
import { best, delHabit, hv, logHabit, month, streak, useJob } from '@/lib/job-store';
import { JOB } from '@/lib/theme';

/** Habit detail: 5-week grid you can tap to log any day, streaks and this week. */
export default function HabitDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useJob();
  const h = db.H.find((x) => x.id === id);
  if (!h) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: JOB.bg, padding: 20 }}>
        <JEmpty text="العادة غير موجودة." action="رجوع" onAction={() => router.back()} />
      </SafeAreaView>
    );
  }
  const t = today();
  const g = Array.from({ length: 35 }, (_, i) => addDays(t, i - 34));
  const rows = [0, 1, 2, 3, 4].map((r) => g.slice(r * 7, r * 7 + 7));
  const ws = weekStart(t);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: JOB.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 80, gap: 12 }}>
        <Pressable onPress={() => router.back()} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' }}>
          <Ionicons name="chevron-forward" size={16} color={JOB.sub} />
          <T size={13} color={JOB.sub}>
            العادات
          </T>
        </Pressable>
        <Enter i={0}>
          <View style={{ padding: 18, borderRadius: 26, backgroundColor: h.c + '1F', borderWidth: 1, borderColor: h.c + '40', gap: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Ionicons name={h.i as keyof typeof Ionicons.glyphMap} size={24} color={h.c} />
              <T size={26} w="bold">
                {h.n}
              </T>
            </View>
            <View style={{ gap: 6 }}>
              {rows.map((r, ri) => (
                <View key={ri} style={{ flexDirection: 'row', gap: 6 }}>
                  {r.map((d) => {
                    const lv = hv(h, d);
                    return (
                      <Pressable
                        key={d}
                        accessibilityLabel={dlab(d)}
                        onPress={() => (tap(), logHabit(h.id, d))}
                        style={{ flex: 1, aspectRatio: 1, borderRadius: 8, backgroundColor: lv ? h.c : 'rgba(255,255,255,0.06)', opacity: lv ? [0, 0.38, 0.62, 0.85, 1][lv] : 1, borderWidth: d === t ? 2 : 0, borderColor: '#fff' }}
                      />
                    );
                  })}
                </View>
              ))}
            </View>
            <T size={12} color={JOB.sub}>
              اضغط أي مربع لتسجيل ذلك اليوم أو إلغائه.
            </T>
          </View>
        </Enter>
        <Enter i={1} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          <Stat big={String(streak(h))} label="سلسلة حالية" />
          <Stat big={String(best(h))} label="أفضل سلسلة" />
          <Stat big={`${month(h)}%`} label="آخر 30 يوم" />
          <View style={{ width: '47.5%', padding: 16, borderRadius: 22, backgroundColor: JOB.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', gap: 8 }}>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {Array.from({ length: 7 }, (_, i) => addDays(ws, i)).map((d) => (
                <View key={d} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                  <T size={11} color={JOB.sub}>
                    {WEEK_LETTERS[parseYmd(d).getDay()]}
                  </T>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: hv(h, d) ? h.c : '#333' }} />
                </View>
              ))}
            </View>
            <T size={12} color={JOB.sub}>
              هذا الأسبوع
            </T>
          </View>
        </Enter>
        <Btn danger icon="trash-outline" text="حذف العادة" onPress={() => confirm('حذف هذه العادة وسجلها؟', () => (delHabit(h.id), router.back()))} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ big, label }: { big: string; label: string }) {
  return (
    <View style={{ width: '47.5%', padding: 16, borderRadius: 22, backgroundColor: JOB.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', gap: 2 }}>
      <T size={34} w="semibold" lh={1.2}>
        {big}
      </T>
      <T size={12} color={JOB.sub}>
        {label}
      </T>
    </View>
  );
}
