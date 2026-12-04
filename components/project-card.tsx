import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { GradientBg, MONTHS } from '@/components/job';
import { T, tap } from '@/components/ui';
import { parseYmd } from '@/lib/dates';
import { projStats, type Project } from '@/lib/job-store';

export const PTABS = ['overview', 'tasks', 'notes', 'ideas', 'milestones', 'resources', 'activity'] as const;
export type PTab = (typeof PTABS)[number];

/** Gradient "digital card" of a project, with three round shortcuts. */
export function ProjectCard({ p, big }: { p: Project; big?: boolean }) {
  const st = projStats(p);
  const open = (tab: PTab = 'overview') => {
    tap();
    if (big) router.setParams({ tab });
    else router.push({ pathname: '/project/[id]', params: { id: p.id, tab } });
  };
  const dl = p.dl ? parseYmd(p.dl) : null;
  return (
    <Pressable
      disabled={big}
      onPress={() => open()}
      style={({ pressed }) => ({ minHeight: big ? 230 : 170, borderRadius: 30, padding: 18, justifyContent: 'space-between', gap: 12, transform: [{ scale: pressed ? 0.97 : 1 }], shadowColor: p.c1, shadowOpacity: 0.45, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 10 })}
    >
      <GradientBg c1={p.c1} c2={p.c2} id={p.id} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
          <Ionicons name={p.i as keyof typeof Ionicons.glyphMap} size={big ? 22 : 18} color={p.ink} />
          <T size={big ? 26 : 19} w="semibold" color={p.ink} lines={2} style={{ flex: 1 }}>
            {p.n}
          </T>
        </View>
        <View style={{ paddingVertical: 5, paddingHorizontal: 11, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.16)' }}>
          <T size={12} w="medium" color={p.ink}>
            {st.pct >= 100 && st.n ? 'مكتمل' : p.s || 'نشط'}
          </T>
        </View>
      </View>
      {big && (p.d || dl) ? (
        <T size={14} color={p.ink} style={{ opacity: 0.85 }}>
          {p.d}
          {dl ? `${p.d ? '\n' : ''}الموعد النهائي ${dl.getDate()} ${MONTHS[dl.getMonth()]}` : ''}
        </T>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(
            [
              ['arrow-up-outline', 'overview', 'فتح المشروع'],
              ['checkbox-outline', 'tasks', 'المهام'],
              ['create-outline', 'notes', 'الملاحظات'],
            ] as const
          ).map(([icon, tab, label]) => (
            <Pressable key={tab} accessibilityLabel={label} onPress={() => open(tab)} style={({ pressed }) => ({ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(6,22,16,0.3)', transform: [{ scale: pressed ? 0.82 : 1 }] })}>
              <Ionicons name={icon} size={17} color="#fff" style={icon === 'arrow-up-outline' ? { transform: [{ rotate: '-45deg' }] } : undefined} />
            </Pressable>
          ))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <T size={13} w="medium" color={p.ink}>
            {st.n} مهام
          </T>
          <View style={{ width: 76, height: 28, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.2)', overflow: 'hidden', justifyContent: 'center', alignItems: 'center' }}>
            <View style={{ position: 'absolute', start: 0, top: 0, bottom: 0, width: `${st.pct}%`, backgroundColor: 'rgba(255,255,255,0.45)', borderRadius: 999 }} />
            <T size={12} w="semibold" color={p.ink}>
              {st.pct}%
            </T>
          </View>
        </View>
      </View>
    </Pressable>
  );
}
