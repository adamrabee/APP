import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { Sheet, T, tap, type IconName } from '@/components/ui';
import { JOB } from '@/lib/theme';

/** Everything that isn't a tab: the existing app sections stay one tap away. */
const items: { title: string; icon: IconName; href: Href; tint: string }[] = [
  { title: 'النشاط', icon: 'pulse-outline', href: '/activity', tint: JOB.em },
  { title: 'الشغل', icon: 'briefcase-outline', href: '/work', tint: JOB.violet },
  { title: 'المذاكرة', icon: 'school-outline', href: '/study', tint: JOB.blue },
  { title: 'العبادة', icon: 'moon-outline', href: '/worship', tint: JOB.amber },
  { title: 'me', icon: 'person-outline', href: '/me', tint: JOB.rose },
  { title: 'التركيز', icon: 'timer-outline', href: '/focus', tint: JOB.lime },
  { title: 'الأهداف', icon: 'flag-outline', href: '/goals', tint: JOB.orange },
  { title: 'الفلوس', icon: 'wallet-outline', href: '/money', tint: JOB.em },
  { title: 'الجيم', icon: 'barbell-outline', href: '/gym', tint: JOB.rose },
  { title: 'مراجعة الأسبوع', icon: 'stats-chart-outline', href: '/weekly-review', tint: JOB.violet },
  { title: 'بحث', icon: 'search-outline', href: '/search', tint: JOB.sub },
  { title: 'الإعدادات', icon: 'settings-outline', href: '/settings', tint: JOB.sub },
];

export function useJobMenu() {
  const [open, setOpen] = useState(false);
  const node = (
    <Sheet visible={open} onClose={() => setOpen(false)}>
      <Image source={require('@/assets/design/job-logo.png')} style={{ width: 92, height: 27, marginBottom: 4 }} resizeMode="contain" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {items.map((it) => (
          <Pressable
            key={it.title}
            onPress={() => {
              tap();
              setOpen(false);
              router.push(it.href);
            }}
            style={({ pressed }) => ({ width: '31%', paddingVertical: 14, borderRadius: 18, alignItems: 'center', gap: 8, backgroundColor: JOB.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', transform: [{ scale: pressed ? 0.95 : 1 }] })}
          >
            <View style={{ width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: it.tint + '26' }}>
              <Ionicons name={it.icon} size={19} color={it.tint} />
            </View>
            <T size={12} w="medium">
              {it.title}
            </T>
          </Pressable>
        ))}
      </View>
    </Sheet>
  );
  return { node, open: () => setOpen(true) };
}
