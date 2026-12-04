import { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Enter, Glow, JEmpty, RoundBtn } from '@/components/job';
import { ProjectCard, projectStats } from '@/components/project-card';
import { Sheet, T } from '@/components/ui';
import { logActivity } from '@/lib/actions';
import { cleanYmd } from '@/lib/dates';
import { insert, useQuery, useRows } from '@/lib/db';
import { font, JOB } from '@/lib/theme';

/** Projects: colourful gradient cards with three circular actions (motion reference). */
export default function Projects() {
  const projects = useQuery('work_projects', (p) => !p.archived, (a, b) => String(a.created_at).localeCompare(String(b.created_at)));
  const tasks = useRows('work_tasks');
  const [adding, setAdding] = useState(false);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: JOB.bg }} edges={['top']}>
      <Glow strength={0.55} />
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 170, gap: 16 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <T size={12} color={JOB.sub}>
              {projects.length} مشاريع
            </T>
            <T size={30} w="bold" lh={1.25}>
              المشاريع
            </T>
          </View>
          <RoundBtn icon="add" onPress={() => setAdding(true)} label="مشروع جديد" />
        </View>
        {projects.length === 0 && <JEmpty text="لا توجد مشاريع بعد. أنشئ أول مشروع وتابع تقدّمه هنا." action="مشروع جديد" onAction={() => setAdding(true)} />}
        {projects.map((p, i) => (
          <Enter key={p.id} i={i}>
            <ProjectCard p={p} i={i} stats={projectStats(p, tasks)} />
          </Enter>
        ))}
      </ScrollView>
      <NewProject visible={adding} onClose={() => setAdding(false)} />
    </SafeAreaView>
  );
}

function NewProject({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [v, setV] = useState({ name: '', description: '', deadline: '' });
  const save = () => {
    if (!v.name.trim()) return;
    insert('work_projects', { name: v.name.trim(), description: v.description.trim() || null, deadline: cleanYmd(v.deadline) });
    logActivity(`مشروع جديد: ${v.name.trim()}`, 'project');
    setV({ name: '', description: '', deadline: '' });
    onClose();
  };
  const input = { backgroundColor: JOB.card, borderRadius: 14, padding: 14, color: JOB.text, fontFamily: font.regular, fontSize: 15, textAlign: 'right' as const, borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' };
  return (
    <Sheet visible={visible} onClose={onClose} title="مشروع جديد">
      <TextInput value={v.name} onChangeText={(name) => setV({ ...v, name })} placeholder="اسم المشروع" placeholderTextColor={JOB.faint} style={input} autoFocus />
      <TextInput value={v.description} onChangeText={(description) => setV({ ...v, description })} placeholder="عن ماذا؟" placeholderTextColor={JOB.faint} style={[input, { minHeight: 80 }]} multiline />
      <TextInput value={v.deadline} onChangeText={(deadline) => setV({ ...v, deadline })} placeholder="الموعد النهائي (2026-12-31)" placeholderTextColor={JOB.faint} style={input} />
      <Pressable onPress={save} style={{ padding: 15, borderRadius: 16, backgroundColor: JOB.text, alignItems: 'center' }}>
        <T w="bold" color="#000">
          إنشاء المشروع
        </T>
      </Pressable>
    </Sheet>
  );
}
