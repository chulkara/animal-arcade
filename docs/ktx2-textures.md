# KTX2 coat textures (H2, 2026-12-18)

Idea from Shopify's BFCM skate game: ship GPU-compressed textures. Only the FREE packed
coats are converted; the paid/premium bear path and folders picked in DEV → 3D ARENA SETUP
always load PNGs.

## Files
`assets/models/bear/`: `Bear Body 2.ktx2`, `Bear Teef.ktx2`.
`assets/models/moose/`: `Moose Body.ktx2`, `Moose Head.ktx2`, `Moose Horn.ktx2` (+ the two
`* Warm.ktx2` coats). Every PNG stays next to its KTX2 as the fallback.
`Bear Head 2.png` is NOT converted: the runtime's lip paint (`paintInnerLips`) reads that
texture's pixels top-down, in the PNG's orientation.

Encoded with Basis Universal 2.50 (built from github.com/BinomialLLC/basis_universal):
```
basisu -ktx2 -mipmap -y_flip -q 255 -comp_level 2 -file in_rgb.png -output_file out.ktx2
```
ETC1S (BasisLZ), full mip chain, sRGB transfer (basisu's default for colour), `-y_flip`
so the data is bottom-up: compressed textures can't be flipped on upload (`flipY=false`),
and the FBX UVs expect the PNG path's `flipY=true`. The source PNGs are palette PNGs;
they were expanded to RGB first (lossless). UASTC was tried and rejected: 1.6-3.4 MB per
file, larger than the PNGs.

## Loading (`src/arena3d-loader.js`, block `// ── KTX2 textures (H2) ──`)
- `NoahsArena3DKTX2.plan(id, urls, {premium, disabled})` (pure, tested): which packed
  PNG urls are fetched as `.ktx2`. Premium or `window.__arkNoKTX2` → none.
- `loadFrom` fetches the `.ktx2` instead of the PNG and hands `load()` a zero-byte stub
  File named like the PNG (so `planFiles` binds it); `load()` builds the texture through
  three's `KTX2Loader` (transcoder from the jsDelivr three@0.180.0 `libs/basis/`, the same
  version as the import map). Format support is probed on a throwaway WebGL2 context
  (`support()`): BC1 (with `s3tc_srgb`) / ETC2 / ETC1-as-ETC2 are preferred over BC7/ASTC
  (ETC1S has ETC1-grade colour; 4 bit/texel holds it, half the memory and faster transcodes).
- FALLBACK to the PNG (fetched then) on: no compressed sRGB format, `.ktx2` 404 / network
  error, transcoder load failure, corrupt file, transcode error. Checked in the harness by
  blocking the transcoder, 404-ing and corrupting the `.ktx2` files: every coat came back
  as the PNG (`flipY=true`), the battle loaded.
- Pixel readers: `texture.image` is a canvas of one decoded mip level (≤ 1024-ish, see
  `pixelLevel`) transcoded to RGBA on the main thread, in the GPU data's row order. The
  runtime's `finishMap` (chrome / porcelain / doodle finishes, the solo boss's chrome)
  copies `flipY=false` from the source with it, so the repainted coat lines up (checked
  with the chrome finish forced). The GPU upload uses `texture.mipmaps` only.
- colorSpace sRGB, anisotropy 4, LinearMipmapLinear / Linear: as the PNG path.

## Measured (harness, headless Chrome + SwiftShader, local server)
| | PNG | KTX2 |
|---|---|---|
| texture bytes fetched (bear + moose) | 4.70 MB | 3.19 MB (+0.64 MB transcoder js+wasm, cacheable) |
| GPU texture memory (sum of mip levels) | 105.2 MB | 24.2 MB (of which 12.6 MB = the bear head PNG) |
| battle click → both rigs loaded (3 runs) | 15.3 / 15.3 / 13.4 s | 13.5 / 14.1 / 14.1 s |
| `loadPacked` alone, warm cache (median of 4) | bear 3.29 s, moose 2.39 s | bear 3.32 s, moose 2.69 s |
The FBX files are 99 MB of the same load, so the byte saving is ~1.5 % of the total.
SwiftShader exposes s3tc + s3tc_srgb + bptc; the coats were transcoded to BC1.

Visual A/B (same frame, the PNG maps swapped onto the same materials):
`/home/claude/rig/out/ktx2/ab-*-png-vs-ktx2.png`, `ab-*-diff-x8.png`, `ab-*-zoom3x-*.png`.
Mean colour within 0.2/255 of the PNG, mean |diff| 0.2-0.7/255, p99 ≤ 11/255; no flip,
no colour shift; at 3× zoom the fur is very slightly softer, no visible blocks.
