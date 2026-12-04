import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Enter, Glow, JEmpty, RoundBtn } from '@/components/job';
import { useSheets } from '@/components/job-sheets';
import { ProjectCard } from '@/components/project-card';
import { T } from '@/components/ui';
import { useJob } from '@/lib/job-store';
import { JOB } from '@/lib/theme';

/** Projects: stacked gradient cards (motion reference). */
export default function Projects() {
  const db = useJob();
  const sheets = useSheets();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: JOB.bg }} edges={['top']}>
      <Glow strength={0.55} />
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 170, gap: 16 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <T size={12} color={JOB.sub}>
              {db.P.length} مشاريع
            </T>
            <T size={30} w="bold" lh={1.25}>
              المشاريع
            </T>
          </View>
          <RoundBtn icon="add" onPress={sheets.newProject} label="مشروع جديد" />
        </View>
        {db.P.length === 0 && <JEmpty text="لا توجد مشاريع بعد. أنشئ أول مشروع وتابع تقدّمه هنا." action="مشروع جديد" onAction={sheets.newProject} />}
        {db.P.map((p, i) => (
          <Enter key={p.id} i={i}>
            <ProjectCard p={p} />
          </Enter>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
