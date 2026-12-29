/**
 * Geometry for the floating pill tab bar on web/PWA.
 *
 * Kept in one place so the tab bar itself (`app/(tabs)/_layout.tsx`), the
 * scroll-clearance hook (`useTabBarInset`), and anything that floats above the
 * bar (the active-workout banner) all agree on where the pill sits and how much
 * room it occupies.
 *
 * The pill is `position: absolute` on web, anchored to the bottom of the
 * full-height app container, so content scrolls behind it. Its bottom edge sits
 * at `webPillBottom`, which clears the home indicator on devices that have one
 * and floors at 12px elsewhere (desktop, regular Safari, phones without an
 * indicator).
 */
export const WEB_PILL_HEIGHT = 60;
export const WEB_PILL_RADIUS = 22;
export const WEB_PILL_PAD = 8;
export const WEB_PILL_MIN_BOTTOM = 12;

/** The pill's bottom offset from the physical screen bottom. */
export const webPillBottom = (insetBottom: number): number =>
  Math.max(WEB_PILL_MIN_BOTTOM, insetBottom);

/**
 * Total height the pill occupies measured from the physical bottom — the
 * clearance a tab screen's scroll content, the FAB, and the banner need so
 * nothing hides behind the bar.
 */
export const webTabBarInset = (insetBottom: number): number =>
  webPillBottom(insetBottom) + WEB_PILL_HEIGHT;
