# Art and motion

The local edition contains twelve generated raster assets and six code-native articulated residents. All final art is in the repository; the game never loads an image service, remote font, or stock asset URL.

## Painted environment assets

Generated with the built-in image-generation tool, then encoded to WebP. The conversion preserves transparency and does not crop, combine, split, or remove backgrounds. Each island was generated as a separate complete image, avoiding sprite-sheet crop contamination.

| Files in `public/art/`                | Art brief                                                                                                                     |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `fernwood.webp`, `island-green.webp`  | Mossy floating valley, waterfalls, warm morning light; cottage, oak, lantern, grass and trailing vines.                       |
| `sunharbor.webp`, `island-sun.webp`   | Golden cloud harbor, sails and bell towers; timber harbor house, golden windmill tower, birch and yellow flowers.             |
| `emberfall.webp`, `island-ember.webp` | Autumn canyon at sunset, crimson maples, copper foundries; basalt island and warm forge.                                      |
| `tidegarden.webp`, `island-tide.webp` | Jade ocean canyon, hanging gardens, aqueducts and waterfalls; garden pavilion, waterwheel, coral flowers and trailing stream. |
| `moonwater.webp`, `island-moon.webp`  | Violet-blue night, luminous waterfalls and crystal observatories; a tiny telescope dome, purple tree and glowing crystals.    |
| `crown.webp`, `island-crown.webp`     | White-gold cloud kingdom at sunrise, wisteria and banners; a gathering hall on pale floating stone.                           |

Shared landscape prompt: a wide 16:9, richly hand-painted fantasy adventure environment; architecture and foliage concentrated at the far left/right; the central 65% left soft and open for a readable puzzle board; no text, UI, numbers, or foreground characters.

Shared island prompt: one isolated asset on transparent background; elevated three-quarter view with a broad grassy top; a small regional building at the back left and tree/foliage at the back right; open grass in the center foreground for the clue badge; a chunky tapering rock underside; the full silhouette with transparent margins; no bridge, text, other island, or ground shadow.

`prepare-art.py` is optional and only re-encodes correctly named source PNGs. The finished WebP assets are already included. Landscape files are 1672×941; island files are approximately 1430×1100 with alpha.

## Resident rigs

Residents are original SVG illustrations assembled from independent limbs, tails, wings, eyes, antennae, and tendrils. They are not cropped raster sprites.

- **Sprig:** seed-shaped woodland resident, leaf ears, twig legs, a leaf tail and sprouting crown.
- **Bellwing:** warm lantern moth, independently beating wings, antennae and a pulsing light organ.
- **Cinderpip:** horned hearth beast, stepping legs, swinging tail and ember tip.
- **Driftfin:** sky-swimming ribbon creature, spiral shell, paddling fins and curling tail.
- **Luma:** translucent star jelly with five independently phased tendrils and a glowing star.
- **Aster:** tiny cloud dragon with horns, folding wings, stepping legs and a curled tail.

Each rig has idle/blink/appendage animation, traversal motion, greeting, and celebration states. Kingdom residents follow connected routes continuously; greeting and celebration pause their travel. Board residents follow bridges currently present, return to their island when a route is removed, and celebrate when the puzzle is complete. These are lightweight 2D rigs, not imported skeletal 3D models.

## Environment motion

- Individual bridge planks assemble in sequence with rope rails and posts.
- Skyways draws a raised arch over actual active crossing points.
- Windmill rotors turn; restored island lights appear as clues are satisfied.
- Fireflies and slow mist move independently of the puzzle.
- The kingdom can add flowers, lanterns, festival bunting, fountain jets, floating lanterns, and star flowers.
- Completion emits a small confetti burst and a locally synthesized chime.

Settings can disable animation and enable stronger clue contrast. The operating system’s reduced-motion preference is respected on first load. Movement pauses in hidden tabs, and screen-specific animation loops are disposed when leaving the screen.
