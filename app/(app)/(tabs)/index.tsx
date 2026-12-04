import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Image, Pressable, ScrollView, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ACT_ICON, ActText, Enter, Glow, Handle, JEmpty, MONTHS, RoundBtn, ScoreRing, StatusPill, WeekStrip, mins, t12, t12range } from '@/components/job';
import { useSheets } from '@/components/job-sheets';
import { TaskRow } from '@/components/task-row';
import { T, tap } from '@/components/ui';
import { addDays, parseYmd, today, weekdayNames } from '@/lib/dates';
import { useNow } from '@/lib/db';
import { acceptSug, dayItems, score, streak, suggest, timed as timedOf, toM, useJob } from '@/lib/job-store';
import { JOB } from '@/lib/theme';

/** JOB Home: Daily Overview ⇄ Daily Schedule, swiped side by side. */
export default function Home() {
  const { width } = useWindowDimensions();
  const db = useJob();
  const [day, setDay] = useState(today());
  const [page, setPage] = useState(0);
  const pager = useRef<ScrollViewInstance>(null);
  const initials = (db.cfg.name || 'J').trim().slice(0, 2).toUpperCase();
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
      <ScrollView ref={pager} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={(e) => setPage(Math.round(Math.abs(e.nativeEvent.contentOffset.x) / width))}>
        <View style={{ width }}>
          <Overview day={day} setDay={setDay} />
        </View>
        <View style={{ width }}>
          <Schedule day={day} setDay={setDay} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const pad = { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 170, gap: 14 };
const pl = (n: number, one: string, few: string, many: string) => `${n} ${n === 1 ? one : n >= 2 && n <= 10 ? few : many}`;
function weekNo(d: Date) {
  const x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  x.setUTCDate(x.getUTCDate() + 4 - (x.getUTCDay() || 7));
  return Math.ceil(((+x - +new Date(Date.UTC(x.getUTCFullYear(), 0, 1))) / 864e5 + 1) / 7);
}

// ───────── Daily Overview ─────────
function Overview({ day, setDay }: { day: string; setDay: (d: string) => void }) {
  const db = useJob();
  const sheets = useSheets();
  const now = useNow();
  const isT = day === today();
  const dt = parseYmd(day);
  const sc = score(day);
  const its = dayItems(day);
  const tk = its.filter((t) => t.k === 'task');
  const mt = its.filter((t) => t.k === 'meeting');
  const ev = its.filter((t) => t.k !== 'task' && t.k !== 'meeting');
  const left = tk.filter((t) => !t.d).length;
  const c = tk.length ? tk.filter((t) => t.d).length / tk.length : 0;
  const avg = Array.from({ length: 7 }, (_, i) => dayItems(addDays(day, -i - 1)).length).reduce((a, b) => a + b, 0) / 7;
  const bs = Math.max(0, ...db.H.map(streak));
  const hr = now.getHours();
  const greet = isT ? (hr < 12 ? 'صباح الخير' : 'مساء الخير') : `${weekdayNames[dt.getDay()]}، ${dt.getDate()} ${MONTHS[dt.getMonth()]}`;
  const when = isT ? 'اليوم' : `يوم ${weekdayNames[dt.getDay()]}`;
  const B = ({ icon, children }: { icon: keyof typeof Ionicons.glyphMap; children: string }) => (
    <T size={27} w="semibold" color={JOB.text} lh={1.3}>
      <Ionicons name={icon} size={22} color={JOB.text} /> {children}
    </T>
  );
  const A = db.A.slice(0, 3);

  return (
    <ScrollView contentContainerStyle={pad} showsVerticalScrollIndicator={false}>
      <Enter i={0} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Pressable onPress={() => router.push('/activity')}>
          <ScoreRing value={sc} size={36} stroke={4} />
        </Pressable>
        <T size={30} w="bold" lh={1.2}>
          {dt.getDate()}
        </T>
        <T size={30} w="semibold" color="rgba(244,246,243,0.62)" lh={1.2}>
          {weekdayNames[dt.getDay()]}
        </T>
        <View style={{ flex: 1 }} />
        <RoundBtn icon="reorder-two" onPress={sheets.menu} label="القائمة" />
      </Enter>
      <Enter i={1}>
        <WeekStrip selected={day} onPick={setDay} />
      </Enter>
      <Enter i={2} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
        <Ionicons name="time-outline" size={16} color={JOB.text} />
        <T size={15} w="semibold">
          {isT ? t12(now.getHours() * 60 + now.getMinutes()) : `${dt.getDate()} ${MONTHS[dt.getMonth()]}`}
        </T>
        <Ionicons name="calendar-outline" size={14} color={JOB.sub} />
        <T size={13} color={JOB.sub}>
          الأسبوع {weekNo(dt)} · {MONTHS[dt.getMonth()]}
        </T>
      </Enter>
      <Enter i={3}>
        <T size={27} w="semibold" color="#868D88" lh={1.3}>
          {greet}
          {isT && db.cfg.name ? `، ${db.cfg.name}` : ''}.{'\n'}لديك <B icon="calendar-outline">{pl(ev.length, 'حدث', 'أحداث', 'حدثًا')}</B>، <B icon="people-outline">{pl(mt.length, 'اجتماع', 'اجتماعات', 'اجتماعًا')}</B> و<B icon="checkbox-outline">{pl(left, 'مهمة', 'مهام', 'مهمة')}</B> {when}.
        </T>
      </Enter>
      <Enter i={4} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <StatusPill icon="moon-outline" text={c >= 0.6 ? 'على المسار' : c >= 0.3 ? 'ثابت' : 'بداية'} />
        <StatusPill icon="pulse-outline" text={its.length > avg * 1.3 + 1 ? 'مزدحم' : its.length < avg * 0.7 ? 'خفيف' : 'معتاد'} />
        <StatusPill icon="flash-outline" text={bs >= 7 ? 'ممتاز' : bs >= 3 ? 'جيد' : 'يتكوّن'} />
      </Enter>
      <View style={{ marginTop: 12 }}>
        {A.length === 0 ? (
          <Enter i={5} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Tiles icon="sparkles" />
            <T size={14} color="#8F9792" style={{ flex: 1 }}>
              <T size={14} w="semibold">لا شيء بعد. </T>
              المهام المنجزة والتأجيلات وجلسات التركيز تظهر هنا.
            </T>
          </Enter>
        ) : (
          A.map((a, i) => (
            <Enter key={a.ts + '' + i} i={5 + i} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 18, opacity: i === 2 ? 0.35 : 1 }}>
              <Tiles icon={ACT_ICON[a.ic]} />
              <ActText a={a} />
            </Enter>
          ))
        )}
        <Pressable onPress={() => router.push('/activity')} style={{ alignSelf: 'center', marginTop: A.length > 2 ? -44 : 10, paddingVertical: 8, paddingHorizontal: 16, borderRadius: 999, backgroundColor: 'rgba(70,74,72,0.85)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' }}>
          <T size={13} w="semibold" color="#E9ECE9">
            عرض النشاط
          </T>
        </Pressable>
      </View>
    </ScrollView>
  );
}

function Tiles({ icon }: { icon: keyof typeof Ionicons.glyphMap }) {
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

// ───────── Daily Schedule ─────────
function Schedule({ day, setDay }: { day: string; setDay: (d: string) => void }) {
  useJob();
  const sheets = useSheets();
  const now = useNow();
  const [hide, setHide] = useState(false);
  const isT = day === today();
  const dt = parseYmd(day);
  const sc = score(day);
  const its = dayItems(day);
  const mt = its.filter((t) => t.k === 'meeting');
  const ev = its.filter((t) => t.k !== 'task' && t.k !== 'meeting');
  const tl = timedOf(day);
  const nm = isT ? now.getHours() * 60 + now.getMinutes() : -1;
  const cur = tl.find((t) => toM(t.tm) <= nm && toM(t.tm) + t.dur > nm);
  const nxt = tl.filter((t) => toM(t.tm) > nm);
  const nmeet = nxt.find((t) => t.k === 'meeting');
  const nses = nxt.find((t) => t.k === 'session');
  const sug = isT ? suggest() : [];

  return (
    <ScrollView contentContainerStyle={pad} showsVerticalScrollIndicator={false}>
      <Enter i={0} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <RoundBtn icon="reorder-two" onPress={sheets.menu} label="القائمة" />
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
          نقاط العمل
        </T>
        <View style={{ flex: 1, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.12)', justifyContent: 'center' }}>
          <View style={{ position: 'absolute', start: 0, top: 0, bottom: 0, width: `${sc}%`, borderRadius: 4, backgroundColor: JOB.em }} />
          <View style={{ position: 'absolute', start: `${Math.min(sc, 96)}%`, width: 9, height: 9, borderRadius: 5, backgroundColor: JOB.orange }} />
        </View>
        <Ionicons name="flash" size={14} color={JOB.orange} />
        <T size={15} w="bold">
          {sc}
        </T>
      </Enter>
      <Enter i={3} style={{ alignItems: 'center', gap: 4, marginTop: 10 }}>
        <T size={14} color={JOB.sub}>
          الجدول
        </T>
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <T size={23} w="semibold">
            <Ionicons name="calendar-outline" size={21} color={JOB.text} /> {pl(ev.length, 'حدث', 'أحداث', 'حدثًا')}
          </T>
          <T size={23} w="semibold">
            <Ionicons name="people-outline" size={21} color={JOB.text} /> {pl(mt.length, 'اجتماع', 'اجتماعات', 'اجتماعًا')}
          </T>
        </View>
      </Enter>
      <Enter i={4} style={{ alignItems: 'center', gap: 8 }}>
        {cur && <Chip icon="timer-outline" text={cur.t} note={`متبقي ${mins(toM(cur.tm) + cur.dur - nm)}`} />}
        {isT && nmeet && <Chip icon="people-outline" text={nmeet.t} note={`بعد ${mins(toM(nmeet.tm) - nm)}`} bright />}
        {isT && nses && nses !== cur && <Chip icon="arrow-up-outline" text={nses.t} note={`بعد ${mins(toM(nses.tm) - nm)}`} />}
        {isT && !cur && !nmeet && !nses && <Chip icon="checkmark" text="لا شيء آخر مجدول اليوم" />}
        {!isT && <Chip icon="calendar-outline" text={pl(tl.length, 'فترة مجدولة', 'فترات مجدولة', 'فترة مجدولة')} />}
      </Enter>
      {isT && (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
            <View style={{ flexDirection: 'row', gap: 7, alignItems: 'center' }}>
              <Ionicons name="sparkles-outline" size={15} color="#C7CDC8" />
              <T size={14} w="medium" color="#C7CDC8">
                مقترح
              </T>
            </View>
            {sug.length > 0 && !hide && (
              <View style={{ flexDirection: 'row', gap: 2, padding: 3, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.07)' }}>
                <Pressable onPress={() => (tap(), sug.forEach((s) => acceptSug(s.t.id, s.a)))} style={{ paddingHorizontal: 9, paddingVertical: 3 }}>
                  <Ionicons name="thumbs-up-outline" size={14} color="#CFD5D0" />
                </Pressable>
                <Pressable onPress={() => (tap(), setHide(true))} style={{ paddingHorizontal: 9, paddingVertical: 3 }}>
                  <Ionicons name="thumbs-down-outline" size={14} color="#CFD5D0" />
                </Pressable>
              </View>
            )}
          </View>
          {sug.length && !hide ? (
            sug.map((s, i) => (
              <Enter key={s.t.id} i={i}>
                <Pressable onPress={() => (tap(), acceptSug(s.t.id, s.a))} style={{ flexDirection: 'row', alignItems: 'center', gap: 11, padding: 12, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.055)' }}>
                  <View style={{ width: 22, height: 22, borderRadius: 7, backgroundColor: [JOB.lime, JOB.em, JOB.blue][i % 3], alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name="checkbox-outline" size={13} color="#0d120f" />
                  </View>
                  <T size={14} w="medium" style={{ flex: 1 }} lines={1}>
                    {s.t.t}
                  </T>
                  <T size={12} color={JOB.sub}>
                    {t12range(s.a, s.b)}
                  </T>
                </Pressable>
              </Enter>
            ))
          ) : (
            <T size={12} color={JOB.sub}>
              {hide ? 'الاقتراحات مخفية الآن.' : its.some((t) => t.k === 'task' && !t.tm && !t.d) ? 'لا يوجد وقت فاضي متبقٍ اليوم.' : 'كل المهام المفتوحة لها وقت.'}
            </T>
          )}
        </>
      )}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 14 }}>
        <T size={13} w="semibold" color={JOB.sub}>
          {isT ? 'اليوم' : weekdayNames[dt.getDay()]}
        </T>
        <T size={13} w="medium" color={JOB.em} onPress={() => router.navigate('/calendar')}>
          الخط الزمني
        </T>
      </View>
      {tl.length === 0 && <JEmpty text="لا يوجد شيء مجدول." action="أضف مهمة" onAction={() => sheets.newTask('', day)} />}
      {tl.slice(0, 6).map((t, i) => (
        <Enter key={t.id} i={Math.min(i, 8)}>
          <TaskRow t={t} />
        </Enter>
      ))}
    </ScrollView>
  );
}

function Chip({ icon, text, note, bright }: { icon: keyof typeof Ionicons.glyphMap; text: string; note?: string; bright?: boolean }) {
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
