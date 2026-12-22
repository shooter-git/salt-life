# The download

All the Spaces raised its limit on a creation's whole download from 80 to 120 MB in December 2026. What has to come before ready (10 MB) and the low tier's budgets didn't change. This is what was looked at when it did, what was made bigger and what was left, so it needn't be looked for again. Notes from before then (M15 to M21) count against 80.

## What's in it

The whole download is every file of the build, both sizes of the people and both sound formats. A player fetches only what their device uses, most of it after ready. As built by All the Spaces, 94.3 MB (79.0 before the islanders' bigger textures):

| | MB |
|---|---|
| People: the traders at 1024² (8.2) and 512² (6.7), the islanders at 1024² (14.2) and 512² (5.0) | 34.1 |
| Sounds: AAC for older Safari (11.5), Opus (9.7) | 21.2 |
| The island and the seabed | 9.1 |
| The whale | 8.1 |
| Driftwood and shells | 7.8 |
| The stalls | 7.5 |
| Code and the page, the textures' transcoder (0.6) and three.js's own copy of it, never fetched (0.6), among them | 6.5 |

So there's 25 MB of room. Textures' memory runs out first, unless they're compressed.

## What the old limit had cut

- **The islanders** (the four looks players choose from; two are also the sportfisher's deck hand and Pearl's boatman) had 512² textures on every device, to be one download. On mid and high they now have 1024², as the traders do, compressed for the graphics card (KTX2: `src/core/CompressedTextures.js`, `tools/characters/ktx2.mjs`). It shows a little, close up: the shirts' stripes, the hair, the skin. Low keeps the 512² files, and so does any device where the compressed ones can't be used.

  Uncompressed, they were too much: mid's textures are at 279 MB without them, over its 256 already, and high's at 348 to 439 of 512, differing from run to run. Compressed, all four take less than they did. Their textures' memory, with mipmaps, on a card that takes BC7 (a byte a pixel; a phone's formats are the same or half):

  | all four | MB |
  |---|---|
  | 512², uncompressed (as they were) | 36 |
  | 1024², uncompressed (their roughness at 512²) | 112 |
  | 1024², compressed (their roughness at 512²) | 28 |

  All the Spaces' own count (`__qa.snapshot()`, the reports) has the compressed ones at 112 MB: it takes every format it doesn't know for four bytes a pixel. Its checks judge low alone, where nothing's compressed.
- **The whale's skin**, 4096 across cut to 2048. Side by side as if from about 4 m, its relief exaggerated, the two are nearly the same, for 10.7 MB more to download and about 64 MB more graphics memory.

## What it hadn't

- **The fish, the rods, reels and lines** are built in code, with no files. M21 chose that for the gear partly because only 1 MB was left, but nothing was made less for it. What low draws more simply is for its GPU.
- **The stalls' scanned props** are 512² files, drawn at 256² or less.
- **Driftwood and shells** are 1024² files, drawn at that on high.
- **The plain stalls on low:** textures and triangles rule the scans out there, whatever the download.
- **The island's smaller height maps** are for low's memory.
- **The sounds** are at the rate they've had from the start.

## Elsewhere

Measured on 2026-12-21, after the islanders' bigger textures:

- **GitHub Pages** serves its own build (`pnpm build`): 326 files, 111.9 MB, the biggest of them 5.5 MB (`world/island.bin`). A site there may be 1 GB. There's no service worker, so there's no offline list of files to keep up to date.
- **The repository's archive**, which is what All the Spaces fetches from a followed repository, is 95.9 MB. It may be 150.
