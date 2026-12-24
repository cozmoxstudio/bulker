#!/usr/bin/env python3
"""
Build the exercise GIFs, with the target muscle marked.

Source frames: the CC0 set (github.com/hitmanrepo/open-exercise-illustrations),
one start and one end image per exercise. Output: a 360x360 two-frame GIF, each
pose held, looping.

The red is a per-exercise region, authored in the frame's own coordinates and
intersected with the figure's silhouette, so it cannot spill onto the background.
Two layers (wide feathered + tighter core) keep it reading as a working area
rather than a sticker.

REGIONS below is the whole authoring surface: (cx, cy, rx, ry, angle) in a 360x360
frame. 'core' is the tighter inner layer; 'flag' marks the exercises where the
target is occluded by clothing or the far side of the body, so the placement is
inferred from the pose rather than seen.
"""
import os, sys, json, glob
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

S = 360
RED = np.array([214, 42, 34], dtype=float)

# cx, cy, rx, ry, angle — outer and core ellipses per media id
REGIONS = {
    # the clavicular band across the top of the chest, tilted with the torso:
    # small enough to read as the working area and not as "the torso is red"
    '0047': {'outer': [(172, 160, 27, 8, 15), (191, 167, 17, 7, 15)], 'core': [], 'flag': None},
    # the rest are authored the same way once the sample is approved
}

FLAGGED = {
    '0085': 'hamstrings under the shorts, far side of the thigh',
    '0410': 'glute of the trailing leg, partly behind the bench',
    '0472': 'abs in a hanging pose, torso foreshortened',
    '0586': 'hamstrings behind the thigh on a bench',
    '0599': 'hamstrings under the seat',
    '0739': 'quads behind the sled platform',
    '0743': 'quads under the sled, deep squat',
    '0773': 'calves at the very bottom of the frame',
    '0811': 'glutes and hamstrings behind the bar path',
}


def load(path, size=S):
    im = Image.open(path).convert('RGB')
    w, h = im.size
    s = min(w, h)
    return im.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s)).resize((size, size), Image.LANCZOS)


def body_mask(im):
    # pale figure, dark studio ground. Dilated and softened: eroding it (as the first
    # version did) tore bites out of the patch wherever the ellipse crossed the edge.
    lum = np.array(im).astype(int).mean(axis=2)
    return Image.fromarray(((lum > 135) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.2))


def ellipse(cx, cy, rx, ry, angle):
    """Place the ellipse at (cx, cy) and rotate it about its own centre.

    The earlier version drew at the canvas centre and cropped a fixed window, so
    cx/cy were ignored and every patch landed at (180, 180) - the middle of the
    torso - however the region was written.
    """
    m = Image.new('L', (S, S), 0)
    ImageDraw.Draw(m).ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=255)
    return m.rotate(angle, resample=Image.BICUBIC, center=(cx, cy))


def paint(im, regions, alpha, feather):
    """
    Multiply, not a flat fill: the mannequin's own light and shadow stay visible
    through the patch, which is the difference between a highlight and a sticker.

    The mask is clipped to the figure before and after the blur, so the edge is a
    gradient inside the body and nothing lands on the bench.
    """
    base = np.array(im).astype(float)
    mask = Image.new('L', (S, S), 0)
    for r in regions:
        mask = Image.fromarray(np.maximum(np.array(mask), np.array(ellipse(*r))))
    body = np.array(body_mask(im)).astype(float) / 255.0
    a = (np.array(mask).astype(float) / 255.0) * body
    a = np.array(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(feather))).astype(float) / 255.0
    a = a * body * alpha
    shade = base * RED / 255.0
    return Image.fromarray((base * (1 - a[..., None]) + shade * a[..., None]).clip(0, 255).astype(np.uint8))


def build(mid, start_path, end_path, out_path):
    spec = REGIONS.get(mid)
    if not spec:
        raise SystemExit(f'no region authored for {mid}')
    def mark(im):
        out = paint(im, spec['outer'], 0.72, 6)
        return paint(out, spec['core'], 0.72, 6) if spec['core'] else out
    a = mark(load(start_path))
    b = mark(load(end_path))
    a.save(out_path, save_all=True, append_images=[b], duration=[900, 900], loop=0, optimize=True, disposal=2)
    return out_path


if __name__ == '__main__':
    frames_dir = sys.argv[1] if len(sys.argv) > 1 else '/tmp/cc0full'
    out_dir = sys.argv[2] if len(sys.argv) > 2 else 'gallery/assets/exercises/anim'
    os.makedirs(out_dir, exist_ok=True)
    built = 0
    for start in sorted(glob.glob(os.path.join(frames_dir, '*-start.webp'))):
        mid = os.path.basename(start).split('-')[0]
        end = os.path.join(frames_dir, f'{mid}-end.webp')
        if not os.path.exists(end) or mid not in REGIONS:
            continue
        build(mid, start, end, os.path.join(out_dir, f'{mid}.gif'))
        built += 1
    print(f'built {built} gifs; {len(FLAGGED)} exercises flagged as approximate')
