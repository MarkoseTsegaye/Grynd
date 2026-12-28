import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Tabs } from 'expo-router';
import { Icon } from '../../src/shared/components/Icon';
import { colors } from '../../src/shared/theme/colors';
import { typography } from '../../src/shared/theme/typography';
import { layout } from '../../src/shared/theme/spacing';
import { shadow } from '../../src/shared/theme/elevation';
import { TAB_BAR_FLOATS } from '../../src/shared/hooks/useTabBarInset';

// React Navigation's BottomTabBar reserves `paddingBottom: insets.bottom`
// (~34 px on iOS) inside the tab bar for the safe-area/home-indicator area
// and then anchors icon+label to the top of the remaining content area. On
// iOS PWAs this produces two visible problems: (1) labels get clipped
// because the label font size was larger than the ~10 px React Navigation
// designs around, and its default content area (49 px) leaves too little
// room; (2) labels float high up with a wide dead strip between them and
// the physical bottom.
//
// Fix on web: shrink the paddingBottom to just enough home-indicator
// clearance (10 px), and anchor each tab item's content to the bottom
// (`justifyContent: 'flex-end'`) so labels sit right above that clearance
// instead of at the top of the content area. The body::after pseudo-element
// in +html.tsx paints the safe-area strip with the tab bar's surface-1
// color so the visual continues to the physical bottom edge.
//
// The label size is also pinned below typography.sizes.xs (14 px): that size
// does not fit a standard tab bar next to a 24 pt icon on any platform, which
// is what clipped the labels in half natively as well.
// These overrides only apply where a home indicator actually exists. React
// Navigation reserves `paddingBottom: insets.bottom` (~34 px on iOS) inside the
// bar and anchors icon+label to the top of what is left, which on an iOS PWA
// leaves the labels floating high above a dead strip. Shrinking that padding to
// a 10 px clearance and anchoring content to the bottom fixes it there.
//
// Applying the same thing with NO bottom inset (desktop, or a phone without an
// indicator) instead eats into the default 49 px bar and squeezes the labels to
// ~3 px — so it is gated on insets.bottom rather than on web alone.
const isWeb = Platform.OS === 'web';
// Labels were clipped ("Settinas", "Historv"). Measured on web: each tab item
// is 48 px with 5 px padding top and bottom, the icon block takes 28 of the
// remaining 38, and flex shrank the label into the last 10 px — under its 14 px
// line, with overflow hidden. `flexShrink: 0` lets it keep its full line height,
// spilling 4 px into the item's bottom padding, which leaves the bar height and
// the PWA inset handling below untouched.
const TAB_LABEL_FONT_SIZE = typography.sizes['3xs'];
const TAB_LABEL_LINE_HEIGHT = typography.lineHeights['3xs'];

// Web/PWA: the bar becomes a floating rounded pill (the Slate look) — inset
// from the edges, rounded, lifted off the bottom with a shadow and the hairline
// top-highlight. iOS keeps its blurred floating bar; Android keeps the opaque
// bar. Kept non-absolute so React Navigation still reserves its space and scene
// content clears it without manual inset maths.
const WEB_PILL_GAP = 6;
const WEB_PILL_HEIGHT = 60;
const WEB_PILL_RADIUS = 22;
// React Navigation's BottomTabBar adds `paddingBottom: spacing/2 + insets.bottom`
// inside the bar. On a home-indicator device that pushes the icons to the top of
// our fixed-height pill and, with our own marginBottom, double-counts the safe
// area so the bar floats far too high. We override the inner vertical padding to
// a small symmetric value so the icons stay centred, and clear the indicator
// once via marginBottom.
const WEB_PILL_PAD = 8;

// The selected tab gets a translucent accent pill behind its icon (a Material-3
// style active indicator), so the current tab reads at a glance beyond the
// icon/label colour swap.
const tabIconStyles = StyleSheet.create({
  wrap: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 999,
  },
  active: {
    backgroundColor: colors['accent-surface'],
  },
});

function TabBarIcon({ focused, children }: { focused: boolean; children: React.ReactNode }) {
  return <View style={[tabIconStyles.wrap, focused && tabIconStyles.active]}>{children}</View>;
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const webPillBottom = (insets.bottom || 0) + WEB_PILL_GAP;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        // iOS: translucent, blurred and floating, as iOS's own tab bars are —
        // tab screens pad their scroll content by useTabBarInset() so the last
        // row clears it. Web and Android keep the opaque bar unchanged.
        tabBarStyle: TAB_BAR_FLOATS
          ? {
              position: 'absolute',
              backgroundColor: 'transparent',
              borderTopColor: colors['surface-2'],
            }
          : isWeb
          ? {
              marginHorizontal: layout.screenGutter,
              marginBottom: webPillBottom,
              height: WEB_PILL_HEIGHT,
              // Override RN's `spacing/2 + insets.bottom` so the icons stay
              // centred in the pill and the safe area isn't counted twice.
              paddingTop: WEB_PILL_PAD,
              paddingBottom: WEB_PILL_PAD,
              borderRadius: WEB_PILL_RADIUS,
              borderWidth: 1,
              borderColor: colors.hairline,
              borderTopColor: colors['hairline-strong'],
              backgroundColor: colors['surface-1'],
              ...shadow('floating'),
            }
          : {
              backgroundColor: colors['surface-1'],
              borderTopColor: colors['surface-2'],
            },
        tabBarBackground: TAB_BAR_FLOATS
          ? () => (
              <BlurView
                tint="systemChromeMaterialDark"
                intensity={100}
                style={StyleSheet.absoluteFill}
              />
            )
          : undefined,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors['text-secondary'],
        tabBarLabelStyle: {
          fontFamily: typography.fonts.sansMedium,
          fontSize: TAB_LABEL_FONT_SIZE,
          lineHeight: TAB_LABEL_LINE_HEIGHT,
          flexShrink: 0,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarLabel: 'Home',
          tabBarIcon: ({ focused }) => (
            <TabBarIcon focused={focused}>
              <Icon
                name={focused ? 'home' : 'home-outline'}
                size={24}
                color={focused ? 'accent' : 'text-secondary'}
              />
            </TabBarIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="splits"
        options={{
          title: 'Splits',
          tabBarLabel: 'Splits',
          tabBarIcon: ({ focused }) => (
            <TabBarIcon focused={focused}>
              <Icon
                name={focused ? 'format-list-checks' : 'format-list-bulleted'}
                size={24}
                color={focused ? 'accent' : 'text-secondary'}
              />
            </TabBarIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="trends"
        options={{
          title: 'Weight',
          tabBarLabel: 'Weight',
          tabBarIcon: ({ focused }) => (
            <TabBarIcon focused={focused}>
              <Icon
                name={'scale-bathroom'}
                size={24}
                color={focused ? 'accent' : 'text-secondary'}
              />
            </TabBarIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'History',
          tabBarLabel: 'History',
          tabBarIcon: ({ focused }) => (
            <TabBarIcon focused={focused}>
              <Icon
                name={focused ? 'calendar-month' : 'calendar-month-outline'}
                size={24}
                color={focused ? 'accent' : 'text-secondary'}
              />
            </TabBarIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarLabel: 'Settings',
          tabBarIcon: ({ focused }) => (
            <TabBarIcon focused={focused}>
              <Icon
                name={focused ? 'cog' : 'cog-outline'}
                size={24}
                color={focused ? 'accent' : 'text-secondary'}
              />
            </TabBarIcon>
          ),
        }}
      />
    </Tabs>
  );
}
