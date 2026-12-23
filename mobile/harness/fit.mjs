/**
 * Downscale a screenshot to the width the delivery pipeline actually shows.
 *
 * The viewer renders a wide PNG by cropping its right edge, not by scaling it, so a
 * 780 px shot arrived with ~26 CSS px missing and a label read as «سم» instead of
 * «الاسم». Shrinking to 728 keeps the whole frame.
 */
import { execFileSync } from 'node:child_process';
import { statSync } from 'node:fs';

export function fit(path) {
  try {
    const before = statSync(path).size;
    execFileSync('python3', ['-c', `
import sys
from PIL import Image
p = sys.argv[1]
im = Image.open(p)
if im.width > 728:
    h = round(im.height * 728 / im.width)
    im.resize((728, h), Image.LANCZOS).save(p)
`, path]);
    return { path, before, after: statSync(path).size };
  } catch (e) {
    return { path, error: String(e).slice(0, 120) };
  }
}
