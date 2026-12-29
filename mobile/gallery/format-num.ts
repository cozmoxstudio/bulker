/**
 * The one number formatter the gallery screens import.
 *
 * It is a re-export of the design system's `num()`, which is the app's single digit switch
 * (`mobile/lib/i18n/format.ts`, DIGIT_SYSTEM). Nothing here decides the digit system: the switch does.
 */
export { num, formatInt, formatDate, countUnit, type CountKind } from '../lib/i18n/format.ts';
