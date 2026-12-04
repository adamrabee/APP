/**
 * Every JOB bottom sheet in one place: task details, new task, Create (+),
 * new project, new habit, the ≡ menu, and the green "done" burst.
 */
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Image, Modal, Pressable, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import { Sheet, T, tap, confirm } from '@/components/ui';
import { today } from '@/lib/dates';
import {
  addHabit,
  addNote,
  addProject,
  addSub,
  addTask,
  delTask,
  E,
  KIND_LABEL,
  PC,
  pc,
  PRI_COLOR,
  toggleSub,
  toggleTask,
  updTask,
  useJob,
  type Kind,
  type Pri,
  type Status,
} from '@/lib/job-store';
import { font, JOB } from '@/lib/theme';
import { Chips, DayPicker, DURS, Lbl, projectOpts, TimePicker } from './task-row';

type S = { k: 'task'; id: string } | { k: 'new'; p: string; date: string } | { k: 'quick' } | { k: 'project' } | { k: 'habit' } | { k: 'menu' } | null;
type Api = { task: (id: string) => void; newTask: (p?: string, date?: string) => void; quick: () => void; newProject: () => void; newHabit: () => void; menu: () => void; burst: (big: string, small: string) => void; close: () => void };
const Ctx = createContext<Api>(null as unknown as Api);
export const useSheets = () => useContext(Ctx);

export const input = { backgroundColor: JOB.card, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, color: JOB.text, fontFamily: font.regular, fontSize: 15, textAlign: 'right' as const, borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' };

export function SheetsProvider({ children }: { children: ReactNode }) {
  const [s, set] = useState<S>(null);
  const [burst, setBurst] = useState<{ big: string; small: string } | null>(null);
  const api = useMemo<Api>(
    () => ({
      task: (id) => (tap(), set({ k: 'task', id })),
      newTask: (p = '', date = today()) => set({ k: 'new', p, date }),
      quick: () => (tap(), set({ k: 'quick' })),
      newProject: () => set({ k: 'project' }),
      newHabit: () => set({ k: 'habit' }),
      menu: () => (tap(), set({ k: 'menu' })),
      burst: (big, small) => {
        tap();
        setBurst({ big, small });
        setTimeout(() => setBurst(null), 1300);
      },
      close: () => set(null),
    }),
    [],
  );
  const close = () => set(null);
  return (
    <Ctx.Provider value={api}>
      {children}
      <Sheet visible={s?.k === 'task'} onClose={close}>
        {s?.k === 'task' && <TaskSheet id={s.id} close={close} api={api} />}
      </Sheet>
      <Sheet visible={s?.k === 'new'} onClose={close} title="جديد">
        {s?.k === 'new' && <NewTask p={s.p} date={s.date} close={close} />}
      </Sheet>
      <Sheet visible={s?.k === 'quick'} onClose={close} title="إنشاء">
        <Quick api={api} />
      </Sheet>
      <Sheet visible={s?.k === 'project'} onClose={close} title="مشروع جديد">
        <NewProject close={close} />
      </Sheet>
      <Sheet visible={s?.k === 'habit'} onClose={close} title="عادة جديدة">
        <NewHabit close={close} />
      </Sheet>
      <Sheet visible={s?.k === 'menu'} onClose={close}>
        <Menu close={close} />
      </Sheet>
      <Modal visible={!!burst} transparent animationType="none">
        {burst && (
          <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(8,10,9,0.55)' }}>
            <Animated.View entering={ZoomIn.springify().damping(12)} style={{ width: 230, height: 230, borderRadius: 115, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(52,211,153,0.92)' }}>
              <Ionicons name="checkmark" size={44} color="#06120c" />
              <T size={30} w="bold" color="#06120c">
                {burst.big}
              </T>
              <T size={13} w="medium" color="#06120c" center>
                {burst.small}
              </T>
            </Animated.View>
          </Animated.View>
        )}
      </Modal>
    </Ctx.Provider>
  );
}

function TaskSheet({ id, close, api }: { id: string; close: () => void; api: Api }) {
  const db = useJob();
  const t = db.T.find((x) => x.id === id);
  const [title, setTitle] = useState(t?.t ?? '');
  const [note, setNote] = useState(t?.note ?? '');
  const [sub, setSub] = useState('');
  useEffect(() => {
    if (!t) close();
  }, [t, close]);
  if (!t) return null;
  const p = pc(t.p);
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: p.c + '33' }}>
          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: p.c }} />
          <T size={12} w="semibold">
            {p.n}
          </T>
        </View>
        {t.k !== 'task' && (
          <T size={12} color={JOB.sub}>
            {KIND_LABEL[t.k]}
          </T>
        )}
      </View>
      <TextInput value={title} onChangeText={setTitle} onEndEditing={() => title.trim() && updTask(id, { t: title.trim() })} style={{ color: JOB.text, fontFamily: font.bold, fontSize: 22, textAlign: 'right', paddingVertical: 4 }} />
      {t.k === 'task' && (
        <>
          <Lbl>الحالة</Lbl>
          <Chips<Status> opts={[['todo', 'للتنفيذ'], ['doing', 'قيد التنفيذ'], ['done', 'تم']]} value={t.st} onPick={(st) => updTask(id, { st })} />
          <Lbl>الأولوية</Lbl>
          <Chips<Pri> opts={[['High', 'عالية', PRI_COLOR.High], ['Med', 'متوسطة', PRI_COLOR.Med], ['Low', 'منخفضة', PRI_COLOR.Low]]} value={t.pr} onPick={(pr) => updTask(id, { pr })} />
        </>
      )}
      <Lbl>المشروع</Lbl>
      <Chips opts={projectOpts()} value={t.p} onPick={(pid) => updTask(id, { p: pid })} />
      <Lbl>التاريخ</Lbl>
      <DayPicker value={t.date} onPick={(date) => updTask(id, { date })} />
      <Lbl>الوقت</Lbl>
      <TimePicker value={t.tm} onPick={(tm) => updTask(id, { tm })} allowNone={t.k === 'task'} />
      <Lbl>المدة</Lbl>
      <Chips opts={DURS} value={t.dur} onPick={(dur) => updTask(id, { dur })} />
      <Lbl>{`المهام الفرعية · ${t.subs.filter((x) => x.d).length}/${t.subs.length}`}</Lbl>
      <View style={{ backgroundColor: JOB.card, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 4 }}>
        {t.subs.map((x, i) => (
          <Pressable key={i} onPress={() => (tap(), toggleSub(id, i))} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' }}>
            <View style={{ width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, borderColor: x.d ? p.c : 'rgba(255,255,255,0.3)', backgroundColor: x.d ? p.c : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{!!x.d && <Ionicons name="checkmark" size={13} color="#06120c" />}</View>
            <T strike={!!x.d} color={x.d ? JOB.sub : JOB.text} style={{ flex: 1 }}>
              {x.t}
            </T>
          </Pressable>
        ))}
        <TextInput
          value={sub}
          onChangeText={setSub}
          onSubmitEditing={() => {
            if (sub.trim()) addSub(id, sub);
            setSub('');
          }}
          blurOnSubmit={false}
          placeholder="أضف مهمة فرعية واضغط إدخال"
          placeholderTextColor={JOB.faint}
          style={{ color: JOB.text, fontFamily: font.regular, fontSize: 14, textAlign: 'right', paddingVertical: 10 }}
        />
      </View>
      <Lbl>ملاحظات</Lbl>
      <TextInput value={note} onChangeText={(v) => (setNote(v), updTask(id, { note: v }))} multiline placeholder="أضف تفاصيل" placeholderTextColor={JOB.faint} style={[input, { minHeight: 90, textAlignVertical: 'top' }]} />
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
        <Btn
          icon="checkmark"
          text={t.d ? 'إلغاء الإنجاز' : 'إنجاز'}
          onPress={() => {
            if (toggleTask(id)) api.burst('أحسنت', 'أنجزت كل مهام اليوم');
          }}
        />
        <Btn
          ghost
          icon="timer-outline"
          text="تركيز"
          onPress={() => {
            close();
            router.push({ pathname: '/focus', params: { tid: id } });
          }}
        />
      </View>
      <Btn danger icon="trash-outline" text="حذف" onPress={() => confirm('حذف هذا العنصر؟', () => (delTask(id), close()))} />
    </View>
  );
}

export function Btn({ text, icon, onPress, ghost, danger }: { text: string; icon?: keyof typeof Ionicons.glyphMap; onPress: () => void; ghost?: boolean; danger?: boolean }) {
  return (
    <Pressable
      onPress={() => (tap(), onPress())}
      style={({ pressed }) => ({ flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: 16, backgroundColor: danger ? 'rgba(251,113,133,0.12)' : ghost ? 'rgba(255,255,255,0.07)' : JOB.text, transform: [{ scale: pressed ? 0.97 : 1 }] })}
    >
      {icon && <Ionicons name={icon} size={17} color={danger ? JOB.rose : ghost ? JOB.text : '#000'} />}
      <T w="bold" color={danger ? JOB.rose : ghost ? JOB.text : '#000'}>
        {text}
      </T>
    </Pressable>
  );
}

function NewTask({ p, date, close }: { p: string; date: string; close: () => void }) {
  const [v, setV] = useState({ t: '', p: p || '', pr: 'Med' as Pri, k: 'task' as Kind, date, tm: '', dur: 30 });
  const save = () => {
    if (!v.t.trim()) return;
    addTask({ ...v, t: v.t.trim() });
    close();
  };
  return (
    <View style={{ gap: 10 }}>
      <TextInput value={v.t} onChangeText={(t) => setV({ ...v, t })} onSubmitEditing={save} placeholder="ماذا تحتاج أن تنجز؟" placeholderTextColor={JOB.faint} style={input} autoFocus />
      <Lbl>النوع</Lbl>
      <Chips<Kind> opts={(Object.keys(KIND_LABEL) as Kind[]).map((k) => [k, KIND_LABEL[k]])} value={v.k} onPick={(k) => setV({ ...v, k })} />
      <Lbl>المشروع</Lbl>
      <Chips opts={projectOpts()} value={v.p} onPick={(pid) => setV({ ...v, p: pid })} />
      {v.k === 'task' && (
        <>
          <Lbl>الأولوية</Lbl>
          <Chips<Pri> opts={[['High', 'عالية', PRI_COLOR.High], ['Med', 'متوسطة', PRI_COLOR.Med], ['Low', 'منخفضة', PRI_COLOR.Low]]} value={v.pr} onPick={(pr) => setV({ ...v, pr })} />
        </>
      )}
      <Lbl>التاريخ</Lbl>
      <DayPicker value={v.date} onPick={(d) => setV({ ...v, date: d })} />
      <Lbl>{v.k === 'task' ? 'الوقت (اختياري)' : 'الوقت'}</Lbl>
      <TimePicker value={v.tm} onPick={(tm) => setV({ ...v, tm })} allowNone={v.k === 'task'} />
      <Lbl>المدة</Lbl>
      <Chips opts={DURS} value={v.dur} onPick={(dur) => setV({ ...v, dur })} />
      <Btn icon="add" text="إضافة" onPress={save} />
    </View>
  );
}

function Quick({ api }: { api: Api }) {
  const items: [keyof typeof Ionicons.glyphMap, string, string, () => void][] = [
    ['checkbox-outline', 'مهمة جديدة', E[0], () => api.newTask()],
    ['folder-outline', 'مشروع جديد', E[2], () => api.newProject()],
    ['document-text-outline', 'ملاحظة جديدة', E[4], () => (api.close(), router.push({ pathname: '/note/[id]', params: { id: addNote().id } }))],
    ['grid-outline', 'عادة جديدة', E[3], () => api.newHabit()],
    ['bulb-outline', 'فكرة جديدة', E[1], () => (api.close(), router.push({ pathname: '/note/[id]', params: { id: addNote('', 'فكرة').id } }))],
    ['timer-outline', 'جلسة تركيز', E[5], () => (api.close(), router.push('/focus'))],
  ];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {items.map(([ic, l, c, fn], i) => (
        <Animated.View key={l} entering={ZoomIn.delay(i * 55).springify().damping(14)} style={{ width: '31%' }}>
          <Pressable onPress={() => (tap(), fn())} style={({ pressed }) => ({ aspectRatio: 1, borderRadius: 22, padding: 12, justifyContent: 'space-between', backgroundColor: c + '1F', borderWidth: 1, borderColor: c + '40', transform: [{ scale: pressed ? 0.95 : 1 }] })}>
            <View style={{ width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c }}>
              <Ionicons name={ic} size={20} color="#06120c" />
            </View>
            <T size={13} w="semibold">
              {l}
            </T>
          </Pressable>
        </Animated.View>
      ))}
    </View>
  );
}

function NewProject({ close }: { close: () => void }) {
  const [n, setN] = useState('');
  const [d, setD] = useState('');
  const [ci, setCi] = useState(0);
  const [dl, setDl] = useState('');
  const save = () => {
    if (!n.trim()) return;
    const p = addProject(n.trim(), d.trim(), ci, dl);
    close();
    router.push({ pathname: '/project/[id]', params: { id: p.id } });
  };
  return (
    <View style={{ gap: 10 }}>
      <TextInput value={n} onChangeText={setN} placeholder="اسم المشروع" placeholderTextColor={JOB.faint} style={input} autoFocus />
      <TextInput value={d} onChangeText={setD} placeholder="عن ماذا؟" placeholderTextColor={JOB.faint} style={[input, { minHeight: 80, textAlignVertical: 'top' }]} multiline />
      <Lbl>اللون</Lbl>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {PC.map((c, i) => (
          <Pressable key={i} onPress={() => (tap(), setCi(i))} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c[0], borderWidth: 3, borderColor: ci === i ? '#fff' : c[1] }} />
        ))}
      </View>
      <Lbl>الموعد النهائي (اختياري)</Lbl>
      <Chips wrap={false} opts={[['', 'بدون'], ...([7, 14, 30, 60, 90].map((x) => [addDaysISO(x), `بعد ${x} يوم`]) as [string, string][])]} value={dl} onPick={setDl} />
      <Btn icon="add" text="إنشاء المشروع" onPress={save} />
    </View>
  );
}
const addDaysISO = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function NewHabit({ close }: { close: () => void }) {
  const [n, setN] = useState('');
  const [ci, setCi] = useState(0);
  const save = () => {
    if (!n.trim()) return;
    addHabit(n.trim(), ci);
    close();
    router.navigate('/habits');
  };
  return (
    <View style={{ gap: 10 }}>
      <TextInput value={n} onChangeText={setN} onSubmitEditing={save} placeholder="اسم العادة" placeholderTextColor={JOB.faint} style={input} autoFocus />
      <Lbl>اللون</Lbl>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {E.map((c, i) => (
          <Pressable key={c} onPress={() => (tap(), setCi(i))} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: c, borderWidth: ci === i ? 3 : 0, borderColor: '#fff' }} />
        ))}
      </View>
      <Btn icon="add" text="إضافة العادة" onPress={save} />
    </View>
  );
}

const NAV: [string, keyof typeof Ionicons.glyphMap, string][] = [
  ['/', 'home-outline', 'الرئيسية'],
  ['/tasks', 'checkbox-outline', 'المهام'],
  ['/projects', 'folder-outline', 'المشاريع'],
  ['/habits', 'grid-outline', 'العادات'],
  ['/calendar', 'calendar-outline', 'التقويم'],
  ['/notes', 'document-text-outline', 'الملاحظات'],
  ['/activity', 'pulse-outline', 'النشاط'],
  ['/settings', 'settings-outline', 'الإعدادات'],
];
function Menu({ close }: { close: () => void }) {
  return (
    <View style={{ gap: 8 }}>
      <Image source={require('@/assets/design/job-logo.png')} style={{ height: 24, width: 84, marginBottom: 8 }} resizeMode="contain" />
      {NAV.map(([href, ic, l]) => (
        <Pressable
          key={href}
          onPress={() => {
            close();
            router.navigate(href as never);
          }}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, backgroundColor: JOB.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', transform: [{ scale: pressed ? 0.98 : 1 }] })}
        >
          <Ionicons name={ic} size={19} color={JOB.em} />
          <T size={15} w="semibold">
            {l}
          </T>
        </Pressable>
      ))}
    </View>
  );
}
