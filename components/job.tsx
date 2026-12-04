/**
 * JOB design system: the pieces every JOB screen is built from.
 * Dark surfaces, an olive/emerald glow from the top, frameless date strips,
 * score rings, gradient "digital" project cards and square habit grids.
 */
import { Ionicons } from '@expo/vector-icons';
import { type ReactNode } from 'react';
import { Pressable, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { T, tap, type IconName } from '@/components/ui';
import { addDays, parseYmd, today, weekStart } from '@/lib/dates';
import { job, type Act } from '@/lib/job-store';
import { JOB } from '@/lib/theme';

export const WEEK_LETTERS = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س']; // by getDay(): Sun..Sat
export const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

/** 12-hour time with ص / م. */
export function t12(min: number, withSuffix = true) {
  const h = Math.floor(min / 60) % 24;
  const m = Math.round(min % 60);
  return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''}${withSuffix ? (h < 12 ? ' ص' : ' م') : ''}`;
}
export const t12range = (a: number, b: number) => `${t12(a, false)} – ${t12(b)}`;
export function mins(m: number) {
  if (m < 60) return `${m} د`;
  const h = Math.floor(m / 60);
  return `${h} س${m % 60 ? ` ${m % 60} د` : ''}`;
}

/** The olive / emerald light at the top of the screen (reference). */
export function Glow({ strength = 1 }: { strength?: number }) {
  const { width } = useWindowDimensions();
  const h = 520;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: h, opacity: strength }}>
      <Svg width={width} height={h}>
        <Defs>
          <RadialGradient id="gOl" cx="0.85" cy="0" rx="0.85" ry="0.75" fx="0.85" fy="0">
            <Stop offset="0" stopColor="#B0C440" stopOpacity="0.6" />
            <Stop offset="0.45" stopColor="#789632" stopOpacity="0.22" />
            <Stop offset="1" stopColor="#789632" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="gEm" cx="0.1" cy="0" rx="0.8" ry="0.7" fx="0.1" fy="0">
            <Stop offset="0" stopColor="#2E8C60" stopOpacity="0.45" />
            <Stop offset="1" stopColor="#2E8C60" stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id="gFade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#28462D" stopOpacity="0.35" />
            <Stop offset="1" stopColor="#28462D" stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width={width} height={h} fill="url(#gFade)" />
        <Rect x="0" y="0" width={width} height={h} fill="url(#gEm)" />
        <Rect x="0" y="0" width={width} height={h} fill="url(#gOl)" />
      </Svg>
    </View>
  );
}

/** Score ring: emerald arc, rose tip, number in the middle. value is 0–100. */
export function ScoreRing({ value, size = 34, stroke = 4, color = JOB.em, label }: { value: number; size?: number; stroke?: number; color?: string; label?: string | number }) {
  const r = (size - stroke) / 2;
  const len = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value || 0)) / 100;
  const a = v * 2 * Math.PI - Math.PI / 2;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.12)" strokeWidth={stroke} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeDasharray={`${len} ${len}`} strokeDashoffset={len * (1 - v)} strokeLinecap="round" transform={`rotate(-90 ${size / 2} ${size / 2})`} />
        {v > 0 && v < 1 && <Circle cx={size / 2 + r * Math.cos(a)} cy={size / 2 + r * Math.sin(a)} r={stroke * 0.45} fill={JOB.rose} />}
      </Svg>
      <T size={Math.max(10, size * 0.32)} w="bold" lh={1.1}>
        {label ?? Math.round(value)}
      </T>
    </View>
  );
}

/** Frameless week strip (no container): the selected day gets a soft light pill, today a red dot. */
export function WeekStrip({ selected, onPick, dotTop }: { selected: string; onPick: (d: string) => void; dotTop?: boolean }) {
  const start = weekStart(selected);
  const t = today();
  return (
    <View style={{ flexDirection: 'row', gap: 2 }}>
      {Array.from({ length: 7 }, (_, i) => {
        const d = addDays(start, i);
        const on = d === selected;
        return (
          <Pressable
            key={d}
            onPress={() => (tap(), onPick(d))}
            style={{ flex: 1, alignItems: 'center', paddingTop: 6, paddingBottom: 9, borderRadius: 12, backgroundColor: on ? 'rgba(255,255,255,0.12)' : 'transparent' }}
          >
            {d === t && dotTop && <View style={{ position: 'absolute', top: 4, start: '24%', width: 5, height: 5, borderRadius: 3, backgroundColor: JOB.red }} />}
            <T size={11} w="medium" color={JOB.sub} lh={1.3}>
              {WEEK_LETTERS[parseYmd(d).getDay()]}
            </T>
            <T size={15} w="semibold" color={on ? '#FFFFFF' : '#CDD3CE'} lh={1.3}>
              {parseYmd(d).getDate()}
            </T>
            {d === t && !dotTop && <View style={{ position: 'absolute', bottom: 3, width: 5, height: 5, borderRadius: 3, backgroundColor: JOB.red }} />}
          </Pressable>
        );
      })}
    </View>
  );
}

export const Handle = () => <View style={{ alignSelf: 'center', width: 30, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.22)', marginTop: 6 }} />;

/** Round translucent icon button (≡, timer, …). */
export function RoundBtn({ icon, onPress, size = 36, label }: { icon: IconName; onPress?: () => void; size?: number; label?: string }) {
  return (
    <Pressable
      accessibilityLabel={label}
      onPress={() => (tap(), onPress?.())}
      style={({ pressed }) => ({ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', transform: [{ scale: pressed ? 0.9 : 1 }] })}
    >
      <Ionicons name={icon} size={size * 0.5} color="#DFE4E0" />
    </Pressable>
  );
}

/** Small status pill with an icon (Warming up / Heavy / Good …). */
export function StatusPill({ icon, text, onPress, bright }: { icon?: IconName; text: string; onPress?: () => void; bright?: boolean }) {
  return (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' }}>
      {icon && <Ionicons name={icon} size={14} color="#CFD6D0" />}
      <T size={13} w="medium" color={bright ? '#FFFFFF' : '#D9DED9'} lh={1.3}>
        {text}
      </T>
    </Pressable>
  );
}

/** Enter animation wrapper (staggered fade-up). */
export function Enter({ i = 0, children, style }: { i?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View entering={job().cfg.rm ? undefined : FadeInDown.delay(i * 70).duration(420)} style={style}>
      {children}
    </Animated.View>
  );
}

/** Gradient "digital card" background (radial light → deep, two soft circles). */
export function GradientBg({ c1, c2, radius = 30, id }: { c1: string; c2: string; radius?: number; id: string }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: radius, overflow: 'hidden' }}>
      <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 200 100">
        <Defs>
          <RadialGradient id={`pc${id}`} cx="0" cy="0" rx="1.4" ry="1.6" fx="0" fy="0">
            <Stop offset="0" stopColor={c1} />
            <Stop offset="1" stopColor={c2} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="200" height="100" fill={`url(#pc${id})`} />
        <Circle cx="40" cy="105" r="80" fill="#FFFFFF" opacity={0.14} />
        <Circle cx="190" cy="-10" r="52" fill="#FFFFFF" opacity={0.11} />
      </Svg>
    </View>
  );
}

/** Square habit grid: 7 rows × N columns ending today. level(date) returns 0..4. */
export function SquareGrid({ color, days = 70, cols = 10, level, gap = 4 }: { color: string; days?: number; cols?: number; level: (d: string) => number; gap?: number }) {
  const t = today();
  const cells = Array.from({ length: days }, (_, i) => addDays(t, i - days + 1));
  const rows: string[][] = [];
  for (let i = 0; i < cells.length; i += cols) rows.push(cells.slice(i, i + cols));
  return (
    <View style={{ gap }}>
      {rows.map((r, ri) => (
        <View key={ri} style={{ flexDirection: 'row', gap }}>
          {r.map((d) => {
            const lv = level(d);
            return (
              <View
                key={d}
                style={{
                  flex: 1,
                  aspectRatio: 1,
                  borderRadius: 4,
                  backgroundColor: lv ? color : 'rgba(255,255,255,0.06)',
                  opacity: lv ? [0, 0.38, 0.62, 0.85, 1][lv] : 1,
                  borderWidth: d === t ? 1.5 : 0,
                  borderColor: 'rgba(255,255,255,0.75)',
                }}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** Section heading: small, gray, uppercase-feel, with an optional action. */
export function Head({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 }}>
      <T size={13} w="semibold" color={JOB.sub}>
        {title}
      </T>
      {action ? (
        <T size={13} w="medium" color={JOB.em} onPress={onAction}>
          {action}
        </T>
      ) : null}
    </View>
  );
}

/** Dashed empty state used by JOB screens. */
export function JEmpty({ text, action, onAction }: { text: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ padding: 22, borderRadius: 22, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.14)', alignItems: 'center', gap: 10 }}>
      <T size={13} color={JOB.sub} center lh={1.7}>
        {text}
      </T>
      {action ? (
        <Pressable onPress={onAction} style={{ paddingVertical: 7, paddingHorizontal: 14, borderRadius: 999, backgroundColor: JOB.text }}>
          <T size={13} w="semibold" color="#000">
            {action}
          </T>
        </Pressable>
      ) : null}
    </View>
  );
}

export const ACT_ICON: Record<Act['ic'], keyof typeof Ionicons.glyphMap> = { chk: 'checkmark', plus: 'add', rep: 'repeat', flag: 'flag', timer: 'timer-outline' };
export function ActText({ a, size = 14 }: { a: Act; size?: number }) {
  return (
    <T size={size} color="#8F9792" style={{ flex: 1 }} lh={1.45}>
      {a.a}
      <T size={size} w="semibold" color="#EEF1EE">
        {a.b}
      </T>
      {a.z}
    </T>
  );
}

