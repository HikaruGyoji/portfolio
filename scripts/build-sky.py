"""Builds public/static/sky/stars.bin and terrain.bin, the data behind the 3D sky.

    python3 -m pip install numpy pillow
    python3 scripts/build-sky.py            # downloads about 10 MB into .sky-cache on the first run

Sources
    Stars    Hipparcos Catalogue (ESA, 1997), through the ESA Gaia archive
    Terrain  Terrain Tiles by Mapzen, on AWS Open Data. Data from Natural Resources Canada
             (Open Government Licence - Canada), USGS, NASA, and NOAA
    Glyph    Zen Old Mincho Black (SIL Open Font License), for the points that draw the character 光

The readers of both formats are src/sky/starfield.ts and src/sky/terrain.ts.
The place and the time are set in src/sky/astro.ts. PLACE below has to match it.
"""
import csv
import gzip
import struct
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public/static/sky'
CACHE = ROOT / '.sky-cache'

PLACE = 49.2888, -123.1111  # Canada Place, Vancouver
EARTH = 6_371_000.0

STARS_URL = 'https://gea.esac.esa.int/tap-server/tap/sync?' + urllib.parse.urlencode({
    'REQUEST': 'doQuery',
    'LANG': 'ADQL',
    'FORMAT': 'csv',
    # Everything the camera can see: the northern sky, deeper around the pole.
    'QUERY': 'SELECT hip, ra, de, vmag, b_v FROM public.hipparcos '
             'WHERE (de > 8 AND vmag < 6.6) OR (de > 40 AND vmag < 9.6)',
})
FONT_URL = 'https://raw.githubusercontent.com/google/fonts/main/ofl/zenoldmincho/ZenOldMincho-Black.ttf'
TILE_URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
ZOOM, TILES_X, TILES_Y = 12, range(642, 653), range(1395, 1404)


def fetch(url, name):
    path = CACHE / name
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(url, timeout=60) as response:
            path.write_bytes(response.read())
    return path


def save(name, raw):
    packed = gzip.compress(raw, 9, mtime=0)
    (OUT / name).write_bytes(packed)
    print(f'{name}: {len(raw):,} bytes, {len(packed):,} packed')


def glyph_points(count):
    """Evenly spread points inside the character 光, in -127..127."""
    image = Image.new('L', (1000, 1000))
    font = ImageFont.truetype(str(fetch(FONT_URL, 'mincho.ttf')), 940)
    draw = ImageDraw.Draw(image)
    left, top, right, bottom = draw.textbbox((0, 0), '光', font=font)
    draw.text(((1000 - left - right) / 2, (1000 - top - bottom) / 2), '光', font=font, fill=255)
    inside = np.asarray(image) > 128
    ys, xs = np.nonzero(inside)
    gap = np.sqrt(inside.sum() / count) * 0.74
    points, cells = [], {}
    for i in np.random.default_rng(7).permutation(len(xs)):
        x, y = xs[i], ys[i]
        column, row = int(x / gap), int(y / gap)
        near = (p for u in (-1, 0, 1) for v in (-1, 0, 1) for p in cells.get((column + u, row + v), ()))
        if any((x - px) ** 2 + (y - py) ** 2 < gap * gap for px, py in near):
            continue
        cells.setdefault((column, row), []).append((x, y))
        points.append((x, y))
        if len(points) >= count:
            break
    points = np.array(points)
    return np.stack([(points[:, 0] - 500) / 500 * 127, (500 - points[:, 1]) / 500 * 127], 1).round().astype(np.int8)


def build_stars():
    """Brightest first: position (2 x uint16), magnitude and colour index (2 x uint8), then the glyph."""
    with open(fetch(STARS_URL, 'stars.csv')) as file:
        rows = [
            (float(r['vmag']), float(r['ra']), float(r['de']), float(r['b_v'] or 0.6), int(r['hip']))
            for r in csv.DictReader(file) if r['vmag'] and r['ra']
        ]
    stars = np.array(sorted(rows))
    ra = np.round(stars[:, 1] / 360 * 65535).astype('<u2')
    dec = np.round((stars[:, 2] + 90) / 180 * 65535).astype('<u2')
    magnitude = np.clip(np.round((stars[:, 0] + 2) * 20), 0, 255).astype('u1')
    colour = np.clip(np.round((stars[:, 3] + 0.5) * 85), 0, 255).astype('u1')
    glyph = glyph_points(2600)
    print(f'{len(stars):,} stars, {len(glyph):,} points in the glyph')
    columns = (ra, dec, magnitude, colour, glyph[:, 0], glyph[:, 1])
    save('stars.bin', struct.pack('<HH', len(stars), len(glyph)) + b''.join(c.tobytes() for c in columns))


def elevation():
    """The tiles as one picture of heights in metres, and a function that reads it at a latitude and longitude."""
    with ThreadPoolExecutor(16) as pool:
        paths = {(x, y): pool.submit(fetch, TILE_URL.format(z=ZOOM, x=x, y=y), f'dem/{x}_{y}.png') for y in TILES_Y for x in TILES_X}
    tile = lambda x, y: np.asarray(Image.open(paths[x, y].result()).convert('RGB'), dtype=np.float32)
    red, green, blue = np.moveaxis(np.vstack([np.hstack([tile(x, y) for x in TILES_X]) for y in TILES_Y]), -1, 0)
    height = red * 256 + green + blue / 256 - 32768

    def read(lat, lon):
        size = 2 ** ZOOM * 256
        phi = np.radians(lat)
        x = (lon + 180) / 360 * size - TILES_X[0] * 256
        y = (1 - np.log(np.tan(phi) + 1 / np.cos(phi)) / np.pi) / 2 * size - TILES_Y[0] * 256
        x = np.clip(x - 0.5, 0, height.shape[1] - 2)
        y = np.clip(y - 0.5, 0, height.shape[0] - 2)
        i, j = x.astype(int), y.astype(int)
        fx, fy = x - i, y - j
        upper = height[j, i] * (1 - fx) + height[j, i + 1] * fx
        lower = height[j + 1, i] * (1 - fx) + height[j + 1, i + 1] * fx
        return upper * (1 - fy) + lower * fy

    return read


def build_terrain():
    """A fan around the viewer. Each cell keeps its highest point, so the skyline survives."""
    across, deep, spread, nearest, farthest = 1122, 200, 78.0, 2050.0, 38000.0
    read = elevation()
    azimuth = np.radians(np.linspace(-spread, spread, across))
    rings = np.geomspace(nearest, farthest, deep)
    ratio = (farthest / nearest) ** (1 / (deep - 1))
    step = np.radians(2 * spread / (across - 1))
    height = np.full((deep, across), -99.0)
    for forward in np.linspace(-0.5, 0.5, 9):
        for j, ring in enumerate(rings):
            distance = ring * ratio ** forward
            for sideways in (-0.33, 0, 0.33):
                angle = azimuth + sideways * step
                lat = PLACE[0] + np.degrees(distance * np.cos(angle) / EARTH)
                lon = PLACE[1] + np.degrees(distance * np.sin(angle) / (EARTH * np.cos(np.radians(PLACE[0]))))
                height[j] = np.maximum(height[j], read(lat, lon))
    height = np.clip(np.round(height), 0, 2500).astype('<i2')
    print(f'highest point {height.max():,} m')
    # Differences between rings, low bytes and high bytes apart, pack much smaller.
    change = np.diff(height, axis=0, prepend=0).astype('<i2').ravel().view('u1').reshape(-1, 2)
    head = struct.pack('<HHfff', across, deep, spread, nearest, farthest)
    save('terrain.bin', head + change[:, 0].tobytes() + change[:, 1].tobytes())


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    build_stars()
    build_terrain()
