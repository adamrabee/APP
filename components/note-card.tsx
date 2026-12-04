import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { T } from '@/components/ui';
import { pc, type Note } from '@/lib/job-store';
import { JOB } from '@/lib/theme';

/** Note tile: colour edge, pin, title, preview, tag and project. */
export function NoteCard({ n }: { n: Note }) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/note/[id]', params: { id: n.id } })}
      style={({ pressed }) => ({ flex: 1, minHeight: 130, padding: 14, borderRadius: 20, backgroundColor: n.c + '17', borderWidth: 1, borderColor: n.c + '40', gap: 6, transform: [{ scale: pressed ? 0.97 : 1 }] })}
    >
      <T size={15} w="semibold" lines={2}>
        {n.pin ? '📌 ' : ''}
        {n.t || 'بدون عنوان'}
      </T>
      <T size={13} color={n.b ? JOB.sub : JOB.faint} lines={3} lh={1.6} style={{ flex: 1 }}>
        {n.b || 'ملاحظة فارغة'}
      </T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        <Tag text={n.g} color={n.c} />
        {!!n.p && <Tag text={pc(n.p).n} />}
      </View>
    </Pressable>
  );
}
const Tag = ({ text, color }: { text: string; color?: string }) => (
  <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: color ? color + '26' : 'rgba(255,255,255,0.07)' }}>
    <T size={11} w="semibold" color={color ?? JOB.sub}>
      {text}
    </T>
  </View>
);

/** Two-column grid of note tiles. */
export function NoteGrid({ notes }: { notes: Note[] }) {
  const rows: Note[][] = [];
  for (let i = 0; i < notes.length; i += 2) rows.push(notes.slice(i, i + 2));
  return (
    <View style={{ gap: 10 }}>
      {rows.map((r) => (
        <View key={r[0].id} style={{ flexDirection: 'row', gap: 10 }}>
          {r.map((n) => (
            <NoteCard key={n.id} n={n} />
          ))}
          {r.length === 1 && <View style={{ flex: 1 }} />}
        </View>
      ))}
    </View>
  );
}
