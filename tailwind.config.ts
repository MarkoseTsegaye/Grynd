import type { Config } from 'tailwindcss';
import { buildTailwindFontSize } from './src/shared/theme/typography';
import { colors } from './src/shared/theme/colors';
import { spacing, layout } from './src/shared/theme/spacing';
import { radii, radius } from './src/shared/theme/radii';

/**
 * Colours, spacing and radii are derived from `src/shared/theme/*` rather than
 * restated here. The palette used to exist twice — once in this file and once
 * in colors.ts — with nothing keeping the two in step.
 *
 * Spacing and borderRadius go through `extend`, so Tailwind's default numeric
 * scales still work and no existing class breaks. The named keys below are what
 * new code should use: `px-gutter` rather than `px-5`, `rounded-card` rather
 * than guessing between `rounded-lg` and `rounded-xl`.
 */
export default {
  content: ['./app/**/*.{js,ts,jsx,tsx}', './src/**/*.{js,ts,jsx,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors,
      spacing: {
        hair: `${spacing.hair}px`,
        gutter: `${layout.screenGutter}px`,
        card: `${layout.cardPadding}px`,
        'card-gap': `${layout.cardGap}px`,
        'row-gap': `${layout.rowGap}px`,
        'sheet-bottom': `${layout.sheetBottom}px`,
        'scroll-bottom': `${layout.scrollBottom}px`,
        tap: `${layout.minTapTarget}px`,
      },
      minHeight: {
        tap: `${layout.minTapTarget}px`,
      },
      minWidth: {
        tap: `${layout.minTapTarget}px`,
      },
      borderRadius: {
        control: `${radius.control}px`,
        card: `${radius.card}px`,
        sheet: `${radius.sheet}px`,
        pill: `${radii.full}px`,
      },
      fontFamily: {
        sans: ['Inter_400Regular', 'System'],
        'sans-medium': ['Inter_500Medium', 'System'],
        'sans-bold': ['Inter_700Bold', 'System'],
        mono: ['JetBrainsMono_400Regular', 'Courier'],
        'mono-bold': ['JetBrainsMono_700Bold', 'Courier'],
      },
      fontSize: buildTailwindFontSize(),
    },
  },
  plugins: [],
} satisfies Config;
