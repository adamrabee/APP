import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Enter, Glow, Head, JEmpty, ScoreRing } from '@/components/job';
import { T } from '@/components/ui';
import { relTime, useActivity, useAgenda, useWorkScore } from '@/lib/agenda';
import { diffDays, shortLabel, today } from '@/lib/dates';
import { useQuery } from '@/lib/db';
import { JOB } from '@/lib/theme';

const ICON_COLOR = { checkmark: JOB.em, flame: JOB.orange, briefcase: JOB.violet, repeat: JOB.blue } as const;

/** Activity: today's progress at a glance, what you did recently and what's due next. */
export default function Activity() {
  const t = today();
  const score = useWorkScore(t);
  const { all } = useAgenda(t);
  const feed = useActivity(30);
  const projects = useQuery('work_projects', (p) => !p.archived && p.deadline && p.deadline >= t, (a, b) => a.deadline.localeCompare(b.deadline));
  const goals = useQuery('goals', (g) => g.target_date && g.target_date >= t, (a, b) => a.target_date.localeCompare(b.target_date));
  const deadlines = [
    ...projects.map((p) => ({ key: 'p' + p.id, title: p.name, date: p.deadline as string, go: () => router.push({ pathname: '/project/[id]', params: { id: p.id } }) })),
    ...goals.map((g) => ({ key: 'g' + g.id, title: g.title, date: g.target_date as string, go: () => router.push('/goals') })),
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);
  const done = all.filter((b) => b.done).length;
  const left = all.length - done;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: JOB.bg }} edges={['top']}>
      <Glow strength={0.7} />
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 80, gap: 14 }} showsVerticalScrollIndicator={false}>
        <Pressable onPress={() => router.back()} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' }}>
          <Ionicons name="chevron-forward" size={16} color={JOB.sub} />
          <T size={13} color={JOB.sub}>
            رجوع
          </T>
        </Pressable>
        <T size={30} w="bold" lh={1.25}>
          النشاط
        </T>

        <Enter i={0}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18, padding: 18, borderRadius: 26, backgroundColor: JOB.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' }}>
            <ScoreRing value={score} size={96} stroke={9} label={`${Math.round(score)}`} />
            <View style={{ flex: 1, gap: 10 }}>
              <Stat n={left} label="متبقٍ اليوم" color={JOB.text} />
              <Stat n={done} label="أنجزت اليوم" color={JOB.em} />
            </View>
          </View>
        </Enter>

        {deadlines.length > 0 && (
          <Enter i={1} style={{ gap: 10 }}>
            <Head title="مواعيد قادمة" />
            {deadlines.map((d) => {
              const n = diffDays(d.date, t);
              return (
                <Pressable key={d.key} onPress={d.go} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, backgroundColor: JOB.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' }}>
                  <View style={{ width: 44, alignItems: 'center' }}>
                    <T size={20} w="bold" color={n <= 3 ? JOB.rose : JOB.em} lh={1.2}>
                      {n}
                    </T>
                    <T size={10} color={JOB.faint}>
                      يوم
                    </T>
                  </View>
                  <View style={{ flex: 1 }}>
                    <T size={15} w="semibold" lines={1}>
                      {d.title}
                    </T>
                    <T size={12} color={JOB.sub}>
                      {shortLabel(d.date)}
                    </T>
                  </View>
                </Pressable>
              );
            })}
          </Enter>
        )}

        <Enter i={2} style={{ gap: 10 }}>
          <Head title="آخر نشاط" />
          {feed.length === 0 && <JEmpty text="لا يوجد نشاط بعد. أنجز مهمة أو سجّل عادة وسيظهر هنا." />}
          {feed.map((a, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }}>
              <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: ICON_COLOR[a.icon] + '22' }}>
                <Ionicons name={a.icon} size={16} color={ICON_COLOR[a.icon]} />
              </View>
              <T size={14} lines={2} style={{ flex: 1 }}>
                {a.text ? `${a.text} ` : ''}
                <T size={14} w="semibold">
                  {a.bold}
                </T>
              </T>
              <T size={11} color={JOB.faint}>
                {relTime(a.ts)}
              </T>
            </View>
          ))}
        </Enter>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ n, label, color }: { n: number; label: string; color: string }) {
  return (
    <View>
      <T size={28} w="semibold" color={color} lh={1.2}>
        {n}
      </T>
      <T size={12} color={JOB.sub}>
        {label}
      </T>
    </View>
  );
}
