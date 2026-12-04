import { Ionicons } from '@expo/vector-icons';
import { router, Tabs, usePathname } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { T, tap, type IconName } from '@/components/ui';
import { useRows } from '@/lib/db';
import { rescheduleAll } from '@/lib/notify';
import { JOB } from '@/lib/theme';

// JOB navigation: Home, Tasks, Projects, Habits, Calendar, Notes.
// Work, Study and "me" stay as screens, reached from the ≡ menu.
type Href = '/' | '/tasks' | '/projects' | '/habits' | '/calendar' | '/notes';
const tabs: { name: string; title: string; icon: IconName; on: IconName; href: Href }[] = [
  { name: 'index', title: 'الرئيسية', icon: 'home-outline', on: 'home', href: '/' },
  { name: 'tasks', title: 'المهام', icon: 'checkbox-outline', on: 'checkbox', href: '/tasks' },
  { name: 'projects', title: 'المشاريع', icon: 'folder-outline', on: 'folder', href: '/projects' },
  { name: 'habits', title: 'العادات', icon: 'grid-outline', on: 'grid', href: '/habits' },
  { name: 'calendar', title: 'التقويم', icon: 'calendar-outline', on: 'calendar', href: '/calendar' },
  { name: 'notes', title: 'الملاحظات', icon: 'document-text-outline', on: 'document-text', href: '/notes' },
];
const hidden = ['work', 'study', 'me'];

export default function TabsLayout() {
  useNotificationsSync();
  return (
    <View style={{ flex: 1, backgroundColor: JOB.bg }}>
      <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: JOB.bg } }} tabBar={(p: any) => <TabBar {...p} />}>
        {tabs.map((t) => (
          <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title }} />
        ))}
        {hidden.map((n) => (
          <Tabs.Screen key={n} name={n} options={{ href: null }} />
        ))}
      </Tabs>
      <Fab />
    </View>
  );
}

function TabBar({ state }: { state: any }) {
  const insets = useSafeAreaInsets();
  const current = state.routes[state.index]?.name;
  return (
    <View
      style={{
        position: 'absolute',
        left: 12,
        right: 12,
        bottom: 10 + insets.bottom,
        height: 64,
        borderRadius: 28,
        backgroundColor: 'rgba(20,24,22,0.94)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.07)',
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        paddingHorizontal: 4,
        shadowColor: '#000',
        shadowOpacity: 0.5,
        shadowRadius: 24,
        shadowOffset: { width: 0, height: 12 },
        elevation: 14,
      }}
    >
      {tabs.map((t) => {
        const focused = current === t.name;
        return (
          <Pressable
            key={t.name}
            onPress={() => {
              tap();
              if (!focused) router.navigate(t.href);
            }}
            style={{ alignItems: 'center', gap: 2, paddingVertical: 6, paddingHorizontal: 7, borderRadius: 16, backgroundColor: focused ? 'rgba(52,211,153,0.14)' : 'transparent', minWidth: 50 }}
          >
            <Ionicons name={focused ? t.on : t.icon} size={20} color={focused ? JOB.em : JOB.faint} />
            <T size={10} w="medium" color={focused ? JOB.text : JOB.faint} lh={1.3}>
              {t.title}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Glowing + : a pill centred above the bar on Home, a round button elsewhere. */
function Fab() {
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const home = path === '/';
  return (
    <Pressable
      accessibilityLabel="إضافة سريعة"
      onPress={() => {
        tap();
        router.push('/quick-add');
      }}
      style={({ pressed }) => ({
        position: 'absolute',
        bottom: 86 + insets.bottom,
        ...(home ? { alignSelf: 'center' as const, width: 68, height: 40, borderRadius: 999 } : { left: 20, width: 54, height: 54, borderRadius: 27 }),
        backgroundColor: '#121614',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.16)',
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ scale: pressed ? 0.9 : 1 }],
        shadowColor: JOB.em,
        shadowOpacity: 0.55,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 6 },
        elevation: 10,
        zIndex: 10,
      })}
    >
      <Ionicons name="add" size={24} color="#FFFFFF" />
    </Pressable>
  );
}

/** Keep local notifications in step with the data they depend on. */
function useNotificationsSync() {
  const settings = useRows('notification_settings');
  const habits = useRows('habits');
  const tasks = useRows('tasks');
  const subjects = useRows('subjects');
  const slots = useRows('study_slots');
  const products = useRows('products');
  const profile = useRows('profiles');
  useEffect(() => {
    const t = setTimeout(() => rescheduleAll().catch(() => {}), 1500);
    return () => clearTimeout(t);
  }, [settings, habits, tasks, subjects, slots, products, profile]);
}
