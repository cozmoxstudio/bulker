/**
 * «افتح الشاشة دي على الحقل ده» — a request that survives the trip between screens.
 *
 * The router in App.tsx is `go(screen: ScreenName)`: it carries a destination and
 * nothing else, and widening it to carry params would touch every caller for one
 * case. So the intent is parked here, next to the navigation call, and the screen
 * that arrives reads it once on mount.
 *
 *   home:     requestFocus('weight'); go('profile');
 *   profile:  if (consumeFocus('weight')) openMeasurements();
 *
 * consumeFocus clears the request as it reads it, so a screen that is visited
 * later for another reason does not jump to a field nobody asked for.
 */

export type FocusTarget = 'weight' | 'stepsGoal' | 'weightGoal';

let pending: FocusTarget | null = null;

export function requestFocus(target: FocusTarget) {
  pending = target;
}

export function consumeFocus(target: FocusTarget): boolean {
  if (pending !== target) return false;
  pending = null;
  return true;
}

/** For tests and for a screen that wants to know without consuming. */
export function peekFocus(): FocusTarget | null {
  return pending;
}
