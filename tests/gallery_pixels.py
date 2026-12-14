"""Check rendered light changes in the reduced-motion gallery screenshots."""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image


def check(folder, k, box, before, after):
    x = box['x'] + box['width']/2
    y = box['y'] + box['height']/2
    left, top = int(x)-48, int(y)-48

    def patch(name):
        with Image.open(folder/f'{name}{k}.png') as image:
            image = image.crop((left, top, left+96, top+96))
            return np.asarray(image.convert('RGB'), float).mean(axis=2)

    delta = patch(after) - patch(before)
    v, u = np.ogrid[:96, :96]
    radius = np.hypot(u+left+.5-x, v+top+.5-y)
    inside = delta[radius < 10]
    outside = delta[(radius > 24) & (radius < 48)]
    assert abs(outside).mean() < 1, (k, 'surroundings changed')
    if before == 'dark':
        assert inside.mean() > 3 and inside.max() > 45, (k, 'shadow stayed dark')
    else:
        assert abs(inside).mean() < 1, (k, 'back-facing patch brightened')


if __name__ == '__main__':
    folder = Path(sys.argv[1])
    rows = json.loads((folder/'angles.json').read_text())
    assert [r['k'] for r in rows] == list(range(16))
    for row in rows:
        check(folder, row['k'], row['pin'], 'dark', 'lit')
        check(folder, row['k'], row['back'], 'back', 'backLit')
    print('16 shadow and 16 back-facing comparisons passed')
