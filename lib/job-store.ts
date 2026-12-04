/**
 * JOB data: the exact model of the JOB design (projects, tasks & time blocks,
 * habits, notes, activity, focus sessions). Saved per signed-in account on the
 * device. Every number on screen is derived from this data.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { addDays, today } from './dates';
import { getUserId } from './db';

export type Kind = 'task' | 'session' | 'meeting' | 'event' | 'meal' | 'train';
export type Pri = 'High' | 'Med' | 'Low';
export type Status = 'todo' | 'doing' | 'done';
export type Project = { id: string; n: string; i: string; c1: string; c2: string; ink: string; c: string; d: string; s: string; dl: string; ms: { t: string; d: number }[]; res: [string, string][] };
export type Task = { id: string; t: string; p: string; k: Kind; pr: Pri; st: Status; date: string; tm: string; dur: number; d: number; subs: { t: string; d: number }[]; note: string };
export type Habit = { id: string; n: string; i: string; c: string; log: Record<string, number> };
export type Note = { id: string; t: string; b: string; c: string; g: string; p: string; pin?: number; ts: number };
export type Act = { ic: 'chk' | 'plus' | 'rep' | 'flag' | 'timer'; a: string; b: string; z?: string; p?: string; ts: number };
export type Focus = { date: string; min: number; t: string; p: string; ts: number };
export type Cfg = { name: string; hap: number; rm: number; wk: number };
export type DB = { P: Project[]; T: Task[]; H: Habit[]; N: Note[]; A: Act[]; F: Focus[]; cfg: Cfg; v: 1 };

export const E = ['#34D399', '#FB923C', '#3B82F6', '#FB7185', '#A78BFA', '#22D3EE', '#F59E0B'];
/** project colour sets: [light, deep, ink on card, accent] */
export const PC: [string, string, string, string][] = [
  ['#2de6a4', '#0e9a6b', '#04271a', '#34D399'],
  ['#a98bff', '#6232e0', '#ffffff', '#A78BFA'],
  ['#38b6ff', '#1763e6', '#ffffff', '#3B82F6'],
  ['#ffdd3a', '#f5a300', '#2b1d00', '#F59E0B'],
  ['#3ef0e2', '#0a93b4', '#032a30', '#22D3EE'],
  ['#ff8aa0', '#e0335a', '#ffffff', '#FB7185'],
];
export const HABIT_ICONS = ['bulb-outline', 'book-outline', 'water-outline', 'barbell-outline', 'create-outline', 'star-outline', 'flash-outline'];
export const KIND_LABEL: Record<Kind, string> = { task: 'مهمة', session: 'جلسة عمل', meeting: 'اجتماع', event: 'حدث', meal: 'استراحة', train: 'تمرين' };
export const PRI_LABEL: Record<Pri, string> = { High: 'عالية', Med: 'متوسطة', Low: 'منخفضة' };
export const PRI_COLOR: Record<Pri, string> = { High: '#FB7185', Med: '#F59E0B', Low: '#34D399' };
export const NOTE_TAGS = ['ملاحظة', 'فكرة', 'عمل', 'محتوى', 'ويب', 'روتين'];

const empty = (): DB => ({ P: [], T: [], H: [], N: [], A: [], F: [], cfg: { name: '', hap: 1, rm: 0, wk: 1 }, v: 1 });

let db: DB = empty();
let owner: string | null = null;
let ready = false;
const subs = new Set<() => void>();
const emit = () => {
  db = { ...db };
  subs.forEach((f) => f());
};
const key = (u: string) => `job.v1.${u}`;
let saveT: ReturnType<typeof setTimeout> | undefined;
function save() {
  emit();
  const u = owner;
  if (!u) return;
  clearTimeout(saveT);
  const snap = db;
  saveT = setTimeout(() => AsyncStorage.setItem(key(u), JSON.stringify(snap)).catch(() => {}), 150);
}

/** Load the signed-in account's JOB data (call once the session is known). */
export async function loadJob() {
  const u = getUserId();
  if (owner === u && ready) return;
  owner = u;
  ready = false;
  let d: DB | null = null;
  if (u) {
    try {
      const raw = await AsyncStorage.getItem(key(u));
      d = raw ? JSON.parse(raw) : null;
    } catch {}
  }
  db = d && d.v === 1 ? { ...empty(), ...d, cfg: { ...empty().cfg, ...d.cfg } } : empty();
  ready = true;
  housekeeping();
  save();
}

export function useJob(): DB {
  return useSyncExternalStore(
    (cb) => (subs.add(cb), () => subs.delete(cb)),
    () => db,
    () => db,
  );
}
export const job = () => db;
export const jobReady = () => ready;

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

// ───────── time helpers ─────────
export const toM = (tm?: string) => (tm ? Number(tm.slice(0, 2)) * 60 + Number(tm.slice(3, 5)) : NaN);
export const pad = (n: number) => String(n).padStart(2, '0');
export const hhmm = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
export const nowM = () => {
  const n = new Date();
  return n.getHours() * 60 + n.getMinutes();
};

// ───────── derived numbers ─────────
const NO_PROJECT: Project = { id: '', n: 'بدون مشروع', i: 'sparkles-outline', c1: '#555', c2: '#333', ink: '#fff', c: '#929A94', d: '', s: '', dl: '', ms: [], res: [] };
export const pc = (id?: string) => db.P.find((p) => p.id === id) ?? NO_PROJECT;
export const dayItems = (d: string) => db.T.filter((t) => t.date === d);
export const timed = (d: string) => dayItems(d).filter((t) => t.tm).sort((a, b) => toM(a.tm) - toM(b.tm));
export const tasksOf = (d: string) => dayItems(d).filter((t) => t.k === 'task');
export const hv = (h: Habit, d: string) => h.log[d] || 0;
export function streak(h: Habit) {
  let s = 0;
  let d = today();
  if (!hv(h, d)) d = addDays(d, -1);
  while (hv(h, d)) {
    s++;
    d = addDays(d, -1);
  }
  return s;
}
export function best(h: Habit) {
  let b = 0;
  let c = 0;
  for (let i = 89; i >= 0; i--) {
    if (hv(h, addDays(today(), -i))) b = Math.max(b, ++c);
    else c = 0;
  }
  return b;
}
export function month(h: Habit) {
  let n = 0;
  for (let i = 0; i < 30; i++) if (hv(h, addDays(today(), -i))) n++;
  return Math.round((n / 30) * 100);
}
export function projStats(p: Project) {
  const ts = db.T.filter((t) => t.p === p.id && t.k === 'task');
  const dn = ts.filter((t) => t.d).length;
  return { n: ts.length, pct: ts.length ? Math.round((dn / ts.length) * 100) : 0 };
}
export const focusMin = (d: string) => db.F.filter((f) => f.date === d).reduce((a, f) => a + f.min, 0);
/** Work Score = 55% tasks done + 30% habits checked + 15% focus time (2h = full). */
export function score(d = today()) {
  const ts = tasksOf(d);
  const c = ts.length ? ts.filter((t) => t.d).length / ts.length : 0;
  const h = db.H.length ? db.H.filter((x) => hv(x, d)).length / db.H.length : 0;
  const f = Math.min(1, focusMin(d) / 120);
  return Math.round(100 * (0.55 * c + 0.3 * h + 0.15 * f));
}
/** Open tasks with no time, fitted into today's free slots (9:00–22:00). */
export function suggest() {
  const t = today();
  const busy = timed(t).map((x) => [toM(x.tm), toM(x.tm) + x.dur]);
  const out: { t: Task; a: number; b: number }[] = [];
  let cur = Math.max(9 * 60, Math.ceil(nowM() / 30) * 30);
  for (const x of tasksOf(t).filter((y) => !y.tm && !y.d)) {
    while (cur + x.dur <= 22 * 60) {
      const clash = busy.find(([a, b]) => cur < b && cur + x.dur > a);
      if (!clash) break;
      cur = Math.ceil(clash[1] / 15) * 15;
    }
    if (cur + x.dur > 22 * 60) break;
    out.push({ t: x, a: cur, b: cur + x.dur });
    busy.push([cur, cur + x.dur]);
    cur += x.dur + 15;
  }
  return out;
}

// ───────── actions ─────────
export function act(ic: Act['ic'], a: string, b: string, z = '', p = '') {
  db.A = [{ ic, a, b, z, p, ts: Date.now() }, ...db.A].slice(0, 60);
}
/** Unfinished tasks from past days move to today, and Activity says so. */
function housekeeping() {
  const t = today();
  let moved = false;
  for (const x of db.T)
    if (x.k === 'task' && !x.d && x.date && x.date < t) {
      act('rep', '', x.t, ` نُقلت من ${x.date === addDays(t, -1) ? 'أمس' : x.date}`, x.p);
      x.date = t;
      moved = true;
    }
  if (moved) db.T = [...db.T];
}

export function setCfg(patch: Partial<Cfg>) {
  db.cfg = { ...db.cfg, ...patch };
  save();
}

export function addTask(v: Omit<Task, 'id' | 'subs' | 'note' | 'd' | 'st'>) {
  const tm = v.k !== 'task' && !v.tm ? `${pad(Math.min(22, new Date().getHours() + 1))}:00` : v.tm;
  const t: Task = { id: uid(), subs: [], note: '', d: 0, st: 'todo', ...v, tm };
  db.T = [...db.T, t];
  act('plus', 'أضفت ', t.t, '', t.p);
  save();
  return t;
}
export function updTask(id: string, patch: Partial<Task>) {
  db.T = db.T.map((t) => {
    if (t.id !== id) return t;
    const n = { ...t, ...patch };
    if (patch.st) {
      n.d = patch.st === 'done' ? 1 : 0;
      if (n.d && !t.d) act('chk', 'أنجزت ', t.t, '', t.p);
    }
    if (patch.date === '') n.date = today();
    return n;
  });
  save();
}
/** Toggle done. Returns true when this finished every task of today. */
export function toggleTask(id: string) {
  let allDone = false;
  db.T = db.T.map((t) => {
    if (t.id !== id) return t;
    const d = t.d ? 0 : 1;
    if (d) act('chk', 'أنجزت ', t.t, '', t.p);
    return { ...t, d, st: d ? 'done' : 'todo', subs: d ? t.subs.map((s) => ({ ...s, d: 1 })) : t.subs };
  });
  const t = db.T.find((x) => x.id === id);
  const all = tasksOf(today());
  if (t?.d && t.date === today() && all.length && all.every((x) => x.d)) allDone = true;
  save();
  return allDone;
}
export function delTask(id: string) {
  db.T = db.T.filter((t) => t.id !== id);
  save();
}
export function toggleSub(id: string, i: number) {
  db.T = db.T.map((t) => (t.id === id ? { ...t, subs: t.subs.map((s, j) => (j === i ? { ...s, d: s.d ? 0 : 1 } : s)) } : t));
  save();
}
export function addSub(id: string, text: string) {
  db.T = db.T.map((t) => (t.id === id ? { ...t, subs: [...t.subs, { t: text.trim(), d: 0 }] } : t));
  save();
}
export function acceptSug(id: string, a: number) {
  const t = db.T.find((x) => x.id === id);
  if (!t) return;
  act('plus', '', t.t, ` جُدولت الساعة ${hhmm(a)}`, t.p);
  updTask(id, { tm: hhmm(a) });
}
export function shift(id: string, m: number) {
  const t = db.T.find((x) => x.id === id);
  if (!t) return;
  const v = Math.min(23 * 60, toM(t.tm) + m);
  act('rep', '', t.t, ` انتقلت إلى ${hhmm(v)}`, t.p);
  updTask(id, { tm: hhmm(v) });
}

export function addProject(n: string, d: string, ci: number, dl: string) {
  const c = PC[ci] ?? PC[0];
  const p: Project = { id: uid(), n, i: 'sparkles-outline', c1: c[0], c2: c[1], ink: c[2], c: c[3], d, s: 'نشط', dl, ms: [], res: [] };
  db.P = [...db.P, p];
  act('plus', 'مشروع جديد ', n, '', p.id);
  save();
  return p;
}
export function updProject(id: string, patch: Partial<Project>) {
  db.P = db.P.map((p) => (p.id === id ? { ...p, ...patch } : p));
  save();
}
export function delProject(id: string) {
  db.P = db.P.filter((p) => p.id !== id);
  db.T = db.T.map((t) => (t.p === id ? { ...t, p: '' } : t));
  db.N = db.N.map((n) => (n.p === id ? { ...n, p: '' } : n));
  save();
}
export function toggleMs(pid: string, i: number) {
  const p = pc(pid);
  const ms = p.ms.map((m, j) => (j === i ? { ...m, d: m.d ? 0 : 1 } : m));
  if (ms[i].d) act('flag', 'وصلت لمرحلة ', ms[i].t, '', pid);
  updProject(pid, { ms });
}

export function addHabit(n: string, ci: number) {
  db.H = [...db.H, { id: uid(), n, i: HABIT_ICONS[ci % HABIT_ICONS.length], c: E[ci % E.length], log: {} }];
  act('plus', 'عادة جديدة ', n);
  save();
}
/** Check a habit in or out for a day. */
export function logHabit(id: string, d = today()) {
  db.H = db.H.map((h) => {
    if (h.id !== id) return h;
    const log = { ...h.log };
    if (log[d]) delete log[d];
    else log[d] = 4;
    return { ...h, log };
  });
  const h = db.H.find((x) => x.id === id);
  if (h && d === today() && hv(h, d)) act('chk', '', h.n, ` سجّلت · سلسلة ${streak(h)} يوم`);
  save();
}
export function delHabit(id: string) {
  db.H = db.H.filter((h) => h.id !== id);
  save();
}

export function addNote(pid = '', g = 'ملاحظة') {
  const idea = g === 'فكرة';
  const n: Note = { id: uid(), t: idea ? 'فكرة جديدة' : '', b: '', c: idea ? '#A3E635' : pid ? pc(pid).c : '#34D399', g, p: pid, ts: Date.now() };
  db.N = [n, ...db.N];
  act('plus', idea ? 'أضفت فكرة ' : 'أضفت ملاحظة ', n.t || 'بدون عنوان', '', pid);
  save();
  return n;
}
export function updNote(id: string, patch: Partial<Note>) {
  db.N = db.N.map((n) => (n.id === id ? { ...n, ...patch, ts: Date.now() } : n));
  save();
}
export function delNote(id: string) {
  db.N = db.N.filter((n) => n.id !== id);
  save();
}

export function addFocus(min: number, tid: string) {
  const t = db.T.find((x) => x.id === tid);
  db.F = [...db.F, { date: today(), min, t: t?.t || 'عمل عميق', p: t?.p || '', ts: Date.now() }];
  act('timer', 'جلسة تركيز · ', t?.t || 'عمل عميق', ` · ${min} د`, t?.p);
  save();
}

/** Wipe this account's JOB data on this device. */
export function resetJob() {
  const cfg = db.cfg;
  db = { ...empty(), cfg };
  save();
}

// ───────── focus timer state (survives restarts) ─────────
export type FocusState = { tid: string; total: number; left: number; run: number; at: number };
const FK = 'job.focus';
export async function readFocus(): Promise<FocusState | null> {
  try {
    const s: FocusState | null = JSON.parse((await AsyncStorage.getItem(FK)) || 'null');
    if (s && s.run) {
      s.left = Math.max(0, s.left - (Date.now() - s.at) / 1000);
      s.at = Date.now();
    }
    return s;
  } catch {
    return null;
  }
}
export const writeFocus = (s: FocusState | null) => (s ? AsyncStorage.setItem(FK, JSON.stringify(s)) : AsyncStorage.removeItem(FK)).catch(() => {});
