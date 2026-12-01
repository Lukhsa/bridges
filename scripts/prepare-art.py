"""Optional asset encoding utility. Usage: python scripts/prepare-art.py /path/to/png-assets
Uses Pillow. Existing WebP assets are already included; this is not needed to play/build.
The source folder must contain individually generated assets named like fernwood.png.
No cropping, background removal, or sprite-atlas splitting is performed.
"""
import sys
from pathlib import Path
from PIL import Image

source = Path(sys.argv[1])
target = Path(__file__).resolve().parents[1] / "public" / "art"
for path in source.glob("*.png"):
    with Image.open(path) as image:
        image.save(target / f"{path.stem}.webp", "WEBP", quality=87, method=6)
        print(path.stem, image.size, image.mode)
