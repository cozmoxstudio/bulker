#!/usr/bin/env python3
"""Build the 24 CC0 exercise GIFs from local `<id>-start/end.webp` frame pairs.

See exercise-gif-regions.json for the pinned source revision, source paths and
region coordinates in the square 360px output. Use Pillow and NumPy to run.
"""
import argparse
import json
import struct
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
S = 360
RED = (214, 42, 34)
ALPHA = 0.72
GREY, NRED = 200, 56
REGIONS = json.loads(Path(__file__).with_name('exercise-gif-regions.json').read_text())['exercises']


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


def coverage(im, regions):
    body = body_mask(im)
    combined = np.zeros((S, S), dtype=float)
    for r in regions:
        mask = np.asarray(ellipse(*r), dtype=float) / 255 * body
        # Feather each shape separately so nearby spots don't turn into a band.
        radius = max(2.0, min(6.0, min(r[2], r[3]) / 3.0))
        feathered = Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius))
        combined = np.maximum(combined, np.asarray(feathered, dtype=float) / 255)
    return combined * body * ALPHA


def settle(start, end, regions):
    """Match local grey texture where there is no hand-authored end region."""
    start_l, end_l = (np.asarray(im.convert('L'), dtype=float) for im in (start, end))
    result = []
    half, reach = 34, 64
    for cx, cy, rx, ry, angle in regions:
        template = start_l[cy-half:cy+half, cx-half:cx+half]
        template = template - template.mean()
        template_norm = np.sqrt((template ** 2).sum()) + 1e-6
        best = (0.0, 0, 0)
        for dy in range(-reach, reach + 1, 2):
            for dx in range(-reach, reach + 1, 2):
                x, y = cx + dx, cy + dy
                if not (half <= x < S - half and half <= y < S - half):
                    continue
                tile = end_l[y-half:y+half, x-half:x+half]
                tile = tile - tile.mean()
                tile_norm = np.sqrt((tile ** 2).sum()) + 1e-6
                score = float((template * tile).sum() / (template_norm * tile_norm)) - 0.0015 * (abs(dx) + abs(dy))
                if score > best[0]:
                    best = (score, dx, dy)
        _, dx, dy = best
        result.append((cx + dx, cy + dy, rx, ry, angle))
    return result


def make_palette():
    # Reserve colour entries for red, even for small marks in dark poses.
    grey = bytes(round(k * 255 / (GREY - 1)) for k in range(GREY) for _ in range(3))
    red = bytes(round(c * (0.35 + 0.65 * k / (NRED - 1))) for k in range(NRED) for c in RED)
    return grey + red


PALETTE = make_palette()


def index_frame(im, alpha):
    lum = np.asarray(im.convert('L'), dtype=float)
    grey = np.round(lum / 255 * (GREY - 1))
    effective = lum + (255 - lum) * (1 - np.minimum(alpha / ALPHA, 1)) * 0.5
    red = GREY + np.round(effective / 255 * (NRED - 1))
    return np.clip(np.where(alpha > 0.02, red, grey), 0, 255).astype(np.uint8)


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


def save_gif(path, frames):
    data = bytearray(b'GIF89a' + struct.pack('<HHBBB', S, S, 0xF7, 0, 0) + PALETTE)
    data.extend(b'\x21\xff\x0bNETSCAPE2.0\x03\x01\x00\x00\x00')
    for frame in frames:
        data.extend(b'\x21\xf9\x04' + struct.pack('<BHBB', 0x04, 90, 0, 0))
        data.extend(b'\x2c' + struct.pack('<HHHHB', 0, 0, S, S, 0) + b'\x08')
        data.extend(encode_indices(frame.tobytes()))
    data.extend(b'\x3b')
    path.write_bytes(data)


def build(mid, start_path, end_path, out_path):
    spec = REGIONS[mid]
    start, end = load(start_path), load(end_path)
    end_regions = spec.get('end') or settle(start, end, spec['start'])
    frames = (index_frame(start, coverage(start, spec['start'])), index_frame(end, coverage(end, end_regions)))
    if any(not np.any(frame >= GREY) for frame in frames):
        raise ValueError(f'{mid}: no red in one or both poses')
    save_gif(out_path, frames)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('frames_dir', type=Path)
    parser.add_argument('out_dir', type=Path, nargs='?', default=ROOT / 'gallery/assets/exercises/anim')
    args = parser.parse_args()
    pairs = [(mid, args.frames_dir / f'{mid}-start.webp', args.frames_dir / f'{mid}-end.webp') for mid in sorted(REGIONS)]
    missing = [str(path) for _,start,end in pairs for path in (start,end) if not path.is_file()]
    if missing:
        parser.error('missing source frames: ' + ', '.join(missing))
    args.out_dir.mkdir(parents=True, exist_ok=True)
    for mid,start,end in pairs:
        build(mid, start, end, args.out_dir / f'{mid}.gif')
    print(f'Built {len(pairs)} GIFs; {sum(bool(spec["flag"]) for spec in REGIONS.values())} placements flagged for review.')


if __name__ == '__main__':
    main()
