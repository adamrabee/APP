import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { JEmpty } from '@/components/job';
import { Btn } from '@/components/job-sheets';
import { Chips } from '@/components/task-row';
import { confirm, T, tap } from '@/components/ui';
import { delNote, job, NOTE_TAGS, pc, updNote, useJob } from '@/lib/job-store';
import { font, JOB } from '@/lib/theme';

/** Note editor: saves as you type; a note left completely empty is removed on leave. */
export default function NoteEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useJob();
  const n = db.N.find((x) => x.id === id);
  const [t, setT] = useState(n?.t ?? '');
  const [b, setB] = useState(n?.b ?? '');
  const [saving, setSaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(
    () => () => {
      const x = job().N.find((y) => y.id === id);
      if (x && !x.t.trim() && !x.b.trim()) delNote(id);
    },
    [id],
  );
  if (!n) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: JOB.bg, padding: 20 }}>
        <JEmpty text="الملاحظة غير موجودة." action="رجوع" onAction={() => router.back()} />
      </SafeAreaView>
    );
  }
  const up = (patch: { t?: string; b?: string }) => {
    updNote(n.id, patch);
    setSaving(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaving(false), 400);
  };
  const tags = NOTE_TAGS.includes(n.g) ? NOTE_TAGS : [n.g, ...NOTE_TAGS];
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: JOB.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 18, gap: 10, paddingBottom: 80 }} keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => router.back()} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' }}>
          <Ionicons name="chevron-forward" size={16} color={JOB.sub} />
          <T size={13} color={JOB.sub}>
            الملاحظات
          </T>
        </Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: n.c + '33' }}>
            <T size={12} w="semibold">
              {n.g}
              {n.p ? ` · ${pc(n.p).n}` : ''}
            </T>
          </View>
          <T size={12} color={JOB.sub}>
            {saving ? 'جارٍ الحفظ…' : 'محفوظ ✓'}
          </T>
        </View>
        <TextInput value={t} onChangeText={(v) => (setT(v), up({ t: v }))} placeholder="العنوان" placeholderTextColor={JOB.faint} style={{ color: JOB.text, fontFamily: font.bold, fontSize: 24, textAlign: 'right', paddingVertical: 4 }} />
        <TextInput
          value={b}
          onChangeText={(v) => (setB(v), up({ b: v }))}
          placeholder="ابدأ الكتابة"
          placeholderTextColor={JOB.faint}
          multiline
          autoFocus={!n.t && !n.b}
          style={{ minHeight: 320, color: JOB.text, fontFamily: font.regular, fontSize: 16, lineHeight: 28, textAlign: 'right', textAlignVertical: 'top' }}
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable onPress={() => (tap(), updNote(n.id, { pin: n.pin ? 0 : 1 }))} style={{ width: 38, height: 34, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: n.pin ? JOB.text : 'rgba(255,255,255,0.07)' }}>
            <Ionicons name={n.pin ? 'pin' : 'pin-outline'} size={16} color={n.pin ? '#000' : JOB.text} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Chips wrap={false} opts={tags.map((g) => [g, `#${g}`] as [string, string])} value={n.g} onPick={(g) => updNote(n.id, { g, c: g === 'فكرة' ? '#A3E635' : n.c })} />
          </View>
        </View>
        <Btn danger icon="trash-outline" text="حذف الملاحظة" onPress={() => confirm('حذف هذه الملاحظة؟', () => (delNote(n.id), router.back()))} />
      </ScrollView>
    </SafeAreaView>
  );
}
