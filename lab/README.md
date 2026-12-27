# 开源实验室 · Open source lab

[打开实验室](https://uwu9039.github.io/lab/) · [Try in English](https://uwu9039.github.io/lab/#leaflet?lang=en)

[![Rotated viewport and map pins in the Leaflet experiment](./preview.png)](https://uwu9039.github.io/lab/#leaflet)

Each example isolates one behavior. The interactive page uses small independent models and a recorded benchmark. It has no build step, analytics, remote fonts or live GitHub API calls. Move any slider, then copy the URL to share the exact settings. The linked submissions track review status.

| Experiment | Try this | Original work |
| --- | --- | --- |
| [Leaflet](https://uwu9039.github.io/lab/#leaflet?angle=45&lang=en) | At 45° the original bounds flatten to a line. Switch to four corners. | [PR #10793](https://github.com/Leaflet/Leaflet/pull/10793) |
| [Fabric.js](https://uwu9039.github.io/lab/#fabric?lang=en) | Increase the height from 100 to 101. Why does the error disappear? | [Issue #11337](https://github.com/fabricjs/fabric.js/issues/11337) · [Fork patch](https://github.com/uwu9039/fabric.js/commit/f27e3b8c2a372cef506074066f46c7aac3d82fc9) |
| [Apache ECharts](https://uwu9039.github.io/lab/#echarts?lang=en) | Compare an array of eight values with one of 20,000. | [PR #22091](https://github.com/apache/echarts/pull/22091) |
| [Pygments](https://uwu9039.github.io/lab/#pygments?lang=en) | Toggle a second backslash. The gap becomes literal content. | [Merged PR #3817](https://github.com/pygments/pygments/pull/3817) · [Upstream commit](https://github.com/pygments/pygments/commit/6c55a7a2f9d3c106c282eec2b7d298297933e3a5) · [TOML strings](https://toml.io/en/v1.1.0#string) |

**Read in RepoTown** opens the relevant diff at a fixed revision. Pygments uses the upstream merge, and the other experiments use the patches linked in the lab. Only following the link starts an anonymous request to GitHub in RepoTown.

## Run locally

From the repository root, use Node.js 24 to run the model tests. Serve the repository with any static HTTP server and open [localhost:8000/lab/](http://localhost:8000/lab/).

```sh
node --test lab/tests/models.test.mjs
python -m http.server 8000 --bind 127.0.0.1
```

The optional [browser checks](./tests/browser.cjs) need Playwright with its Chromium, Firefox and WebKit binaries. The script serves local files through Playwright's request routing. No server is required for these checks.

```sh
cd lab
npm install --no-save --no-package-lock playwright@1.66.1
npx playwright install chromium firefox webkit
node tests/browser.cjs
```

## What was checked

- **Map bounds.** A 400 × 400 viewport centered on the origin at zoom 3 uses a rotated SimpleCRS. The grid stays north-up. Pin P1 is container point `[1, 1]`. The 15°, 30°, 45°, 60° and 90° examples were checked against bounds and P1 coordinates from Leaflet 1.9.4, the PR base and the patch in Chromium, Firefox and WebKit. Four corners cover this affine example. Nonlinear projections can have extrema along edges.
- **SVG alignment.** The upper square is laid out by the browser. The lower one uses a model of the import transform. For every integer width from 102 through 300, both heights and all three alignments, the model was compared with native `getCTM()` and real Fabric.js imports at [the base](https://github.com/fabricjs/fabric.js/commit/8d21314cf3cfd747991871ffecf5cca38beab347) and the fork revision. Each engine had 398 mismatches out of 1,194 before and zero after. This is a sweep of the controls here. The separate matrix in the issue also covers vertical alignment and slice mode.
- **Percentage rounding.** [pie.json](./pie.json) stores the original per-call medians, input pattern, revisions and batch sizes. The chart only measures `getPercentSeats`. It does not time layout or painting. Small differences at short lengths are especially sensitive to noise.
- **TOML token colors.** The lexer was run on all 56 input combinations before and after the change. Each character inside the multiline string was compared with its modeled token type, including the backslashes. Python's `tomllib` supplied the parsed values. The dots and arrows are display markers only.

## Repeat the ECharts measurement

The harness accepts two locally built CommonJS modules. From a fresh scratch directory, use Git, Bun 1.5 and Node.js 24. Only the number helper and its imported sources are needed. The zrender revision below comes from the ECharts lockfile.

```sh
git init echarts
git -C echarts fetch --depth=2 https://github.com/uwu9039/echarts.git ced743685d8b5ef9cb852ee6a2d93fee35355b52
git -C echarts switch --detach 51b1f214ab522b2737f2833b43a55b42fa219dc2
git init echarts/node_modules/zrender
git -C echarts/node_modules/zrender fetch --depth=1 https://github.com/ecomfe/zrender.git cdd838695175f2ac3cc10ce6972da8233420ca44
git -C echarts/node_modules/zrender switch --detach FETCH_HEAD
cd echarts
bun build src/util/number.ts --target=node --format=cjs --outfile=../before.cjs
git switch --detach ced743685d8b5ef9cb852ee6a2d93fee35355b52
bun build src/util/number.ts --target=node --format=cjs --outfile=../after.cjs
cd ..
node /path/to/lab/reproduce.cjs ./before.cjs ./after.cjs
```

The script checks 15 edge cases, 20,000 seeded comparisons and eight benchmark inputs. It then reports milliseconds per call, alternating the execution order of the two versions in each batch. Four warmups are discarded before taking the median of nine batches. Local numbers will vary. The script leaves the original recording untouched.

Implementation, tests and visualizations were developed with AI assistance.
