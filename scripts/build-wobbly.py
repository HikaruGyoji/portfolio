"""Builds public/static/stage/wobbly.json, the rabbit and the crates from Wobbly Animal Delivery.

    python3 -m pip install numpy pillow
    python3 scripts/build-wobbly.py kenney_cube-pets_1.0.zip kenney_platformer-kit.zip

The game uses models by Kenney (kenney.nl, CC0): Cube Pets and Platformer Kit. They take their colours
from a small palette picture. Here the colours move into the vertices, so the page needs no texture.
The file holds one three.js BufferGeometry per model, in the units of the kits, standing on y = 0.
"""
import io
import json
import struct
import sys
import zipfile
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / 'public/static/stage/wobbly.json'
FOLDER = 'Models/GLB format/'
TYPES = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}
SIZES = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}


def corners(kit, name):
    """Position, normal, and linear colour for each corner of each face, one row per corner."""
    glb = kit.read(f'{FOLDER}{name}.glb')
    length = struct.unpack_from('<I', glb, 12)[0]
    gltf, data = json.loads(glb[20:20 + length]), glb[28 + length:]
    palette = np.asarray(Image.open(io.BytesIO(kit.read(FOLDER + 'Textures/colormap.png'))).convert('RGB')) / 255
    palette = np.where(palette <= 0.04045, palette / 12.92, ((palette + 0.055) / 1.055) ** 2.4)

    def column(index):
        accessor = gltf['accessors'][index]
        view = gltf['bufferViews'][accessor['bufferView']]
        start = view.get('byteOffset', 0) + accessor.get('byteOffset', 0)
        size = SIZES[accessor['type']]
        return np.frombuffer(data, TYPES[accessor['componentType']], accessor['count'] * size, start).reshape(-1, size)

    def walk(index, origin):
        node = gltf['nodes'][index]
        assert not {'rotation', 'scale', 'matrix'} & node.keys(), 'Only moved parts are supported'
        origin = origin + node.get('translation', [0, 0, 0])
        for part in gltf['meshes'][node['mesh']]['primitives'] if 'mesh' in node else []:
            order = column(part['indices'])[:, 0]
            position, normal, uv = (column(part['attributes'][key]) for key in ('POSITION', 'NORMAL', 'TEXCOORD_0'))
            x, y = (np.clip(uv, 0, 0.9999) * [palette.shape[1], palette.shape[0]]).astype(int).T
            yield np.hstack([position + origin, normal, palette[y, x]])[order]
        for child in node.get('children', []):
            yield from walk(child, origin)

    children = {child for node in gltf['nodes'] for child in node.get('children', [])}
    return np.vstack([rows for i in range(len(gltf['nodes'])) if i not in children for rows in walk(i, np.zeros(3))])


def geometry(rows):
    rows = np.hstack([rows[:, :3].round(4), (rows[:, 3:6] * 127).round(), (rows[:, 6:] * 255).round()])
    rows, index = np.unique(rows, axis=0, return_inverse=True)

    def attribute(columns, kind=int):
        return {'itemSize': 3, 'array': [kind(value) for value in columns.ravel()]}

    return {
        'data': {
            'attributes': {
                'position': {**attribute(rows[:, :3], float), 'type': 'Float32Array'},
                'normal': {**attribute(rows[:, 3:6]), 'type': 'Int8Array', 'normalized': True},
                'color': {**attribute(rows[:, 6:]), 'type': 'Uint8Array', 'normalized': True},
            },
            'index': {'type': 'Uint16Array', 'array': index.ravel().tolist()},
        }
    }


pets, platformer = (zipfile.ZipFile(path) for path in sys.argv[1:3])
models = {
    'crate': geometry(corners(platformer, 'crate')),
    'crate-strong': geometry(corners(platformer, 'crate-strong')),
    'rabbit': geometry(corners(pets, 'animal-bunny')),
}
OUT.write_text(json.dumps(models, separators=(',', ':')))
for name, model in models.items():
    position = np.reshape(model['data']['attributes']['position']['array'], (-1, 3))
    print(name, len(position), 'points', position.min(0), position.max(0))
