import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Glow } from '@/components/job';
import { Btn, input } from '@/components/job-sheets';
import { confirm, T } from '@/components/ui';
import { signOut } from '@/lib/auth';
import { resetJob, setCfg, useJob, type Cfg } from '@/lib/job-store';
import { JOB } from '@/lib/theme';

/** Settings: your name, haptics, reduce motion, weekly review, account. */
export default function Settings() {
  const db = useJob();
  const [name, setName] = useState(db.cfg.name);
  const toggles: [keyof Cfg, string][] = [
    ['hap', 'الاهتزاز عند اللمس'],
    ['rm', 'تقليل الحركة'],
    ['wk', 'مراجعة أسبوعية يوم الأحد'],
  ];
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: JOB.bg }} edges={['top']}>
      <Glow strength={0.5} />
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 80, gap: 12 }} keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => router.back()} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' }}>
          <Ionicons name="chevron-forward" size={16} color={JOB.sub} />
          <T size={13} color={JOB.sub}>
            رجوع
          </T>
        </Pressable>
        <View>
          <T size={12} color={JOB.sub}>
            التفضيلات
          </T>
          <T size={30} w="bold" lh={1.25}>
            الإعدادات
          </T>
        </View>
        <Card>
          <T size={12} w="semibold" color={JOB.sub}>
            اسمك
          </T>
          <TextInput value={name} onChangeText={(v) => (setName(v), setCfg({ name: v }))} placeholder="اكتب اسمك" placeholderTextColor={JOB.faint} style={input} />
        </Card>
        {toggles.map(([k, l]) => (
          <Card key={k} row>
            <T style={{ flex: 1 }}>{l}</T>
            <Switch value={!!db.cfg[k]} onValueChange={(v) => setCfg({ [k]: v ? 1 : 0 })} trackColor={{ true: JOB.em, false: '#333' }} thumbColor="#fff" />
          </Card>
        ))}
        <Card>
          <T size={13} color={JOB.sub} lh={1.7}>
            بياناتك محفوظة على هذا الجهاز ومربوطة بحسابك. JOB v1.0
          </T>
        </Card>
        <Btn ghost icon="log-out-outline" text="تسجيل الخروج" onPress={() => confirm('تسجيل الخروج من الحساب؟', () => signOut())} />
        <Btn danger icon="refresh-outline" text="مسح كل البيانات" onPress={() => confirm('مسح كل المشاريع والمهام والعادات والملاحظات من هذا الجهاز؟ لا يمكن التراجع.', resetJob)} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Card({ children, row }: { children: React.ReactNode; row?: boolean }) {
  return <View style={{ padding: 16, borderRadius: 20, backgroundColor: JOB.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', gap: 10, ...(row ? { flexDirection: 'row', alignItems: 'center' } : {}) }}>{children}</View>;
}
