#!/usr/bin/env python3
"""Build the 24 CC0 exercise GIFs from local `<id>-start/end.webp` frame pairs.

See exercise-gif-regions.json for the pinned source revision, source paths and
hand-placed coordinates for both poses in the square 360px output. Exercises
with an empty region list keep the animation without a highlight.

The highlight is a transparent wash, not a painted shape: the pose's own
shading, creases and rim light stay visible under it, its strength follows the
local luminance, and the edge fades out instead of cutting. 0227 uses a traced
outline of the pectoral (the `traces` block) because its ellipse marks read as
two circles; every other marked exercise keeps its ellipse coordinates.

Use Pillow, NumPy and SciPy to run.
"""
import argparse
import json
import struct
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import distance_transform_edt, gaussian_filter

ROOT = Path(__file__).resolve().parent.parent
S = 360
SS = 8                          # supersampling for the traced outline
RED = (214, 42, 34)
HUE = np.array([214.0, 42.0, 34.0])
STRENGTH = 0.72                 # how far the wash pulls a pixel toward red
FEATHER, FORM, LUMMOD = 2.6, 0.5, 0.6
GREY, NRED = 200, 56

SPEC = json.loads(Path(__file__).with_name('exercise-gif-regions.json').read_text())
REGIONS = SPEC['exercises']
TRACES = SPEC.get('traces', {})


def load(path):
    with Image.open(path) as source:
        im = source.convert('RGB')
    w, h = im.size
    s = min(w, h)
    left, top = (w - s) // 2, (h - s) // 2
    return im.crop((left, top, left + s, top + s)).resize((S, S), Image.Resampling.LANCZOS)


def body_mask(im):
    lum = np.array(im).astype(int).mean(axis=2)
    threshold = max(20, float(np.percentile(lum, 55)) + 8)
    mask = Image.fromarray(((lum > threshold) * 255).astype(np.uint8))
    return np.asarray(mask.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.2))) / 255.0


def ellipse(cx, cy, rx, ry, angle):
    mask = Image.new('L', (S, S))
    ImageDraw.Draw(mask).ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=255)
    return mask.rotate(angle, resample=Image.Resampling.BICUBIC, center=(cx, cy))


def catmull(points, n=16):
    """Closed Catmull-Rom spline through the traced points."""
    P = [points[-1]] + list(points) + [points[0], points[1]]
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = [np.array(P[j], dtype=float) for j in (i - 1, i, i + 1, i + 2)]
        for k in range(n):
            t = k / n
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t
                              + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                              + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t))
    return out


def traced_mask(trace):
    mask = Image.new('L', (S * SS, S * SS))
    draw = ImageDraw.Draw(mask)
    for side in ('L', 'R'):
        points = trace.get(side) or []
        if len(points) > 2:
            draw.polygon([(x * SS, y * SS) for x, y in catmull(points)], fill=255)
    return np.asarray(mask.resize((S, S), Image.Resampling.LANCZOS), dtype=float) / 255.0


def coverage(im, marks, trace):
    """0..1 coverage of the muscle, before any softening."""
    body = body_mask(im)
    if trace:
        return traced_mask(trace) * body
    combined = np.zeros((S, S), dtype=float)
    for r in marks:
        combined = np.maximum(combined, np.asarray(ellipse(*r), dtype=float) / 255)
    return combined * body


def wash_alpha(im, marks, trace):
    a = coverage(im, marks, trace)
    if FORM:
        # pull the wash back from its own edge so it sinks into the form
        d = np.clip(distance_transform_edt(a > 0.5) / 3.5, 0, 1)
        a = a * (1 - FORM) + a * d * FORM
    if LUMMOD:
        # the wash is strongest where the drawing is lit and lets go in shadow
        rgb = np.asarray(im, dtype=float)
        lum = 0.2126 * rgb[:, :, 0] + 0.7152 * rgb[:, :, 1] + 0.0722 * rgb[:, :, 2]
        t = np.clip((gaussian_filter(lum, 1.2) - 70) / (190 - 70), 0, 1)
        a = a * ((1 - LUMMOD) + LUMMOD * (0.35 + 0.65 * t))
    return np.clip(gaussian_filter(a, FEATHER), 0, 1)


def tint(im, alpha, strength=STRENGTH):
    """Lay the red over the untouched frame, keeping its own light and shade."""
    src = np.asarray(im, dtype=float)
    lum = 0.2126 * src[:, :, 0] + 0.7152 * src[:, :, 1] + 0.0722 * src[:, :, 2]
    k = 0.45 + 0.55 * np.clip((lum - 60) / (210 - 60), 0, 1)
    hl = 0.2126 * HUE[0] + 0.7152 * HUE[1] + 0.0722 * HUE[2]
    target = np.clip((k * lum)[:, :, None] * (HUE / hl), 0, 255)
    w = (alpha * strength)[:, :, None]
    return np.clip(np.round(src * (1 - w) + target * w), 0, 255).astype(np.uint8)


def make_palette():
    """Grey ramp plus a pure-red ramp, for the frames that carry no wash."""
    grey = bytes(round(k * 255 / (GREY - 1)) for k in range(GREY) for _ in range(3))
    red = bytes(round(c * (0.35 + 0.65 * k / (NRED - 1))) for k in range(NRED) for c in RED)
    return grey + red


def wash_palette():
    """The palette the approved transparent frames were encoded with.

    A washed pixel is a pale red-grey that the plain grey+red ramp cannot hold:
    it would fall back to the nearest grey and the mark would disappear. This
    table carries the grey ramp, a red ramp at every wash weight, and the
    source's blue rim light, and is kept byte for byte so the shipped frames
    match the ones signed off.
    """
    return np.frombuffer(bytes.fromhex(SPEC['wash_palette']), dtype=np.uint8).reshape(256, 3)


PALETTE = make_palette()
WASH = wash_palette()


def index_frame(im, alpha):
    lum = np.asarray(im.convert('L'), dtype=float)
    grey = np.round(lum / 255 * (GREY - 1))
    effective = lum + (255 - lum) * (1 - np.minimum(alpha / 0.72, 1)) * 0.5
    red = GREY + np.round(effective / 255 * (NRED - 1))
    return np.clip(np.where(alpha > 0.02, red, grey), 0, 255).astype(np.uint8)


def quantise(rgb, palette):
    """Nearest entry per pixel, green weighted, a chunk of rows at a time."""
    weight = np.array([2, 4, 3], dtype=np.int64)
    flat = rgb.reshape(-1, 3).astype(np.int64)
    table = np.asarray(palette, dtype=np.int64)
    out = np.empty(len(flat), dtype=np.uint8)
    for i in range(0, len(flat), 8192):
        chunk = flat[i:i + 8192]
        dist = (((chunk[:, None, :] - table[None, :, :]) ** 2) * weight).sum(axis=2)
        out[i:i + 8192] = dist.argmin(axis=1)
    return out.reshape(rgb.shape[:2])


def encode_indices(indices):
    """Pack 8-bit GIF palette indices into GIF LZW sub-blocks."""
    clear, stop, limit = 256, 257, 4096
    table = {bytes([n]): n for n in range(clear)}
    next_code, width = 258, 9
    packed = bytearray()
    acc, available = 0, 0

    def write(code):
        nonlocal acc, available
        acc |= code << available
        available += width
        while available >= 8:
            packed.append(acc & 255)
            acc >>= 8
            available -= 8

    write(clear)
    prefix = b''
    for index in indices:
        byte = bytes([index])
        candidate = prefix + byte
        if candidate in table:
            prefix = candidate
            continue
        write(table[prefix])
        if next_code < limit:
            table[candidate] = next_code
            next_code += 1
            if next_code > (1 << width) and width < 12:
                width += 1
        else:
            write(clear)
            table = {bytes([n]): n for n in range(clear)}
            next_code, width = 258, 9
        prefix = byte
    if prefix:
        write(table[prefix])
    write(stop)
    if available:
        packed.append(acc & 255)
    blocks = bytearray()
    for offset in range(0, len(packed), 255):
        block = packed[offset:offset + 255]
        blocks.append(len(block))
        blocks.extend(block)
    blocks.append(0)
    return blocks


def as_bytes(palette):
    if isinstance(palette, (bytes, bytearray)):
        return bytes(palette)
    return np.clip(np.asarray(palette), 0, 255).astype(np.uint8).tobytes()


def save_gif(path, frames, palette):
    table = as_bytes(palette)
    data = bytearray(b'GIF89a' + struct.pack('<HHBBB', S, S, 0xF7, 0, 0) + table)
    data.extend(b'\x21\xff\x0bNETSCAPE2.0\x03\x01\x00\x00\x00')
    for frame in frames:
        data.extend(b'\x21\xf9\x04' + struct.pack('<BHBB', 0x04, 90, 0, 0))
        data.extend(b'\x2c' + struct.pack('<HHHHB', 0, 0, S, S, 0) + b'\x08')
        data.extend(encode_indices(frame.tobytes()))
    data.extend(b'\x3b')
    path.write_bytes(data)


def build(mid, start_path, end_path, out_path):
    spec = REGIONS[mid]
    trace = TRACES.get(mid) or {}
    poses = ('start', 'end')
    images = (load(start_path), load(end_path))
    marks = (spec['start'], spec['end'])
    traces = (trace.get('start'), trace.get('end'))
    washed = any(m for m in marks) or any(t for t in traces)
    if washed:
        palette = WASH
        frames = tuple(quantise(tint(im, wash_alpha(im, m, t)), palette)
                       for im, m, t in zip(images, marks, traces))
    else:
        palette = PALETTE
        frames = tuple(index_frame(im, np.zeros((S, S), dtype=float)) for im in images)
    rgb_palette = np.frombuffer(as_bytes(palette), dtype=np.uint8).reshape(-1, 3)
    for frame, mark, tr in zip(frames, marks, traces):
        red = rgb_palette[frame, 0].astype(int) - rgb_palette[frame, 2].astype(int)
        if bool((red > 20).any()) != bool(mark or tr):
            raise ValueError(f'{mid}: encoded highlight does not match the pose map')
    save_gif(out_path, frames, palette)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('frames_dir', type=Path)
    parser.add_argument('out_dir', type=Path, nargs='?', default=ROOT / 'gallery/assets/exercises/anim')
    args = parser.parse_args()
    pairs = [(mid, args.frames_dir / f'{mid}-start.webp', args.frames_dir / f'{mid}-end.webp') for mid in sorted(REGIONS)]
    missing = [str(path) for _, start, end in pairs for path in (start, end) if not path.is_file()]
    if missing:
        parser.error('missing source frames: ' + ', '.join(missing))
    args.out_dir.mkdir(parents=True, exist_ok=True)
    for mid, start, end in pairs:
        build(mid, start, end, args.out_dir / f'{mid}.gif')
    marked = sum(bool(spec['start'] or spec['end'] or TRACES.get(mid)) for mid, spec in REGIONS.items())
    print(f'Built {len(pairs)} GIFs; {len(pairs) - marked} deliberately left unmarked.')


if __name__ == '__main__':
    main()
