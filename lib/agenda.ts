/**
 * JOB agenda: one list of a day's blocks built from the data the app already has
 * (tasks, work tasks, study schedule, study slots, prayer times). Nothing here is
 * stored; every number on Home / Calendar comes from these rows.
 */
import { router } from 'expo-router';
import { useMemo } from 'react';
import { toggleTask, toggleWorkTask } from './actions';
import { parseYmd, today } from './dates';
import { update, useOwn, useRows, type Row } from './db';
import { PRAYERS, prayerName, prayerTimes, useCoords } from './prayer';
import { dayScore } from './score';

export type Kind = 'task' | 'work' | 'study' | 'slot' | 'prayer';
export type Block = {
  key: string;
  title: string;
  kind: Kind;
  start: number | null; // minutes from midnight
  dur: number;
  done: boolean;
  sub?: string;
  late?: boolean;
  toggle?: () => void;
  open?: () => void;
  row?: Row;
};

const toMin = (t?: string | null) => (t ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)) : null);
export const nowMin = (d = new Date()) => d.getHours() * 60 + d.getMinutes();
export const hhmmOf = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

export function useAgenda(d: string) {
  const tasks = useRows('tasks');
  const work = useRows('work_tasks');
  const items = useRows('study_schedule_items');
  const slots = useRows('study_slots');
  const plogs = useRows('prayer_logs');
  const profile = useOwn('profiles');
  const coords = useCoords();
  return useMemo(() => {
    const t = today();
    const out: Block[] = [];
    for (const x of tasks) {
      if (x.parent_id) continue;
      const doneDay = x.done_at ? String(x.done_at).slice(0, 10) : null;
      const isDay = x.due_date === d || (d === t && !x.done_at && x.due_date && x.due_date < t) || (d === t && doneDay === t && !x.due_date);
      if (!isDay) continue;
      out.push({
        key: x.id,
        title: x.title,
        kind: 'task',
        start: toMin(x.due_time),
        dur: 30,
        done: !!x.done_at,
        late: !x.done_at && !!x.due_date && x.due_date < t,
        toggle: () => toggleTask(x),
        open: () => router.push({ pathname: '/task/[id]', params: { id: x.id } }),
        row: x,
      });
    }
    for (const x of work) {
      if (!(x.due_date === d || (d === t && !x.done && x.due_date && x.due_date < t))) continue;
      out.push({ key: x.id, title: x.title, kind: 'work', start: null, dur: 45, done: !!x.done, late: !x.done && x.due_date < t, sub: 'شغل', toggle: () => toggleWorkTask(x), open: () => router.push('/work'), row: x });
    }
    for (const x of items) {
      if (x.day !== d) continue;
      out.push({ key: x.id, title: x.title, kind: 'study', start: null, dur: x.minutes ?? 30, done: x.status === 'completed', sub: 'مذاكرة', toggle: () => update('study_schedule_items', x.id, { status: x.status === 'completed' ? 'pending' : 'completed' }), open: () => router.push('/study-schedule'), row: x });
    }
    const dow = parseYmd(d).getDay();
    for (const x of slots) {
      if (x.weekday !== dow) continue;
      const a = toMin(x.start_time)!;
      const b = toMin(x.end_time)!;
      out.push({ key: x.id + d, title: 'جلسة مذاكرة', kind: 'slot', start: a, dur: Math.max(15, b - a), done: false, sub: 'وقت المذاكرة', open: () => router.push('/study') });
    }
    const pt = prayerTimes(coords, d, profile?.prayer_method);
    for (const p of PRAYERS) {
      const at = pt[p];
      const log = plogs.find((l) => l.date === d && l.prayer === p);
      out.push({ key: 'p' + p + d, title: `صلاة ${prayerName[p]}`, kind: 'prayer', start: at.getHours() * 60 + at.getMinutes(), dur: 20, done: !!log && log.status !== 'missed', sub: 'صلاة', open: () => router.push('/worship') });
    }
    const timed = out.filter((b) => b.start !== null).sort((a, b) => a.start! - b.start!);
    const untimed = out.filter((b) => b.start === null);
    return { all: out, timed, untimed };
  }, [tasks, work, items, slots, plogs, profile?.prayer_method, coords, d]);
}

/** Work Score 0–100 from the app's day score (0–10). */
export function useWorkScore(d: string) {
  const profile = useOwn('profiles');
  useRows('tasks');
  useRows('work_tasks');
  useRows('habit_logs');
  useRows('prayer_logs');
  const s = dayScore(d, profile?.score_weights);
  return s === null ? 0 : Math.round(s * 10);
}

/** Free-slot suggestions for today's open tasks that have no time yet. */
export function suggest(blocks: Block[], from: number) {
  const busy = blocks.filter((b) => b.start !== null).map((b) => [b.start!, b.start! + b.dur] as [number, number]);
  const open = blocks.filter((b) => b.kind === 'task' && b.start === null && !b.done);
  const out: { b: Block; a: number; z: number }[] = [];
  let cur = Math.max(9 * 60, Math.ceil(from / 30) * 30);
  for (const b of open) {
    while (cur + b.dur <= 22 * 60) {
      const clash = busy.find(([a, z]) => cur < z && cur + b.dur > a);
      if (!clash) break;
      cur = Math.ceil(clash[1] / 15) * 15;
    }
    if (cur + b.dur > 22 * 60) break;
    out.push({ b, a: cur, z: cur + b.dur });
    busy.push([cur, cur + b.dur]);
    cur += b.dur + 15;
  }
  return out;
}

export function acceptSuggestion(s: { b: Block; a: number }, d: string) {
  if (s.b.row) update('tasks', s.b.row.id, { due_date: d, due_time: hhmmOf(s.a) });
}

/** Recent activity across the app (completed tasks, habit check-ins, work log). */
export function useActivity(limit = 20) {
  const tasks = useRows('tasks');
  const work = useRows('work_tasks');
  const logs = useRows('habit_logs');
  const habits = useRows('habits');
  const wa = useRows('work_activity');
  return useMemo(() => {
    const out: { ts: string; text: string; bold: string; icon: 'checkmark' | 'flame' | 'briefcase' | 'repeat' }[] = [];
    for (const t of tasks) if (t.done_at) out.push({ ts: t.done_at, text: 'خلّصت', bold: t.title, icon: 'checkmark' });
    for (const t of work) if (t.done && t.done_at) out.push({ ts: t.done_at, text: 'خلّصت في الشغل', bold: t.title, icon: 'briefcase' });
    for (const l of logs) {
      const h = habits.find((x) => x.id === l.habit_id);
      if (h) out.push({ ts: l.created_at, text: 'سجّلت عادة', bold: h.name, icon: 'flame' });
    }
    for (const a of wa) out.push({ ts: a.created_at, text: '', bold: a.text, icon: 'repeat' });
    return out.sort((a, b) => String(b.ts).localeCompare(String(a.ts))).slice(0, limit);
  }, [tasks, work, logs, habits, wa, limit]);
}

export function relTime(ts: string) {
  const s = (Date.now() - new Date(ts).getTime()) / 1000;
  if (s < 60) return 'الآن';
  if (s < 3600) return `قبل ${Math.floor(s / 60)} د`;
  if (s < 86400) return `قبل ${Math.floor(s / 3600)} س`;
  return `قبل ${Math.floor(s / 86400)} يوم`;
}
