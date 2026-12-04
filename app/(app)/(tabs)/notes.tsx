import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Enter, Glow, JEmpty, RoundBtn } from '@/components/job';
import { T, tap } from '@/components/ui';
import { relTime } from '@/lib/agenda';
import { get, insert, useRows } from '@/lib/db';
import { font, JOB } from '@/lib/theme';

const PIN_KEY = 'job.pinnedNotes';

type Item = { id: string; table: 'notes' | 'work_notes'; title: string; body: string; tag: string; ts: string };

/** Notes: everything you wrote — study notes and general/work notes — searchable, with local pins. */
export default function Notes() {
  const notes = useRows('notes');
  const work = useRows('work_notes');
  useRows('subjects');
  const [q, setQ] = useState('');
  const [tag, setTag] = useState<string | null>(null);
  const [pins, setPins] = useState<string[]>([]);
  useEffect(() => {
    AsyncStorage.getItem(PIN_KEY).then((v) => v && setPins(JSON.parse(v)));
  }, []);
  const togglePin = (id: string) => {
    tap();
    const next = pins.includes(id) ? pins.filter((p) => p !== id) : [...pins, id];
    setPins(next);
    AsyncStorage.setItem(PIN_KEY, JSON.stringify(next));
  };

  const items = useMemo<Item[]>(() => {
    const a: Item[] = notes.map((n) => ({ id: n.id, table: 'notes', title: n.title ?? '', body: n.body ?? '', tag: get('subjects', n.subject_id)?.name ?? 'دراسة', ts: n.updated_at ?? n.created_at }));
    const b: Item[] = work.map((n) => ({ id: n.id, table: 'work_notes', title: n.title ?? '', body: n.body ?? '', tag: 'عام', ts: n.updated_at ?? n.created_at }));
    return [...a, ...b].sort((x, y) => String(y.ts).localeCompare(String(x.ts)));
  }, [notes, work]);
  const tags = Array.from(new Set(items.map((i) => i.tag)));
  const s = q.trim().toLowerCase();
  const shown = items.filter((i) => (!tag || i.tag === tag) && (!s || (i.title + ' ' + i.body).toLowerCase().includes(s)));
  const pinned = shown.filter((i) => pins.includes(i.id));
  const rest = shown.filter((i) => !pins.includes(i.id));

  const create = () => {
    const row = insert('work_notes', { title: '', body: '', updated_at: new Date().toISOString() });
    if (row?.id) router.push({ pathname: '/note/[id]', params: { id: row.id, table: 'work_notes' } });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: JOB.bg }} edges={['top']}>
      <Glow strength={0.5} />
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 170, gap: 14 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <T size={12} color={JOB.sub}>
              {items.length} ملاحظة
            </T>
            <T size={30} w="bold" lh={1.25}>
              الملاحظات
            </T>
          </View>
          <RoundBtn icon="create-outline" onPress={create} label="ملاحظة جديدة" />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: JOB.card, borderRadius: 16, paddingHorizontal: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' }}>
          <Ionicons name="search" size={16} color={JOB.faint} />
          <TextInput value={q} onChangeText={setQ} placeholder="ابحث في ملاحظاتك…" placeholderTextColor={JOB.faint} style={{ flex: 1, paddingVertical: 12, color: JOB.text, fontFamily: font.regular, fontSize: 15, textAlign: 'right' }} />
        </View>
        {tags.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {[null, ...tags].map((t) => (
              <Pressable key={t ?? 'all'} onPress={() => (tap(), setTag(t))} style={{ paddingVertical: 7, paddingHorizontal: 14, borderRadius: 999, backgroundColor: tag === t ? JOB.em : 'rgba(255,255,255,0.07)' }}>
                <T size={13} w="semibold" color={tag === t ? '#06120c' : JOB.text}>
                  {t ?? 'الكل'}
                </T>
              </Pressable>
            ))}
          </ScrollView>
        )}
        {items.length === 0 && <JEmpty text="لا توجد ملاحظات بعد." action="اكتب ملاحظة" onAction={create} />}
        {items.length > 0 && shown.length === 0 && <JEmpty text="لا نتائج مطابقة." />}
        {pinned.length > 0 && (
          <T size={13} w="semibold" color={JOB.sub}>
            مثبّتة
          </T>
        )}
        {pinned.map((n, i) => (
          <Enter key={n.id} i={i}>
            <NoteCard n={n} pinned onPin={() => togglePin(n.id)} />
          </Enter>
        ))}
        {pinned.length > 0 && rest.length > 0 && (
          <T size={13} w="semibold" color={JOB.sub}>
            الكل
          </T>
        )}
        {rest.map((n, i) => (
          <Enter key={n.id} i={Math.min(i + pinned.length, 10)}>
            <NoteCard n={n} onPin={() => togglePin(n.id)} />
          </Enter>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function NoteCard({ n, pinned, onPin }: { n: Item; pinned?: boolean; onPin: () => void }) {
  const title = n.title.trim() || n.body.trim().split('\n')[0] || 'بدون عنوان';
  const preview = n.title.trim() ? n.body.trim() : n.body.trim().split('\n').slice(1).join(' ');
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/note/[id]', params: { id: n.id, table: n.table } })}
      style={({ pressed }) => ({ padding: 16, borderRadius: 22, backgroundColor: JOB.card, borderWidth: 1, borderColor: pinned ? JOB.em + '55' : 'rgba(255,255,255,0.06)', gap: 6, transform: [{ scale: pressed ? 0.98 : 1 }] })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <T size={16} w="semibold" lines={1} style={{ flex: 1 }}>
          {title}
        </T>
        <Pressable hitSlop={10} onPress={onPin}>
          <Ionicons name={pinned ? 'pin' : 'pin-outline'} size={16} color={pinned ? JOB.em : JOB.faint} />
        </Pressable>
      </View>
      {!!preview && (
        <T size={13} color={JOB.sub} lines={2} lh={1.6}>
          {preview}
        </T>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 }}>
        <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: 'rgba(52,211,153,0.12)' }}>
          <T size={11} w="semibold" color={JOB.em}>
            {n.tag}
          </T>
        </View>
        {!!n.ts && (
          <T size={11} color={JOB.faint}>
            {relTime(n.ts)}
          </T>
        )}
      </View>
    </Pressable>
  );
}
