import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Enter, Glow, Handle, JEmpty, MONTHS, RoundBtn, ScoreRing, StatusPill, WeekStrip, mins, t12, t12range } from '@/components/job';
import { useJobMenu } from '@/components/job-menu';
import { TaskRow } from '@/components/task-row';
import { T, tap } from '@/components/ui';
import { acceptSuggestion, nowMin, suggest, useActivity, useAgenda, useWorkScore, type Block } from '@/lib/agenda';
import { completeReview, subjectOfReview } from '@/lib/actions';
import { addDays, diffDays, hijriLabel, parseYmd, today, weekdayNames } from '@/lib/dates';
import { useNow, useOwn, useQuery, useRows, useSync } from '@/lib/db';
import { habitStreak } from '@/lib/logic';
import { JOB } from '@/lib/theme';

/** JOB Home: two panes — Daily Overview and Daily Schedule — swiped side by side. */
export default function Home() {
  const { width } = useWindowDimensions();
  const [day, setDay] = useState(today());
  const [page, setPage] = useState(0);
  const pager = useRef<ScrollViewInstance>(null);
  const menu = useJobMenu();
  const profile = useOwn('profiles');
  const initials = (profile?.display_name || 'J').trim().slice(0, 2).toUpperCase();
  const go = (i: number) => {
    pager.current?.scrollTo({ x: i * width, animated: true });
    setPage(i);
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: JOB.bg }} edges={['top']}>
      <Glow />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingTop: 6 }}>
        <Image source={require('@/assets/design/job-logo.png')} style={{ width: 76, height: 22 }} resizeMode="contain" />
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {[0, 1].map((i) => (
            <Pressable key={i} hitSlop={8} onPress={() => go(i)} style={{ width: page === i ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: page === i ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.18)' }} />
          ))}
        </View>
        <Pressable onPress={() => router.push('/settings')} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: JOB.elevated, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' }}>
          <T size={13} w="bold">
            {initials}
          </T>
        </Pressable>
      </View>
      <ScrollView
        ref={pager}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setPage(Math.round(Math.abs(e.nativeEvent.contentOffset.x) / width))}
      >
        <View style={{ width }}>
          <Overview day={day} setDay={setDay} openMenu={menu.open} />
        </View>
        <View style={{ width }}>
          <Schedule day={day} setDay={setDay} openMenu={menu.open} />
        </View>
      </ScrollView>
      {menu.node}
    </SafeAreaView>
  );
}

const pad = { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 170, gap: 14 };

function arPlural(n: number, one: string, few: string, many: string) {
  return `${n} ${n === 1 ? one : n >= 3 && n <= 10 ? few : n === 2 ? few : many}`;
}

// ───────── Daily Overview (left reference) ─────────
function Overview({ day, setDay, openMenu }: { day: string; setDay: (d: string) => void; openMenu: () => void }) {
  const now = useNow();
  const isToday = day === today();
  const dt = parseYmd(day);
  const score = useWorkScore(day);
  const { all } = useAgenda(day);
  const profile = useOwn('profiles');
  const habits = useQuery('habits', (h) => !h.archived);
  const logs = useRows('habit_logs');
  const feed = useActivity(3);
  const sync = useSync();
  const goals = useQuery('goals', (g) => g.is_countdown && g.target_date && g.target_date >= today(), (a, b) => a.target_date.localeCompare(b.target_date));
  const spend = useQuery('transactions', (t) => t.date === day && t.type === 'expense', undefined, [day]).reduce((s, t) => s + Number(t.amount_sar ?? 0), 0);

  const tasks = all.filter((b) => b.kind === 'task' || b.kind === 'work');
  const left = tasks.filter((b) => !b.done).length;
  const sessions = all.filter((b) => b.kind === 'study' || b.kind === 'slot').length;
  const prayers = all.filter((b) => b.kind === 'prayer' && (!isToday || b.start! > now.getHours() * 60 + now.getMinutes())).length;
  const doneRatio = tasks.length ? tasks.filter((b) => b.done).length / tasks.length : 0;
  const bestStreak = Math.max(0, ...habits.map((h) => habitStreak(h, logs).current));
  const load = all.filter((b) => b.kind !== 'prayer').length;
  const hr = now.getHours();
  const greet = isToday ? (hr < 12 ? 'صباح الخير' : 'مساء الخير') : `${weekdayNames[dt.getDay()]}، ${dt.getDate()} ${MONTHS[dt.getMonth()]}`;
  const name = profile?.display_name ? `، ${profile.display_name}` : '';
  const when = isToday ? 'اليوم' : `يوم ${weekdayNames[dt.getDay()]}`;
  const B = ({ children }: { children: string }) => (
    <T size={27} w="semibold" color={JOB.text} lh={1.3}>
      {children}
    </T>
  );
  const ico = (n: any) => <Ionicons name={n} size={22} color={JOB.text} />;
  const countdown = goals[0] ? { label: goals[0].title, days: diffDays(goals[0].target_date, today()) } : profile?.university_date ? { label: 'الجامعة', days: diffDays(profile.university_date, today()) } : null;

  return (
    <ScrollView contentContainerStyle={pad} showsVerticalScrollIndicator={false}>
      <Enter i={0} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Pressable onPress={() => router.push('/activity')}>
          <ScoreRing value={score} size={36} stroke={4} />
        </Pressable>
        <T size={30} w="bold" lh={1.2}>
          {dt.getDate()}
        </T>
        <T size={30} w="semibold" color="rgba(244,246,243,0.62)" lh={1.2}>
          {weekdayNames[dt.getDay()]}
        </T>
        <View style={{ flex: 1 }} />
        <RoundBtn icon="reorder-two" onPress={openMenu} label="القائمة" />
      </Enter>

      <Enter i={1}>
        <WeekStrip selected={day} onPick={setDay} />
      </Enter>

      <Enter i={2} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
        <Ionicons name="time-outline" size={16} color={JOB.text} />
        <T size={15} w="semibold">
          {isToday ? t12(now.getHours() * 60 + now.getMinutes()) : `${dt.getDate()} ${MONTHS[dt.getMonth()]}`}
        </T>
        <Ionicons name="moon-outline" size={14} color={JOB.sub} />
        <T size={13} color={JOB.sub}>
          {hijriLabel(day)}
          {sync.pending > 0 ? (sync.online ? ' · يتزامن…' : ' · محفوظ على الجهاز') : ''}
        </T>
      </Enter>

      <Enter i={3}>
        <T size={27} w="semibold" color="#868D88" lh={1.3}>
          {greet}
          {isToday ? name : ''}.{'\n'}لديك {ico('checkbox-outline')} <B>{arPlural(left, 'مهمة', 'مهام', 'مهمة')}</B>، {ico('book-outline')} <B>{arPlural(sessions, 'جلسة', 'جلسات', 'جلسة')}</B> و{ico('moon-outline')} <B>{arPlural(prayers, 'صلاة', 'صلوات', 'صلاة')}</B> {when}.
        </T>
      </Enter>

      <Enter i={4} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <StatusPill icon="moon-outline" text={doneRatio >= 0.6 ? 'على المسار' : doneRatio >= 0.3 ? 'ثابت' : 'بداية'} />
        <StatusPill icon="pulse-outline" text={load > 8 ? 'مزدحم' : load < 3 ? 'خفيف' : 'معتاد'} />
        <StatusPill icon="flash-outline" text={bestStreak >= 7 ? 'ممتاز' : bestStreak >= 3 ? 'جيد' : 'يتكوّن'} />
      </Enter>

      <View style={{ marginTop: 12 }}>
        {feed.length === 0 ? (
          <Enter i={5} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Tiles icon="sparkles" />
            <T size={14} color="#8F9792" style={{ flex: 1 }}>
              <T size={14} w="semibold">لا شيء بعد. </T>
              المهام المنجزة والعادات وجلسات التركيز تظهر هنا.
            </T>
          </Enter>
        ) : (
          feed.map((a, i) => (
            <Enter key={i} i={5 + i} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 18, opacity: i === 2 ? 0.35 : 1 }}>
              <Tiles icon={a.icon} />
              <T size={14} color="#8F9792" style={{ flex: 1 }} lh={1.45}>
                {a.text ? a.text + ' ' : ''}
                <T size={14} w="semibold" color="#EEF1EE">
                  {a.bold}
                </T>
              </T>
            </Enter>
          ))
        )}
        <Pressable onPress={() => router.push('/activity')} style={{ alignSelf: 'center', marginTop: feed.length > 2 ? -44 : 6, paddingVertical: 8, paddingHorizontal: 16, borderRadius: 999, backgroundColor: 'rgba(70,74,72,0.85)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' }}>
          <T size={13} w="semibold" color="#E9ECE9">
            عرض النشاط
          </T>
        </Pressable>
      </View>

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
        {countdown && <MiniStat label={countdown.label} value={`${countdown.days} يوم`} onPress={() => router.push('/goals')} />}
        <MiniStat label="مصروف اليوم" value={`${spend} ر.س`} onPress={() => router.push('/money')} />
      </View>
    </ScrollView>
  );
}

function Tiles({ icon }: { icon: any }) {
  return (
    <View style={{ width: 40, height: 40 }}>
      <View style={{ position: 'absolute', right: 0, bottom: 0, width: 30, height: 30, borderRadius: 9, backgroundColor: '#2F6E50', alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="checkbox-outline" size={16} color="#fff" />
      </View>
      <View style={{ position: 'absolute', left: 0, top: 0, width: 20, height: 20, borderRadius: 7, backgroundColor: JOB.em, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: JOB.bg }}>
        <Ionicons name={icon} size={11} color="#06120c" />
      </View>
    </View>
  );
}

function MiniStat({ label, value, onPress }: { label: string; value: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ flex: 1, padding: 14, borderRadius: 20, backgroundColor: JOB.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', gap: 2 }}>
      <T size={12} color={JOB.sub} lines={1}>
        {label}
      </T>
      <T size={20} w="bold">
        {value}
      </T>
    </Pressable>
  );
}

// ───────── Daily Schedule (right reference) ─────────
function Schedule({ day, setDay, openMenu }: { day: string; setDay: (d: string) => void; openMenu: () => void }) {
  const now = useNow();
  const isToday = day === today();
  const dt = parseYmd(day);
  const score = useWorkScore(day);
  const { all, timed } = useAgenda(day);
  const [hide, setHide] = useState(false);
  const nm = nowMin(now);
  const cur = isToday ? timed.find((b) => b.start! <= nm && b.start! + b.dur > nm && !b.done) : undefined;
  const nextPrayer = isToday ? timed.find((b) => b.kind === 'prayer' && b.start! > nm) : undefined;
  const nextTask = isToday ? timed.find((b) => b.kind !== 'prayer' && b.start! > nm && !b.done) : undefined;
  const sugg = useMemo(() => (isToday ? suggest(all, nm) : []), [all, isToday, nm]);
  const tasks = all.filter((b) => b.kind !== 'prayer');
  const sessions = all.filter((b) => b.kind === 'study' || b.kind === 'slot').length;

  // the rest of today's list: reviews, flashcards and skincare stay on Home
  const reviews = useQuery('reviews', (r) => !r.done_at && r.due_date <= day, undefined, [day]);
  useRows('subject_units');
  useRows('subjects');
  const cardsDue = useQuery('flashcards', (f) => f.due_date <= day, undefined, [day]).length;
  const steps = useRows('skincare_steps');
  const routineLogs = useRows('routine_logs');
  const dow = dt.getDay();
  const extra: Block[] = [];
  for (const r of reviews) {
    const { unit, subject } = subjectOfReview(r);
    extra.push({ key: r.id, title: `مراجعة: ${unit?.title ?? 'جزء'}`, kind: 'study', start: null, dur: 20, done: false, sub: subject?.name, toggle: () => completeReview(r), open: () => subject && router.push({ pathname: '/subject/[id]', params: { id: subject.id } }) });
  }
  if (cardsDue) extra.push({ key: 'cards', title: `${cardsDue} بطاقة للمراجعة`, kind: 'study', start: null, dur: 15, done: false, sub: 'بطاقات', open: () => router.push('/flashcards'), toggle: () => router.push('/flashcards') });
  for (const r of ['AM', 'PM'] as const) {
    const list = steps.filter((s) => s.routine === r && (!s.days_of_week?.length || s.days_of_week.includes(dow)));
    if (!list.length) continue;
    const log = routineLogs.find((l) => l.routine === r && l.date === day);
    extra.push({ key: 'routine' + r, title: r === 'AM' ? 'روتين العناية الصباحي' : 'روتين العناية المسائي', kind: 'task', start: null, dur: 10, done: list.every((s) => log?.completed_steps?.includes(s.id)), sub: `${list.length} خطوات`, open: () => router.push('/skincare'), toggle: () => router.push('/skincare') });
  }
  const list = [...tasks, ...extra].sort((a, b) => Number(a.done) - Number(b.done) || (a.start ?? 9999) - (b.start ?? 9999));

  return (
    <ScrollView contentContainerStyle={pad} showsVerticalScrollIndicator={false}>
      <Enter i={0} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <RoundBtn icon="reorder-two" onPress={openMenu} label="القائمة" />
        <T size={20} w="bold">
          {MONTHS[dt.getMonth()]} <T size={20} w="semibold" color={JOB.sub}>{dt.getFullYear()}</T>
        </T>
        <RoundBtn icon="timer-outline" onPress={() => router.push('/focus')} label="التركيز" />
      </Enter>
      <Enter i={1}>
        <WeekStrip selected={day} onPick={setDay} dotTop />
        <Handle />
      </Enter>

      <Enter i={2} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, paddingHorizontal: 14, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' }}>
        <T size={13} w="medium" color="#CFD5D0">
          نقاط اليوم
        </T>
        <View style={{ flex: 1, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.12)', justifyContent: 'center' }}>
          <View style={{ position: 'absolute', start: 0, top: 0, bottom: 0, width: `${score}%`, borderRadius: 4, backgroundColor: JOB.em }} />
          <View style={{ position: 'absolute', start: `${Math.min(score, 96)}%`, width: 9, height: 9, borderRadius: 5, backgroundColor: JOB.orange }} />
        </View>
        <Ionicons name="flash" size={14} color={JOB.orange} />
        <T size={15} w="bold">
          {score}
        </T>
      </Enter>

      <Enter i={3} style={{ alignItems: 'center', gap: 4, marginTop: 10 }}>
        <T size={14} color={JOB.sub}>
          الجدول
        </T>
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <T size={23} w="semibold">
            <Ionicons name="checkbox-outline" size={21} color={JOB.text} /> {arPlural(tasks.filter((b) => b.kind === 'task' || b.kind === 'work').length, 'مهمة', 'مهام', 'مهمة')}
          </T>
          <T size={23} w="semibold">
            <Ionicons name="book-outline" size={21} color={JOB.text} /> {arPlural(sessions, 'جلسة', 'جلسات', 'جلسة')}
          </T>
        </View>
      </Enter>

      <Enter i={4} style={{ alignItems: 'center', gap: 8 }}>
        {cur && <Chip icon="timer-outline" text={cur.title} note={`متبقي ${mins(cur.start! + cur.dur - nm)}`} />}
        {nextPrayer && <Chip icon="moon-outline" text={nextPrayer.title} note={`بعد ${mins(nextPrayer.start! - nm)}`} bright />}
        {nextTask && <Chip icon="arrow-up-outline" text={nextTask.title} note={`بعد ${mins(nextTask.start! - nm)}`} />}
        {!isToday && <Chip icon="calendar-outline" text={`${all.filter((b) => b.start !== null).length} فترات مجدولة`} />}
      </Enter>

      {isToday && (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
            <View style={{ flexDirection: 'row', gap: 7, alignItems: 'center' }}>
              <Ionicons name="sparkles-outline" size={15} color="#C7CDC8" />
              <T size={14} w="medium" color="#C7CDC8">
                مقترح
              </T>
            </View>
            {sugg.length > 0 && !hide && (
              <View style={{ flexDirection: 'row', gap: 2, padding: 3, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.07)' }}>
                <Pressable onPress={() => (tap(), sugg.forEach((s) => acceptSuggestion(s, day)))} style={{ paddingHorizontal: 9, paddingVertical: 3 }}>
                  <Ionicons name="thumbs-up-outline" size={14} color="#CFD5D0" />
                </Pressable>
                <Pressable onPress={() => (tap(), setHide(true))} style={{ paddingHorizontal: 9, paddingVertical: 3 }}>
                  <Ionicons name="thumbs-down-outline" size={14} color="#CFD5D0" />
                </Pressable>
              </View>
            )}
          </View>
          {sugg.length && !hide ? (
            sugg.map((s, i) => (
              <Enter key={s.b.key} i={i}>
                <Pressable onPress={() => (tap(), acceptSuggestion(s, day))} style={{ flexDirection: 'row', alignItems: 'center', gap: 11, padding: 12, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.055)' }}>
                  <View style={{ width: 22, height: 22, borderRadius: 7, backgroundColor: [JOB.lime, JOB.em, JOB.blue][i % 3], alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name="checkbox-outline" size={13} color="#0d120f" />
                  </View>
                  <T size={14} w="medium" style={{ flex: 1 }} lines={1}>
                    {s.b.title}
                  </T>
                  <T size={12} color={JOB.sub}>
                    {t12range(s.a, s.z)}
                  </T>
                </Pressable>
              </Enter>
            ))
          ) : (
            <T size={12} color={JOB.sub}>
              {hide ? 'الاقتراحات مخفية الآن.' : 'كل المهام المفتوحة لها وقت، أو لا يوجد وقت فاضي.'}
            </T>
          )}
        </>
      )}

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 14 }}>
        <T size={13} w="semibold" color={JOB.sub}>
          {isToday ? 'اليوم' : weekdayNames[dow]} · {list.filter((b) => b.done).length} من {list.length}
        </T>
        <T size={13} w="medium" color={JOB.em} onPress={() => router.navigate('/calendar')}>
          الخط الزمني
        </T>
      </View>
      {list.length === 0 && <JEmpty text="لا يوجد شيء لهذا اليوم." action="أضف مهمة" onAction={() => router.push('/quick-add')} />}
      {list.map((b, i) => (
        <Enter key={b.key} i={Math.min(i, 8)}>
          <TaskRow b={b} />
        </Enter>
      ))}
    </ScrollView>
  );
}

function Chip({ icon, text, note, bright }: { icon: any; text: string; note?: string; bright?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 6, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', backgroundColor: 'rgba(255,255,255,0.04)' }}>
      <Ionicons name={icon} size={14} color={bright ? '#fff' : '#DFE3DF'} />
      <T size={13} color={bright ? '#fff' : '#DFE3DF'} lines={1}>
        {text}
      </T>
      {note ? (
        <T size={13} color={JOB.sub}>
          {note}
        </T>
      ) : null}
    </View>
  );
}

