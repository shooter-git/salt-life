# M22, stream BLUEFIN: the Atlantic bluefin

Request 9 of [M22.md](../M22.md): *Thunnus thynnus* as a species of its own beside the blackfin (`tuna`) and the `yellowfin`. The user's figure: about $42,000 for an exceptional one.

## The fish, and where the figures come from

| | In the game | Source |
|---|---|---|
| Size | 90 to 450 kg (1.9 to 3.2 m). On a trolled ballyhoo half are over 212 kg | Bimini's 1956 tournament, seven fish: 361 to 565 lb, median 470 lb, 213 kg ([Krumholz 1959](https://archive.org/details/biostor-194106)). The 1995 survey of the Great Bahama Bank: "large giants", 227 to over 295 kg, three landed at 250 to 317 kg ([Lutcavage et al. 1997](https://spo.nmfs.noaa.gov/sites/default/files/pdf-content/1997/952/lutcavage.pdf)). "600- to 1,000 pound-fish" past Cat Cay ([Florida Sportsman](https://floridasportsman.com/editorial/cat-cay-tuna-tournament-2015/400726)) |
| Length and weight | W(kg) = 1.77054e-5 SFL^3.001252, fork 0.92 of the whole length | Rodriguez-Marin et al. 2015, the western stock, 51,204 fish ([ICCAT's manual, appendix 4](https://www.iccat.int/Documents/SCRS/Manual/Appendices/Appendix_4_III_BFT_ENG.pdf)). The fork's share is measured off the NOAA painting (0.93) |
| Where | The drop-off most (`edge` 1), the blue 0.6, birds 0.8, never the shelf | They pass north along the edge of the Great Bahama Bank, and were never seen feeding there; "said to smash on rare occasion farther offshore" (Lutcavage) |
| Depth | 0 to 100 m by day, 0 to 55 by night | Tagged fish about spawning: mean 61 ± 27 m by day and 40 ± 14 by night in May, 77 ± 25 and 29 ± 11 in June. Deeper on the way out, 194 to 224 m by day, diving past 500 ([Teo et al. 2007](https://www.seagrantfish.lsu.edu/pdfs/2006-Teo-et-al.pdf)) |
| When | By day | Seen between 8:30 and 16:00, most from 10 to 13, which is also when they were looked for (Lutcavage) |
| Weather | A blow brings more (`wind` 0.6) | The most were seen in the strongest winds, 15 to 30 knots from the east and south-east; "a stiff breeze" is what Cat Cay's crews want ([Marlin](https://www.marlinmag.com/chance-at-greatness-in-cat-cay)). Rivas thought it was partly that they show better |
| Bait | A live mullet (kite) 3, ballyhoo 2.4, squid 2, a skirt 1.4; shrimp next to nothing | Bimini's 1956 fish were caught on 12 to 15 in mullet, with squid beaks in others' stomachs (Krumholz); a "swimming mullet or mackerel", one on a trolled ballyhoo (Marlin). The weights themselves are judgement |
| Tackle | The 130-class for the big ones, 200 lb leader | Oregon Inlet's crews: 80- and 130-wide reels, 300 to 400 lb leaders, 38 lb of drag at strike and 60 to 70 pushed ([Marlin](https://www.marlinmag.com/oregon-inlet-fishing-bluefin-tuna/)) |
| Fight | Long runs, then down, then circling | The same: a 350 to 400 lb fish took 45 minutes, a 725 lb one more than five hours, "long, initial runs", sounding again at the boat. From a chair, the hardest part is pumping one up once it's sounded, and at the last it circles stubbornly ([Salt Water Sportsman](https://www.saltwatersportsman.com/use-fighting-chair-for-big-fish)) |
| Colour and shape | Below | [ICCAT's manual, 2.1.5](https://www.iccat.int/Documents/SCRS/Manual/CH2/2_1_5_BFT_ENG.pdf): dark blue back, silver-white below with colourless lines across and rows of dots between; the first dorsal yellow or bluish, the second taller and reddish brown; the anal and the finlets dusky yellow edged black; the keel black; the pectorals under 80% of the head |

**The months it should favour, for SEASONS:** May and June, with April and early July either side of them. The 1995 survey saw its first on 24 May, the most from 1 to 4 June and the last on 11 June; the run past the Straits of Florida is late April to mid-June. Out of season a stray, not none.

**The law.** A visitor to the Bahamas may not sell any fish ([Bahamas tourism's rules](https://www.bahamas.com/fishing-faq)); a permanent resident may keep up to 250 lb before it counts as commercial, and commercial fishing is for Bahamian-owned boats. One giant is over that. The Bahamas isn't a party to ICCAT ([its list](https://www.iccat.int/en/contracting.html)) and I found no bluefin quota or rule of its own; under ICCAT's quotas a fish like this needs a licence and a tag in the US or Canada. The game lets a resident sell hers to Joe anyway. That's the user's request, as keeping the spearguns is ([ARCHITECTURE.md](../ARCHITECTURE.md#spearfishing)). It isn't a fish to spear: US rules let a speargun take the other tunas and not this one (71 FR 58114), and one would pay for the gun many times over.

## What it's worth

A flat price would either make the biggest worth $7,600 or a typical one $16,000. So the table has an optional `grade: { top, pow }`, read by `fishValue`: the price a kilo goes from `price` for the smallest ($17, a yellowfin's) to `top` for the biggest ($93.33), late in its range (`pow` 3). Every other kind's price is the same to the dollar (`test/bluefin.mjs`, 1,599 weights).

| | 90 kg | 168 kg, the median on shrimp's skew | 212 kg, the median on ballyhoo | 300 | 350 | 400 | 450 |
|---|---|---|---|---|---|---|---|
| Joe pays | $1,530 | $2,900 | $4,400 | $9,700 | $15,900 | $26,200 | $42,000 |

The shape is judgement, to the user's figure. Real dockside averages are far lower: the US average was $5.14 and $5.59 a dressed pound in the two years NOAA's 2024 advisory slides compare. What's true of the market is that quality, above all fat, sets the price (Carroll, Anderson and Martínez-Garmendia 2001), and big fish carry it; I found no published curve of price against size.

**An hour's fishing** (`tools/earnings.mjs`, which now also trolls the sportfisher's spread; `--without bluefin` for before; 6,000 hours each):

| | Without | With | A bluefin every |
|---|---|---|---|
| Kayak to the lobster boat | $680 to $3,766 | the same | – |
| Sportfisher, a float, edge and blue | $6,903 | $6,911 | 3,000 h |
| Sportfisher, trolling about | $8,977 | $9,719 | 9.0 h |
| For bluefin alone, the drop-off in a blow | $8,924 | $10,195 | 5.2 h |
| ... under the birds | $9,353 | $10,023 | 9.3 h |
| ... a live mullet on the kite | $7,946 | $9,779 | 4.0 h |

So it's about 8% on a trolled hour, and going for nothing else comes out 9% over the best hour there was. `rarity` is 0.004: along the drop-off it's about a ninth as common as a blue marlin on the same spread.

- **Never on a list.** Joe's wanted list, his place asks and the week's order leave it out: doubled or at 2.5 times, one giant would be worth $105,000.
- **Freshness** is the ordinary one (`Seaworthy.keepCatch`): iced it keeps all its value for days, nine hours warm it's lost a quarter, by twelve it's off.

## Room for it

- **The sportfisher's big fish box** (600 kg, $800) takes a 450 kg one, iced to the lid. The box she comes with (300 kg) takes one to 289 kg. The lobster boat's insulated hold (160 kg) takes only the smallest.
- One too big for the box even empty can't be made room for, so the card lets it go as it did. It now says what would have taken it: Marta's big fish box, or the sportfisher's.
- **The gaff.** `landKg` was 250 kg, over any fish there was to keep. Past it a fish shakes off at the boat three times in four, with a line about buying a gaff you've already got. A 412 kg bluefin would have been lost that way after its fight. It's 500 now.

## The fight

`CatchMinigame` reads two more optional figures from the table beside `fight` and `stamina`:

- **`runs`** (1.6): each run's that much longer, and the wait between them.
- **`sounds`** (0.6): it runs on top until it's 6% spent, then goes down as it tires, to 0.6 of the line that's out and 140 m at most (or the bottom). With less than 130 m out it circles until it's alongside, once in 11 s: line comes as it turns toward you and hardly at all as it turns away. Until it's tired enough to land it holds off as far as 26 m. The line goes down under the rod, it isn't heard splashing down there, and the HUD says "Circling deep under you".

No other kind has either, and every other kind's fights go exactly as they did (`test/lines.mjs`, `test/game-logic.mjs`). The figures in `SOUND` are judgement. It never jumps, and it wears through any leader but wire or the 200 lb mono, as a bill does.

Careful fights from the sweep (`tools/fight-sweep.mjs --species bluefin`), landed and the mean time:

| kg | 110 | 168 | 214 | 250 | 300 | 350 | 400 | 450 |
|---|---|---|---|---|---|---|---|---|
| 60 lb, the chair | 100%, 6 min | 100%, 11 | 0 | 0 | 0 | 0 | 0 | 0 |
| 80-class, standing | 100%, 5 | 100%, 21 | 0 | 0 | 0 | 0 | 0 | 0 |
| 80-class, the chair | 100%, 5 | 100%, 8 | 100%, 11 | 100%, 15 | 8% | 0 | 0 | 0 |
| 80-class and the mate | 100%, 3 | 100%, 4 | 100%, 4 | 100%, 5 | 100%, 6 | 100%, 7 | 100%, 8 | 100%, 9 |
| 130-class, the chair | 100%, 3 | 100%, 5 | 100%, 7 | 100%, 9 | 100%, 11 | 100%, 14 | 83%, 16 | 0 |
| 130-class and the mate | 100%, 3 | 100%, 4 | 100%, 4 | 100%, 4 | 100%, 5 | 100%, 5 | 100%, 6 | 100%, 6 |

- A slower hand (acting 0.4 s late, in 1.2 m of sea) lands the same but for the edges: 92% at 250 kg on the 80-class, 50% at 400 on the 130-class alone.
- A blue marlin of 214 kg takes 7.4 minutes on the 80-class from the chair; a bluefin 11.4.
- On 8, 15 and 30 lb none was landed at any size.

## The look

`FishSpecies.bluefin` through the generator, with a branch of its own in the one fish material: no new program, nothing added to the download. Deepest under the first dorsal, a quarter of it head, short pectorals, a modest second dorsal. The blue-black back runs into steel where the yellowfin's is cut hard over gold. Set beside NOAA's painting and a photograph of a giant on deck (`tools/fish-look/compare.mjs bluefin`; not kept).

Its body is a little deeper than its weight would make it (the relation gives a leaner fish, those off Bimini having spawned).

The material picked out the big pelagics by a range of pattern numbers, wahoo to yellowfin. A new number at the end falls outside it and quietly gets scaly, see-through fins, so it's a helper now (`PELAGIC`).

**In the water:** three of them, 1.9 to 3 m, under three bait schools in ten, the same schools for everyone (`BEHAVIOUR.bluefin`'s `some`, in the new `FAR.late`, laid out after everything else so no other fish moved, the flats' among them). They're drawn by the batch that was there.

## Checked

- `test/bluefin.mjs`, new, 32 checks; `life-list`, `far-bites`, `tackle`, `lines`, `game-logic` and `m16-fish` know the fortieth kind.
- **Played in the browser on the graphics card**, high tier, by its own keys where they could be: five ballyhoo let out over the drop-off, up to 7.5 knots, a 412 kg bluefin put on the starboard flat by hand, the rod taken with R, the chair with E, the mate at her helm by himself, and the fight fought on F. It took 386 m of line and went 140 m down, and was landed in 6 minutes 22 seconds. The card had it at 10 ft 2 in and $29,508, an island record and a line-class record on the 60 kg class; the log at 1 of 40 kinds; Joe paid $29,508 for it. The board at the fish stand lists it. The boat and the player were put in place by script, and the strike was forced.
- **What playing it found**, both quiet: the far group was first laid out after the flats' pool, past which `Fish.update` draws nothing, so the fish swam and were never seen (it draws them now: `late0`, and `test/m16-fish.mjs` checks it); and its true near-black tail vanished on the card's dark ground, so it's steel.
- The card, the hold and Joe's button say "$29,508" where they said "$29508".

## Not verified, and judgement

- The bait weights, `rarity`, the price's curve, `SOUND` and `runs` are judgement.
- Nobody has played it for the hours it takes to meet one: how often they come is the tool's reckoning.
- In a room, a player on an older version ignores a bluefin caught by someone else (`Together` drops a kind it doesn't know). Read in the code, not run.
