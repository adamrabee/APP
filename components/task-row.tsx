import { Pressable, View } from 'react-native';
import { mins, t12 } from '@/components/job';
import { Check, T, tap } from '@/components/ui';
import { type Block } from '@/lib/agenda';
import { JOB } from '@/lib/theme';

const kindColor: Record<string, string> = { task: JOB.em, work: JOB.violet, study: JOB.blue, slot: JOB.blue, prayer: JOB.amber };

export function TaskRow({ b }: { b: Block }) {
  const col = kindColor[b.kind];
  return (
    <Pressable onPress={b.open} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 18, backgroundColor: JOB.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', opacity: b.done ? 0.5 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] })}>
      {b.toggle ? <Check on={b.done} onPress={() => (tap(), b.toggle!())} color={col} /> : <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: col }} />}
      <View style={{ flex: 1 }}>
        <T size={15} w="semibold" strike={b.done} lines={1}>
          {b.title}
        </T>
        <T size={12} color={b.late ? JOB.rose : JOB.sub}>
          {[b.late ? 'متأخرة' : null, b.start !== null ? t12(b.start) : null, b.sub, b.kind === 'study' ? mins(b.dur) : null].filter(Boolean).join(' · ') || 'بدون موعد'}
        </T>
      </View>
    </Pressable>
  );
}
