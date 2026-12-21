import re

# --- tokens: palette back to the brand values + JetBrains Mono for numerals ---
p = 'src/theme/tokens.ts'
s = open(p).read()

old_block = """  canvasDeep: '#05070A',
  gradientTop: '#0C2133',
  gradientMid: '#0A1622',
  /** Gradient colour at 40% down the screen: the seam a full-bleed hero fades into. */
  gradientSeam: '#10283A',
  gradientBottom: '#050A0F',
  /** Light glass: chips, small overlays, tab-bar buttons. */
  glassFill: 'rgba(255, 255, 255, 0.14)',
  /** Content panels: darker than the chips, so the hierarchy holds. */
  glassFillPanel: 'rgba(255, 255, 255, 0.08)',
  glassBorder: 'rgba(159, 178, 194, 0.22)',
  /** Glass over the page field rather than over photography, e.g. the tab bar. */
  glassFillDark: 'rgba(16, 26, 36, 0.72)',
  glassHighlight: 'rgba(255, 255, 255, 0.18)',"""

new_block = """  canvasDeep: '#14171A',
  gradientTop: '#252B30',
  gradientMid: '#191D21',
  /** Gradient colour at 40% down the screen: the seam a full-bleed hero fades into. */
  gradientSeam: '#1C1F22',
  gradientBottom: '#15181B',
  /** Light glass: chips, small overlays, tab-bar buttons. Steel Slate, high alpha. */
  glassFill: 'rgba(59, 73, 84, 0.86)',
  /** Content panels: the same Steel Slate, low alpha, so they sit darker than chips. */
  glassFillPanel: 'rgba(59, 73, 84, 0.46)',
  glassBorder: 'rgba(184, 190, 196, 0.16)',
  /** Glass over the page field rather than over photography, e.g. the tab bar. */
  glassFillDark: 'rgba(28, 31, 34, 0.82)',
  glassHighlight: 'rgba(244, 245, 246, 0.14)',"""

assert old_block in s
s = s.replace(old_block, new_block, 1)

old_fonts = """export const fonts = {
  /** Alan Sans Black — headlines and hero numerals. */
  display: 'AlanSans',
  /** Alan Sans Bold — counters, scores, tabular figures. */
  numerals: 'AlanSans-Bold',"""
new_fonts = """export const fonts = {
  /** Alan Sans Black — headlines. */
  display: 'AlanSans',
  /** JetBrains Mono Medium (OFL) — every number, per the brand style guide. */
  numerals: 'JetBrainsMono',
  /** JetBrains Mono Medium, named explicitly where a number is set apart. */
  mono: 'JetBrainsMono',"""
assert old_fonts in s
s = s.replace(old_fonts, new_fonts, 1)
open(p, 'w').write(s)
print('tokens ok')

# --- surface.tsx: no bloom by default, no glow on the FAB ---
p = 'src/components/surface.tsx'
s = open(p).read()
old = """  const layers =
    glowWidth === undefined && glowOpacity === undefined
      ? GLOW_LAYERS"""
new = """  // No bloom by default: the style guide forbids glow outright. The accent
  // stroke carries the ring; a caller that wants the old bloom passes
  // glowOpacity explicitly.
  const layers =
    glowWidth === undefined && glowOpacity === undefined
      ? []"""
assert old in s
s = s.replace(old, new, 1)
old = """              shadowColor: t.color.accent,
              shadowOpacity: 0.55,
              shadowRadius: 18,
              shadowOffset: { width: 0, height: 6 },
              elevation: 12,
              borderWidth: 2,
              borderColor: 'rgba(255,255,255,0.18)',"""
new = """              borderWidth: 2,
              borderColor: 'rgba(244, 245, 246, 0.14)',"""
assert old in s
s = s.replace(old, new, 1)
open(p, 'w').write(s)
print('surface ok')
