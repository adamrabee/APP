import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HabitEditor } from '@/components/habit-editor';
import { Enter, Glow, JEmpty, RoundBtn, SquareGrid } from '@/components/job';
import { Sheet, T, tap } from '@/components/ui';
import { bumpHabit } from '@/lib/actions';
import { addDays, today } from '@/lib/dates';
import { useQuery, useRows, type Row } from '@/lib/db';
import { habitStreak } from '@/lib/logic';
import { JOB } from '@/lib/theme';

const COLORS = [JOB.em, JOB.orange, JOB.blue, JOB.rose, JOB.violet, JOB.lime, JOB.amber];

/** Habits: colourful square grids, a check-in button that pops today's square. */
export default function Habits() {
  const habits = useQuery('habits', (h) => !h.archived, (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  const logs = useRows('habit_logs');
  const [adding, setAdding] = useState(false);
  const best = Math.max(0, ...habits.map((h) => habitStreak(h, logs).longest));
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: JOB.bg }} edges={['top']}>
      <Glow strength={0.55} />
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 170, gap: 14 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <T size={12} color={JOB.sub}>
              أفضل سلسلة {best} يوم
            </T>
            <T size={30} w="bold" lh={1.25}>
              العادات
            </T>
          </View>
          <RoundBtn icon="add" onPress={() => setAdding(true)} label="عادة جديدة" />
        </View>
        {habits.length === 0 && <JEmpty text="لا توجد عادات بعد." action="أضف عادة" onAction={() => setAdding(true)} />}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {habits.map((h, i) => (
            <Enter key={h.id} i={i} style={{ width: '48%' }}>
              <HabitCard h={h} color={COLORS[i % COLORS.length]} logs={logs} />
            </Enter>
          ))}
        </View>
      </ScrollView>
      <Sheet visible={adding} onClose={() => setAdding(false)} title="عادة جديدة">
        <HabitEditor onDone={() => setAdding(false)} />
      </Sheet>
    </SafeAreaView>
  );
}

function HabitCard({ h, color, logs }: { h: Row; color: string; logs: Row[] }) {
  const t = today();
  const target = h.period === 'weekly' ? 1 : h.target_per_day ?? 1;
  const mine = logs.filter((l) => l.habit_id === h.id);
  const count = (d: string) => mine.find((l) => l.date === d)?.count ?? 0;
  const level = (d: string) => {
    const c = count(d);
    return c ? Math.min(4, Math.max(1, Math.ceil((c / target) * 4))) : 0;
  };
  let done30 = 0;
  for (let i = 0; i < 30; i++) if (count(addDays(t, -i)) >= target) done30++;
  const full = count(t) >= target;
  const st = habitStreak(h, logs).current;
  const s = useSharedValue(1);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/habit/[id]', params: { id: h.id } })}
      style={{ padding: 12, borderRadius: 22, backgroundColor: color + '1F', borderWidth: 1, borderColor: color + '40', gap: 10 }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <T size={14} w="semibold" lines={1} style={{ flex: 1 }}>
          {h.icon ? `${h.icon} ` : ''}
          {h.name}
        </T>
        <T size={12} w="semibold" color={color}>
          {Math.round((done30 / 30) * 100)}%
        </T>
      </View>
      <Animated.View style={pop}>
        <SquareGrid color={color} level={level} />
      </Animated.View>
      <Pressable
        onPress={() => {
          tap();
          bumpHabit(h);
          s.value = withSequence(withSpring(1.06, { damping: 6 }), withSpring(1));
        }}
        style={({ pressed }) => ({ height: 36, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: full ? color + '44' : 'rgba(255,255,255,0.65)', transform: [{ scale: pressed ? 0.95 : 1 }] })}
      >
        <T size={14} w="bold" color={full ? '#fff' : '#111'}>
          {full ? `✓ ${st} يوم` : target > 1 && count(t) ? `${count(t)} / ${target}` : 'تسجيل'}
        </T>
      </Pressable>
    </Pressable>
  );
}
