import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActText, Enter, JEmpty } from '@/components/job';
import { Btn, input, useSheets } from '@/components/job-sheets';
import { NoteGrid } from '@/components/note-card';
import { ProjectCard, PTABS, type PTab } from '@/components/project-card';
import { dlab, TaskRow } from '@/components/task-row';
import { confirm, T, tap } from '@/components/ui';
import { relTime } from '@/lib/rel-time';
import { addNote, delProject, projStats, toggleMs, updProject, useJob } from '@/lib/job-store';
import { JOB } from '@/lib/theme';

const LABEL: Record<PTab, string> = { overview: 'نظرة عامة', tasks: 'المهام', notes: 'الملاحظات', ideas: 'الأفكار', milestones: 'المراحل', resources: 'المصادر', activity: 'النشاط' };

/** Project detail: hero card, then seven tabs in the project's colour. */
export default function ProjectDetail() {
  const { id, tab = 'overview' } = useLocalSearchParams<{ id: string; tab?: PTab }>();
  const db = useJob();
  const sheets = useSheets();
  const p = db.P.find((x) => x.id === id);
  const [ms, setMs] = useState('');
  const [res, setRes] = useState({ a: '', b: '' });
  if (!p) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: JOB.bg, padding: 20 }}>
        <JEmpty text="المشروع غير موجود." action="رجوع" onAction={() => router.back()} />
      </SafeAreaView>
    );
  }
  const st = projStats(p);
  const pts = db.T.filter((t) => t.p === p.id).sort((a, b) => a.date.localeCompare(b.date));
  const notes = db.N.filter((n) => n.p === p.id && n.g !== 'فكرة');
  const ideas = db.N.filter((n) => n.p === p.id && n.g === 'فكرة');
  const pa = db.A.filter((a) => a.p === p.id);
  const newNote = (g?: string) => router.push({ pathname: '/note/[id]', params: { id: addNote(p.id, g).id } });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: JOB.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 120, gap: 14 }} keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => router.back()} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' }}>
          <Ionicons name="chevron-forward" size={16} color={JOB.sub} />
          <T size={13} color={JOB.sub}>
            المشاريع
          </T>
        </Pressable>
        <Enter i={0}>
          <ProjectCard p={p} big />
        </Enter>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {PTABS.map((t) => (
            <Pressable key={t} onPress={() => (tap(), router.setParams({ tab: t }))} style={{ paddingVertical: 7, paddingHorizontal: 14, borderRadius: 999, backgroundColor: tab === t ? p.c : 'rgba(255,255,255,0.07)' }}>
              <T size={13} w="semibold" color={tab === t ? '#06120c' : JOB.text}>
                {LABEL[t]}
              </T>
            </Pressable>
          ))}
        </ScrollView>

        <Enter key={tab} i={1} style={{ gap: 10 }}>
          {tab === 'overview' && (
            <>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <Stat value={`${st.pct}%`} label="مكتمل" accent={p.c} bar={st.pct} />
                <Stat value={String(st.n)} label={p.dl ? `مهام · حتى ${dlab(p.dl)}` : 'مهام'} />
              </View>
              <Sec>التالي</Sec>
              {pts.filter((t) => !t.d).slice(0, 3).map((t) => <TaskRow key={t.id} t={t} showDate />)}
              {!pts.some((t) => !t.d) && <JEmpty text="لا توجد مهام مفتوحة." action="أضف مهمة" onAction={() => sheets.newTask(p.id)} />}
            </>
          )}
          {tab === 'tasks' && (
            <>
              {pts.map((t) => (
                <TaskRow key={t.id} t={t} showDate />
              ))}
              {pts.length ? <Btn ghost icon="add" text="أضف مهمة" onPress={() => sheets.newTask(p.id)} /> : <JEmpty text="لا توجد مهام بعد." action="أضف مهمة" onAction={() => sheets.newTask(p.id)} />}
            </>
          )}
          {tab === 'notes' && (
            <>
              <NoteGrid notes={notes} />
              {notes.length ? <Btn ghost icon="add" text="ملاحظة جديدة" onPress={() => newNote()} /> : <JEmpty text="لا توجد ملاحظات لهذا المشروع." action="ملاحظة جديدة" onAction={() => newNote()} />}
            </>
          )}
          {tab === 'ideas' && (
            <>
              <NoteGrid notes={ideas} />
              {ideas.length ? <Btn ghost icon="bulb-outline" text="فكرة جديدة" onPress={() => newNote('فكرة')} /> : <JEmpty text="لم تسجّل أي فكرة بعد." action="فكرة جديدة" onAction={() => newNote('فكرة')} />}
            </>
          )}
          {tab === 'milestones' && (
            <Card>
              {p.ms.map((m, i) => (
                <Pressable key={i} onPress={() => (tap(), toggleMs(p.id, i))} onLongPress={() => confirm('حذف المرحلة؟', () => updProject(p.id, { ms: p.ms.filter((_, j) => j !== i) }))} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' }}>
                  <View style={{ width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: m.d ? p.c : 'rgba(255,255,255,0.3)', backgroundColor: m.d ? p.c : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{!!m.d && <Ionicons name="checkmark" size={14} color="#06120c" />}</View>
                  <T style={{ flex: 1 }} strike={!!m.d}>
                    {m.t}
                  </T>
                </Pressable>
              ))}
              <TextInput
                value={ms}
                onChangeText={setMs}
                onSubmitEditing={() => {
                  if (ms.trim()) updProject(p.id, { ms: [...p.ms, { t: ms.trim(), d: 0 }] });
                  setMs('');
                }}
                placeholder="أضف مرحلة واضغط إدخال"
                placeholderTextColor={JOB.faint}
                style={{ ...input, backgroundColor: 'transparent', borderWidth: 0, paddingHorizontal: 0 }}
              />
            </Card>
          )}
          {tab === 'resources' && (
            <Card>
              {p.res.map(([a, b], i) => (
                <Pressable key={i} onLongPress={() => confirm('حذف المصدر؟', () => updProject(p.id, { res: p.res.filter((_, j) => j !== i) }))} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' }}>
                  <T style={{ flex: 1 }}>{a}</T>
                  <T size={12} color={JOB.sub}>
                    {b}
                  </T>
                </Pressable>
              ))}
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                <TextInput value={res.a} onChangeText={(a) => setRes({ ...res, a })} placeholder="اسم المصدر" placeholderTextColor={JOB.faint} style={[input, { flex: 2 }]} />
                <TextInput value={res.b} onChangeText={(b) => setRes({ ...res, b })} placeholder="أين؟" placeholderTextColor={JOB.faint} style={[input, { flex: 1 }]} />
                <Pressable
                  onPress={() => {
                    if (!res.a.trim()) return;
                    updProject(p.id, { res: [...p.res, [res.a.trim(), res.b.trim()]] });
                    setRes({ a: '', b: '' });
                  }}
                  style={{ width: 46, borderRadius: 14, backgroundColor: p.c, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Ionicons name="add" size={22} color="#06120c" />
                </Pressable>
              </View>
            </Card>
          )}
          {tab === 'activity' && (
            <Card>
              {pa.length ? (
                pa.map((a, i) => (
                  <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 }}>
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
            </Card>
          )}
        </Enter>

        <Btn danger icon="trash-outline" text="حذف المشروع" onPress={() => confirm('حذف المشروع؟ تبقى مهامه وملاحظاته بدون مشروع.', () => (delProject(p.id), router.back()))} />
      </ScrollView>
    </SafeAreaView>
  );
}

const Sec = ({ children }: { children: string }) => (
  <T size={13} w="semibold" color={JOB.sub} style={{ marginTop: 4 }}>
    {children}
  </T>
);
const Card = ({ children }: { children: React.ReactNode }) => <View style={{ padding: 14, borderRadius: 20, backgroundColor: JOB.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' }}>{children}</View>;

function Stat({ value, label, accent, bar }: { value: string; label: string; accent?: string; bar?: number }) {
  return (
    <View style={{ flex: 1, padding: 16, borderRadius: 22, backgroundColor: accent ? accent + '22' : JOB.card, borderWidth: 1, borderColor: accent ? accent + '40' : 'rgba(255,255,255,0.06)', gap: 4 }}>
      <T size={36} w="semibold" lh={1.2}>
        {value}
      </T>
      <T size={12} color={JOB.sub}>
        {label}
      </T>
      {bar !== undefined && (
        <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.08)', marginTop: 6 }}>
          <View style={{ width: `${bar}%`, height: 6, borderRadius: 3, backgroundColor: accent }} />
        </View>
      )}
    </View>
  );
}
