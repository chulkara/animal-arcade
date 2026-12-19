# Performance budget (`tests/perf.smoke.mjs`)

CI renders WebGL with SwiftShader (no GPU), so fps and wall-clock frame time
there are meaningless. The check instead plays the non-scoring cinematic review
on the FREE packed Bear + Moose rigs (`assets/models/`; `__arkNoPremium` is set,
nothing under `private-assets/` is touched) on a **virtual clock**: the test
owns `requestAnimationFrame` and steps it 1000/24 ms at a time. The review runs
**twice** (films G → P → S + victory, `ARK_PERF_MOVES`) so pass 2 can be compared
with pass 1.

## Metrics and budgets

Measured 2026-12-18 on `menu-feel-integration` @ 2142729, 1440×900, 24 virtual
fps, headless Chrome + SwiftShader, 3 local runs (one more earlier run matched).

| Metric | Run 1 | Run 2 | Run 3 | Budget |
|---|---|---|---|---|
| draw calls / frame, max (S rush `comboFinal`) | 328 | 328 | 328 | 400 |
| draw calls / frame, p95 | 272 | 272 | 272 | 340 |
| triangles / frame, max | 44 867 | 44 867 | 44 867 | 60 000 |
| triangles / frame, p95 | 44 325 | 44 325 | 44 325 | 56 000 |
| renderer.render calls / frame | 1 | 1 | 1 | 2 |
| shader programs (all from prewarm) | 68 | 68 | 68 | 85 |
| programs compiled mid-film, pass 1 / pass 2 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| textures first created mid-film, pass 1 | 12 | 12 | 12 | 14 |
| geometries first created mid-film, pass 1 | 101 | 101 | 101 | 110 |
| geometries / textures, end p1 → end p2 | 448→448 / 32→32 | same | same | no growth |
| JS heap after gc, p2 − p1 | +0.24 MB | +0.24 MB | +0.15 MB | 8 MB |
| frame CPU ms (rAF work incl. render submit) p50 / p95 | 4.9 / 19.3 | 4.1 / 16.0 | 3.9 / 15.7 | 20 / 120 |
| logic CPU ms (minus `renderer.render`) p50 / p95 | 1.0 / 8.7 | 0.8 / 6.8 | 0.8 / 6.7 | 6 / 60 |

Draw calls / triangles / programs / memory objects are deterministic (pass 1 and
pass 2 differ in 4 of 1453 frames). CPU numbers are noisy (an earlier run under
load had a CPU p95 of 39.6 ms), hence ~3× headroom; they catch an order-of-magnitude
regression (a per-frame traversal, a sync readback), not small drifts.

A failure names the metric and where it was exceeded, e.g.
`draw calls max 412 > 400 at pass 1 film S beat COMBO/comboFinal @13208ms`.

## Known finding: first-use uploads

No shader compiles after warm-up, but 12 textures and ~101 geometries are
created mid-film the first time a film plays (G crash fx, P launch, S rush
blows…). On SwiftShader the first G `IMPACT/crash` frame took ~0.8–1.1 s (its
render alone ~1.09 s) and never repeats in pass 2. The budget is a ratchet
(current value + small slack): move those creations into `prewarm()` and lower
`firstUseTextures` / `firstUseGeometries`. Frames over 250 ms are listed as
"CPU spikes" (informational, not a failure).

## Running

```
python3 -m http.server 4173 --bind 127.0.0.1 &
node tests/perf.smoke.mjs            # ~10–16 min under SwiftShader
```

Env: `ARKADE_URL`, `ARK_CHROME` (Chrome executable; default Playwright's
Chromium), `ARK_THREE_DIR` (serve the jsDelivr three@0.180.0 files from a local
`three` package dir, for offline sandboxes), `ARK_PERF_MOVES` (exactly three of
G/T/P/S; the review ends after its third film), `ARK_PERF_FPS` (20–60, default
24), `ARK_PERF_JSON` (dump every per-frame sample).

In CI (`verify.yml`) it runs after the browser smoke with
`continue-on-error: true` and uploads `test-results/perf.json`. Make it blocking
once it has been green on a few runners.

## Re-baselining

Run it 3×, take the max of each deterministic metric × ~1.25 (CPU ×3), update
`BUDGET` at the top of the test and the table above, and say why in the commit.
