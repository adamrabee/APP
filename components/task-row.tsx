import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, View } from 'react-native';
import { mins, t12 } from '@/components/job';
import { T, tap } from '@/components/ui';
import { addDays, today } from '@/lib/dates';
import { job, KIND_LABEL, pc, PRI_COLOR, PRI_LABEL, toggleTask, toM, type Task } from '@/lib/job-store';
import { JOB } from '@/lib/theme';
import { useSheets } from './job-sheets';

export const dlab = (d: string) => {
  const t = today();
  if (d === t) return 'اليوم';
  if (d === addDays(t, 1)) return 'غدًا';
  if (d === addDays(t, -1)) return 'أمس';
  const [, m, dd] = d.split('-');
  return `${Number(dd)}/${Number(m)}`;
};

/** A JOB task row: project dot, check, title, meta line, priority or type badge. */
export function TaskRow({ t, showDate }: { t: Task; showDate?: boolean }) {
  const sheets = useSheets();
  const p = pc(t.p);
  const meta = [p.n, t.tm ? t12(toM(t.tm)) : '', t.dur ? mins(t.dur) : '', t.subs.length ? `${t.subs.filter((s) => s.d).length}/${t.subs.length}` : '', showDate && t.date !== today() ? dlab(t.date) : ''].filter(Boolean).join(' · ');
  return (
    <Pressable
      onPress={() => sheets.task(t.id)}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13, borderRadius: 18, backgroundColor: JOB.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', opacity: t.d ? 0.55 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] })}
    >
      <Pressable
        hitSlop={10}
        onPress={() => {
          tap();
          if (toggleTask(t.id)) sheets.burst('أحسنت', 'أنجزت كل مهام اليوم');
        }}
        style={{ width: 24, height: 24, borderRadius: 8, borderWidth: 1.6, borderColor: t.d ? p.c : 'rgba(255,255,255,0.3)', backgroundColor: t.d ? p.c : 'transparent', alignItems: 'center', justifyContent: 'center' }}
      >
        {!!t.d && <Ionicons name="checkmark" size={15} color="#06120c" />}
      </Pressable>
      <View style={{ flex: 1, gap: 2 }}>
        <T size={15} w="semibold" strike={!!t.d} lines={1}>
          {t.t}
        </T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: p.c }} />
          <T size={12} color={JOB.sub} lines={1} style={{ flex: 1 }}>
            {meta}
          </T>
        </View>
      </View>
      {t.k === 'task' ? <Badge text={PRI_LABEL[t.pr]} color={PRI_COLOR[t.pr]} /> : <Badge text={KIND_LABEL[t.k]} />}
    </Pressable>
  );
}

export function Badge({ text, color }: { text: string; color?: string }) {
  return (
    <View style={{ paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, backgroundColor: color ? color + '26' : 'rgba(255,255,255,0.07)' }}>
      <T size={11} w="semibold" color={color ?? JOB.sub}>
        {text}
      </T>
    </View>
  );
}

/** Pill row; the chosen one is filled (in its own colour when given). */
export function Chips<V extends string | number>({ opts, value, onPick, wrap = true }: { opts: [V, string, string?][]; value: V; onPick: (v: V) => void; wrap?: boolean }) {
  const body = opts.map(([v, l, c]) => {
    const on = v === value;
    return (
      <Pressable key={String(v)} onPress={() => (tap(), onPick(v))} style={{ paddingVertical: 7, paddingHorizontal: 13, borderRadius: 999, backgroundColor: on ? c ?? JOB.text : 'rgba(255,255,255,0.07)' }}>
        <T size={13} w="semibold" color={on ? '#06120c' : JOB.text}>
          {l}
        </T>
      </Pressable>
    );
  });
  return wrap ? (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{body}</View>
  ) : (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {body}
    </ScrollView>
  );
}

/** Next three weeks as chips. */
export function DayPicker({ value, onPick }: { value: string; onPick: (d: string) => void }) {
  const t = today();
  const days = Array.from({ length: 21 }, (_, i) => addDays(t, i - 1));
  if (value && !days.includes(value)) days.unshift(value);
  return <Chips wrap={false} opts={days.map((d) => [d, dlab(d)] as [string, string])} value={value} onPick={onPick} />;
}

/** Times every 30 minutes, plus "no time". */
export function TimePicker({ value, onPick, allowNone }: { value: string; onPick: (v: string) => void; allowNone?: boolean }) {
  const opts: [string, string][] = allowNone ? [['', 'بدون وقت']] : [];
  for (let m = 6 * 60; m < 24 * 60; m += 30) opts.push([`${String(Math.floor(m / 60)).padStart(2, '0')}:${m % 60 ? '30' : '00'}`, t12(m)]);
  if (value && !opts.some((o) => o[0] === value)) opts.splice(allowNone ? 1 : 0, 0, [value, t12(toM(value))]);
  return <Chips wrap={false} opts={opts} value={value} onPick={onPick} />;
}

export const DURS: [number, string][] = [15, 30, 45, 60, 90, 120].map((m) => [m, mins(m)]);
export const projectOpts = (): [string, string, string][] => [['', 'بدون مشروع', '#929A94'], ...job().P.map((p) => [p.id, p.n, p.c] as [string, string, string])];

/** Small uppercase-ish label above a field. */
export const Lbl = ({ children }: { children: string }) => (
  <T size={12} w="semibold" color={JOB.sub} style={{ marginTop: 4 }}>
    {children}
  </T>
);
