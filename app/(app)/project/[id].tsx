import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Enter, JEmpty } from '@/components/job';
import { ProjectCard, projectColor, projectStats } from '@/components/project-card';
import { Check, confirm, T, tap } from '@/components/ui';
import { logActivity, toggleWorkTask } from '@/lib/actions';
import { shortLabel, today } from '@/lib/dates';
import { get, insert, remove, update, useQuery, useRows } from '@/lib/db';
import { font, JOB } from '@/lib/theme';

const TABS = [
  { k: 'overview', l: 'نظرة عامة' },
  { k: 'tasks', l: 'المهام' },
  { k: 'notes', l: 'الملاحظات' },
];

/** Project detail: the card flies in as a hero, the project colour carries through the tabs. */
export default function ProjectDetail() {
  const { id, tab = 'overview', i = '0' } = useLocalSearchParams<{ id: string; tab?: string; i?: string }>();
  useRows('work_projects');
  const p = get('work_projects', id);
  const all = useRows('work_tasks');
  const tasks = useQuery('work_tasks', (t) => t.project_id === id, (a, b) => Number(a.done) - Number(b.done) || String(a.due_date ?? '9').localeCompare(String(b.due_date ?? '9')), [id]);
  const [, , , accent] = projectColor(Number(i));
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState<string>(p?.notes ?? '');
  useEffect(() => setNotes(p?.notes ?? ''), [p?.id]);
  if (!p) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: JOB.bg, padding: 20 }}>
        <JEmpty text="المشروع غير موجود." action="رجوع" onAction={() => router.back()} />
      </SafeAreaView>
    );
  }
  const st = projectStats(p, all);
  const addTask = () => {
    if (!title.trim()) return;
    insert('work_tasks', { title: title.trim(), project_id: p.id, due_date: today(), priority: 'med' });
    logActivity(`مهمة في ${p.name}: ${title.trim()}`, 'task');
    setTitle('');
  };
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
          <ProjectCard p={p} i={Number(i)} stats={st} big />
        </Enter>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {TABS.map((t) => (
            <Pressable key={t.k} onPress={() => (tap(), router.setParams({ tab: t.k }))} style={{ paddingVertical: 7, paddingHorizontal: 14, borderRadius: 999, backgroundColor: tab === t.k ? accent : 'rgba(255,255,255,0.07)' }}>
              <T size={13} w="semibold" color={tab === t.k ? '#06120c' : JOB.text}>
                {t.l}
              </T>
            </Pressable>
          ))}
        </View>

        {tab === 'overview' && (
          <Enter i={1} style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Stat value={`${st.pct}%`} label="مكتمل" accent={accent} bar={st.pct} />
              <Stat value={String(st.n)} label={p.deadline ? `مهام · حتى ${shortLabel(p.deadline)}` : 'مهام'} />
            </View>
            <T size={13} w="semibold" color={JOB.sub}>
              التالي
            </T>
            {tasks.filter((t) => !t.done).slice(0, 3).map((t) => <WorkRow key={t.id} t={t} accent={accent} />)}
            {!tasks.some((t) => !t.done) && <JEmpty text="لا توجد مهام مفتوحة." action="أضف مهمة" onAction={() => router.setParams({ tab: 'tasks' })} />}
          </Enter>
        )}

        {tab === 'tasks' && (
          <Enter i={1} style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput value={title} onChangeText={setTitle} onSubmitEditing={addTask} placeholder="مهمة جديدة…" placeholderTextColor={JOB.faint} style={{ flex: 1, backgroundColor: JOB.card, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, color: JOB.text, fontFamily: font.regular, fontSize: 15, textAlign: 'right' }} />
              <Pressable onPress={addTask} style={{ width: 48, borderRadius: 14, backgroundColor: accent, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="add" size={22} color="#06120c" />
              </Pressable>
            </View>
            {tasks.map((t) => (
              <WorkRow key={t.id} t={t} accent={accent} />
            ))}
            {tasks.length === 0 && <JEmpty text="لا توجد مهام في هذا المشروع بعد." />}
          </Enter>
        )}

        {tab === 'notes' && (
          <Enter i={1} style={{ gap: 8 }}>
            <TextInput
              value={notes}
              onChangeText={(v) => {
                setNotes(v);
                update('work_projects', p.id, { notes: v });
              }}
              multiline
              placeholder="اكتب ملاحظات المشروع… تُحفظ تلقائيًا"
              placeholderTextColor={JOB.faint}
              style={{ minHeight: 260, backgroundColor: JOB.card, borderRadius: 20, padding: 16, color: JOB.text, fontFamily: font.regular, fontSize: 15, lineHeight: 26, textAlign: 'right', textAlignVertical: 'top' }}
            />
            <T size={12} color={JOB.faint}>
              محفوظ ✓
            </T>
          </Enter>
        )}

        <Pressable
          onPress={() =>
            confirm('أرشفة المشروع؟ تبقى مهامه محفوظة.', () => {
              update('work_projects', p.id, { archived: true });
              logActivity(`أرشفة مشروع: ${p.name}`, 'archive');
              router.back();
            })
          }
          style={{ marginTop: 10, padding: 14, borderRadius: 16, backgroundColor: 'rgba(251,113,133,0.12)', alignItems: 'center' }}
        >
          <T w="semibold" color={JOB.rose}>
            أرشفة المشروع
          </T>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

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

function WorkRow({ t, accent }: { t: any; accent: string }) {
  return (
    <Pressable onLongPress={() => confirm('حذف المهمة؟', () => remove('work_tasks', t.id))} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13, borderRadius: 18, backgroundColor: JOB.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', opacity: t.done ? 0.5 : 1 }}>
      <Check on={!!t.done} onPress={() => (tap(), toggleWorkTask(t))} color={accent} />
      <View style={{ flex: 1 }}>
        <T size={15} w="semibold" strike={!!t.done}>
          {t.title}
        </T>
        <T size={12} color={JOB.sub}>
          {[t.due_date ? shortLabel(t.due_date) : 'بدون موعد', t.priority === 'high' ? 'عالية' : t.priority === 'med' ? 'متوسطة' : 'منخفضة'].join(' · ')}
        </T>
      </View>
    </Pressable>
  );
}
