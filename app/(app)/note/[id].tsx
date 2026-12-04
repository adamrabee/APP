import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { JEmpty } from '@/components/job';
import { confirm, T } from '@/components/ui';
import { get, remove, update, useRows } from '@/lib/db';
import { font, JOB } from '@/lib/theme';

/** Note editor: autosaves while you type; an untouched empty note is cleaned up on leave. */
export default function NoteEditor() {
  const { id, table = 'work_notes' } = useLocalSearchParams<{ id: string; table?: 'notes' | 'work_notes' }>();
  useRows(table);
  useRows('subjects');
  const n = get(table, id);
  const [title, setTitle] = useState<string>(n?.title ?? '');
  const [body, setBody] = useState<string>(n?.body ?? '');
  const latest = useRef({ title, body });
  latest.current = { title, body };
  useEffect(() => {
    setTitle(n?.title ?? '');
    setBody(n?.body ?? '');
  }, [n?.id]);
  // remove a brand-new note left empty
  useEffect(
    () => () => {
      const v = latest.current;
      if (!v.title.trim() && !v.body.trim() && get(table, id)) remove(table, id);
    },
    [table, id],
  );
  if (!n) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: JOB.bg, padding: 20 }}>
        <JEmpty text="الملاحظة غير موجودة." action="رجوع" onAction={() => router.back()} />
      </SafeAreaView>
    );
  }
  const save = (patch: { title?: string; body?: string }) => update(table, n.id, { ...patch, updated_at: new Date().toISOString() });
  const tag = table === 'notes' ? get('subjects', n.subject_id)?.name ?? 'دراسة' : 'عام';
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: JOB.bg }} edges={['top']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 8 }}>
        <Pressable onPress={() => router.back()} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Ionicons name="chevron-forward" size={16} color={JOB.sub} />
          <T size={13} color={JOB.sub}>
            الملاحظات
          </T>
        </Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <T size={12} color={JOB.em}>
            {tag} · محفوظ ✓
          </T>
          <Pressable
            hitSlop={10}
            onPress={() =>
              confirm('حذف الملاحظة؟', () => {
                remove(table, n.id);
                router.back();
              })
            }
          >
            <Ionicons name="trash-outline" size={18} color={JOB.rose} />
          </Pressable>
        </View>
      </View>
      <ScrollView contentContainerStyle={{ padding: 18, paddingTop: 6, gap: 8, paddingBottom: 80 }} keyboardShouldPersistTaps="handled">
        <TextInput
          value={title}
          onChangeText={(v) => (setTitle(v), save({ title: v }))}
          placeholder="العنوان"
          placeholderTextColor={JOB.faint}
          style={{ color: JOB.text, fontFamily: font.bold, fontSize: 26, textAlign: 'right', paddingVertical: 6 }}
        />
        <TextInput
          value={body}
          onChangeText={(v) => (setBody(v), save({ body: v }))}
          placeholder="اكتب هنا…"
          placeholderTextColor={JOB.faint}
          multiline
          autoFocus={!n.title && !n.body}
          style={{ minHeight: 420, color: JOB.text, fontFamily: font.regular, fontSize: 16, lineHeight: 28, textAlign: 'right', textAlignVertical: 'top' }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
