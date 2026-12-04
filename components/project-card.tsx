import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { GradientBg, MONTHS } from '@/components/job';
import { T, tap } from '@/components/ui';
import { parseYmd } from '@/lib/dates';
import { type Row } from '@/lib/db';
import { PROJECT_GRADIENTS } from '@/lib/theme';

/** Each project keeps a stable colour from its position in the list. */
export const projectColor = (i: number) => PROJECT_GRADIENTS[i % PROJECT_GRADIENTS.length];

export function projectStats(p: Row, tasks: Row[]) {
  const pt = tasks.filter((t) => t.project_id === p.id);
  const done = pt.filter((t) => t.done).length;
  return { n: pt.length, done, pct: pt.length ? Math.round((done / pt.length) * 100) : 0 };
}

export function ProjectCard({ p, i, stats, big }: { p: Row; i: number; stats: { n: number; pct: number }; big?: boolean }) {
  const [c1, c2, ink] = projectColor(i);
  const open = (tab?: string) => {
    tap();
    router.push({ pathname: '/project/[id]', params: { id: p.id, tab: tab ?? 'overview', i: String(i) } });
  };
  const dl = p.deadline ? parseYmd(p.deadline) : null;
  return (
    <Pressable
      disabled={big}
      onPress={() => open()}
      style={({ pressed }) => ({
        minHeight: big ? 230 : 170,
        borderRadius: 30,
        padding: 18,
        justifyContent: 'space-between',
        gap: 12,
        transform: [{ scale: pressed ? 0.97 : 1 }],
        shadowColor: c1,
        shadowOpacity: 0.45,
        shadowRadius: 24,
        shadowOffset: { width: 0, height: 12 },
        elevation: 10,
      })}
    >
      <GradientBg c1={c1} c2={c2} id={p.id} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <T size={big ? 26 : 19} w="semibold" color={ink} lines={2} style={{ flex: 1 }}>
          {p.name}
        </T>
        <View style={{ paddingVertical: 5, paddingHorizontal: 11, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.16)' }}>
          <T size={12} w="medium" color={ink}>
            {stats.pct >= 100 ? 'مكتمل' : dl ? `${dl.getDate()} ${MONTHS[dl.getMonth()]}` : 'نشط'}
          </T>
        </View>
      </View>
      {big && p.description ? (
        <T size={14} color={ink} style={{ opacity: 0.85 }}>
          {p.description}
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
            <Pressable key={tab} accessibilityLabel={label} onPress={() => (big ? router.setParams({ tab }) : open(tab))} style={({ pressed }) => ({ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(6,22,16,0.3)', transform: [{ scale: pressed ? 0.82 : 1 }] })}>
              <Ionicons name={icon} size={17} color="#fff" style={icon === 'arrow-up-outline' ? { transform: [{ rotate: '-45deg' }] } : undefined} />
            </Pressable>
          ))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <T size={13} w="medium" color={ink}>
            {stats.n} مهام
          </T>
          <View style={{ width: 76, height: 28, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.2)', overflow: 'hidden', justifyContent: 'center', alignItems: 'center' }}>
            <View style={{ position: 'absolute', start: 0, top: 0, bottom: 0, width: `${stats.pct}%`, backgroundColor: 'rgba(255,255,255,0.45)', borderRadius: 999 }} />
            <T size={12} w="semibold" color={ink}>
              {stats.pct}%
            </T>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

