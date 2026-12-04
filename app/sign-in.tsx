import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Pressable, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Glow } from '@/components/job';
import { T } from '@/components/ui';
import { signIn, signInWithGoogle, signUp } from '@/lib/auth';
import { font, JOB } from '@/lib/theme';

const field = { backgroundColor: JOB.card, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 13, color: JOB.text, fontFamily: font.regular, fontSize: 15, textAlign: 'left' as const, writingDirection: 'ltr' as const, borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' };

export default function SignIn() {
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok?: boolean } | null>(null);

  async function submit() {
    if (!email.includes('@') || password.length < 6) {
      setMsg({ text: 'اكتب إيميل صحيح وكلمة مرور 6 أحرف على الأقل.' });
      return;
    }
    setBusy(true);
    setMsg(null);
    const { data, error } = mode === 'in' ? await signIn(email, password) : await signUp(email, password);
    setBusy(false);
    if (error) {
      setMsg({ text: error.message === 'Invalid login credentials' ? 'الإيميل أو كلمة المرور غلط.' : error.message });
      return;
    }
    if (mode === 'up' && !data.session) {
      setMsg({ text: 'تم إنشاء الحساب. افتح الإيميل وأكّد الحساب، ثم سجّل الدخول.', ok: true });
      setMode('in');
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: JOB.bg }}>
      <Glow />
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: 'center', padding: 22, gap: 26 }}>
        <View style={{ alignItems: 'center', gap: 14 }}>
          <Image source={require('@/assets/design/job-logo.png')} style={{ width: 170, height: 50 }} resizeMode="contain" />
          <T size={15} color={JOB.sub} center>
            يومك ومشاريعك وعاداتك في مكان واحد.
          </T>
        </View>
        <View style={{ gap: 12 }}>
          <Pressable
            disabled={busy}
            onPress={async () => {
              setBusy(true);
              setMsg(null);
              const r = await signInWithGoogle();
              setBusy(false);
              if (r.error) setMsg({ text: r.error.includes('provider is not enabled') ? 'دخول Google غير مفعّل بعد.' : r.error });
            }}
            style={({ pressed }) => ({ height: 52, borderRadius: 16, backgroundColor: JOB.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, opacity: pressed || busy ? 0.7 : 1 })}
          >
            <Ionicons name="logo-google" size={19} color="#fff" />
            <T size={15} w="bold">
              المتابعة بحساب Google
            </T>
          </Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 4 }}>
            <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.08)' }} />
            <T size={12} color={JOB.faint}>
              أو بالإيميل
            </T>
            <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.08)' }} />
          </View>
          <View style={{ flexDirection: 'row', padding: 4, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.06)' }}>
            {(
              [
                ['in', 'تسجيل الدخول'],
                ['up', 'حساب جديد'],
              ] as const
            ).map(([k, l]) => (
              <Pressable key={k} onPress={() => setMode(k)} style={{ flex: 1, paddingVertical: 9, borderRadius: 999, alignItems: 'center', backgroundColor: mode === k ? JOB.text : 'transparent' }}>
                <T size={14} w="semibold" color={mode === k ? '#000' : JOB.text}>
                  {l}
                </T>
              </Pressable>
            ))}
          </View>
          <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="name@example.com" placeholderTextColor={JOB.faint} style={field} />
          <TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="••••••" placeholderTextColor={JOB.faint} style={field} onSubmitEditing={submit} />
          {msg && (
            <T size={13} color={msg.ok ? JOB.em : JOB.rose}>
              {msg.text}
            </T>
          )}
          <Pressable onPress={submit} disabled={busy} style={({ pressed }) => ({ height: 52, borderRadius: 16, backgroundColor: JOB.em, alignItems: 'center', justifyContent: 'center', opacity: pressed || busy ? 0.75 : 1, shadowColor: JOB.em, shadowOpacity: 0.5, shadowRadius: 16, elevation: 8 })}>
            <T size={16} w="bold" color="#06120c">
              {busy ? '…' : mode === 'in' ? 'دخول' : 'إنشاء حساب'}
            </T>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
