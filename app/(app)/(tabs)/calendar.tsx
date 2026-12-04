import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { Enter, Glow, Handle, JEmpty, MONTHS, RoundBtn, ScoreRing, WeekStrip, t12, t12range } from '@/components/job';
import { useJobMenu } from '@/components/job-menu';
import { T, tap } from '@/components/ui';
import { useAgenda, useWorkScore, type Block } from '@/lib/agenda';
import { parseYmd, today, weekdayNames } from '@/lib/dates';
import { useNow } from '@/lib/db';
import { JOB } from '@/lib/theme';
import { TaskRow } from '@/components/task-row';

const COL = 74; // timeline column width
const GAP = 36; // buffer & rest zone under each block
const X = [54, 18, 50, 14, 58, 22]; // where the line swings to at each block

const style: Record<string, { a: string; b: string; icon: any }> = {
  slot: { a: '#3F8A63', b: '#1C3F2F', icon: 'sync-outline' },
  study: { a: '#3F8A63', b: '#1C3F2F', icon: 'book-outline' },
  task: { a: '#2D7A70', b: '#1B4742', icon: 'square-outline' },
  work: { a: '#4B3F82', b: '#2A2450', icon: 'briefcase-outline' },
  prayer: { a: '#6F7A2A', b: '#3C4318', icon: 'moon-outline' },
};

/** Exoplan-style day timeline: one continuous curved line, time pills on it, blocks sized by duration. */
export default function Calendar() {
  const [day, setDay] = useState(today());
  const now = useNow();
  const menu = useJobMenu();
  const score = useWorkScore(day);
  const { timed, untimed } = useAgenda(day);
  const dt = parseYmd(day);
  const nm = now.getHours() * 60 + now.getMinutes();

  // layout: every block's top y and card height
  const hOf = (b: Block) => (b.kind === 'task' && b.dur <= 15 ? 30 : Math.min(230, Math.max(54, Math.round(b.dur * 1.05))));
  const ys: number[] = [];
  let y = 18;
  for (const b of timed) {
    ys.push(y);
    y += hOf(b) + GAP;
  }
  const total = y;
  const xs = timed.map((_, i) => X[i % X.length]);
  let d = '';
  timed.forEach((_, i) => {
    const x0 = xs[i];
    const y0 = ys[i];
    const x1 = xs[i + 1] ?? X[(i + 1) % X.length];
    const y1 = ys[i + 1] ?? total;
    const m = (y0 + y1) / 2;
    d += `${i ? '' : `M${x0} ${y0 - 18}L${x0} ${y0}`}C${x0} ${m} ${x1} ${m} ${x1} ${y1}`;
  });
  const ease = (t: number) => t * t * (3 - 2 * t);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: JOB.bg }} edges={['top']}>
      <Glow strength={0.85} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 14, paddingTop: 6, paddingBottom: 170 }} showsVerticalScrollIndicator={false}>
        {/* frameless header: same colour as the background */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <RoundBtn icon="reorder-two" onPress={menu.open} label="القائمة" />
          <View style={{ flex: 1 }}>
            <WeekStrip selected={day} onPick={setDay} dotTop />
          </View>
          <Pressable onPress={() => router.push('/activity')}>
            <ScoreRing value={score} size={42} stroke={4} />
          </Pressable>
        </View>
        <Handle />

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, marginBottom: 6 }}>
          <T size={13} w="semibold" color={JOB.sub}>
            {weekdayNames[dt.getDay()]}، {dt.getDate()} {MONTHS[dt.getMonth()]} · {timed.length} فترة
          </T>
          <T size={13} w="medium" color={JOB.em} onPress={() => router.push('/quick-add')}>
            + إضافة
          </T>
        </View>

        {timed.length === 0 ? (
          <JEmpty text="لا توجد فترات مجدولة في هذا اليوم." action="أضف مهمة" onAction={() => router.push('/quick-add')} />
        ) : (
          <View style={{ flexDirection: 'row' }}>
            {/* the curved line */}
            <View style={{ width: COL, height: total }}>
              <Svg width={COL} height={total} style={{ position: 'absolute' }}>
                <Defs>
                  <LinearGradient id="tl" x1="0" y1="0" x2="0" y2={String(total)} gradientUnits="userSpaceOnUse">
                    <Stop offset="0" stopColor="#4ADE80" />
                    <Stop offset="0.55" stopColor="#A3E635" />
                    <Stop offset="1" stopColor="#FACC15" />
                  </LinearGradient>
                </Defs>
                <Path d={d} stroke="url(#tl)" strokeWidth={10} strokeOpacity={0.14} fill="none" />
                <Path d={d} stroke="url(#tl)" strokeWidth={2.6} strokeLinecap="round" fill="none" />
              </Svg>
              {timed.map((b, i) => {
                const h = hOf(b);
                const live = day === today() && b.start! <= nm && b.start! + b.dur > nm;
                const next = xs[i + 1] ?? X[(i + 1) % X.length];
                const labels = [];
                for (let m = Math.ceil((b.start! + 1) / 60) * 60; m < b.start! + b.dur && h > 30; m += 60) {
                  const off = ((m - b.start!) / b.dur) * h;
                  const fr = off / (h + GAP);
                  labels.push(<Pill key={m} x={xs[i] + (next - xs[i]) * ease(fr)} y={ys[i] + off} text={t12(m)} soft />);
                }
                return (
                  <View key={b.key} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} pointerEvents="none">
                    <Pill x={xs[i]} y={ys[i]} text={t12(b.start!)} live={live} arrow={b.start! % 60 ? (next > xs[i] ? '↘' : '↙') : undefined} arrowColor={next > xs[i] ? JOB.em : '#FBBF24'} />
                    {labels}
                  </View>
                );
              })}
            </View>
            {/* blocks */}
            <View style={{ flex: 1, height: total }}>
              {timed.map((b, i) => (
                <BlockCard key={b.key} b={b} top={ys[i]} h={hOf(b)} i={i} />
              ))}
            </View>
          </View>
        )}

        {untimed.length > 0 && (
          <View style={{ gap: 10, marginTop: 18 }}>
            <T size={13} w="semibold" color={JOB.sub}>
              بدون موعد · {untimed.length}
            </T>
            {untimed.map((b) => (
              <TaskRow key={b.key} b={b} />
            ))}
          </View>
        )}
      </ScrollView>
      {menu.node}
    </SafeAreaView>
  );
}

function Pill({ x, y, text, soft, live, arrow, arrowColor }: { x: number; y: number; text: string; soft?: boolean; live?: boolean; arrow?: string; arrowColor?: string }) {
  return (
    <View
      style={{
        position: 'absolute',
        left: x - (soft ? 26 : 30),
        top: y - 12,
        minWidth: soft ? 52 : 60,
        height: 24,
        paddingHorizontal: 6,
        borderRadius: 10,
        backgroundColor: soft ? '#121614' : '#1A201C',
        borderWidth: 1,
        borderColor: live ? JOB.em : soft ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.1)',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 3,
      }}
    >
      <T size={soft ? 10 : 11} w="semibold" color={soft ? '#A3ABA5' : live ? '#fff' : '#D6DCD7'} lh={1.2}>
        {text}
      </T>
      {arrow ? (
        <T size={11} w="bold" color={arrowColor} lh={1.2}>
          {arrow}
        </T>
      ) : null}
    </View>
  );
}

function BlockCard({ b, top, h, i }: { b: Block; top: number; h: number; i: number }) {
  const st = style[b.kind] ?? style.task;
  const slim = h <= 30;
  return (
    <Enter i={Math.min(i, 10)} style={{ position: 'absolute', top: top - (slim ? 15 : 12), left: 4, right: 0 }}>
      <Pressable
        onPress={() => (tap(), slim && b.toggle ? b.toggle() : b.open?.())}
        onLongPress={b.open}
        style={({ pressed }) => ({ height: h, borderRadius: slim ? 10 : 20, overflow: 'hidden', paddingHorizontal: 14, paddingVertical: slim ? 0 : 11, justifyContent: slim ? 'center' : 'flex-start', transform: [{ scale: pressed ? 0.975 : 1 }], opacity: b.done && !slim ? 0.6 : 1 })}
      >
        <Svg width="100%" height="100%" style={{ position: 'absolute' }} preserveAspectRatio="none" viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id={`bg${b.key}`} x1="0" y1="0" x2="0.3" y2="1">
              <Stop offset="0" stopColor={b.done && slim ? '#22504A' : st.a} />
              <Stop offset="1" stopColor={b.done && slim ? '#173834' : st.b} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill={`url(#bg${b.key})`} />
        </Svg>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <T size={slim ? 13 : 15} w="semibold" color="#fff" lines={1} strike={b.done && !slim} style={{ flex: 1 }}>
            {b.title}
          </T>
          {slim ? (
            <T size={11} color="rgba(255,255,255,0.72)">
              {b.done ? '✓ تم' : 'اضغط للإنجاز'}
            </T>
          ) : b.toggle ? (
            <Pressable hitSlop={10} onPress={() => (tap(), b.toggle!())} style={{ width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.7)', backgroundColor: b.done ? '#fff' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
              {b.done && <Ionicons name="checkmark" size={13} color="#0B3B33" />}
            </Pressable>
          ) : (
            <Ionicons name={st.icon} size={17} color="rgba(255,255,255,0.85)" />
          )}
        </View>
        {!slim && (
          <T size={11.5} color="rgba(255,255,255,0.66)">
            {t12range(b.start!, b.start! + b.dur)}
            {b.sub ? ` · ${b.sub}` : ''}
          </T>
        )}
      </Pressable>
      {/* buffer & rest zone */}
      <View style={{ marginTop: 6, height: 20, borderRadius: 8, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, backgroundColor: 'rgba(255,255,255,0.035)' }}>
        <Ionicons name="cafe-outline" size={11} color="#6B756E" />
        <T size={10.5} color="#6B756E" lh={1.2}>
          استراحة وفاصل
        </T>
      </View>
    </Enter>
  );
}
