"""Make bounded JPEG review copies, keeping full-quality screenshots on disk."""
import argparse
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageOps


MAX_BYTES = 320 * 1024
MAX_SIZE = (1080, 900)


def preview(path: Path) -> Path:
    dest = path.parent / 'preview' / (path.stem + '.jpg')
    dest.parent.mkdir(exist_ok=True)
    with Image.open(path) as source:
        image = ImageOps.exif_transpose(source).convert('RGB')
    image.thumbnail(MAX_SIZE, Image.Resampling.LANCZOS)
    while True:
        for quality in (90, 83, 74):
            data = BytesIO()
            image.save(data, 'JPEG', quality=quality, optimize=True)
            if data.tell() <= MAX_BYTES:
                dest.write_bytes(data.getvalue())
                return dest
        image.thumbnail(tuple(max(1, d * 3 // 4) for d in image.size), Image.Resampling.LANCZOS)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('inputs', type=Path, nargs='+', help='Images or directories of PNG screenshots')
    for item in parser.parse_args().inputs:
        files = sorted(item.glob('*.png')) if item.is_dir() else [item]
        for file in files:
            small = preview(file)
            print(small, small.stat().st_size)
