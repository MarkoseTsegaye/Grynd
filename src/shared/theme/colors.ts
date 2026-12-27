export const colors = {
  // "Slate" surface ramp: a cooler, slightly bluish near-black ground stepping
  // up to raised controls. Depth is carried by the ramp plus the hairline
  // overlays below (a lit top edge on cards), not by glow.
  'surface-0': '#0E0E12',
  'surface-1': '#17171B',
  'surface-2': '#212127',
  'text-primary': '#ECEAE6',
  'text-secondary': '#908B86',
  'text-disabled': '#3D3B38',
  accent: '#E8FF47',
  'accent-dim': '#B8CC2E',
  // Translucent accent wash for a selected/active surface (e.g. the tab bar's
  // active indicator) — reads as "lit" without the full accent fill.
  'accent-surface': 'rgba(232,255,71,0.14)',
  success: '#3ECF6A',
  danger: '#FF4C4C',
  warning: '#FFB020',
  // White overlays for card borders — `hairline` for the outline, `-strong`
  // for the brighter top edge that reads as light catching the card.
  hairline: 'rgba(255,255,255,0.06)',
  'hairline-strong': 'rgba(255,255,255,0.11)',
} as const;
