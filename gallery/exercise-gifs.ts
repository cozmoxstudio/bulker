/**
 * The exercise picture.
 *
 * Built here from the CC0 set's own start and end frames: each exercise's two
 * poses, held in turn, at 360x360. His Drive GIFs are kept under
 * assets/exercises/reference/ as the reference they were asked to be — they are
 * 180x180, so they are the check on the position, not the picture in the app.
 *
 * Each GIF is 180x180 and animated. On a phone the card shows the first frame:
 * React Native's Image does not animate GIFs on Android without a native module
 * (expo-image), and adding one was not possible in this build. On web it animates.
 */
export const exerciseGifs: Record<string, number> = {
  '0047': require('./assets/exercises/anim/0047.gif'),
  '0085': require('./assets/exercises/anim/0085.gif'),
  '0175': require('./assets/exercises/anim/0175.gif'),
  '0178': require('./assets/exercises/anim/0178.gif'),
  '0180': require('./assets/exercises/anim/0180.gif'),
  '0194': require('./assets/exercises/anim/0194.gif'),
  '0227': require('./assets/exercises/anim/0227.gif'),
  '0318': require('./assets/exercises/anim/0318.gif'),
  '0327': require('./assets/exercises/anim/0327.gif'),
  '0410': require('./assets/exercises/anim/0410.gif'),
  '0472': require('./assets/exercises/anim/0472.gif'),
  '0577': require('./assets/exercises/anim/0577.gif'),
  '0585': require('./assets/exercises/anim/0585.gif'),
  '0586': require('./assets/exercises/anim/0586.gif'),
  '0599': require('./assets/exercises/anim/0599.gif'),
  '0602': require('./assets/exercises/anim/0602.gif'),
  '0603': require('./assets/exercises/anim/0603.gif'),
  '0652': require('./assets/exercises/anim/0652.gif'),
  '0739': require('./assets/exercises/anim/0739.gif'),
  '0743': require('./assets/exercises/anim/0743.gif'),
  '0773': require('./assets/exercises/anim/0773.gif'),
  '0811': require('./assets/exercises/anim/0811.gif'),
  '1372': require('./assets/exercises/anim/1372.gif'),
};
