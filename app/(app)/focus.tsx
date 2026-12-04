import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { Glow } from '@/components/job';
import { useSheets } from '@/components/job-sheets';
import { T, tap } from '@/components/ui';
import { today } from '@/lib/dates';
import { addFocus, job, pc, readFocus, tasksOf, timed, writeFocus, type FocusState } from '@/lib/job-store';
import { JOB } from '@/lib/theme';

const pad = (n: number) => String(Math.floor(n)).padStart(2, '0');

/** Focus mode: start, pause, resume, complete — survives closing the app. */
export default function Focus() {
  const { tid } = useLocalSearchParams<{ tid?: string }>();
  const sheets = useSheets();
  const [s, setS] = useState<FocusState | null>(null);

  useEffect(() => {
    readFocus().then((cur) => {
      const db = job();
      const t = tid ? db.T.find((x) => x.id === tid) : timed(today()).find((x) => x.k === 'session' && !x.d) || tasksOf(today()).find((x) => !x.d);
      let st = cur;
      if (!st || (tid && st.tid !== tid && !st.run && st.left === st.total)) st = { tid: t?.id || '', total: 25 * 60, left: 25 * 60, run: 0, at: 0 };
      writeFocus(st);
      setS(st);
    });
  }, [tid]);

  useEffect(() => {
    if (!s?.run) return;
    const iv = setInterval(() => {
      setS((cur) => {
        if (!cur || !cur.run) return cur;
        const left = Math.max(0, cur.left - (Date.now() - cur.at) / 1000);
        const n = { ...cur, left, at: Date.now() };
        writeFocus(n);
        return n;
      });
    }, 500);
    return () => clearInterval(iv);
  }, [s?.run]);

  useEffect(() => {
    if (s?.run && s.left <= 0) complete();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s?.left]);

  if (!s) return <View style={{ flex: 1, backgroundColor: JOB.bg }} />;
  const t = job().T.find((x) => x.id === s.tid);
  const p = pc(t?.p);
  const color = t ? p.c : JOB.em;
  const started = !!s.run || s.left < s.total;
  const update = (n: FocusState) => (writeFocus(n), setS(n));
  function complete() {
    const cur = s!;
    const min = Math.round((cur.total - cur.left) / 60);
    writeFocus(null);
    router.back();
    if (min >= 1) {
      addFocus(min, cur.tid);
      sheets.burst(`${min} د`, 'حُفظت جلسة التركيز');
    }
  }

  const size = 250;
  const r = (size - 8) / 2;
  const len = 2 * Math.PI * r;
  const frac = s.left / s.total;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: JOB.bg, alignItems: 'center', justifyContent: 'center', gap: 22, padding: 24 }}>
      <Glow strength={0.6} />
      <T size={12} color={JOB.sub} style={{ letterSpacing: 1 }}>
        وضع التركيز{t ? ` · ${p.n}` : ''}
      </T>
      <T size={18} w="semibold" center>
        {t?.t || 'عمل عميق'}
      </T>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} style={{ position: 'absolute' }}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.11)" strokeWidth={4} fill="none" />
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={4} fill="none" strokeDasharray={`${len} ${len}`} strokeDashoffset={len * frac} strokeLinecap="round" transform={`rotate(-90 ${size / 2} ${size / 2})`} />
        </Svg>
        <T size={58} w="semibold">
          {pad(s.left / 60)}:{pad(s.left % 60)}
        </T>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[15, 25, 50, 90].map((m) => (
          <Pressable key={m} disabled={started} onPress={() => (tap(), update({ ...s, total: m * 60, left: m * 60 }))} style={{ paddingVertical: 7, paddingHorizontal: 14, borderRadius: 999, opacity: started ? 0.4 : 1, backgroundColor: s.total === m * 60 ? JOB.text : 'rgba(255,255,255,0.07)' }}>
            <T size={13} w="semibold" color={s.total === m * 60 ? '#000' : JOB.text}>
              {m} د
            </T>
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Pressable onPress={() => (tap(), update({ ...s, run: s.run ? 0 : 1, at: Date.now() }))} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 12, paddingHorizontal: 26, borderRadius: 999, backgroundColor: JOB.text }}>
          <Ionicons name={s.run ? 'pause' : 'play'} size={16} color="#000" />
          <T w="bold" color="#000">
            {s.run ? 'إيقاف مؤقت' : started ? 'استئناف' : 'ابدأ'}
          </T>
        </Pressable>
        <Pressable onPress={() => (tap(), complete())} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 12, paddingHorizontal: 22, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.08)' }}>
          <Ionicons name="checkmark" size={16} color={JOB.text} />
          <T w="bold">إنهاء</T>
        </Pressable>
      </View>
      <T size={13} color={JOB.sub} onPress={() => (writeFocus(null), router.back())}>
        إنهاء بدون حفظ
      </T>
    </SafeAreaView>
  );
}
