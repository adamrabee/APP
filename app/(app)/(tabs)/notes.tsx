import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Glow, JEmpty, RoundBtn } from '@/components/job';
import { NoteGrid } from '@/components/note-card';
import { Chips } from '@/components/task-row';
import { T } from '@/components/ui';
import { addNote, pc, useJob } from '@/lib/job-store';
import { font, JOB } from '@/lib/theme';

/** Notes: search, tag filters, pinned first. */
export default function Notes() {
  const db = useJob();
  const [q, setQ] = useState('');
  const [f, setF] = useState('الكل');
  const s = q.trim().toLowerCase();
  const ls = db.N.filter((n) => (!s || `${n.t} ${n.b} ${n.g} ${n.p ? pc(n.p).n : ''}`.toLowerCase().includes(s)) && (f === 'الكل' || (f === 'مثبّتة' ? n.pin : n.g === f))).sort((a, b) => b.ts - a.ts);
  const tags = ['الكل', 'مثبّتة', ...new Set(db.N.map((n) => n.g))];
  const pin = ls.filter((n) => n.pin);
  const rest = f === 'مثبّتة' ? pin : ls.filter((n) => !n.pin);
  const create = () => router.push({ pathname: '/note/[id]', params: { id: addNote().id } });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: JOB.bg }} edges={['top']}>
      <Glow strength={0.5} />
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 170, gap: 12 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <T size={12} color={JOB.sub}>
              اكتب أي شيء
            </T>
            <T size={30} w="bold" lh={1.25}>
              الملاحظات
            </T>
          </View>
          <RoundBtn icon="add" onPress={create} label="ملاحظة جديدة" />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: JOB.card, borderRadius: 16, paddingHorizontal: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' }}>
          <Ionicons name="search" size={16} color={JOB.faint} />
          <TextInput value={q} onChangeText={setQ} placeholder="ابحث في الملاحظات والوسوم والمشاريع" placeholderTextColor={JOB.faint} style={{ flex: 1, paddingVertical: 12, color: JOB.text, fontFamily: font.regular, fontSize: 15, textAlign: 'right' }} />
        </View>
        <Chips wrap={false} opts={tags.map((t) => [t, t] as [string, string])} value={f} onPick={setF} />
        {pin.length > 0 && f !== 'مثبّتة' && (
          <>
            <T size={13} w="semibold" color={JOB.sub} style={{ marginTop: 6 }}>
              مثبّتة
            </T>
            <NoteGrid notes={pin} />
          </>
        )}
        {rest.length > 0 && (
          <>
            <T size={13} w="semibold" color={JOB.sub} style={{ marginTop: 6 }}>
              {f === 'مثبّتة' ? 'مثبّتة' : 'الأحدث'}
            </T>
            <NoteGrid notes={rest} />
          </>
        )}
        {ls.length === 0 && <JEmpty text={db.N.length ? 'لا توجد ملاحظات مطابقة.' : 'لا توجد ملاحظات بعد.'} action="ملاحظة جديدة" onAction={create} />}
      </ScrollView>
    </SafeAreaView>
  );
}
