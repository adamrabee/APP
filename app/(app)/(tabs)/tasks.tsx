import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Enter, Glow, JEmpty, MONTHS, RoundBtn, WEEK_LETTERS } from '@/components/job';
import { useSheets } from '@/components/job-sheets';
import { Chips, TaskRow } from '@/components/task-row';
import { T, tap } from '@/components/ui';
import { parseYmd, today, weekdayNames } from '@/lib/dates';
import { toM, useJob, type Status, type Task } from '@/lib/job-store';
import { JOB } from '@/lib/theme';

type View_ = 'list' | 'kanban' | 'cal';
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Tasks: List (today / upcoming / done), Kanban (to do / in progress / done) and a month calendar. */
export default function Tasks() {
  const db = useJob();
  const sheets = useSheets();
  const [v, setV] = useState<View_>('list');
  const [sday, setSday] = useState(today());
  const t = today();
  const all = db.T.filter((x) => x.k === 'task').sort((a, b) => a.d - b.d || a.date.localeCompare(b.date) || (toM(a.tm) || 9999) - (toM(b.tm) || 9999));
  const open = all.filter((x) => !x.d).length;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: JOB.bg }} edges={['top']}>
      <Glow strength={0.55} />
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 170, gap: 12 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <T size={12} color={JOB.sub}>
              {open} مفتوحة · {all.length - open} منجزة
            </T>
            <T size={30} w="bold" lh={1.25}>
              المهام
            </T>
          </View>
          <RoundBtn icon="add" onPress={() => sheets.newTask()} label="مهمة جديدة" />
        </View>
        <Chips<View_> opts={[['list', 'قائمة'], ['kanban', 'كانبان'], ['cal', 'تقويم']]} value={v} onPick={setV} />

        {v === 'list' &&
          (all.length ? (
            (
              [
                ['اليوم', (x: Task) => !x.d && x.date <= t],
                ['القادمة', (x: Task) => !x.d && x.date > t],
                ['منجزة', (x: Task) => !!x.d],
              ] as const
            ).map(([g, f]) => {
              const ls = all.filter(f);
              return ls.length ? (
                <View key={g} style={{ gap: 10 }}>
                  <T size={13} w="semibold" color={JOB.sub} style={{ marginTop: 8 }}>
                    {g} · {ls.length}
                  </T>
                  {ls.map((x, i) => (
                    <Enter key={x.id} i={Math.min(i, 8)}>
                      <TaskRow t={x} showDate />
                    </Enter>
                  ))}
                </View>
              ) : null;
            })
          ) : (
            <JEmpty text="لا توجد مهام بعد." action="أضف مهمة" onAction={() => sheets.newTask()} />
          ))}

        {v === 'kanban' && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
            {(
              [
                ['todo', 'للتنفيذ'],
                ['doing', 'قيد التنفيذ'],
                ['done', 'تم'],
              ] as [Status, string][]
            ).map(([s, l]) => {
              const ls = all.filter((x) => x.st === s);
              return (
                <View key={s} style={{ width: 290, gap: 10 }}>
                  <T size={13} w="semibold" color={JOB.sub} style={{ marginTop: 4 }}>
                    {l} · {ls.length}
                  </T>
                  {ls.length ? ls.map((x) => <TaskRow key={x.id} t={x} showDate />) : <JEmpty text="فارغ" />}
                </View>
              );
            })}
          </ScrollView>
        )}

        {v === 'cal' && <MonthView sday={sday} setSday={setSday} />}
      </ScrollView>
    </SafeAreaView>
  );
}

function MonthView({ sday, setSday }: { sday: string; setSday: (d: string) => void }) {
  const db = useJob();
  const d0 = parseYmd(sday);
  const Y = d0.getFullYear();
  const M = d0.getMonth();
  const lead = (new Date(Y, M, 1).getDay() + 6) % 7; // weeks start Monday
  const n = new Date(Y, M + 1, 0).getDate();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: n }, (_, i) => iso(new Date(Y, M, i + 1)))];
  const items = db.T.filter((x) => x.date === sday).sort((a, b) => (toM(a.tm) || 9999) - (toM(b.tm) || 9999));
  const heads = [1, 2, 3, 4, 5, 6, 0].map((i) => WEEK_LETTERS[i]);
  return (
    <View style={{ gap: 12 }}>
      <View style={{ padding: 14, borderRadius: 22, backgroundColor: JOB.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <T size={16} w="bold">
            {MONTHS[M]} {Y}
          </T>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <RoundBtn icon="chevron-forward" size={32} onPress={() => setSday(iso(new Date(Y, M - 1, 1)))} label="الشهر السابق" />
            <RoundBtn icon="chevron-back" size={32} onPress={() => setSday(iso(new Date(Y, M + 1, 1)))} label="الشهر التالي" />
          </View>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {heads.map((h, i) => (
            <View key={'h' + i} style={{ width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 4 }}>
              <T size={11} color={JOB.faint}>
                {h}
              </T>
            </View>
          ))}
          {cells.map((d, i) => {
            const on = d === sday;
            const mk = d && db.T.some((x) => x.date === d);
            return (
              <Pressable key={i} disabled={!d} onPress={() => d && (tap(), setSday(d))} style={{ width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' }}>
                {d && (
                  <View style={{ width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? JOB.em : d === today() ? 'rgba(255,255,255,0.08)' : 'transparent' }}>
                    <T size={14} w={on ? 'bold' : 'medium'} color={on ? '#06120c' : JOB.text}>
                      {parseYmd(d).getDate()}
                    </T>
                    {mk && !on && <View style={{ position: 'absolute', bottom: 4, width: 4, height: 4, borderRadius: 2, backgroundColor: JOB.em }} />}
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      </View>
      <T size={13} w="semibold" color={JOB.sub}>
        {weekdayNames[d0.getDay()]} {d0.getDate()}
      </T>
      {items.length ? items.map((x) => <TaskRow key={x.id} t={x} />) : <JEmpty text="لا شيء في هذا اليوم." />}
    </View>
  );
}
