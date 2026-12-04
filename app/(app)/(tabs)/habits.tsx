import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Enter, Glow, JEmpty, RoundBtn, SquareGrid } from '@/components/job';
import { useSheets } from '@/components/job-sheets';
import { T, tap } from '@/components/ui';
import { today } from '@/lib/dates';
import { best, hv, logHabit, month, streak, useJob, type Habit } from '@/lib/job-store';
import { JOB } from '@/lib/theme';

/** Habits: colourful square grids; check-in pops today's square. */
export default function Habits() {
  const db = useJob();
  const sheets = useSheets();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: JOB.bg }} edges={['top']}>
      <Glow strength={0.55} />
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 170, gap: 14 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <T size={12} color={JOB.sub}>
              أفضل سلسلة {Math.max(0, ...db.H.map(best))} يوم
            </T>
            <T size={30} w="bold" lh={1.25}>
              العادات
            </T>
          </View>
          <RoundBtn icon="add" onPress={sheets.newHabit} label="عادة جديدة" />
        </View>
        {db.H.length === 0 && <JEmpty text="لا توجد عادات بعد." action="أضف عادة" onAction={sheets.newHabit} />}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {db.H.map((h, i) => (
            <Enter key={h.id} i={i} style={{ width: '48%' }}>
              <HabitCard h={h} />
            </Enter>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function HabitCard({ h }: { h: Habit }) {
  const on = hv(h, today());
  const s = streak(h);
  const sc = useSharedValue(1);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: sc.value }] }));
  return (
    <Pressable onPress={() => router.push({ pathname: '/habit/[id]', params: { id: h.id } })} style={{ padding: 12, borderRadius: 22, backgroundColor: h.c + '1F', borderWidth: 1, borderColor: h.c + '40', gap: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
        <Ionicons name={h.i as keyof typeof Ionicons.glyphMap} size={15} color={h.c} />
        <T size={14} w="semibold" lines={1} style={{ flex: 1 }}>
          {h.n}
        </T>
        <T size={12} w="semibold" color={h.c}>
          {month(h)}%
        </T>
      </View>
      <Animated.View style={pop}>
        <SquareGrid color={h.c} level={(d) => hv(h, d)} />
      </Animated.View>
      <Pressable
        onPress={() => {
          tap();
          logHabit(h.id);
          sc.value = withSequence(withSpring(1.06, { damping: 6 }), withSpring(1));
        }}
        style={({ pressed }) => ({ height: 36, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? h.c + '44' : 'rgba(255,255,255,0.65)', transform: [{ scale: pressed ? 0.95 : 1 }] })}
      >
        <T size={14} w="bold" color={on ? '#fff' : '#111'}>
          {on ? `✓ ${s} يوم` : 'تسجيل'}
        </T>
      </Pressable>
    </Pressable>
  );
}
