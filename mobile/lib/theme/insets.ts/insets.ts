import { useTokens } from './ThemeProvider';

/**
 * One spacing step between the last card and the tab bar.
 */
export const TAB_BAR_GAP = 16;

/**
 * How much bottom padding a tab screen's scroll needs so its last card clears the
 * floating tab bar.
 *
 * The bar is an overlay in the shell, so it takes no space in the layout: whatever a
 * screen leaves at the bottom of its scroll sits under it. Every screen used to write
 * that number itself, and one of them wrote it in the wrong branch: the steps screen
 * kept 24 while the other tabs used 96, and its Health Connect card ended up half
 * under the bar. Derived once, from the bar's own height, so it cannot drift again.
 *
 * The safe area is the shell's job: it pads the whole screen by insets.bottom and
 * anchors the bar above it, so this is bar + the bar's own bottom margin + one step.
 */
export function useTabBarInset(): number {
  const t = useTokens();
  return t.size.tabBar + t.space.md + TAB_BAR_GAP;
}
