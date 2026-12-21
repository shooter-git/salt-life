# The download

All the Spaces raised its limit on a creation's whole download from 80 to 120 MB in December 2026. What has to come before ready (10 MB) and the low tier's budgets didn't change. Nothing was made bigger for it: this is what was looked at and why it was left, so it needn't be looked for again. Notes from before then (M15 to M21) count against 80.

## What's in it

The whole download is every file of the build, both sizes of the traders and both sound formats. A player fetches only what their device uses, most of it after ready. As built by All the Spaces, 79.0 MB:

| | MB |
|---|---|
| Sounds: AAC for older Safari (11.5), Opus (9.7) | 21.2 |
| People: the traders at 1024² (8.2) and 512² (6.7), the islanders at 512² (5.0) | 19.9 |
| The island and the seabed | 9.1 |
| The whale | 8.1 |
| Driftwood and shells | 7.8 |
| The stalls | 7.5 |
| Code and the page | 5.3 |

So there's 41 MB of room. Textures' memory runs out first.

## What the old limit had cut

- **The islanders** (the four looks players choose from; two are also the sportfisher's deck hand and Pearl's boatman) have 512² textures on every device, to be one download. At 1024², as the traders are, on mid and high, they were built and tried. The gain is small even close up (the shirts' stripes, the hair, the skin), and it can take high past its 512 MB of textures and mid further past its 256. Textures, measured in the game after its late loading, drawn on the CPU:

  | | none of the four | all four, 512² | all four, 1024² |
  |---|---|---|---|
  | high | 348 to 439 MB | 70 to 74 MB more | 146 MB more (their roughness at 512²) |
  | mid | 279 MB (one run) | not measured | 148 MB more (their roughness at 1024² too) |

  High's start differs from run to run of the same game (118 to 131 textures were in; which ones come and go wasn't looked into). From the most seen, all four come to 509 MB at 512² and 585 MB at 1024². They'd need compressed textures, or room found elsewhere, first.
- **The whale's skin**, 4096 across cut to 2048. Side by side as if from about 4 m, its relief exaggerated, the two are nearly the same, for 10.7 MB more to download and about 64 MB more graphics memory.

## What it hadn't

- **The fish, the rods, reels and lines** are built in code, with no files. M21 chose that for the gear partly because only 1 MB was left, but nothing was made less for it. What low draws more simply is for its GPU.
- **The stalls' scanned props** are 512² files, drawn at 256² or less.
- **Driftwood and shells** are 1024² files, drawn at that on high.
- **The plain stalls on low:** textures and triangles rule the scans out there, whatever the download.
- **The island's smaller height maps** are for low's memory.
- **The sounds** are at the rate they've had from the start.
