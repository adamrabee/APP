import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActText, Enter, Glow, Head, JEmpty, MONTHS, ScoreRing, mins, t12 } from '@/components/job';
import { dlab, TaskRow } from '@/components/task-row';
import { T } from '@/components/ui';
import { parseYmd, today, weekdayNames } from '@/lib/dates';
import { focusMin, pc, score, tasksOf, timed, useJob } from '@/lib/job-store';
import { relTime } from '@/lib/rel-time';
import { JOB } from '@/lib/theme';

/** Activity: today's completion, what's left, work sessions, deadlines, recent activity. */
export default function Activity() {
  const db = useJob();
  const d = today();
  const dt = parseYmd(d);
  const tk = tasksOf(d);
  const dn = tk.filter((t) => t.d);
  const lf = tk.filter((t) => !t.d);
  const ses = timed(d).filter((t) => t.k === 'session');
  const focus = db.F.filter((f) => f.date === d);
  const fm = focusMin(d);
  const dl = [
    ...db.T.filter((t) => t.date > d && !t.d && t.k !== 'meeting').map((t) => ({ date: t.date, label: t.t, c: pc(t.p).c })),
    ...db.P.filter((p) => p.dl && p.dl >= d).map((p) => ({ date: p.dl, label: `موعد ${p.n}`, c: p.c })),
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 6);
  const pct = tk.length ? Math.round((dn.length / tk.length) * 100) : 0;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: JOB.bg }} edges={['top']}>
      <Glow strength={0.7} />
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 80, gap: 12 }} showsVerticalScrollIndicator={false}>
        <Pressable onPress={() => router.back()} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' }}>
          <Ionicons name="chevron-forward" size={16} color={JOB.sub} />
          <T size={13} color={JOB.sub}>
            اليوم
          </T>
        </Pressable>
        <View>
          <T size={12} color={JOB.sub}>
            {weekdayNames[dt.getDay()]}، {dt.getDate()} {MONTHS[dt.getMonth()]}
          </T>
          <T size={30} w="bold" lh={1.25}>
            النشاط
          </T>
        </View>
        <Enter i={0}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18, padding: 18, borderRadius: 26, backgroundColor: 'rgba(52,211,153,0.1)', borderWidth: 1, borderColor: 'rgba(52,211,153,0.25)' }}>
            <ScoreRing value={pct} size={96} stroke={9} label={`${pct}%`} />
            <View style={{ flex: 1, gap: 2 }}>
              <T size={34} w="semibold" lh={1.2}>
                {dn.length}
                <T size={22} color={JOB.sub}>
                  /{tk.length}
                </T>
              </T>
              <T size={12} color={JOB.sub}>
                مهام منجزة اليوم
              </T>
              <T size={12} color={JOB.sub} style={{ marginTop: 6 }}>
                نقاط العمل {score(d)} · تركيز {mins(fm)}
              </T>
            </View>
          </View>
        </Enter>

        <Head title={`المتبقي · ${lf.length}`} />
        {lf.length ? lf.map((t) => <TaskRow key={t.id} t={t} />) : <JEmpty text="أنجزت كل مهام اليوم." />}
        <Head title={`المنجز · ${dn.length}`} />
        {dn.length ? dn.map((t) => <TaskRow key={t.id} t={t} />) : <JEmpty text="لم تنجز شيئًا بعد اليوم." />}

        <Head title="جلسات العمل" />
        {ses.map((t) => (
          <TaskRow key={t.id} t={t} />
        ))}
        {focus.map((f) => (
          <View key={f.ts} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13, borderRadius: 18, backgroundColor: JOB.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: JOB.em }} />
            <View style={{ flex: 1 }}>
              <T size={15} w="semibold">
                تركيز · {f.t}
              </T>
              <T size={12} color={JOB.sub}>
                {mins(f.min)} · {t12(new Date(f.ts).getHours() * 60 + new Date(f.ts).getMinutes())}
              </T>
            </View>
          </View>
        ))}
        {!ses.length && !focus.length && <JEmpty text="لا توجد جلسات عمل اليوم." action="ابدأ التركيز" onAction={() => router.push('/focus')} />}

        <Head title="مواعيد قادمة" />
        <View style={{ padding: 14, borderRadius: 20, backgroundColor: JOB.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', gap: 10 }}>
          {dl.length ? (
            dl.map((x, i) => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: x.c }} />
                <T size={14} style={{ flex: 1 }} lines={1}>
                  {x.label}
                </T>
                <T size={13} w="bold">
                  {dlab(x.date)}
                </T>
              </View>
            ))
          ) : (
            <T size={13} color={JOB.sub}>
              لا توجد مواعيد قادمة.
            </T>
          )}
        </View>

        <Head title="آخر نشاط" />
        <View style={{ padding: 14, borderRadius: 20, backgroundColor: JOB.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', gap: 10 }}>
          {db.A.length ? (
            db.A.slice(0, 15).map((a, i) => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <ActText a={a} size={13} />
                <T size={11} color={JOB.faint}>
                  {relTime(a.ts)}
                </T>
              </View>
            ))
          ) : (
            <T size={13} color={JOB.sub}>
              لا يوجد نشاط بعد.
            </T>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
