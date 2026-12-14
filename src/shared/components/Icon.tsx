import React, { type ComponentProps } from 'react';
import { Platform } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { SymbolView, type SFSymbol } from 'expo-symbols';
import { colors } from '../theme/colors';

type ColorToken = keyof typeof colors;
type MaterialName = ComponentProps<typeof MaterialCommunityIcons>['name'];

/**
 * Every icon the app uses: its Material Community name, which web and Android
 * draw, and the SF Symbol that iOS draws instead.
 *
 * The app drew Material (Android's design language) everywhere, including on
 * iPhone next to native headers. This table is the whole migration, because
 * every icon already went through this one component.
 *
 * It is also the allow-list. `IconName` is its keys, so using an icon that is
 * not here is a type error rather than a silent fall back to Material on iOS.
 * `satisfies` checks both sides: each key must be a real Material glyph and
 * each value a real SF Symbol (expo-symbols types every symbol name).
 */
export const ICONS = {
  // navigation and chrome
  home: 'house.fill',
  'home-outline': 'house',
  'format-list-checks': 'list.bullet.rectangle.fill',
  'format-list-bulleted': 'list.bullet.rectangle',
  'trending-up': 'chart.line.uptrend.xyaxis',
  'calendar-month': 'calendar.circle.fill',
  'calendar-month-outline': 'calendar',
  cog: 'gearshape.fill',
  'cog-outline': 'gearshape',
  'chevron-right': 'chevron.right',
  'chevron-down': 'chevron.down',
  'chevron-up': 'chevron.up',
  'menu-down': 'arrowtriangle.down.fill',
  'menu-up': 'arrowtriangle.up.fill',
  close: 'xmark',
  'close-circle': 'xmark.circle.fill',
  check: 'checkmark',
  'check-circle': 'checkmark.circle.fill',
  'check-circle-outline': 'checkmark.circle',
  plus: 'plus',
  'plus-circle': 'plus.circle.fill',
  'plus-circle-outline': 'plus.circle',
  'drag-vertical': 'line.3.horizontal',
  'sort-variant': 'line.3.horizontal.decrease',
  'swap-horizontal': 'arrow.left.arrow.right',
  'pencil-outline': 'pencil',
  'trash-can-outline': 'trash',
  share: 'square.and.arrow.up',
  download: 'square.and.arrow.down',
  'cloud-upload-outline': 'icloud.and.arrow.up',
  'backspace-outline': 'delete.left',
  'alert-circle-outline': 'exclamationmark.circle',
  'account-remove': 'person.crop.circle.badge.minus',
  'account-check': 'person.crop.circle.badge.checkmark',
  'account-circle-outline': 'person.crop.circle',
  'arrow-up': 'arrow.up',
  'arrow-down': 'arrow.down',
  minus: 'minus',
  restart: 'arrow.counterclockwise',
  'gesture-swipe-left': 'hand.draw',

  // workout
  dumbbell: 'dumbbell.fill',
  'play-circle-outline': 'play.circle',
  'arrow-right-circle-outline': 'arrow.right.circle',
  pause: 'pause.fill',
  'timer-outline': 'timer',
  'progress-clock': 'clock.arrow.circlepath',
  'flag-checkered': 'flag.checkered',
  fire: 'flame.fill',
  gauge: 'gauge.with.dots.needle.50percent',
  'note-text-outline': 'note.text',
  trophy: 'trophy.fill',
  'sync-circle': 'arrow.triangle.2.circlepath.circle',
  sleep: 'moon.zzz.fill',

  // progress and history
  'chart-line': 'chart.xyaxis.line',
  'scale-bathroom': 'scalemass.fill',
  'clipboard-text-outline': 'list.clipboard',

  // split glyphs (src/features/splits/lib/splitGlyph.ts)
  'arm-flex': 'figure.strengthtraining.traditional',
  'arm-flex-outline': 'figure.arms.open',
  'weight-lifter': 'figure.strengthtraining.functional',
  'human-handsdown': 'figure.stand',
  kettlebell: 'figure.cross.training',
  human: 'figure.core.training',
  'run-fast': 'figure.run',
} as const satisfies Partial<Record<MaterialName, SFSymbol>>;

export type IconName = keyof typeof ICONS;

interface Props {
  name: IconName;
  size: number;
  color: ColorToken;
}

export function Icon({ name, size, color }: Props) {
  const tint = colors[color];
  const material = <MaterialCommunityIcons name={name} size={size} color={tint} />;

  // Web and Android keep Material. SymbolView would render its fallback there
  // anyway; branching here keeps the PWA's render path exactly as it was.
  if (Platform.OS !== 'ios') return material;

  return (
    <SymbolView
      name={ICONS[name]}
      size={size}
      tintColor={tint}
      type="monochrome"
      fallback={material}
    />
  );
}
