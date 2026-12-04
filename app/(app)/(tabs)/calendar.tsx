import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { Enter, Glow, Handle, JEmpty, MONTHS, RoundBtn, ScoreRing, WeekStrip, t12, t12range } from '@/components/job';
import { useSheets } from '@/components/job-sheets';
import { T, tap } from '@/components/ui';
import { parseYmd, today, weekdayNames } from '@/lib/dates';
import { useNow } from '@/lib/db';
import { pc, score, shift, timed as timedOf, toggleTask, toM, useJob, type Kind, type Task } from '@/lib/job-store';
import { JOB } from '@/lib/theme';

const COL = 74; // timeline column width
const GAP = 36; // buffer & rest zone under each block
const X = [54, 18, 50, 14, 58, 22]; // where the line swings to at each block

const STYLE: Record<Kind, { a: string; b: string; icon: keyof typeof Ionicons.glyphMap }> = {
  session: { a: '#3f8a63', b: '#1c3f2f', icon: 'sync-outline' },
  meeting: { a: '#3b3f3d', b: '#262927', icon: 'people-outline' },
  meal: { a: '#2a6f8c', b: '#1a3f52', icon: 'restaurant-outline' },
  train: { a: '#8a9b2e', b: '#4c5720', icon: 'barbell-outline' },
  task: { a: '#2d7a70', b: '#1b4742', icon: 'square-outline' },
  event: { a: '#2a2e2c', b: '#1a1d1b', icon: 'flag-outline' },
};

/** Exoplan-style day timeline: one continuous curved line, time pills on it, blocks sized by duration. */
export default function Calendar() {
  useJob();
  const sheets = useSheets();
  const [day, setDay] = useState(today());
  const [open, setOpen] = useState<string | null>(null);
  const now = useNow();
  const sc = score(day);
  const tl = timedOf(day);
  const dt = parseYmd(day);
  const nm = now.getHours() * 60 + now.getMinutes();

  const hOf = (b: Task) => (b.k === 'task' && b.dur <= 15 ? 30 : Math.min(260, Math.max(54, Math.round(b.dur * 1.05))) + (open === b.id ? 96 : 0));
  const ys: number[] = [];
  let y = 18;
  for (const b of tl) {
    ys.push(y);
    y += hOf(b) + GAP;
  }
  const total = y;
  const xs = tl.map((_, i) => X[i % X.length]);
  let d = '';
  tl.forEach((_, i) => {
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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <RoundBtn icon="reorder-two" onPress={sheets.menu} label="القائمة" />
          <View style={{ flex: 1 }}>
            <WeekStrip selected={day} onPick={(x) => (setDay(x), setOpen(null))} dotTop />
          </View>
          <Pressable onPress={() => router.push('/activity')}>
            <ScoreRing value={sc} size={42} stroke={4} />
          </Pressable>
        </View>
        <Handle />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, marginBottom: 6 }}>
          <T size={13} w="semibold" color={JOB.sub}>
            {weekdayNames[dt.getDay()]}، {dt.getDate()} {MONTHS[dt.getMonth()]} · {tl.length} فترة
          </T>
          <T size={13} w="medium" color={JOB.em} onPress={() => sheets.newTask('', day)}>
            + إضافة
          </T>
        </View>

        {tl.length === 0 ? (
          <JEmpty text="لا توجد فترات مجدولة في هذا اليوم." action="أضف واحدة" onAction={() => sheets.newTask('', day)} />
        ) : (
          <View style={{ flexDirection: 'row' }}>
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
              {tl.map((b, i) => {
                const h = hOf(b);
                const st = toM(b.tm);
                const live = day === today() && st <= nm && st + b.dur > nm;
                const next = xs[i + 1] ?? X[(i + 1) % X.length];
                const labels = [];
                for (let m = Math.ceil((st + 1) / 60) * 60; m < st + b.dur && h > 30; m += 60) {
                  const off = ((m - st) / b.dur) * (h - (open === b.id ? 96 : 0));
                  const fr = off / (h + GAP);
                  labels.push(<Pill key={m} x={xs[i] + (next - xs[i]) * ease(fr)} y={ys[i] + off} text={t12(m)} soft />);
                }
                return (
                  <View key={b.id} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} pointerEvents="none">
                    <Pill x={xs[i]} y={ys[i]} text={t12(st)} live={live} arrow={st % 60 ? (next > xs[i] ? '↘' : '↙') : undefined} arrowColor={next > xs[i] ? JOB.em : '#FBBF24'} />
                    {labels}
                  </View>
                );
              })}
            </View>
            <View style={{ flex: 1, height: total }}>
              {tl.map((b, i) => (
                <BlockCard key={b.id} b={b} top={ys[i]} h={hOf(b)} i={i} open={open === b.id} onToggleOpen={() => (tap(), setOpen(open === b.id ? null : b.id))} />
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Pill({ x, y, text, soft, live, arrow, arrowColor }: { x: number; y: number; text: string; soft?: boolean; live?: boolean; arrow?: string; arrowColor?: string }) {
  return (
    <View
      style={{ position: 'absolute', left: x - (soft ? 26 : 30), top: y - 12, minWidth: soft ? 52 : 60, height: 24, paddingHorizontal: 6, borderRadius: 10, backgroundColor: soft ? '#121614' : '#1A201C', borderWidth: 1, borderColor: live ? JOB.em : soft ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.1)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3 }}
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

function BlockCard({ b, top, h, i, open, onToggleOpen }: { b: Task; top: number; h: number; i: number; open: boolean; onToggleOpen: () => void }) {
  const sheets = useSheets();
  const st = STYLE[b.k];
  const slim = b.k === 'task' && b.dur <= 15;
  const s = toM(b.tm);
  const done = () => {
    tap();
    if (toggleTask(b.id)) sheets.burst('أحسنت', 'أنجزت كل مهام اليوم');
  };
  return (
    <Enter i={Math.min(i, 10)} style={{ position: 'absolute', top: top - (slim ? 15 : 12), left: 4, right: 0 }}>
      <Pressable
        onPress={slim ? done : onToggleOpen}
        onLongPress={() => sheets.task(b.id)}
        style={({ pressed }) => ({ height: h, borderRadius: slim ? 10 : 20, overflow: 'hidden', paddingHorizontal: 14, paddingVertical: slim ? 0 : 11, justifyContent: slim ? 'center' : 'flex-start', transform: [{ scale: pressed ? 0.975 : 1 }], opacity: b.d && !slim ? 0.6 : 1 })}
      >
        <Svg width="100%" height="100%" style={{ position: 'absolute' }} preserveAspectRatio="none" viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id={`bg${b.id}`} x1="0" y1="0" x2="0.3" y2="1">
              <Stop offset="0" stopColor={b.d && slim ? '#22504A' : st.a} />
              <Stop offset="1" stopColor={b.d && slim ? '#173834' : st.b} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill={`url(#bg${b.id})`} />
        </Svg>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <T size={slim ? 13 : 15} w="semibold" color="#fff" lines={1} strike={!!b.d && !slim} style={{ flex: 1 }}>
            {b.t}
          </T>
          {slim ? (
            <T size={11} color="rgba(255,255,255,0.72)">
              {b.d ? '✓ تم' : 'اضغط للإنجاز'}
            </T>
          ) : b.k === 'task' ? (
            <Pressable hitSlop={10} onPress={done} style={{ width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.7)', backgroundColor: b.d ? '#fff' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
              {!!b.d && <Ionicons name="checkmark" size={13} color="#0B3B33" />}
            </Pressable>
          ) : (
            <Ionicons name={st.icon} size={17} color="rgba(255,255,255,0.85)" />
          )}
        </View>
        {!slim && (
          <T size={11.5} color="rgba(255,255,255,0.66)">
            {b.k === 'train' && /تنقل|مواصلات/.test(b.note) ? '↻ يشمل التنقل · ' : ''}
            {t12range(s, s + b.dur)} · {pc(b.p).n}
          </T>
        )}
        {open && !slim && (
          <View style={{ position: 'absolute', left: 14, right: 14, bottom: 12, gap: 8 }}>
            <T size={12.5} color="rgba(255,255,255,0.85)" lines={2}>
              {b.note || 'لا توجد ملاحظات بعد.'}
            </T>
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
              <Chip icon="play" text="ابدأ التركيز" onPress={() => router.push({ pathname: '/focus', params: { tid: b.id } })} />
              <Chip icon="time-outline" text="+ ساعة" onPress={() => shift(b.id, 60)} />
              <Chip icon="create-outline" text="تعديل" onPress={() => sheets.task(b.id)} />
            </View>
          </View>
        )}
      </Pressable>
      <View style={{ marginTop: 6, height: 20, borderRadius: 8, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, backgroundColor: 'rgba(255,255,255,0.035)' }}>
        <Ionicons name="cafe-outline" size={11} color="#6B756E" />
        <T size={10.5} color="#6B756E" lh={1.2}>
          استراحة وفاصل
        </T>
      </View>
    </Enter>
  );
}

function Chip({ icon, text, onPress }: { icon: keyof typeof Ionicons.glyphMap; text: string; onPress: () => void }) {
  return (
    <Pressable onPress={() => (tap(), onPress())} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.25)' }}>
      <Ionicons name={icon} size={12} color="#fff" />
      <T size={12} w="semibold" color="#fff">
        {text}
      </T>
    </Pressable>
  );
}
