// Sample-based sound for the island: real field recordings only (public/audio, sources and licences in
// credits/audio.md). Nothing is synthesised. Files are fetched and decoded after the first user
// gesture (resume()); boat, underwater, pier and night sounds load the first time they become audible.
//
// Surf is wave by wave, driven by the game's own shore waves (ShoreWaves): a CPU mirror of their phase
// (the travel-time field + the per-wave heights) at a row of stations along the waterline near the
// listener tells when each wave breaks (a crash at its break point), when its bore reaches the sand
// (the wash running up) and when the swash turns (the backwash draining down), each a random slice
// of real recordings, HRTF-placed where it happens. A quiet distant-surf bed carries the sound further.
//
// Birds: songbirds and doves sing short bouts from random perches in the island's trees near the
// listener (none on the open sea; more inland), by time of day - a dawn chorus (plus a diffuse chorus
// bed), a midday lull, sparse at dusk, silent at night. Gulls and terns call from the wildlife's real
// birds near the listener. The humpback (window.__app.whale): its song at the whale (clear underwater,
// faint and dull from above), and one-shots on its real events - blow, breach, re-entry, fluke-up dive -
// all only within 100 m of it.
//
// (M9) The rain: a shower's patter and a downpour's roar, crossfaded by how hard it rains, and aboard
// rain drumming on the boat. A thunderstorm's thunder (Lightning.onThunder) arrives its distance at
// 343 m/s after the flash: a near crack within 3 km, a far rumble beyond, placed the way it came.
// (M11) The rain on what it falls on about you (App, Cover.surroundings): on the sea, light, medium or
// heavier, and a downpour hissing on it close by; on wood, light or set in, and its drops slapping right
// by; on the rest (the ground, the roofs) the M9 beds. Each by its share about you. Under a roof (or the
// pier's deck) it's all muffled. The drips (fx/Drips.js) as each is seen landing near you: tin rings,
// wood or the boat dull (the same drops slowed, their top cut).
//
// (M15) Out at sea (OpenSea.js; App's state.sea, four times a second): the surf's far roar from the shore that's
// there, as loud as its own surf, the air taking its top, until it's gone under the rest; the bank's breakers wave
// by wave (a fourth shore, no waterline to it: _barStations) and in that roar; the sea's own wash as rough as the
// wind's sea is there, and each crest breaking near you where it's seen to (Whitecaps.rollers: _whitecaps); the
// wind off open water for the coast's, steadier; the hull's slaps and lapping as big as the sea she's in; no reef
// crackle over deep water; a working flock calling, and every plunge heard.
//
// Signal flow
//   one-shots + beds above water → above ─→ muffle LP ×2 ─→ aboveOut ─┐
//     surf events → per event HRTF panner (+ air absorption) → above   │
//     engine → engine LP ─┐                                            │
//     hull / rush / slaps ┴→ boatSum ─┬→ HRTF panner (at the boat) → above   (from outside)
//                                     └→ unpanned → above                    (at the helm)
//     pier lapping → HRTF panner (under the pier, nearest point) → above
//     (M11) the rain's beds → rain LP (shut down under a roof) → above
//     footsteps → foot (dry, no reverb) → above
//     birds, gulls, terns, whale blow / splashes → per event HRTF panner → above
//   whale song → HRTF panner (at the whale) → song LP + gain (open underwater) ─────┤
//   underwater bed + strokes → under (× underwater) ──────────────────────┤
//   submerge / emerge → near (unfiltered) ────────────────────────────────┤
//   master (volume, mute) → safety limiter → destination ←────────────────┘
//
// Levels: every sound has a target loudness (LUFS, momentary) for its reference situation in MIX below;
// the gain is target minus the file's measured loudness (soundBank.js).

import { WORLD } from '../world/WorldLayout.js';
import { BANK } from './soundBank.js';
import { SURF_HURRICANE } from '../game/Weather.js';
import { G } from '../core/Globals.js';
import { seaGain, openWater, roarCut, roarCarry } from './OpenSea.js';
import { TAIL, BOLT, pushShare, pushRate, tailDb, tailSlice, boltDb } from './FlatsSound.js';

const clamp = ( v, a, b ) => ( v < a ? a : v > b ? b : v );
const lerp = ( a, b, t ) => a + ( b - a ) * t;
const num = ( v, d ) => ( typeof v === 'number' && Number.isFinite( v ) ? v : d );
const smooth = ( a, b, x ) => {

	const t = clamp( ( x - a ) / ( b - a ), 0, 1 );
	return t * t * ( 3 - 2 * t );

};

const dB = ( d ) => Math.pow( 10, d / 20 );
const MONO = dB( - 3 ); // a mono file plays on both channels: +3 dB against its (mono) measured loudness

// Target loudness (LUFS, momentary) of each sound in its reference situation.
//   beds: at full weight; one-shots: per event (maximum momentary loudness)
export const MIX = {
	crash: - 15, // a wave breaking 10 m away (average wave; ±6 dB with the wave's height; line source: -4 dB per doubling)
	wash: - 20, // the bore running up the sand, 5 m away
	backwash: - 23, // the swash draining back down, 5 m away
	surfFar: - 31, // distant roar at 50 m from the shore (falls off slowly)
	wind: - 36, // 7 m/s, at the top of a gust (gusts come and go; lulls are near silent)
	palms: - 39, // inland among the trees in a gust
	crickets: - 33, // inland at night
	pierLap: - 32, // water lapping the piles, 3 m away
	reef: - 43, // underwater: snapping-shrimp crackle and low rumble (hydrophone), kept well in the background
	boatRush: - 27, // water past the hull at ~9 m/s
	boatLap: - 34, // lapping on the hull, boat at rest
	hullSlap: - 24, // hard slam at the helm (chop slaps while running are 6-14 dB quieter)
	horn: - 15, // the boat's air horn, at 6 m (it carries: heard across the bay)
	spray: - 30, // spray layer on hard slams
	step: - 56, // footsteps: ~30 dB under the surf at the beach
	swim: - 43, // surface stroke
	uwSwim: - 43, // underwater stroke
	splashSoft: - 38, // wading out of your depth
	splash: - 30, // dropping into the water
	submerge: - 36,
	emerge: - 38,
	gull: - 21, // at 10 m (they call from 25-80 m)
	tern: - 25, // at 10 m
	bird: - 31, // a songbird in the trees, at 10 m (they sing from 10-80 m: ~-35 to -50)
	dove: - 34, // a dove cooing, at 10 m
	birdChorus: - 35, // dawn chorus bed, inland at its peak
	whaleSong: - 26, // humpback song underwater, 30 m from the whale (heard only within WHALE_RANGE)
	whaleBlow: - 20, // the blow at 10 m
	whaleBurst: - 17, // breaching: bursting out of the water, at 10 m
	whaleSplash: - 11, // breach re-entry, at 12 m
	whaleDrip: - 30, // water sheeting off the raised flukes, at 8 m
	whaleFluke: - 22, // the flukes slipping under, at 10 m
	// fishing: the rod and reel are in your hands (close, a little to the right), the bobber out on the water
	rodSwish: - 30, // a full-power cast whooshing past (weaker casts quieter)
	bail: - 40, // the bail wire flipping open / snapping shut
	lineOut: - 38, // line peeling off the spool as the cast flies out
	plop: - 30, // the bobber landing, at 4 m (falls off with distance)
	reelWind: - 36, // cranking steadily
	reelDrag: - 29, // the drag screaming under a fast run
	lineStrain: - 44, // line creaking at the breaking point
	lineSnap: - 24, // the line parting
	fishSplash: - 24, // a hooked fish thrashing at the surface, at 6 m
	fishFlop: - 32, // the landed fish flapping on the line in front of you
	coins: - 30, // paid at the stand
	// (Salt Life) the speargun, under water in your hands (the fishing recordings stand in: spearShot)
	spearShot: - 26, // the bands slapping forward as the shaft leaves
	spearLine: - 40, // the shooting line whipping off its wraps
	spearThud: - 30, // the shaft going into a fish, a few metres off
	spearClank: - 31, // the tip striking rock or coral, a pile
	bandStretch: - 42, // a band drawn back to its notch
	// (Salt Life) the cast net (the fishing and water recordings stand in: netThrow)
	netSwish: - 31, // the net spinning out of your hands (a badly timed throw quieter)
	netLine: - 41, // the hand line running off your wrist after it
	netSplash: - 27, // the lead line slapping down in its ring, at 5 m (a full spread)
	netLead: - 35, // single leads plinking in round it
	netLand: - 33, // the leads coming down on sand or a deck, at 5 m
	netPull: - 42, // hand over hand: the line through your hands, the netting dripping
	netLift: - 31, // the purse coming up out of the water, streaming
	netDump: - 30, // the catch spilled out, flapping
	// (M9) the rain and the thunder
	rain: - 29, // a downpour, out in it (a shower is the light patter's, a third of the way up to this)
	rainLight: - 35, // a light shower's patter
	rainBoat: - 26, // a downpour drumming on the boat, aboard her
	// (M11) the rain on what it falls on, all about you: the sea in a shower, in steady rain, in a
	// downpour, and a downpour hissing on it close by; wood in a shower and in a downpour, and its drops
	// slapping right by; a drip landing 2 m off
	rainWaterLight: - 35,
	rainWater: - 32,
	rainWaterHeavy: - 29,
	rainPond: - 29,
	rainWoodLight: - 35,
	rainWoodHeavy: - 30,
	rainPorch: - 30,
	drip: - 30,
	// (M14) the rain on a tin roof over you, heard from beneath it (as it sets in; heavier): louder than the
	// rain out in it, as a tin roof is; and the shelter's radio, across its hall, under the storm
	rainTinLight: - 28,
	rainTin: - 22,
	radio: - 34,
	thunderNear: - 16, // a crack 1 km off (louder nearer, as the root of its nearness)
	thunderFar: - 25, // a rumble 8 km off (falling to -35 at 20 km)
	// (M10) the weather's cost to the boat, at the helm or on deck, and the shutters in a blow
	engineIdle: - 30, // at the helm
	engineRun: - 22, // at the helm, full rpm
	// (M16) the fleet: each boat's engine is in ENGINES, these are the rest of what's new
	paddle: - 36, // a stroke of the kayak's blade, right by you
	reelElectric: - 34, // the sportfisher's electric reel winding
	radioHiss: - 44, // the VHF's speaker, under what it says
	radioSquelch: - 34, // its squelch breaking
	turtleBreath: - 28, // a nesting turtle's sigh, a few metres off (they're heard across a quiet beach)
	turtleSand: - 30, // a throw of her flippers
	turtleCrawl: - 33, // a flipper biting in
	turtleHatch: - 42, // a nest's hatchlings scrabbling, all of them out
	hauler: - 30, // the lobster boat's trap hauler, at the rail
	starter: - 22, // the engine catching (its starter cranking some 12 dB under it, as recorded)
	hullBump: - 26, // the hull knocking a pile at 6 m/s (gentler knocks quieter, down to 10 dB)
	hullKnock: - 19, // and the heavy wooden bang under a hard one
	keelScrape: - 25, // the keel grinding along the bottom at 4 m/s
	bucket: - 31, // a scoop bailed over the side, in your hands
	bilgePump: - 40, // the bilge pump's hum and its outflow
	bilgeSlosh: - 33, // the water in her bilge, up to the engine, sloshing as she works in a sea
	hullCreak: - 31, // the hull creaking in a heavy sea
	shutter: - 22, // a shutter banging in a blow, at 10 m
	// (M14) a roof's sheet torn off in a hurricane, at 10 m (a bigger slam than a shutter's: about as loud as
	// the hurricane's wind there, heard under its roar 30 m off), and one landing at 10 m: against a wall or
	// on something hard as a shutter bangs, on the sand or the grass duller and SHEET_SOFT dB quieter (as
	// hard as it comes down: up to 8 dB quieter, slow)
	sheetTear: - 19,
	sheetLand: - 22,
	// (M15) the open sea's wash at 7 m/s, as grown as it gets (more in a stronger wind, with its whitecaps: seaGain);
	// a crest spilling at 10 m (as long as it's breaking, up to 6 dB either way); the wind off open water, as the
	// coast's; a tern plunging at 10 m (a bird's takeoff and a pelican's dive by how big)
	seaOpen: - 37,
	whitecap: - 30,
	windSea: - 36,
	birdPlunge: - 32,
	// (M17) the flats (FlatsSound.js), chosen by ear: a bonefish's tail slapping the top 10 m off (a permit's 3 dB more); a school of 12
	// rushing off through shallow water 15 m off; the kayak's own water at her seat at her hull speed on still water
	tailSplash: - 33,
	schoolBolt: - 26,
	kayakPush: - 40,
};

// (M12) thunder from far off: it fades from the first distance (m: refracted up over the listener) and is
// gone by the second (Lightning hears none farther), by up to this many dB
const THUNDER_FADE = [ 14000, 22000, 20 ];

// the fishing sounds (loaded when the rod comes out)
const FISHING = [ 'reel_wind', 'reel_drag', 'line_strain', 'rod_swish', 'bail_click', 'line_out', 'plop', 'line_snap', 'fish_splash', 'fish_flop' ];
// (Salt Life) and the cast net's besides (loaded when it comes out)
const NET_SET = [ 'splash', 'swim', 'emerge', 'step_water', 'step_wetsand' ];
// (M10) the boat's hull and engine in the weather (loaded once you're aboard: the starter's needed
// at the helm); the shutters in a blow from this wind (m/s: (M14) a fresh breeze's, the loose ones begin)
const HULL_SET = [ 'hull_slap', 'starter', 'hull_bump', 'shutter', 'keel_scrape', 'bucket', 'bilge_pump', 'bilge_slosh', 'hull_creak' ];
const SHUTTER_WIND = 9;
// (M16) each boat's own engine (none on the kayak: nothing but her paddle). starter: her own (the lobster boat's is 'starter'); idle and run: its beds, crossfaded with rpm
// from fade[ 0 ] to fade[ 1 ] (the lobster boat has the one recording, opened up); db: at the helm at idle, at full rpm;
// rate: of the running bed at rpm 0, and what full rpm adds (the recordings are of a cruise); lp: the top of what's
// heard at rpm 0, and what full rpm adds: a diesel's below deck and dark, an outboard's out in the open behind you
export const ENGINES = {
	lobster: { run: 'boat_engine', db: [ MIX.engineIdle, MIX.engineRun ], rate: [ 0.8, 0.85 ], lp: [ 900, 6500 ] },
	console: { starter: 'outboard_start', idle: 'outboard_idle', run: 'outboard_run', fade: [ 0.18, 0.4 ], db: [ - 28, - 21 ], rate: [ 0.76, 0.48 ], lp: [ 1800, 8000 ] },
	twin: { starter: 'outboard_start', idle: 'twin_idle', run: 'twin_run', fade: [ 0.18, 0.4 ], db: [ - 27, - 20 ], rate: [ 0.74, 0.46 ], lp: [ 1800, 8000 ] },
	sportfisher: { starter: 'diesels_start', idle: 'diesels_idle', run: 'diesels_run', fade: [ 0.18, 0.42 ], db: [ - 32, - 23 ], rate: [ 0.74, 0.5 ], lp: [ 600, 4200 ] },
	crabber: { starter: 'diesels_start', idle: 'diesels_idle', run: 'diesels_run', fade: [ 0.2, 0.46 ], db: [ - 30, - 23 ], rate: [ 0.6, 0.4 ], lp: [ 500, 2600 ] }, // ((M22) one slow diesel under her deck: the sportfisher's, turned down)
	kayak: null,
};
// (M16) an outboard going by (passingOutboard): her recording, m she's heard to, m where she's at its level, its level (LUFS) at idle (a
// flat-out one's 6 dB more), its rate at no throttle and what full adds. ((M17) Her level by ear: 9 dB under M16's -27, so that flat
// out 12 m off she's 9 dB under your own console flat out at her helm, as published helm and pass-by levels have it.)
// ((M20) hrtf: dB her recording gains through the HRTF panner of mid and high over low's equal-power one, taken off there. Measured
// in the game she was on her level on low and 4.7 dB over it on mid and high; Chromium's HRTF adds that much to a low, even sound
// like hers: tools/audio/levels.mjs, tools/audio/hrtf.mjs, docs/m20/finish.md)
export const PASSING = { bank: 'outboard_run', range: 700, ref: 12, db: - 36, rate: [ 0.7, 0.45 ], hrtf: 4.4 };
// (M20) ears this near the boat's own sound (m: her hull's middle, a little up) are in her: her water and her engine round you,
// as at a helm, not panned from a point under you (sat in the kayak her push was 4.8 dB under its level on low, through her
// panner and its mono trim both: tools/audio/levels.mjs, docs/m20/finish.md)
const IN_BOAT = 1.5;
// which of them a boat has: the console's two outboards are her own sound
export const engineOf = ( id, twin ) => id === 'console' && twin ? 'twin' : id;
const ENGINE_BEDS = [ 'boat_engine', 'outboard_idle', 'outboard_run', 'twin_idle', 'twin_run', 'diesels_idle', 'diesels_run' ];
// ((M14) the roofs' sheets torn off and landing: loaded once the wind's near what tears them off (m/s: Marta's
// sign goes from 27); a landing on the sand or the grass this much quieter (dB), slowed and its
// top cut)
const SHEET_WIND = 24, SHEET_SOFT = 8;
// (M17) the flats' tails and bolts: loaded once you're on or near the flats (App's state.flats)
const FLATS_SET = [ 'tail_splash', 'school_bolt' ];

// forest bird sprite: slices per source recording (a singer sings from one of them)
const FOREST = [ [ 0, 1, 2, 3, 4, 5, 6 ], [ 7, 8, 9, 10, 11, 12 ] ];
const WHALE_SET = [ 'whale_blow', 'big_splash', 'emerge' ];
// the whale is only heard within this distance (m), faded out over its last 30 m
const WHALE_RANGE = 100;
// (Salt Life) a fair day's surf: the shore waves' amplitude (m), and the far roar's intensity then (App)
const FAIR_SURF = 0.34;
const FAIR_SURF_FAR = FAIR_SURF / 0.6;
// (M13) the surf's intensity at a hurricane's biggest (1: a gale's)
const SURF_LOUDEST = SURF_HURRICANE / 0.6;
// (M13) the wind (m/s) from which its lulls stay loud, all of them by the second (a hurricane's)
const HOWL = [ 24, 34 ];
// (M14) the rain under a rock: the share of what you hear of it that's the drops on you and within arm's
// reach (by their distances from your ears: those within 1.2 m and on you, against those out to 30 m), and
// of the rain beyond a rock's face, what's heard round its edges (as power)
const RAIN_NEAR = 0.15, ROUND_ROCK = 0.25;

// (M13) dB the shelter's walls take off the storm outside (its wind, surf, rain; half of it off the thunder)
const WALLS = 13;

// (M15) the land's nearest (m) from which the surf's far roar goes from the near law to the far, by the second; the
// LUFS it's faded out between, gone under anything else; the reef's crackle over a bottom this deep (m: snapping
// shrimp live on it to 60 m or so, the crackle thinning as it's further off); and whitecaps: the most heard about
// you (m; fewer on low, its one voice for the nearest), how often they're looked for (s)
const FAR_SURF = [ 300, 800 ], ROAR_GONE = [ - 66, - 60 ], REEF_BOTTOM = [ 120, 50 ];
const CAP_RANGE = { low: 25, mid: 35, high: 35 }, CAP_LOOK = 0.2;
// a working flock: how often one of it calls (s, with the most of it near you), how far they're heard (m), and a
// plunge's reach (m)
const FLOCK_CALL = [ 0.5, 1.6 ], FLOCK_HEARD = 450, PLUNGE_HEARD = 300;

// per-surface footstep trims (dB)
const STEP = {
	sand: [ 'step_sand', 0 ], wetsand: [ 'step_wetsand', 0 ], wood: [ 'step_wood', 2 ],
	water: [ 'step_water', 0 ], grass: [ 'step_grass', 2 ], rock: [ 'step_rock', 1 ],
};

// max simultaneous one-shot voices per category (oldest is faded out beyond this)
const LIMITS = { tail: 3, bolt: 2, turtle: 3, hatch: 2, radio: 1, step: 3, swim: 2, splash: 3, trans: 2, hull: 3, gull: 2, crash: 7, wash: 5, back: 5, bird: 4, tern: 2, whale: 4, rod: 4, fish: 3, coin: 1, net: 6, thunder: 2, start: 1, bucket: 2, creak: 2, shutter: 2, drip: 2, sheet: 3, whitecap: 4, plunge: 3 };
// Salt Life: All the Spaces allows 16 / 32 / 64 sounds at once by device tier. Beds and one-shots
// together stay under it (a new one-shot is left out when it's full), and the low tier keeps fewer of
// each kind so the surf can't crowd out the footsteps.
const VOICES = { low: 14, mid: 30, high: 62 };
const LOW_LIMITS = { ...LIMITS, tail: 1, bolt: 1, turtle: 2, hatch: 1, step: 2, splash: 2, hull: 2, gull: 1, crash: 3, wash: 2, back: 2, bird: 2, tern: 1, whale: 2, rod: 3, fish: 2, net: 3, thunder: 1, creak: 1, shutter: 1, drip: 1, sheet: 2, whitecap: 1, plunge: 1 };
// a bed that has been silent this long (s) stops, freeing its voice (it starts again when wanted)
const BED_IDLE = 4;

// Salt Life: Ogg Opus where the browser decodes it, else the AAC copies (older Safari); a failed Ogg
// decode falls back to the AAC copy too
const EXT = ( () => {

	try {

		return document.createElement( 'audio' ).canPlayType( 'audio/ogg; codecs="opus"' ) ? '.ogg' : '.m4a';

	} catch {

		return '.ogg';

	}

} )();

// loaded at resume(); everything else on first use
const CORE = [ 'surf_crash', 'surf_wash', 'surf_backwash', 'surf_far', 'wind', 'palms', 'step_sand', 'step_wetsand', 'step_wood', 'step_water', 'step_grass', 'splash', 'swim' ];

// surf stations: a row along the waterline around the listener
const ST_N = 9, ST_GAP = 11, TRANSECT = 110, SWASH_UP = 0.4;

const EMPTY = {};

export class SoundScape {

	// Does not touch Web Audio: the context is created on the first resume() (autoplay policy).
	// shore (optional): { shore: ShoreWaves, field: shore field { res, data }, terrain: TerrainData }; found
	// on window.__app when not given (see attachShore()).
	// Salt Life: `context` / `output` give the audio context and the node everything goes to (All the
	// Spaces' sound groups: nothing may go straight to the speakers); `tier` sets the panning and how
	// many sounds play at once.
	constructor( { baseUrl = ( ( import.meta.env && import.meta.env.BASE_URL ) || '/' ) + 'audio/', shore = null, context = null, output = null, tier = 'high' } = {} ) {

		this.baseUrl = baseUrl;
		this._context = context;
		this._output = output;
		this.tier = VOICES[ tier ] ? tier : 'high';
		this.maxVoices = VOICES[ this.tier ];
		this.limits = this.tier === 'low' ? LOW_LIMITS : LIMITS;
		this.ctx = null;
		this._failed = false;
		this._muted = false;
		this._volume = 0.8;
		this._buffers = new Map(); // name -> AudioBuffer
		this._loading = new Map(); // name -> Promise
		this._beds = new Map(); // name -> { src, gain, trim }
		this._voices = {}; // category -> [ { src, gain, end } ]
		// ((M14) voices stopped, fading out, still sounding till they end: counted against the cap, as All the
		// Spaces' checks count them, from their start to their end)
		this._fading = 0;
		this._last = {}; // bank -> last slice index
		this._acc = 0;
		this._gullT = 6;
		this._ternT = 4;
		this._birdT = 2;
		this._singers = [];
		this._wh = { blow: false, breaches: - 1, splashes: - 1, fluke: 0, sing: 1 };
		this._slapT = 0;
		this._creakT = 2;
		this._engine = 0; // 0..1 engine running (ramped in the mixer)
		this._engineOn = false;
		this._gust = { v: 0.4, target: 0.6, t: 0 };
		this._shore = null;
		if ( shore ) this.attachShore( shore );
		this._shore2 = null; // (M12) a westerly's swell, crossing the south's (addShore)
		this._shore3 = null; // (M14) the north shore's sea (addShore( ..., 2 ))
		this._shore4 = null; // (M15) the bank's (addShore( ..., 3 ))
		this._caps = null; // (M15) the sea's whitecaps (attachSea)
		this._capT = 0;
		this._capSeen = new Map();
		this._capNew = [];
		this._capAt = ( x, z, along, half, on, w, id ) => {

			if ( this._capSeen.has( id ) ) return;
			this._capSeen.set( id, this.ctx.currentTime );
			this._capNew.push( { x, z, half, on } );

		};
		this._walls = 0; // (M13) dB the shelter's walls take off the storm (WALLS, while you're inside)
		this._tailAt = - 1; // ((M17) when a tail was last heard: TAIL.gap)
		this._fakeT = 3;
		this._warned = new Set();
		this.env = {
			lx: 0, ly: 1.7, lz: 0, fx: 0, fy: 0, fz: - 1, ux: 0, uy: 1, uz: 0,
			u: 0, depth: 0, surf: 0.5, shoreDist: 60, onLand: true, wind: 7, day: 1, nearPier: false, hour: null, inside: 0, song: 1, gulls: 1,
			shoreX: 0, shoreZ: 1,
			land: 60, open: 0, grown: 0, seaBig: 1, bottom: 0, roar: null, surfX: 0, surfZ: 1, surfFar: 0, windX: 0, windZ: 0,
			boat: { active: false, rpm: 0, speed: 0, x: 0, y: 0, z: 0, inside: false },
			hull: { flood: 0, pump: false, scrape: 0, wear: 0, motion: 0 },
			rainOn: { water: 0, wood: 0, nearWater: 0, nearWood: 0, under: 0, tin: 0, tinOver: 0, overhead: 0, walled: 0 },
		};
		const sw = WORLD.swellDir || { x: - 0.12, y: - 1 };
		const l = Math.hypot( sw.x, sw.y ) || 1;
		this._swell = { x: sw.x / l, z: sw.y / l }; // travel direction of the swell = towards the beach

	}

	// ------------------------------------------------------------------ public API

	// Optional: the game's shore waves (else taken from window.__app on first use).
	attachShore( { shore, field, terrain } ) {

		this._shore = shore && field && terrain ? { shore, field, terrain, stations: null, stAt: { x: 1e9, z: 1e9 } } : null;

	}

	// (M12) a second swell's waves (a westerly's: its field, and its shore as attachShore's), heard
	// breaking along the shore as the first's are, while they have a height; (M14) or the third's (slot 2:
	// the north shore's sea)
	addShore( { shore, field }, slot = 1 ) {

		const first = this._shoreSrc();
		// ((M15) slot 3: the bank's, breaking over a bar with no waterline)
		this[ slot === 3 ? '_shore4' : slot === 2 ? '_shore3' : '_shore2' ] = first && shore && field ? { shore, field, terrain: first.terrain, stations: null, stAt: { x: 1e9, z: 1e9 }, bar: slot === 3 } : null;

	}

	// (M15) the sea's whitecaps (ocean/Whitecaps: each heard as it breaks near you, _whitecaps)
	attachSea( caps ) {

		this._caps = caps;

	}

	// Call from a user gesture: creates the context and graph, starts loading the core sounds.
	async resume() {

		if ( this._failed ) return false;
		if ( ! this.ctx ) {

			const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
			if ( typeof AC !== 'function' && ! this._context ) {

				this._failed = true;
				return false;

			}

			try {

				this.ctx = this._context ? this._context() : new AC( { latencyHint: 'balanced' } );
				this._build();

			} catch ( e ) {

				this._warn( e );
				this._failed = true;
				return false;

			}

			for ( const n of CORE ) this._want( n );

		}

		try {

			if ( this.ctx.state === 'suspended' ) await Promise.race( [ this.ctx.resume(), new Promise( ( r ) => setTimeout( r, 1500 ) ) ] );

		} catch ( e ) {

			this._warn( e );

		}

		return this.enabled;

	}

	get enabled() {

		return !! this.ctx && ! this._failed && this.ctx.state === 'running';

	}

	get muted() {

		return this._muted;

	}

	get volume() {

		return this._volume;

	}

	setMuted( m ) {

		this._muted = !! m;
		this._applyVolume();

	}

	// 0..1 (perceptual taper)
	setMasterVolume( v ) {

		this._volume = clamp( num( v, this._volume ), 0, 1 );
		this._applyVolume();

	}

	// Per frame: listener pose, mixer ramps and surf / life events at ~30 Hz. Cheap.
	update( dt, state ) {

		if ( ! this.ctx || this._failed ) return;
		try {

			this._dtEnv = clamp( num( dt, 1 / 60 ), 0, 0.25 );
			this._readState( state && typeof state === 'object' ? state : EMPTY );
			if ( this.ctx.state !== 'running' ) return;
			this._acc += clamp( num( dt, 1 / 60 ), 0, 0.25 );
			if ( this._acc < 1 / 30 ) return;
			const step = Math.min( this._acc, 0.25 );
			this._acc = 0;
			const now = this.ctx.currentTime;
			this._placeListener();
			this._mix( now, step );
			this._surf( step );
			this._life( step );
			this._blow( step );
			this._whitecaps( step );
			this._birds( now, step );
			this._whale( now, step );
			this._reel( now );

		} catch ( e ) {

			this._warn( e );

		}

	}

	// (M11) a drip landing near you (fx/Drips.js, as it's seen land) on what it sounds on (Drips.LANDS):
	// 2 tin, it rings; 1 wood or the boat, dull (the drop slowed and its top cut)
	drip( x, y, z, on ) {

		if ( ! this.ctx || this._failed ) return;
		try {

			const dull = on === 1;
			const v = this._shotAt( 'drips', 'drip', x, y + 0.03, z, MIX.drip + ( Math.random() - 0.5 ) * 4, ( dull ? 0.75 : 1 ) * ( 0.96 + Math.random() * 0.08 ), 0, 2 );
			if ( v && dull ) v.extra[ 0 ].frequency.value = Math.min( v.extra[ 0 ].frequency.value, 2500 );

		} catch ( e ) {

			this._warn( e );

		}

	}

	// 'sand' | 'wetsand' | 'wood' | 'water' | 'grass' | 'rock'
	footstep( surface ) {

		const [ bank, trim ] = STEP[ surface ] || STEP.sand;
		this._shot( bank, 'step', this.foot, MIX.step + trim + ( Math.random() - 0.5 ) * 3, 0.94 + Math.random() * 0.12 );

	}

	// the player dropping into / wading out of their depth (strength 0..1)
	splash( strength ) {

		const s = clamp( num( strength, 0.5 ), 0, 1 );
		if ( s < 0.6 ) this._shot( 'swim', 'splash', this.above, MIX.splashSoft + s * 6, 0.9 + Math.random() * 0.1 );
		else this._shot( 'splash', 'splash', this.above, MIX.splash - ( 1 - s ) * 8, 0.95 + Math.random() * 0.1 );

	}

	// (M16) the kayak's blade going in (f: how hard it's pulled, 0..1)
	paddleStroke( f = 0.6 ) {

		const s = clamp( num( f, 0.6 ), 0, 1 );
		this._shot( 'paddle', 'swim', this.above, MIX.paddle - ( 1 - s ) * 6 + ( Math.random() - 0.5 ) * 2, 0.94 + Math.random() * 0.12 );

	}

	// (M16) the VHF's speaker on (Radio: while it's reading or you're on a call), and its squelch breaking
	radioOn( on ) {

		this._radioOn = !! on;

	}

	radioSquelch() {

		this._shot( 'radio_squelch', 'radio', this.above, MIX.radioSquelch + ( Math.random() - 0.5 ) * 2, 0.96 + Math.random() * 0.08 );

	}

	// (M16) the lobster boat's trap hauler turning, at the rail (TrapWork, while a trap comes up)
	haulerRun( on ) {

		this._hauling = !! on;

	}

	// (M16) a nesting turtle's night (world/NestingTurtles.js's `sounds`): App hands it these. x, y, z: where; s: 0..1
	turtleHooks() {

		const at = ( bank, cat, mix, rate, spread, ref ) => ( x, y, z, s ) => {

			if ( s <= 0 ) return; // (the last hatchling gone)
			try {

				this._shotAt( bank, cat, x, y, z, MIX[ mix ] - ( 1 - clamp( num( s, 1 ), 0, 1 ) ) * 10, rate + Math.random() * spread, 0, ref, 1 );

			} catch ( e ) {

				this._warn( e );

			}

		};
		return {
			breath: at( 'turtle_breath', 'turtle', 'turtleBreath', 0.7, 0.12, 5 ), // (slowed: she's a big animal, and it's a slow sigh)
			sandThrown: at( 'turtle_sand', 'turtle', 'turtleSand', 0.82, 0.2, 4 ),
			crawlStroke: at( 'turtle_crawl', 'turtle', 'turtleCrawl', 0.72, 0.14, 4 ),
			scramble: at( 'turtle_hatch', 'hatch', 'turtleHatch', 1.3, 0.25, 2.5 ),
		};

	}

	swimStroke() {

		if ( this.env.u > 0.5 ) this._shot( 'uw_swim', 'swim', this.under, MIX.uwSwim + ( Math.random() - 0.5 ) * 3, 0.9 + Math.random() * 0.2 );
		else this._shot( 'swim', 'swim', this.above, MIX.swim + ( Math.random() - 0.5 ) * 3, 0.92 + Math.random() * 0.16 );

	}

	submerge() {

		this._shot( 'submerge', 'trans', this.near, MIX.submerge, 0.95 + Math.random() * 0.1 );

	}

	emerge() {

		this._shot( 'emerge', 'trans', this.near, MIX.emerge, 0.95 + Math.random() * 0.1 );

	}

	engineStart() {

		this._engineOn = true;
		this._wantEngine();
		for ( const n of [ 'boat_rush', 'boat_lap', 'hull_slap' ] ) this._want( n );

	}

	engineStop() {

		this._engineOn = false;

	}

	// (M16) an outboard going by that isn't the boat you hear (Pearl's: game/PearlsBoat.sound -> { x, y, z, speed, throttle }, or
	// null): the console's recording, at her, one voice, loaded and sounding only within PASSING.range
	passingOutboard( o ) {

		if ( ! this.enabled || ! this.ctx ) return;
		const e = this.env, now = this.ctx.currentTime, near = !! o && Math.hypot( o.x - e.lx, o.y - e.ly, o.z - e.lz ) < PASSING.range;
		let v = this._passing;
		if ( ! v ) {

			if ( ! near || this._playing() >= this.maxVoices ) return;
			const buf = this._want( PASSING.bank );
			if ( ! buf ) return;
			const c = this.ctx, src = c.createBufferSource(), gain = c.createGain(), air = c.createBiquadFilter(), pan = this._panner( this.above, PASSING.ref, 1 );
			src.buffer = buf;
			src.loop = true;
			gain.gain.value = 0;
			air.type = 'lowpass';
			src.connect( gain ).connect( air ).connect( pan );
			src.start( now + 0.02, Math.random() * buf.duration );
			v = this._passing = { src, gain, air, pan };

		}

		if ( ! near ) {

			// (she's gone out of hearing: at nothing by then)
			try {

				v.src.stop();

			} catch ( err ) { /* already stopped */ }

			v.gain.disconnect();
			v.air.disconnect();
			v.pan.disconnect();
			this._passing = null;
			return;

		}

		const d = Math.hypot( o.x - e.lx, o.y - e.ly, o.z - e.lz );
		v.pan.positionX.value = o.x;
		v.pan.positionY.value = o.y + 0.8;
		v.pan.positionZ.value = o.z;
		v.air.frequency.value = clamp( 18000 / ( 1 + d / 45 ), 1500, 18000 );
		v.src.playbackRate.value = PASSING.rate[ 0 ] + PASSING.rate[ 1 ] * o.throttle;
		// (dying away at the edge of hearing, so it stops at nothing)
		this._ramp( v.gain.gain, dB( PASSING.db + 6 * o.throttle - ( this.tier === 'low' ? 0 : PASSING.hrtf ) ) / dB( BANK[ PASSING.bank ].lufs ) * ( 1 - smooth( PASSING.range * 0.75, PASSING.range, d ) ), 0.4 );

	}

	// (M10) aboard: the hull's and the engine's sounds, ready before the helm's first crank
	boatReady() {

		for ( const n of HULL_SET ) this._want( n );
		this._boatWanted = true;
		this._wantEngine();

	}

	// (M16) her engine's beds, whichever she is
	_wantEngine() {

		const E = ENGINES[ this.env.boat.sound ];
		if ( ! E ) return;
		this._want( E.run );
		if ( E.starter ) this._want( E.starter );
		if ( E.idle ) this._want( E.idle );

	}

	// the starter turning her over: a crank that won't catch, or one that does (as Hull.CRANK_S ends)
	// and runs on into her idle as the engine's bed comes up (at its own speed, to keep that time)
	crank( catches ) {

		// ((M16) hers; slice 0 and any others are cranks that don't catch, slice 1 the one that does)
		const E = ENGINES[ this.env.boat.sound ], bank = E && E.starter || 'starter', n = BANK[ bank ].slices.length;
		this._shot( bank, 'start', this.boatSum, MIX.starter, 1, 0, catches ? 1 : n > 2 && Math.random() < 0.5 ? 2 : 0 );

	}

	// the hull knocking a pile, or dropping onto the bottom (closing speed, m/s): a gentle one's a bump;
	// a hard one off a pile has a heavy wooden bang under it (the shutter's, slow and low)
	hullKnock( speed, ground = false ) {

		const v = clamp( num( speed, 1 ), 0, 12 ), k = smooth( 0.6, 6, v );
		this._shot( 'hull_bump', 'hull', this.boatSum, MIX.hullBump - ( 1 - k ) * 10, ( ground ? 0.75 : 0.95 ) + Math.random() * 0.1 );
		if ( ! ground && v > 1.5 ) this._shot( 'shutter', 'hull', this.boatSum, MIX.hullKnock - ( 1 - k ) * 8, 0.56 + Math.random() * 0.08 );

	}

	// a scoop of the bucket thrown over the side (its splash and drips run on under the next: two at once)
	bailScoop() {

		this._shot( 'bucket', 'bucket', this.near, MIX.bucket + ( Math.random() - 0.5 ) * 3, 0.92 + Math.random() * 0.16 );

	}

	// the bow slamming into a sea (strength 0..1): slap on the hull + spray
	// (M9) thunder in a thunderstorm: loaded when it's thundery, so the first is ready to be heard
	thunderReady() {

		this._want( 'thunder' );

	}

	// a strike's thunder, as it gets here: m away (as it's come, from the cloud), from `dir` (a unit
	// vector toward it), power 0..1. A crack near by (within 3 km), a rumble farther off; placed some way
	// off the way it came, dulled by distance and slowed a little the farther it's come
	thunder( m, dir, power = 1 ) {

		const e = this.env, d = Math.max( 300, num( m, 3000 ) ), near = d < 3000;
		// ((M12) past THUNDER_FADE[ 0 ] it's refracted up over the listener, and gone by THUNDER_FADE[ 1 ]:
		// Lightning hears none farther)
		const fade = clamp( ( d - THUNDER_FADE[ 0 ] ) / ( THUNDER_FADE[ 1 ] - THUNDER_FADE[ 0 ] ), 0, 1 );
		const lufs = ( near ? MIX.thunderNear + 10 * Math.log10( 1000 / d ) : MIX.thunderFar - 10 * Math.log10( d / 8000 ) * 2.5 ) - THUNDER_FADE[ 2 ] * fade * fade;
		const k = 80, dx = num( dir && dir.x, 0 ), dy = num( dir && dir.y, 0.3 ), dz = num( dir && dir.z, - 1 );
		const v = this._shotAt( 'thunder', 'thunder', e.lx + dx * k, e.ly + Math.max( 10, dy * k ), e.lz + dz * k, lufs - ( 1 - clamp( power, 0, 1 ) ) * 4 - this._walls * 0.5,
			( near ? 0.97 : 0.9 ) + Math.random() * 0.06, 0, 60, 1, near ? Math.floor( Math.random() * 2 ) : 2 + Math.floor( Math.random() * 2 ) );
		// (the farther, the more of its crack the air takes: only the roll gets here)
		if ( v && v.extra ) v.extra[ 0 ].frequency.value = clamp( 9000 * Math.pow( 1000 / d, 0.8 ), 350, 9000 );

	}

	hullSlap( strength ) {

		const s = clamp( num( strength, 0.5 ), 0, 1 );
		this._shot( 'hull_slap', 'hull', this.boatSum, MIX.hullSlap - ( 1 - s ) * 10, 0.85 + Math.random() * 0.2 );
		if ( s > 0.45 ) this._shot( 'splash', 'hull', this.boatSum, MIX.spray - ( 1 - s ) * 6, 1.15 + Math.random() * 0.2 );

	}

	// ------------------------------------------------------------------ fishing (src/game)

	// the rod came out: load its sounds
	rodReady() {

		for ( const n of FISHING ) this._want( n );

	}

	// the cast: the rod whooshing through the air (power 0..1)
	whoosh( power = 1 ) {

		const p = clamp( num( power, 1 ), 0, 1 );
		this._shot( 'rod_swish', 'rod', this.rod, MIX.rodSwish - ( 1 - p ) * 9, 0.9 + p * 0.2 + Math.random() * 0.06 );

	}

	// the bail wire: flipped open for the cast, snapped shut when reeling starts
	bail( open ) {

		this._shot( 'bail_click', 'rod', this.rod, MIX.bail + ( open ? 0 : 2 ), open ? 1.08 + Math.random() * 0.06 : 0.92 + Math.random() * 0.06 );

	}

	// line paying out off the spool as the bobber flies (power 0..1: farther casts run longer)
	lineOut( power = 1 ) {

		const p = clamp( num( power, 1 ), 0, 1 );
		this._shot( 'line_out', 'rod', this.rod, MIX.lineOut - ( 1 - p ) * 6, 1.25 - p * 0.35 );

	}

	// the bobber landing on the water at p ({ x, y, z })
	plop( p ) {

		if ( ! p ) return;
		this._shotAt( 'plop', 'fish', p.x, p.y, p.z, MIX.plop, 0.95 + Math.random() * 0.15, 0, 4, 1 );

	}

	// a hooked fish thrashing at p (strength 0..1)
	fishSplash( p, strength = 0.5 ) {

		if ( ! p ) return;
		const s = clamp( num( strength, 0.5 ), 0, 1 );
		this._shotAt( 'fish_splash', 'fish', p.x, p.y, p.z, MIX.fishSplash - ( 1 - s ) * 10, 0.9 + Math.random() * 0.2 + ( 1 - s ) * 0.15, 0, 6, 1 );

	}

	// (Salt Life) the boat's air horn, on its wheelhouse roof at p (yours, or someone else's): a blast
	// that lasts while it's held; hornStop( blast ) lets it go (a short fade, as the air stops)
	hornStart( p ) {

		if ( ! p ) return null;
		return this._shotAt( 'boat_horn', 'horn', p.x, p.y, p.z, MIX.horn, 0.98 + Math.random() * 0.04, 0, 6, 0.7 );

	}

	// it moves with its boat
	hornMove( blast, p ) {

		const pan = blast && blast.extra && blast.extra[ 1 ];
		if ( ! pan || ! p ) return;
		pan.positionX.value = p.x;
		pan.positionY.value = p.y;
		pan.positionZ.value = p.z;

	}

	hornStop( blast ) {

		if ( ! blast || ! this.ctx ) return;
		const t = this.ctx.currentTime, g = blast.gain.gain;
		g.cancelScheduledValues( t );
		g.setValueAtTime( g.value, t );
		g.linearRampToValueAtTime( 0, t + 0.35 );
		try {

			blast.src.stop( t + 0.4 );

		} catch ( e ) { /* already stopped */ }

	}

	// the landed fish flapping on the line in front of you
	fishFlop() {

		this._shot( 'fish_flop', 'rod', this.near, MIX.fishFlop, 0.9 + Math.random() * 0.2 );

	}

	lineSnap() {

		this._shot( 'line_snap', 'rod', this.rod, MIX.lineSnap, 0.95 + Math.random() * 0.1 );

	}

	// (Salt Life) the speargun. It has no recordings of its own (yet): the fishing ones stand in,
	// slowed and heard close and clear under water: the bands' slap is the line parting, the line
	// coming off its wraps is line peeling off the reel, the shaft's thud into a fish is the bobber's
	// plop, its tip on rock the bail's click, a band drawn back the line's creak. Loaded with the rod's
	// (rodReady)
	spearShot( bands = 1 ) {

		this._shot( 'line_snap', 'spear', this.near, MIX.spearShot + ( bands > 1 ? 2 : 0 ), 0.55 + Math.random() * 0.06 );
		this._shot( 'line_out', 'spear', this.near, MIX.spearLine, 1.45 + Math.random() * 0.1 );

	}

	// ((M22) what it strikes told apart: steel rings (an iron sheet's landing, sped up till it's a hull's plate struck, the bail's click
	// at its front), rock cracks (a step on rock under the click), the bottom takes it (a step in sand, slowed), a fish it goes into
	// thuds and one it glances off ticks, and one that tears off snaps the line slack)
	spearReady() {

		this.rodReady();
		for ( const n of [ 'sheet_land', 'step_rock', 'step_sand' ] ) this._want( n );

	}

	spearHit( what ) {

		const r = Math.random();
		if ( what === 'fish' ) this._shot( 'plop', 'spear', this.under, MIX.spearThud, 0.55 + r * 0.1 );
		else if ( what === 'steel' ) {

			this._shot( 'sheet_land', 'spear', this.under, MIX.spearClank + 2, 1.7 + r * 0.25, 0, r < 0.5 ? 0 : 1 );
			this._shot( 'bail_click', 'spear', this.under, MIX.spearClank - 1, 0.55 + r * 0.06 );

		} else if ( what === 'sand' ) this._shot( 'step_sand', 'spear', this.under, MIX.spearClank - 3, 0.62 + r * 0.08 );
		else if ( what === 'glance' ) this._shot( 'bail_click', 'spear', this.under, MIX.spearClank - 5, 0.95 + r * 0.1 );
		else if ( what === 'tore' ) this._shot( 'line_snap', 'spear', this.near, MIX.spearShot - 7, 0.8 + r * 0.08 );
		else {

			this._shot( 'step_rock', 'spear', this.under, MIX.spearClank, 0.85 + r * 0.1 );
			this._shot( 'bail_click', 'spear', this.under, MIX.spearClank - 2, 0.62 + r * 0.08 );

		}

	}

	bandStretch() {

		this._shot( 'line_strain', 'spear', this.near, MIX.bandStretch, 0.7 + Math.random() * 0.08 );

	}

	// (Salt Life) the cast net (game/CastNet.js). No recordings of its own either: the rod's swish
	// slowed is the heavy net spinning out, the line peeling off the reel the hand line off the wrist,
	// splashes and plops sped up the lead line's ring coming down, the swim strokes the wet netting
	// drawn in, the emerge the purse streaming as it comes up, the fish flopping the catch spilled out.
	// Yours close and clear; someone else's (`at`: { x, y, z }) placed where it happens
	netReady() {

		for ( const n of [ ...FISHING, ...NET_SET ] ) this._want( n );

	}

	_net( bank, x, lufs, rate, delay = 0, ref = 4, dest = this.near ) {

		const at = delay > 0 && this.ctx ? this.ctx.currentTime + delay : 0;
		if ( x ) return this._shotAt( bank, 'net', x.x, x.y, x.z, lufs, rate, at, ref, 1 );
		return this._shot( bank, 'net', dest, lufs, rate, at );

	}

	// the sweep: q, how well it was timed (0..1: a full spin is louder and quicker)
	netThrow( q = 1, at = null ) {

		const s = clamp( num( q, 1 ), 0, 1 );
		this._net( 'rod_swish', at, MIX.netSwish - ( 1 - s ) * 7, 0.6 + s * 0.12 + Math.random() * 0.05, 0, 4, this.rod );
		this._net( 'line_out', at, MIX.netLine, 0.78 + Math.random() * 0.1, 0.12 );

	}

	// the lead line coming down on the water at p in its ring (strength 0..1: as wide as it opened)
	netSplash( p, strength = 1 ) {

		if ( ! p ) return;
		const s = clamp( num( strength, 1 ), 0, 1 );
		this._net( 'splash', p, MIX.netSplash - ( 1 - s ) * 9, 1.2 + Math.random() * 0.15 + ( 1 - s ) * 0.2, 0, 5 );
		// the leads round the ring: not all at once (the ring's never quite flat as it lands)
		for ( let i = 0; i < 3; i ++ ) this._net( 'plop', p, MIX.netLead - Math.random() * 5, 1.35 + Math.random() * 0.4, 0.02 + i * 0.035 + Math.random() * 0.03, 4 );

	}

	// the leads coming down on dry sand or a deck at p
	netLand( p ) {

		if ( ! p ) return;
		this._net( 'step_wetsand', p, MIX.netLand, 0.75 + Math.random() * 0.1, 0, 4 );
		for ( let i = 0; i < 2; i ++ ) this._net( 'bail_click', p, MIX.netLand - 6 - Math.random() * 4, 0.5 + Math.random() * 0.1, 0.04 + i * 0.05, 3 );

	}

	// one pull, hand over hand: drawing the brails (closing it on the bottom) or hauling the purse in
	netPull( brailing = false, at = null ) {

		this._net( 'swim', at, MIX.netPull + ( brailing ? - 3 : 0 ) + ( Math.random() - 0.5 ) * 3, ( brailing ? 1.1 : 0.9 ) + Math.random() * 0.15, 0, 3 );
		if ( Math.random() < 0.6 ) this._net( 'line_out', at, MIX.netPull - 4, 0.5 + Math.random() * 0.08, 0.05, 3 );

	}

	// the purse up out of the water at bag ({ x, y, z }), streaming (out: clear of it, or still dragging)
	netLift( bag, out = true ) {

		if ( ! bag ) return;
		this._net( 'emerge', bag, MIX.netLift - ( out ? 0 : 5 ), 0.85 + Math.random() * 0.1, 0, 4 );
		this._net( 'step_water', bag, MIX.netLift - 8, 0.8 + Math.random() * 0.15, 0.25, 3 );

	}

	// the catch shaken out of it at bag
	netDump( bag ) {

		if ( ! bag ) return;
		this._net( 'fish_flop', bag, MIX.netDump, 0.95 + Math.random() * 0.15, 0, 3 );
		this._net( 'step_water', bag, MIX.netDump - 6, 1.1 + Math.random() * 0.15, 0.08, 3 );

	}

	// paid at the fish stand
	coin() {

		this._shot( 'coins', 'coin', this.near, MIX.coins, 0.97 + Math.random() * 0.06 );

	}

	// continuous reel sounds, every frame: crankRate (crank turns / s: the gear ticking follows it),
	// dragSpeed (m/s of line a fish takes against the drag), tension (0..1+, the line creaks near 1)
	// (M16) electric: it's the sportfisher's electric reel on the line, not a hand on a crank
	rodLoop( crankRate, dragSpeed, tension, electric = false ) {

		const r = this._rod || ( this._rod = { crank: 0, drag: 0, tension: 0, electric: false } );
		r.electric = !! electric;
		r.crank = clamp( num( crankRate, 0 ), 0, 3 );
		r.drag = clamp( num( dragSpeed, 0 ), 0, 5 );
		r.tension = clamp( num( tension, 0 ), 0, 2 );

	}

	_reel( now ) {

		const r = this._rod;
		if ( ! r ) return;
		// the recorded crank ticks ~16 times a second: about 1.4 crank turns a second
		const wind = smooth( 0.05, 0.35, r.crank );
		const hand = r.electric ? 0 : wind, motor = r.electric ? wind : 0;
		if ( hand > 0 || this._beds.has( 'reel_wind' ) ) this._bed( 'reel_wind', dB( MIX.reelWind ) * hand * ( 0.8 + 0.2 * Math.min( 1, r.crank ) ) / dB( BANK.reel_wind.lufs ), now, 0.08, clamp( r.crank / 1.4, 0.45, 1.3 ) );
		// (M16) its motor up to speed with the winding, and labouring against what's on the line
		if ( motor > 0 || this._beds.has( 'reel_electric' ) ) this._bed( 'reel_electric', dB( MIX.reelElectric ) * motor / dB( BANK.reel_electric.lufs ), now, 0.1, clamp( 0.75 + 0.25 * r.crank / 1.4 - 0.16 * Math.min( 1, r.tension ), 0.6, 1.2 ) );
		const drag = smooth( 0.05, 0.7, r.drag );
		if ( drag > 0 || this._beds.has( 'reel_drag' ) ) this._bed( 'reel_drag', dB( MIX.reelDrag ) * drag / dB( BANK.reel_drag.lufs ), now, 0.06, clamp( 0.7 + r.drag * 0.25, 0.7, 1.25 ) );
		const strain = smooth( 0.7, 1.0, r.tension );
		if ( strain > 0 || this._beds.has( 'line_strain' ) ) this._bed( 'line_strain', dB( MIX.lineStrain ) * strain / dB( BANK.line_strain.lufs ), now, 0.1, 0.9 + 0.2 * strain );

	}

	// kept for API compatibility with the old synthesised system (no bubble sounds any more)
	bubbles() {}

	waveBreak() {}

	dispose() {

		if ( ! this.ctx ) return;
		try {

			// (a context of our own is closed; a given one is only let go of)
			if ( this._context ) this.limiter.disconnect();
			else {

				const p = this.ctx.close();
				if ( p && p.catch ) p.catch( () => {} );

			}

		} catch ( e ) { /* ignore */ }

		this.ctx = null;
		this._failed = true;

	}

	// ------------------------------------------------------------------ graph

	_build() {

		const c = this.ctx;
		const gain = ( v, dest ) => {

			const g = c.createGain();
			g.gain.value = v;
			if ( dest ) g.connect( dest );
			return g;

		};

		const lowpass = ( f, q, dest ) => {

			const b = c.createBiquadFilter();
			b.type = 'lowpass';
			b.frequency.value = f;
			b.Q.value = q;
			if ( dest ) b.connect( dest );
			return b;

		};

		const panner = ( dest, ref, rolloff ) => {

			const p = c.createPanner();
			// (HRTF costs a convolution per voice: equal-power on low-powered devices)
			p.panningModel = this.tier === 'low' ? 'equalpower' : 'HRTF';
			p.distanceModel = 'inverse';
			p.refDistance = ref;
			p.rolloffFactor = rolloff;
			p.maxDistance = 10000;
			p.connect( dest );
			return p;

		};

		this._panner = panner;
		this.limiter = c.createDynamicsCompressor();
		this.limiter.threshold.value = - 4;
		this.limiter.knee.value = 4;
		this.limiter.ratio.value = 16;
		this.limiter.attack.value = 0.003;
		this.limiter.release.value = 0.25;
		this.limiter.connect( this._output ? this._output() : c.destination );
		this.master = gain( 0, this.limiter );
		this._applyVolume();

		this.aboveOut = gain( 1, this.master );
		const muffle2 = lowpass( 20000, 0.54, this.aboveOut );
		const muffle1 = lowpass( 20000, 0.707, muffle2 );
		this.muffle = [ muffle1, muffle2 ];
		this.above = gain( 1, muffle1 );
		this.under = gain( 0, this.master );
		this.near = gain( 1, this.master );
		this.foot = gain( 1, this.above );

		// distant surf: from the shore direction
		this.surfPan = panner( this.above, 1, 0 );
		// ((M15) its top taken by the air, far off)
		this.surfLP = lowpass( 20000, 0.6, this.surfPan );
		this.surfFar = gain( 1, this.surfLP );

		// the boat: positional from outside; at the helm it surrounds you (through the hull), unpanned
		this.boatPan = panner( this.above, 3, 1 );
		this.boatOut = gain( 1, this.boatPan );
		this.boatIn = gain( 0, this.above );
		this.boatSum = gain( 1, this.boatOut );
		this.boatSum.connect( this.boatIn );
		this.engineLP = lowpass( 1200, 0.6, this.boatSum );
		this.pierPan = panner( this.above, 3, 1.3 );
		// ((M20) another player's kayak heard where she is: her push's level falls off by her distance itself, so no more here)
		this.theirPan = panner( this.above, 1, 0 );
		this.windLP = lowpass( 1400, 0.5, this.above );
		// (M11) the rain's beds: muffled under a roof
		this.rainLP = lowpass( 20000, 0.6, this.above );

		// the rod and reel: held in front of you, a little to the right (the reel hangs lower right)
		this.rodPan = c.createStereoPanner ? c.createStereoPanner() : null;
		if ( this.rodPan ) {

			this.rodPan.pan.value = 0.25;
			this.rodPan.connect( this.above );

		}

		this.rod = gain( 1, this.rodPan || this.above );

		// whale song: positional at the whale, its own path (open underwater, faint and dull from above)
		this.songOut = gain( dB( - 20 ), this.master );
		this.songLP = lowpass( 420, 0.6, this.songOut );
		this.songPan = panner( this.songLP, 30, 0.5 );

		this._dest = {
			surf_far: this.surfFar, wind: this.windLP, wind_sea: this.windLP, sea_open: this.above, palms: this.above, crickets: this.above, pier_lap: this.pierPan,
			under_reef: this.under, birds_dawn: this.above, whale_song: this.songPan,
			boat_engine: this.engineLP, outboard_idle: this.engineLP, outboard_run: this.engineLP, twin_idle: this.engineLP, twin_run: this.engineLP, diesels_idle: this.engineLP, diesels_run: this.engineLP,
			reel_electric: this.rod, radio_hiss: this.above, hauler: this.boatSum,
			boat_rush: this.boatSum, boat_lap: this.boatSum, kayak_push: this.boatSum, kayak_push_theirs: this.theirPan,
			reel_wind: this.rod, reel_drag: this.rod, line_strain: this.rod,
			rain_light: this.rainLP, rain_heavy: this.rainLP, rain_boat: this.above,
			// (M11) on what it falls on
			rain_water_light: this.rainLP, rain_water: this.rainLP, rain_water_heavy: this.rainLP, rain_pond: this.rainLP,
			rain_wood_light: this.rainLP, rain_wood_heavy: this.rainLP, rain_porch: this.rainLP,
			// (M14) a tin roof over you, and the shelter's radio: right here, nothing between
			rain_tin_light: this.above, rain_tin_heavy: this.above, shelter_radio: this.above,
			// (M10) the hull's: at the boat, as the water past her is
			keel_scrape: this.boatSum, bilge_pump: this.boatSum, bilge_slosh: this.boatSum,
		};

	}

	_applyVolume() {

		if ( ! this.master ) return;
		const v = this._muted ? 0 : this._volume * this._volume;
		this._ramp( this.master.gain, v, 0.05 );

	}

	// ------------------------------------------------------------------ loading

	// the buffer if decoded; otherwise starts loading it (once) and returns null
	_want( name ) {

		const b = this._buffers.get( name );
		if ( b ) return b;
		// ((M19) a bed of its own on another's recording: that one's buffer, loaded once)
		const same = BANK[ name ] && BANK[ name ].same;
		if ( same ) {

			const s = this._want( same );
			if ( s ) this._buffers.set( name, s );
			return s || null;

		}

		if ( ! this._loading.has( name ) && BANK[ name ] && this.ctx ) {

			const load = ( ext ) => fetch( this.baseUrl + BANK[ name ].file.replace( /\.ogg$/, ext ) )
				.then( ( r ) => {

					if ( ! r.ok ) throw new Error( `audio ${ name }: HTTP ${ r.status }` );
					return r.arrayBuffer();

				} )
				.then( ( a ) => this.ctx.decodeAudioData( a ) );
			const p = load( EXT )
				.catch( ( e ) => {

					if ( EXT === '.m4a' ) throw e;
					return load( '.m4a' );

				} )
				.then( ( buf ) => {

					this._buffers.set( name, buf );
					return buf;

				} )
				.catch( ( e ) => this._warn( e ) );
			this._loading.set( name, p );

		}

		return null;

	}

	// ------------------------------------------------------------------ beds

	// sets a looping bed's gain (linear) and playback rate; starts it (random offset) when first audible
	_bed( name, g, now, tau = 0.25, rate = 1 ) {

		let bed = this._beds.get( name );
		if ( bed && g < 1e-4 ) {

			// silent for a while: stopped (its voice freed)
			bed.idle ??= now;
			if ( now - bed.idle > BED_IDLE ) {

				try {

					bed.src.stop();
					this._fade( bed.src );

				} catch ( e ) { /* already stopped */ }

				bed.gain.disconnect();
				this._beds.delete( name );
				return;

			}

		} else if ( bed ) bed.idle = null;

		if ( ! bed ) {

			if ( g < 1e-4 || this._playing() >= this.maxVoices ) return;
			const buf = this._want( name );
			if ( ! buf ) return;
			const c = this.ctx;
			const src = c.createBufferSource();
			src.buffer = buf;
			src.loop = true;
			src.playbackRate.value = rate;
			const gn = c.createGain();
			gn.gain.value = 0;
			src.connect( gn ).connect( this._dest[ name ] );
			src.start( now + 0.02, Math.random() * buf.duration );
			// ((M20) MONO's 3 dB not taken for a bed of her own panner's, which splits it between the ears itself: _shot's whole)
			bed = { src, gain: gn, trim: buf.numberOfChannels === 1 && this._dest[ name ] !== this.theirPan ? MONO : 1 };
			this._beds.set( name, bed );
			if ( this._dest[ name ] !== this.rod ) tau = Math.max( tau, 0.8 ); // fade in on first start (the reel follows the crank at once)

		}

		this._ramp( bed.gain.gain, g * bed.trim, tau );
		this._ramp( bed.src.playbackRate, rate, 0.15 );

	}

	// ------------------------------------------------------------------ one-shots

	// plays a random slice of a sprite bank (never the same one twice in a row) at a target loudness;
	// `at`: context time (default now); `pick`: slice index (default random)
	// ((M20) whole: put through a panner, which splits a mono file between the ears (equal power): MONO's 3 dB not taken again)
	_shot( bank, cat, dest, targetLufs, rate = 1, at = 0, pick = - 1, whole = false ) {

		if ( ! this.enabled || ! dest || this._playing() >= this.maxVoices ) return null;
		const info = BANK[ bank ];
		const buf = this._want( bank );
		if ( ! buf || ! info ) return null;
		// ((M22) a bed (one long loop, no slices: a band drawn back is the line's creak) gives a piece of itself, eased in and out. It
		// had none to give, and threw: each band drawn was silent and cost its frame)
		const slices = info.slices || [ [ 0.1, Math.min( 0.75, buf.duration - 0.2 ) ] ], lufs = info.slices ? info.lufs : [ info.lufs ];
		const n = slices.length;
		let i = pick >= 0 && pick < n ? pick : Math.floor( Math.random() * n );
		if ( pick < 0 && n > 1 && i === this._last[ bank ] ) i = ( i + 1 + Math.floor( Math.random() * ( n - 1 ) ) ) % n;
		this._last[ bank ] = i;
		const [ start, dur ] = slices[ i ];
		const c = this.ctx, t = Math.max( c.currentTime + 0.005, at );
		const src = c.createBufferSource();
		src.buffer = buf;
		src.playbackRate.value = rate;
		const g = c.createGain();
		const level = g.gain.value = dB( clamp( targetLufs - lufs[ i ], - 80, 24 ) ) * ( buf.numberOfChannels === 1 && ! whole ? MONO : 1 );
		if ( ! info.slices ) {

			g.gain.setValueAtTime( 0.0001, t );
			g.gain.linearRampToValueAtTime( level, t + 0.06 );
			g.gain.setValueAtTime( level, t + dur / rate - 0.12 );
			g.gain.linearRampToValueAtTime( 0.0001, t + dur / rate );

		}

		src.connect( g ).connect( dest );
		src.start( t, start, dur );

		const list = this._voices[ cat ] || ( this._voices[ cat ] = [] );
		const v = { src, gain: g, end: t + dur / rate, extra: null };
		list.push( v );
		src.onended = () => {

			const k = list.indexOf( v );
			if ( k >= 0 ) list.splice( k, 1 );
			g.disconnect();
			if ( v.extra ) for ( const x of v.extra ) x.disconnect();

		};

		while ( list.length > ( this.limits[ cat ] || 3 ) ) {

			const old = list.shift();
			old.gain.gain.setTargetAtTime( 0, c.currentTime, 0.05 );
			try {

				old.src.stop( c.currentTime + 0.3 );
				this._fade( old.src );

			} catch ( e ) { /* already stopped */ }

		}

		return v;

	}

	// a one-shot placed in the world: HRTF panner at (x, y, z) + air absorption with distance
	// ((M20) whole: MONO's 3 dB not taken twice, the panner having split it: _shot. M17's flats sounds, measured in the game, are;
	// the older ones, set by ear against the old way, aren't yet: docs/m20/finish.md)
	_shotAt( bank, cat, x, y, z, targetLufs, rate, at, ref, rolloff = 1, pick = - 1, whole = false ) {

		if ( ! this.enabled || this._playing() >= this.maxVoices || ! this._want( bank ) ) return null;
		const c = this.ctx, e = this.env;
		const d = Math.hypot( x - e.lx, y - e.ly, z - e.lz );
		const p = this._panner( this.above, ref, rolloff );
		p.positionX.value = x;
		p.positionY.value = y;
		p.positionZ.value = z;
		const air = c.createBiquadFilter();
		air.type = 'lowpass';
		air.frequency.value = clamp( 18000 / ( 1 + d / 45 ), 1500, 18000 );
		air.connect( p );
		const v = this._shot( bank, cat, air, targetLufs, rate, at, pick, whole );
		if ( ! v ) {

			air.disconnect();
			p.disconnect();
			return null;

		}

		v.extra = [ air, p ];
		return v;

	}

	// a gull call somewhere over the shore: 25-80 m out, 6-25 m up
	_gull() {

		const e = this.env;
		const a = Math.atan2( e.shoreZ, e.shoreX ) + ( Math.random() - 0.5 ) * 2.4;
		const d = 25 + Math.random() * 55;
		this._shotAt( 'gull', 'gull', e.lx + Math.cos( a ) * d, e.ly + 6 + Math.random() * 19, e.lz + Math.sin( a ) * d,
			MIX.gull + ( Math.random() - 0.5 ) * 4, 0.93 + Math.random() * 0.14, 0, 10 );

	}

	// ------------------------------------------------------------------ surf, wave by wave

	_shoreSrc() {

		if ( this._shore ) return this._shore;
		const app = globalThis.__app;
		if ( app && app.shore && app.shoreField && app.shoreField.data && app.terrainData ) {

			this._shore = { shore: app.shore, field: app.shoreField, terrain: app.terrainData, stations: null, stAt: { x: 1e9, z: 1e9 } };

		}

		return this._shore;

	}

	// shore field at (x, z): travel time T, direction (dx, dz) × exposure, time to the shoreline Ts
	_field( x, z, o, src = this._shore ) {

		const { field, terrain } = src;
		const res = field.res, data = field.data;
		// ((M15) the bank's field has a square of its own)
		const ox = field.origin ?? terrain.origin, oz = field.originZ ?? ox, size = field.size ?? terrain.size;
		const fx = clamp( ( x - ox ) / size * res - 0.5, 0, res - 1.001 );
		const fz = clamp( ( z - oz ) / size * res - 0.5, 0, res - 1.001 );
		const i = Math.floor( fx ), j = Math.floor( fz ), tx = fx - i, tz = fz - j;
		const k = ( j * res + i ) * 4, kr = k + res * 4;
		for ( let c = 0; c < 4; c ++ ) {

			const a = data[ k + c ], b = data[ k + 4 + c ], cc = data[ kr + c ], d = data[ kr + 4 + c ];
			o[ c ] = ( a * ( 1 - tx ) + b * tx ) * ( 1 - tz ) + ( cc * ( 1 - tx ) + d * tx ) * tz;

		}

		return o;

	}

	// CPU mirrors of ShoreWaves.wobble / waveAmp / break depth
	_wobble( along ) {

		return Math.sin( along * 0.029 + 0.7 ) * 0.07 + Math.sin( along * 0.083 + 2.1 ) * 0.035;

	}

	_waveAmp( m, along, src = this._shore ) {

		const sh = src.shore;
		const amp = sh.amplitude.value, vari = sh.variation.value;
		const set = Math.abs( Math.sin( m * Math.PI / 7 ) ) * 0.6 + 0.55;
		const h = Math.sin( m * 127.1 + 311.7 ) * 43758.5453;
		const rnd = ( h - Math.floor( h ) - 0.5 ) * 2;
		const warp = Math.sin( along * 0.016 + m * 0.9 ) * 1.6;
		const a1 = Math.sin( along * 0.062 + m * 1.7 + warp );
		const a2 = Math.sin( along * 0.13 + m * 4.1 + 1.3 - warp * 0.7 );
		const alongV = a1 * 0.6 + a2 * 0.4;
		return Math.max( 0.02, amp * set * ( 1 + rnd * vari * 0.5 + alongV * vari * 0.7 ) );

	}

	// a row of stations along the waterline near the listener, each with its transect out to sea
	// ((M12) along a swell's own field: src)
	_buildStations( src ) {

		const e = this.env, { terrain } = src, f = [ 0, 0, 0, 0 ];
		// ((M15) where a station is along the shore as the drawn waves reckon it: across the way the swell came,
		// ShoreTrain.across)
		const sd = src.field.swellDir || [ - 0.12, - 1 ], sl = Math.hypot( sd[ 0 ], sd[ 1 ] ) || 1;
		const alongAt = ( x, z ) => ( - x * sd[ 1 ] + z * sd[ 0 ] ) / sl;
		// ((M13) along the water's edge as it is, a storm surge's or a drawdown's)
		const sea = src.stSea = G.seaLevel.value;
		const h = ( x, z ) => terrain.heightAt( x, z ) - sea;
		this._field( e.lx, e.lz, f, src );
		let ex = Math.hypot( f[ 1 ], f[ 2 ] );
		let dx = ex > 1e-3 ? f[ 1 ] / ex : this._swell.x, dz = ex > 1e-3 ? f[ 2 ] / ex : this._swell.z;
		// the waterline on the line through the listener (seaward from land, landward from the water)
		const h0 = h( e.lx, e.lz ), sgn = h0 > 0 ? - 1 : 1;
		let w0 = null;
		for ( let r = 1; r < 400; r += 1.5 ) {

			const x = e.lx + dx * sgn * r, z = e.lz + dz * sgn * r;
			if ( ( h( x, z ) > 0 ) !== ( h0 > 0 ) ) {

				w0 = { x, z };
				break;

			}

		}

		const out = [];
		if ( w0 ) {

			for ( let k = 0; k < ST_N; k ++ ) {

				const o = ( k - ( ST_N - 1 ) / 2 ) * ST_GAP;
				let x = w0.x - dz * o, z = w0.z + dx * o;
				// snap to the waterline along the local wave direction
				this._field( x, z, f, src );
				ex = Math.hypot( f[ 1 ], f[ 2 ] );
				if ( ex < 0.03 ) continue;
				const ldx = f[ 1 ] / ex, ldz = f[ 2 ] / ex;
				const s0 = h( x, z ) > 0 ? - 1 : 1;
				let ok = false;
				for ( let r = 0; r < 60; r += 0.5 ) {

					const xx = x + ldx * s0 * r, zz = z + ldz * s0 * r;
					if ( ( h( xx, zz ) > 0 ) !== ( s0 < 0 ) ) {

						x = xx; z = zz; ok = true;
						break;

					}

				}

				if ( ! ok ) continue;
				this._field( x, z, f, src );
				const st = {
					x, z, dx: ldx, dz: ldz, Ts: f[ 3 ], exposure: clamp( ex * 1.4, 0, 1 ),
					along: alongAt( x, z ), depth: new Float32Array( TRANSECT ), T: new Float32Array( TRANSECT ),
					last: { crash: - 1e9, wash: - 1e9, back: - 1e9 },
				};
				for ( let r = 0; r < TRANSECT; r ++ ) {

					const xx = x - ldx * r, zz = z - ldz * r;
					st.depth[ r ] = - h( xx, zz );
					st.T[ r ] = this._field( xx, zz, f, src )[ 0 ];

				}

				if ( st.T[ 0 ] < 1e4 && st.Ts < 1e4 ) out.push( st );

			}

		}

		src.stations = out;

	}

	// (M15) the same over a bar with no waterline (the bank's rim and sandbar): a row across the waves through you,
	// each at the shallowest it finds along the waves' way that some wave would break on. Only a crash to each: no
	// sand for it to run up
	_barStations( src ) {

		const e = this.env, { terrain } = src, f = [ 0, 0, 0, 0 ], sh = src.shore;
		const sd = src.field.swellDir || [ - 0.12, - 1 ], sl = Math.hypot( sd[ 0 ], sd[ 1 ] ) || 1;
		const dx = sd[ 0 ] / sl, dz = sd[ 1 ] / sl, sea = src.stSea = G.seaLevel.value;
		const h = ( x, z ) => terrain.heightAt( x, z ) - sea;
		// (the biggest of its waves)
		const db = Math.pow( sh.amplitude.value * 1.15 * 3.556 / sh.gamma.value, 0.8 ) * 0.92;
		const out = [];
		for ( let k = 0; k < ST_N; k ++ ) {

			const o = ( k - ( ST_N - 1 ) / 2 ) * ST_GAP * 2;
			const x0 = e.lx - dz * o, z0 = e.lz + dx * o;
			let best = db, at = null;
			for ( let r = - 160; r <= 160; r += 4 ) {

				const x = x0 + dx * r, z = z0 + dz * r, d = - h( x, z );
				if ( d > 0 && d < best ) {

					best = d;
					at = { x, z };

				}

			}

			if ( ! at ) continue;
			this._field( at.x, at.z, f, src );
			const ex = Math.hypot( f[ 1 ], f[ 2 ] );
			if ( ex < 0.03 ) continue;
			const st = {
				x: at.x, z: at.z, dx, dz, Ts: f[ 0 ], exposure: clamp( ex * 1.4, 0, 1 ), bar: true,
				along: ( - at.x * sd[ 1 ] + at.z * sd[ 0 ] ) / sl, depth: new Float32Array( TRANSECT ), T: new Float32Array( TRANSECT ),
				last: { crash: - 1e9, wash: - 1e9, back: - 1e9 },
			};
			for ( let r = 0; r < TRANSECT; r ++ ) {

				const xx = at.x - dx * r, zz = at.z - dz * r;
				st.depth[ r ] = - h( xx, zz );
				st.T[ r ] = this._field( xx, zz, f, src )[ 0 ];

			}

			if ( st.T[ 0 ] < 1e4 ) out.push( st );

		}

		src.stations = out;

	}

	_surf( dt ) {

		const src = this._shoreSrc();
		if ( ! src || ! src.shore.enabled || src.shore.enabled.value < 0.5 ) {

			this._fakeSurf( dt, src ? 0 : 1 );
			return;

		}

		this._surfFrom( src );
		// ((M12) and a westerly's swell, while it's running; (M14) and the north shore's sea)
		for ( const other of [ this._shore2, this._shore3, this._shore4 ] ) if ( other && other.shore.amplitude.value > 0.005 ) this._surfFrom( other );

	}

	// the waves of one swell (src: its shore and field) breaking along the shore near the listener
	_surfFrom( src ) {

		const e = this.env, sh = src.shore;
		const moved = Math.hypot( e.lx - src.stAt.x, e.lz - src.stAt.z );
		if ( ! src.stations || moved > 12 || Math.abs( G.seaLevel.value - src.stSea ) > 0.15 ) {

			src.stAt.x = e.lx;
			src.stAt.z = e.lz;
			if ( src.bar ) this._barStations( src );
			else this._buildStations( src );

		}

		const P = Math.max( 1, sh.period.value ), tNow = sh.time.value, gamma = sh.gamma.value;
		// (Salt Life) a wave's phase at a point whose travel time is T, and when phase s comes to it: the
		// shore waves' clock, which carries on as the weather changes their period
		const phase = sh.phase || ( ( t, T ) => ( t - T ) / P ), when = sh.timeOf || ( ( s, T ) => T + s * P );
		const audioNow = this.ctx.currentTime, LOOK = 0.2;
		// (Salt Life) each wave's loudness against the day's surf, which itself is louder the bigger it is
		// (as the root of its height against a fair day's): the sets stand out as before, and a big swell
		// is heard as one
		const A0 = Math.max( 0.05, sh.amplitude.value ), big = Math.sqrt( A0 / FAIR_SURF );
		for ( const st of src.stations ) {

			const d = Math.hypot( st.x - e.lx, st.z - e.lz );
			if ( d > 160 ) continue;
			const wob = this._wobble( st.along );
			const mw = Math.floor( phase( tNow, st.Ts ) + wob );
			for ( let m = mw; m <= mw + 2; m ++ ) {

				const A = this._waveAmp( m, st.along, src );
				const rel = A / A0 * big, lvl = 16 * Math.log10( clamp( rel * st.exposure, 0.05, 3 ) );
				// breaking: the crest reaches the depth where this wave plunges (H = gamma d, lip lands ~8% in)
				const db = Math.pow( A * 3.556 / gamma, 0.8 ) * 0.92;
				let rb = 0;
				while ( rb < TRANSECT - 1 && st.depth[ rb ] < db ) rb ++;
				const tc = when( m - wob, st.T[ rb ] );
				if ( m > st.last.crash && tc >= tNow - 0.1 && tc < tNow + LOOK ) {

					st.last.crash = m;
					const x = st.x - st.dx * rb, z = st.z - st.dz * rb;
					if ( Math.hypot( x - e.lx, z - e.lz ) < 150 && A > 0.06 ) {

						this._shotAt( 'surf_crash', 'crash', x, 0.4, z, MIX.crash + lvl - this._walls + ( Math.random() - 0.5 ) * 3,
							clamp( 1.06 - 0.25 * rel, 0.82, 1.08 ) * ( 0.96 + Math.random() * 0.08 ), audioNow + Math.max( 0, tc - tNow ), 10, 0.65 );

					}

				}

				// ((M15) a bar's waves go on over it, nothing to run up)
				if ( st.bar ) continue;
				// the bore reaches the sand and runs up; then the swash turns and drains back
				const tw = when( m - wob, st.Ts ), tb = tw + SWASH_UP * P;
				if ( m > st.last.wash && tw >= tNow - 0.1 && tw < tNow + LOOK ) {

					st.last.wash = m;
					if ( d < 70 ) this._shotAt( 'surf_wash', 'wash', st.x - st.dx, 0.1, st.z - st.dz, MIX.wash + lvl - this._walls + ( Math.random() - 0.5 ) * 3,
						0.95 + Math.random() * 0.1, audioNow + Math.max( 0, tw - tNow ), 5, 0.8 );

				}

				if ( m > st.last.back && tb >= tNow - 0.1 && tb < tNow + LOOK ) {

					st.last.back = m;
					if ( d < 60 ) this._shotAt( 'surf_backwash', 'back', st.x - st.dx * 2, 0, st.z - st.dz * 2, MIX.backwash + lvl - this._walls + ( Math.random() - 0.5 ) * 3,
						0.95 + Math.random() * 0.1, audioNow + Math.max( 0, tb - tNow ), 5, 0.8 );

				}

			}

		}

	}

	// without the game's shore waves (tests, or before init): waves on a ~9 s cycle along the shore direction
	_fakeSurf( dt, on ) {

		if ( ! on ) return;
		const e = this.env;
		this._fakeT -= dt;
		if ( this._fakeT > 0 ) return;
		this._fakeT = 2.5 + Math.random() * 4;
		const d = Math.max( 6, e.shoreDist ), side = ( Math.random() - 0.5 ) * 60;
		const x = e.lx + e.shoreX * ( d + 12 ) - e.shoreZ * side, z = e.lz + e.shoreZ * ( d + 12 ) + e.shoreX * side;
		const at = this.ctx.currentTime;
		this._shotAt( 'surf_crash', 'crash', x, 0.4, z, MIX.crash + ( Math.random() - 0.5 ) * 6, 0.92 + Math.random() * 0.12, at, 10 );
		const wx = e.lx + e.shoreX * d - e.shoreZ * side, wz = e.lz + e.shoreZ * d + e.shoreX * side;
		if ( d < 70 ) {

			this._shotAt( 'surf_wash', 'wash', wx, 0.1, wz, MIX.wash + ( Math.random() - 0.5 ) * 4, 1, at + 3.5, 5 );
			this._shotAt( 'surf_backwash', 'back', wx, 0, wz, MIX.backwash + ( Math.random() - 0.5 ) * 4, 1, at + 7, 5 );

		}

	}

	// ------------------------------------------------------------------ per-frame

	_readState( s ) {

		const e = this.env;
		const L = s.listener || EMPTY, p = L.position || EMPTY, f = L.forward || EMPTY, up = L.up || EMPTY;
		e.lx = num( p.x, e.lx );
		e.ly = num( p.y, e.ly );
		e.lz = num( p.z, e.lz );
		let fx = num( f.x, 0 ), fy = num( f.y, 0 ), fz = num( f.z, - 1 );
		const fl = Math.hypot( fx, fy, fz ) || 1;
		fx /= fl; fy /= fl; fz /= fl;
		let ux = num( up.x, 0 ), uy = num( up.y, 1 ), uz = num( up.z, 0 );
		const ul = Math.hypot( ux, uy, uz ) || 1;
		ux /= ul; uy /= ul; uz /= ul;
		e.fx = fx; e.fy = fy; e.fz = fz; e.ux = ux; e.uy = uy; e.uz = uz;

		e.u = clamp( num( s.underwater, 0 ), 0, 1 );
		e.depth = Math.max( 0, num( s.depthBelowSurface, 0 ) );
		// ((M13) 1 for a gale's surf, more in a hurricane's)
		e.surf = clamp( num( s.surfIntensity, 0.5 ), 0, SURF_LOUDEST );
		e.shoreDist = Math.max( 0, num( s.distanceToShore, 60 ) );
		e.wind = clamp( num( s.windSpeed, 7 ), 0, 40 );
		// ((M13) inside the shelter: the storm heard through its concrete walls, eased as you go in and out)
		e.inside += ( ( s.inside ? 1 : 0 ) - e.inside ) * ( 1 - Math.exp( - ( this._dtEnv || 0.016 ) * 4 ) );
		this._walls = WALLS * e.inside;
		e.gust = clamp( num( s.gust, 0.5 ), 0, 1 ); // (M9) the sea's gusts here (0 a lull .. 1 a gust)
		e.rain = clamp( num( s.rain, 0 ), 0, 1 ); // (M9) how hard it's raining, and whether you're aboard (on deck or at the helm)
		// ((M13) the weather, as the island's birds take it (WildlifeWeather.wildlifeMood): songbirds
		// singing, quiet in heavy rain and a strong wind, a burst as a shower clears; how much the gulls
		// go about their day, sitting out a downpour and a gale)
		e.song = clamp( num( s.songbirds, 1 ), 0, 2 );
		e.gulls = clamp( num( s.gulls, 1 ), 0, 1 );
		e.aboard = !! s.aboard;
		// ((M20) another player's kayak by you (Together.kayakHeard): { d, speed, x, y, z }. M19 sent it and it never got here, so
		// her push was never heard)
		const tk = s.theirKayak;
		e.theirKayak = tk && Number.isFinite( tk.d ) && Number.isFinite( tk.x ) ? tk : null;
		e.day = clamp( num( s.daylight, 1 ), 0, 1 );
		e.nearPier = !! s.nearPier;
		e.hour = typeof s.timeOfDay === 'number' && Number.isFinite( s.timeOfDay ) ? ( ( s.timeOfDay % 24 ) + 24 ) % 24 : null;
		const b = s.boat || EMPTY, bp = b.position || EMPTY, eb = e.boat;
		eb.active = !! b.active;
		eb.rpm = clamp( num( b.rpm, 0 ), 0, 1 );
		eb.speed = Math.abs( num( b.speed, 0 ) );
		eb.x = num( bp.x, eb.x );
		eb.y = num( bp.y, eb.y );
		eb.z = num( bp.z, eb.z );
		eb.inside = !! b.listenerInside;
		const sound = ENGINES[ b.sound ] !== undefined ? b.sound : 'lobster';
		// (into another boat: hers ready before her first crank)
		if ( sound !== eb.sound ) {

			eb.sound = sound;
			if ( this._boatWanted ) this._wantEngine();

		}
		// ((M17) aboard the kayak: her push ready before she's paddled)
		if ( sound === 'kayak' && e.aboard && ! this._pushWanted ) {

			this._pushWanted = true;
			this._want( 'kayak_push' );

		}

		// (M10) the hull you're aboard: the water in her bilge (a share of what reaches the engine), her pump
		// at work, the keel sliding along the bottom (m/s), her wear and how hard she's working in a sea
		const hb = s.hull || EMPTY, eh = e.hull;
		eh.flood = clamp( num( hb.flood, 0 ), 0, 3 );
		eh.pump = !! hb.pump;
		eh.scrape = Math.max( 0, num( hb.scrape, 0 ) );
		eh.wear = clamp( num( hb.wear, 0 ), 0, 1 );
		eh.motion = clamp( num( hb.motion, 0 ), 0, 1 );
		// (M11) what the rain falls on about you (Cover.surroundings): the sea's and wood's shares about you,
		// and right by, and how much of right by is under a cover over your head
		const ro = s.rainOn || EMPTY, er = e.rainOn;
		er.water = clamp( num( ro.water, 0 ), 0, 1 );
		er.wood = clamp( num( ro.wood, 0 ), 0, 1 - er.water );
		er.nearWater = clamp( num( ro.nearWater, 0 ), 0, 1 );
		er.nearWood = clamp( num( ro.nearWood, 0 ), 0, 1 );
		er.under = clamp( num( ro.under, 0 ), 0, 1 );
		er.tin = clamp( num( ro.tin, 0 ), 0, er.under ); // ((M14) how much of what's over you is tin, and right over you)
		er.tinOver = ro.tinOver ? 1 : 0;
		er.overhead = clamp( num( ro.overhead, 0 ), 0, 1 ); // ((M14) and how much within arm's reach, and how much of a rock's face is round you)
		er.walled = clamp( num( ro.walled, 0 ), 0, 1 );
		e.radio = !! s.radio;
		// ((M17) on or near the flats: their tails' and bolts' sounds ready)
		e.flats = !! s.flats;
		if ( e.flats && ! this._flatsWanted ) {

			this._flatsWanted = true;
			for ( const n of FLATS_SET ) this._want( n );

		}

		e.onLand = typeof s.coastDistance === 'number' && Number.isFinite( s.coastDistance ) ? s.coastDistance < 0 : true;
		if ( e.u > 0.01 || eb.active ) e.onLand = false;

		// towards the surf: seaward on land, towards the beach from the water (the bay faces the swell)
		const sw = this._swell;
		const inland = e.lx * sw.x + ( e.lz + 42 ) * sw.z > 0;
		e.shoreX = inland ? - sw.x : sw.x;
		e.shoreZ = inland ? - sw.z : sw.z;

		// (M15) out at sea (App, OpenSea.js), and the wind's way there
		const q = s.sea || null;
		e.roar = q;
		e.land = q ? num( q.land, e.shoreDist ) : e.shoreDist;
		e.grown = q ? clamp( num( q.grown, 0 ), 0, 1 ) : 0;
		e.seaBig = q ? clamp( num( q.big, 1 ), 0, 4 ) : 1;
		e.bottom = q ? num( q.bottom, 0 ) : 0;
		e.open = e.onLand ? 0 : openWater( e.land );
		e.windX = num( s.windDir && s.windDir.x, 0 );
		e.windZ = num( s.windDir && s.windDir.y, 0 );
		// (where the far roar's from: the way the swell comes by the shore, the shore itself out there)
		const t = q && ! e.onLand ? smooth( FAR_SURF[ 0 ], FAR_SURF[ 1 ], e.land ) : 0;
		const fx0 = lerp( e.shoreX, q ? num( q.dx, 0 ) : 0, t ), fz0 = lerp( e.shoreZ, q ? num( q.dz, 0 ) : 0, t ), fl0 = Math.hypot( fx0, fz0 ) || 1;
		e.surfX = fx0 / fl0;
		e.surfZ = fz0 / fl0;
		e.surfFar = t;

	}

	_placeListener() {

		const L = this.ctx.listener, e = this.env;
		if ( L.positionX ) {

			this._ramp( L.positionX, e.lx, 0.03 );
			this._ramp( L.positionY, e.ly, 0.03 );
			this._ramp( L.positionZ, e.lz, 0.03 );
			this._ramp( L.forwardX, e.fx, 0.02 );
			this._ramp( L.forwardY, e.fy, 0.02 );
			this._ramp( L.forwardZ, e.fz, 0.02 );
			this._ramp( L.upX, e.ux, 0.02 );
			this._ramp( L.upY, e.uy, 0.02 );
			this._ramp( L.upZ, e.uz, 0.02 );

		} else {

			L.setPosition( e.lx, e.ly, e.lz );
			L.setOrientation( e.fx, e.fy, e.fz, e.ux, e.uy, e.uz );

		}

		this._pos( this.surfPan, e.lx + e.surfX * 40, e.ly - 1.5, e.lz + e.surfZ * 40 );
		this._pos( this.boatPan, e.boat.x, e.boat.y + 0.3, e.boat.z );
		const inBoat = e.boat.inside || ( e.aboard && Math.hypot( e.lx - e.boat.x, e.ly - e.boat.y - 0.3, e.lz - e.boat.z ) < IN_BOAT );
		this._ramp( this.boatIn.gain, inBoat ? 1 : 0, 0.1 );
		this._ramp( this.boatOut.gain, inBoat ? 0 : 1, 0.1 );
		const pier = WORLD.pier;
		this._pos( this.pierPan, pier.x, 0, clamp( e.lz, Math.max( pier.zStart, - 40 ), pier.zEnd ) );
		if ( e.theirKayak ) this._pos( this.theirPan, e.theirKayak.x, e.theirKayak.y, e.theirKayak.z );

	}

	_mix( now, dt ) {

		const e = this.env, u = e.u, d = e.shoreDist, eb = e.boat;
		const deep = clamp( e.depth / 12, 0, 1 );

		// underwater: steep low-pass on everything above the surface, the reef bed faded in
		const f = Math.exp( lerp( Math.log( 20000 ), Math.log( lerp( 520, 260, deep ) ), u ) );
		this._ramp( this.muffle[ 0 ].frequency, f, 0.04 );
		this._ramp( this.muffle[ 1 ].frequency, Math.min( 20000, f * 1.4 ), 0.04 );
		this._ramp( this.aboveOut.gain, lerp( 1, 0.4 / ( 1 + e.depth / 5 ), u ), 0.05 );
		this._ramp( this.under.gain, u, 0.06 );
		const wantUnder = u > 0 || ( ! e.onLand && e.ly < 2.5 );
		// ((M15) only over a bottom the shrimp live on: over deep water the sea's wash, through the surface)
		const reef = smooth( REEF_BOTTOM[ 0 ], REEF_BOTTOM[ 1 ], e.bottom );
		this._bed( 'under_reef', wantUnder ? dB( MIX.reef ) * ( 0.8 + 0.3 * deep ) * reef / dB( BANK.under_reef.lufs ) : 0, now, 0.5 );
		if ( wantUnder ) {

			this._want( 'uw_swim' );
			this._want( 'submerge' );
			this._want( 'emerge' );

		}

		// distant surf (the waves themselves are events, see _surf). (Salt Life) A big swell's roar builds
		// faster than a fair day's surf would have it; (M13) past a gale's, a hurricane's grows on as its
		// height (about 5 dB more at its biggest)
		const lvlOf = ( s ) => {

			const sf = Math.min( 1, s );
			return ( 0.6 + 0.7 * sf * Math.max( 1, sf / FAIR_SURF_FAR ) ) * ( 1 + 0.5 * Math.max( 0, s - 1 ) );

		};

		// ((M15) out at sea the far law: the shore's own surf, by how it lies and how far off (OpenSea's SurfLine), the
		// wind bringing it or bending it away, the air taking its top; stopped once it's gone under everything)
		let roar = 1.25 / ( 1 + d / 200 ) * lvlOf( e.surf ), cut = 20000;
		const q = e.roar;
		if ( q && e.surfFar > 0 ) {

			const near = q.near ?? e.land, carry = roarCarry( - ( e.surfX * e.windX + e.surfZ * e.windZ ), e.wind, near );
			roar = lerp( roar, q.g * lvlOf( q.surf / 0.6 ) * dB( carry ), e.surfFar );
			cut = Math.exp( lerp( Math.log( 20000 ), Math.log( roarCut( near ) ), e.surfFar ) );

		}

		const roarDb = MIX.surfFar - this._walls + 20 * Math.log10( Math.max( roar, 1e-6 ) );
		this._ramp( this.surfLP.frequency, cut, 0.5 );
		this._bed( 'surf_far', dB( roarDb ) * smooth( ROAR_GONE[ 0 ], ROAR_GONE[ 1 ], roarDb ) / dB( BANK.surf_far.lufs ), now, 0.5 );

		// (M15) the open sea's own wash, out on it, as rough as the wind's sea has grown where you are
		this._bed( 'sea_open', dB( MIX.seaOpen ) * seaGain( e.wind, e.grown ) * e.open / dB( BANK.sea_open.lufs ), now, 1 );

		// wind in gusts: a random target every 2-8 s (lulls near silent), eased towards
		const g = this._gust;
		g.t -= dt;
		if ( g.t <= 0 ) {

			// ((M13) in a hurricane's wind the lulls never fall quiet: a roar that rises in the gusts)
			const floor = smooth( HOWL[ 0 ], HOWL[ 1 ], e.wind ) * 0.5;
			// ((M15) off open water it's steadier, its gusts about half what they are over land, no lulls gone quiet)
			const raw = Math.random() < 0.35 ? 0.03 + Math.random() * 0.12 : 0.3 + Math.random() * 0.7;
			g.target = Math.max( floor, lerp( raw, 0.5 + Math.random() * 0.35, e.open ) );
			g.t = 2 + Math.random() * 6;

		}

		g.v += ( g.target - g.v ) * ( 1 - Math.exp( - dt / 1.4 ) );
		// (M9) within the gusts you see coming over the sea: louder in one, quieter in a lull
		// ((M15) by half as much off open water)
		const gv = Math.min( 1.2, g.v * lerp( 0.4 + 1.2 * e.gust, 0.7 + 0.6 * e.gust, e.open ) );
		const w = Math.hypot( e.wind, eb.active ? eb.speed * 0.9 : 0 );
		const gw = eb.active && eb.speed > 3 ? Math.max( gv, 0.5 ) : gv; // apparent wind on a running boat is steady
		// ((M13) louder on past a strong gale's, about 3 dB more in a hurricane's)
		// ((M13) inside the shelter, a low roar through its walls)
		// ((M15) the coast's, through its bushes, for the wind off open water as you go out, as power)
		const blown = ( clamp( w / 7, 0, 3.5 ) + 0.12 * Math.max( 0, w - 24.5 ) ) * gw;
		this._bed( 'wind', dB( MIX.wind - this._walls ) * blown * Math.sqrt( 1 - e.open ) / dB( BANK.wind.lufs ), now, 0.3 );
		this._bed( 'wind_sea', dB( MIX.windSea ) * blown * Math.sqrt( e.open ) / dB( BANK.wind_sea.lufs ), now, 0.3 );
		this._ramp( this.windLP.frequency, lerp( 400 + ( 80 + 60 * gw ) * w, 420, e.inside ), 0.4 );

		// trees inland rustle in the gusts; crickets inland at night (daylight < 0.3)
		const veg = e.onLand ? smooth( 6, 30, d ) : 0;
		this._bed( 'palms', dB( MIX.palms - this._walls * 1.3 ) * veg * ( clamp( e.wind / 7, 0.2, 2.6 ) + 0.06 * Math.max( 0, e.wind - 18.2 ) ) * gv * ( 0.3 + 0.7 * e.day ) / dB( BANK.palms.lufs ), now, 0.5 );
		const night = smooth( 0.3, 0.12, e.day );
		this._bed( 'crickets', dB( MIX.crickets ) * night * ( e.onLand ? 0.35 + 0.65 * smooth( 5, 40, d ) : 0.1 * ( 1 - smooth( 150, 500, e.land ) ) ) / dB( BANK.crickets.lufs ), now, 1 );

		// water lapping the pier piles
		this._bed( 'pier_lap', ( e.nearPier ? dB( MIX.pierLap ) : 0 ) / dB( BANK.pier_lap.lufs ), now, 0.6 );

		// (M9) the rain: a shower's patter, a downpour's roar; aboard (on deck or at the helm), drumming
		// on the boat, the rain beyond her quieter. Under water it's muffled with the rest
		const r = e.rain, light = smooth( 0, 0.15, r ) * ( 1 - smooth( 0.35, 0.8, r ) ), heavy = smooth( 0.2, 0.9, r ), onBoat = e.aboard ? 1 : 0;
		const out = 1 - 0.7 * onBoat;
		// (M11) on what it falls on about you, each by its share (as power: the shares' sum is the rain's
		// whole), the M9 beds on the rest; right by you, wood's slapping drops and a downpour hissing on the
		// sea. Under a roof it's all muffled and quieter. (The low tier leaves out a share under a sixth,
		// and the close ones, to keep its voices)
		const ro = e.rainOn, lean = this.tier === 'low';
		const share = ( v ) => ( lean && v < 0.16 ? 0 : Math.sqrt( v ) );
		const sea = share( ro.water ), wood = share( ro.wood ), rest = share( Math.max( 0, 1 - ro.water - ro.wood ) );
		const muffled = smooth( 0.2, 0.8, ro.under );
		// ((M14) under a rock: the drops on you and at your feet gone, and the rain beyond a rock's face about
		// you heard only round its edges, its highs lost (RAIN_NEAR, ROUND_ROCK))
		const shade = Math.sqrt( ( 1 - RAIN_NEAR * ro.overhead ) * ( 1 - ( 1 - ROUND_ROCK ) * ro.walled ) );
		// ((M13) and inside the shelter, through its concrete roof and walls)
		this._ramp( this.rainLP.frequency, lerp( Math.min( lerp( 20000, 900, muffled ), lerp( 20000, 3000, ro.walled * ro.walled ) ), 450, e.inside ), 0.6 );
		const rout = out * lerp( 1, 0.55, muffled ) * shade * lerp( 1, 0.35, e.inside );
		this._bed( 'rain_light', dB( MIX.rainLight ) * light * rout * rest / dB( BANK.rain_light.lufs ), now, 1.2 );
		this._bed( 'rain_heavy', dB( MIX.rain ) * heavy * rout * rest / dB( BANK.rain_heavy.lufs ), now, 1.2 );
		this._bed( 'rain_boat', dB( MIX.rainBoat ) * onBoat * smooth( 0, 0.9, r ) / dB( BANK.rain_boat.lufs ), now, 0.8 );
		// (the sea: light, medium, heavier as it rains harder; on the low tier the light and the heavier)
		const wl = lean ? light : smooth( 0, 0.15, r ) * ( 1 - smooth( 0.25, 0.5, r ) );
		const wm = lean ? 0 : smooth( 0.25, 0.5, r ) * ( 1 - smooth( 0.6, 0.9, r ) ), wh = lean ? heavy : smooth( 0.6, 0.9, r );
		this._bed( 'rain_water_light', dB( MIX.rainWaterLight ) * wl * rout * sea / dB( BANK.rain_water_light.lufs ), now, 1.2 );
		this._bed( 'rain_water', dB( MIX.rainWater ) * wm * rout * sea / dB( BANK.rain_water.lufs ), now, 1.2 );
		this._bed( 'rain_water_heavy', dB( MIX.rainWaterHeavy ) * wh * rout * sea / dB( BANK.rain_water_heavy.lufs ), now, 1.2 );
		this._bed( 'rain_pond', lean ? 0 : dB( MIX.rainPond ) * smooth( 0.6, 1, r ) * ro.nearWater * rout / dB( BANK.rain_pond.lufs ), now, 1.2 );
		this._bed( 'rain_wood_light', dB( MIX.rainWoodLight ) * light * rout * wood / dB( BANK.rain_wood_light.lufs ), now, 1.2 );
		this._bed( 'rain_wood_heavy', dB( MIX.rainWoodHeavy ) * heavy * rout * wood / dB( BANK.rain_wood_heavy.lufs ), now, 1.2 );
		this._bed( 'rain_porch', lean ? 0 : dB( MIX.rainPorch ) * smooth( 0.2, 0.7, r ) * ro.nearWood * rout / dB( BANK.rain_porch.lufs ), now, 1.2 );
		// ((M14) a tin roof over you drumming, as it sets in and heavier (the low tier: the heavier alone, as
		// hard as it rains, to keep its voices); and in the hurricane shelter its radio, under the storm)
		const tin = Math.max( smooth( 0.15, 0.6, ro.tin ), 0.8 * ro.tinOver );
		this._bed( 'rain_tin_light', lean ? 0 : dB( MIX.rainTinLight ) * light * tin / dB( BANK.rain_tin_light.lufs ), now, 1.2 );
		this._bed( 'rain_tin_heavy', dB( MIX.rainTin ) * ( lean ? smooth( 0, 0.9, r ) : heavy ) * tin / dB( BANK.rain_tin_heavy.lufs ), now, 1.2 );
		this._bed( 'shelter_radio', e.radio ? dB( MIX.radio ) * e.inside / dB( BANK.shelter_radio.lufs ) : 0, now, 1.5 );
		if ( r > 0.01 ) this._want( 'drips' );

		// boat: one engine recording, pitched and opened up with rpm; water past the hull with speed,
		// lapping at rest, chop slapping the hull while running
		this._engine += ( ( this._engineOn ? 1 : 0 ) - this._engine ) * ( 1 - Math.exp( - dt * ( this._engineOn ? 3 : 1.2 ) ) );
		const bd = Math.hypot( eb.x - e.lx, eb.z - e.lz );
		const nearBoat = eb.active || bd < 60;
		const eng = this._engine, rpm = eb.rpm, E = ENGINES[ eb.sound ];
		// ((M16) the one that's hers: another boat's fades out, and the kayak has none)
		for ( const n of ENGINE_BEDS ) if ( this._beds.has( n ) && ! ( E && ( n === E.run || n === E.idle ) ) ) this._bed( n, 0, now, 0.4 );
		if ( E ) {

			const level = dB( lerp( E.db[ 0 ], E.db[ 1 ], Math.pow( rpm, 0.8 ) ) ) * eng, rate = ( E.rate[ 0 ] + E.rate[ 1 ] * rpm ) * lerp( 0.75, 1, eng );
			// (one bed and then the other, as it opens up: each holds on till the other's sounding, not yet loaded or left
			// out when the voices are full, so she's never silent)
			let w = E.idle ? smooth( E.fade[ 0 ], E.fade[ 1 ], rpm ) : 1;
			if ( E.idle ) {

				if ( w > 0 ) this._bed( E.run, level * Math.sin( w * Math.PI / 2 ) / dB( BANK[ E.run ].lufs ), now, 0.12, rate );
				if ( ! this._beds.has( E.run ) ) w = 0;
				if ( w < 1 ) this._bed( E.idle, level * Math.cos( w * Math.PI / 2 ) / dB( BANK[ E.idle ].lufs ), now, 0.12, ( 0.97 + 0.2 * rpm ) * lerp( 0.75, 1, eng ) );
				if ( w === 0 && this._beds.has( E.run ) ) this._bed( E.run, 0, now, 0.12, rate );
				else if ( w === 1 && this._beds.has( E.idle ) ) this._bed( E.idle, 0, now, 0.12 );

			} else this._bed( E.run, level / dB( BANK[ E.run ].lufs ), now, 0.12, rate );

			this._ramp( this.engineLP.frequency, E.lp[ 0 ] + E.lp[ 1 ] * Math.pow( rpm, 1.3 ), 0.12 );

		}

		// (M16) the VHF's speaker, and the trap hauler
		this._bed( 'radio_hiss', this._radioOn ? dB( MIX.radioHiss ) / dB( BANK.radio_hiss.lufs ) : 0, now, 0.1 );
		this._bed( 'hauler', this._hauling && nearBoat ? dB( MIX.hauler ) / dB( BANK.hauler.lufs ) : 0, now, 0.25 );
		const sp = eb.speed;
		this._bed( 'boat_rush', nearBoat ? dB( MIX.boatRush ) * smooth( 0.4, 9, sp ) / dB( BANK.boat_rush.lufs ) : 0, now, 0.3, 0.85 + 0.02 * Math.min( sp, 12 ) );
		// ((M15) the lapping and the slaps as big as the sea she's in: seaBig, 1 a fair day's open sea)
		const big = clamp( e.seaBig, 0.4, 3 ), bigDb = 8 * Math.log10( big ) * 2;
		this._bed( 'boat_lap', nearBoat ? dB( MIX.boatLap + bigDb * 0.5 ) * ( 1 - smooth( 1.5, 5, sp ) ) / dB( BANK.boat_lap.lufs ) : 0, now, 0.5 );
		// ((M17) the kayak's own water through still water, by her speed: at her seat, or a little way off her; none under the water)
		const kayak = eb.sound === 'kayak', pushAt = kayak && e.u < 0.5 ? ( e.aboard ? 1 : 1 - smooth( 3, 15, bd ) ) : 0;
		this._bed( 'kayak_push', pushAt > 0 ? dB( MIX.kayakPush ) * pushShare( sp, e.wind ) * pushAt / dB( BANK.kayak_push.lufs ) : 0, now, 0.3, pushRate( sp ) );
		// ((M19) and another player's kayak by you, as she pushes through the water, while the boat you hear is your own or the one
		// you ride: e.theirKayak, { d (m off), speed, x, y, z } (Together.kayakHeard), from where she is: (M20) her own panner)
		const tk = e.theirKayak, theirAt = tk && e.u < 0.5 ? 1 - smooth( 3, 15, tk.d ) : 0;
		this._bed( 'kayak_push_theirs', theirAt > 0 ? dB( MIX.kayakPush ) * pushShare( tk.speed, e.wind ) * theirAt / dB( BANK.kayak_push.lufs ) : 0, now, 0.3, tk ? pushRate( tk.speed ) : 1 );
		if ( nearBoat && sp > 1.2 && e.u < 0.5 ) {

			this._slapT -= dt;
			if ( this._slapT <= 0 ) {

				const k = smooth( 1.2, 9, sp );
				this._slapT = ( 0.3 + Math.random() * ( 2.2 - 1.6 * k ) ) / Math.sqrt( big );
				this._shot( 'hull_slap', 'hull', this.boatSum, MIX.hullSlap - 14 + 8 * k + bigDb + ( Math.random() - 0.5 ) * 4, 0.85 + Math.random() * 0.3 );

			}

		// ((M15) at rest in a sea, slaps as she rolls: as she works, as big as it is)
		} else if ( nearBoat && e.aboard && e.u < 0.5 && e.hull.motion > 0.08 ) {

			this._slapT -= dt;
			if ( this._slapT <= 0 ) {

				this._slapT = ( 1.5 + Math.random() * 5 ) / ( ( 0.4 + 1.6 * e.hull.motion ) * Math.sqrt( big ) );
				this._shot( 'hull_slap', 'hull', this.boatSum, MIX.hullSlap - 20 + 8 * e.hull.motion + bigDb + ( Math.random() - 0.5 ) * 4, 0.8 + Math.random() * 0.25 );

			}

		}

		// (M10) the hull: the keel grinding along the bottom; aboard, the bilge pump at work and the water
		// in her bilge sloshing as she works; and the hull creaking in a sea, more often the more she's worn
		const eh = e.hull, inside = e.aboard ? 1 : nearBoat ? 0.3 : 0;
		this._bed( 'keel_scrape', nearBoat && eh.scrape > 0.3 ? dB( MIX.keelScrape ) * clamp( eh.scrape / 4, 0.3, 1.6 ) / dB( BANK.keel_scrape.lufs ) : 0, now, 0.12, 0.8 + 0.08 * Math.min( eh.scrape, 5 ) );
		this._bed( 'bilge_pump', eh.pump ? dB( MIX.bilgePump ) * inside / dB( BANK.bilge_pump.lufs ) : 0, now, 0.6 );
		const slosh = smooth( 0.02, 1, eh.flood ) * ( 0.3 + 0.7 * eh.motion );
		this._bed( 'bilge_slosh', dB( MIX.bilgeSlosh ) * slosh * inside / dB( BANK.bilge_slosh.lufs ), now, 0.5 );
		if ( e.aboard && e.u < 0.5 && eh.motion > 0.15 ) {

			this._creakT -= dt;
			if ( this._creakT <= 0 ) {

				this._creakT = ( 1.5 + Math.random() * 5 ) / ( ( 0.4 + 1.6 * eh.motion ) * ( 1 + 1.5 * eh.wear ) );
				this._shot( 'hull_creak', 'creak', this.boatSum, MIX.hullCreak - ( 1 - eh.motion ) * 8 + ( Math.random() - 0.5 ) * 4, 0.9 + Math.random() * 0.2 );

			}

		}

	}

	// (M10) a blow: the village's shutters banging; (M14) each as one bangs (Village's Shutters: shutterBang),
	// the sound loaded once the wind's up enough to set them going
	_blow() {

		const e = this.env;
		if ( e.wind >= SHUTTER_WIND ) this._want( 'shutter' );
		if ( e.wind >= SHEET_WIND ) {

			this._want( 'sheet_tear' );
			this._want( 'sheet_land' );

		}

	}

	// (M14) a roof's sheet torn off at ( x, y, z ) (world/debris/FlyingSheets' heard)
	sheetTear( x, y, z ) {

		const e = this.env;
		if ( ! this.enabled || e.u > 0.5 || Math.hypot( x - e.lx, z - e.lz ) > 120 ) return;
		this._want( 'sheet_tear' );
		this._shotAt( 'sheet_tear', 'sheet', x, y, z, MIX.sheetTear + ( Math.random() - 0.5 ) * 3, 0.92 + Math.random() * 0.16, 0, 10 );

	}

	// (M14) and one landing at ( x, y, z ), coming down at `speed` (m/s): on the ground ('ground': the sand,
	// the grass), against a wall ('wall'), in the sea ('sea': a splash)
	sheetHit( x, y, z, what, speed = 10 ) {

		const e = this.env;
		if ( ! this.enabled || e.u > 0.5 || Math.hypot( x - e.lx, z - e.lz ) > 120 ) return;
		const k = clamp( speed / 12, 0, 1 );
		if ( what === 'sea' ) {

			this._shotAt( 'splash', 'splash', x, y, z, MIX.splash - ( 1 - k ) * 8, 0.9 + Math.random() * 0.15, 0, 10 );
			return;

		}

		const soft = what === 'ground';
		this._want( 'sheet_land' );
		const v = this._shotAt( 'sheet_land', 'sheet', x, y + 0.05, z, MIX.sheetLand - ( soft ? SHEET_SOFT : 0 ) - ( 1 - k ) * 8 + ( Math.random() - 0.5 ) * 3, ( soft ? 0.8 : 1 ) * ( 0.94 + Math.random() * 0.12 ), 0, 10 );
		if ( v && soft ) v.extra[ 0 ].frequency.value = Math.min( v.extra[ 0 ].frequency.value, 2500 );

	}

	// (M15) a bird plunging into the sea, or beating off it, at ( x, y, z ) (Birds' splash; k: how big, a tern's dive
	// 0.35, a pelican's 1, a takeoff's beat 0.15): a fish's splash, quicker the smaller
	birdSplash( x, y, z, k = 0.35 ) {

		const e = this.env;
		if ( ! this.enabled || e.u > 0.5 || Math.hypot( x - e.lx, z - e.lz ) > PLUNGE_HEARD ) return;
		this._shotAt( 'fish_splash', 'plunge', x, y, z, MIX.birdPlunge + 12 * Math.log10( clamp( k / 0.35, 0.3, 3 ) ) + ( Math.random() - 0.5 ) * 3, 1.5 - 0.5 * clamp( k, 0, 1 ) + Math.random() * 0.15, 0, 10 );

	}

	// (M17) a fish's tail breaking the top on the flats at ( x, y, z ) (world/Fish.js' onTail, where its ring's drawn; out: how far
	// it's out of the water, m): now and then its slap and the water running off it (TAIL.chance of its rings), within TAIL.heard
	tailSplash( x, y, z, out = TAIL.out, permit = false ) {

		const e = this.env;
		if ( ! this.enabled || e.u > 0.5 || Math.hypot( x - e.lx, z - e.lz ) > TAIL.heard ) return;
		const now = this.ctx.currentTime;
		if ( now - this._tailAt < TAIL.gap || Math.random() >= TAIL.chance ) return;
		this._want( 'tail_splash' );
		const pick = tailSlice( permit, Math.random() );
		const v = this._shotAt( 'tail_splash', 'tail', x, y, z, MIX.tailSplash + tailDb( out, permit ) + ( Math.random() - 0.5 ) * 4, ( permit ? 0.86 : 0.92 ) + Math.random() * 0.16, 0, TAIL.ref, 1, pick, true );
		if ( v ) this._tailAt = now;

	}

	// (M17) a spooked school rushing off through shallow water at ( x, y, z ) (world/Fish.js' onBolt, the moment it bolts; n: how many)
	schoolBolt( x, y, z, n = BOLT.school ) {

		const e = this.env;
		if ( ! this.enabled || e.u > 0.5 || n <= 0 || Math.hypot( x - e.lx, z - e.lz ) > BOLT.heard ) return;
		this._want( 'school_bolt' );
		this._shotAt( 'school_bolt', 'bolt', x, y, z, MIX.schoolBolt + boltDb( n ) + ( Math.random() - 0.5 ) * 3, 0.94 + Math.random() * 0.12, 0, BOLT.ref, 1, - 1, true );

	}

	// (M14) a shutter banging at ( x, y, z ), as hard as k (0..1)
	shutterBang( x, y, z, k = 0.5 ) {

		const e = this.env;
		if ( ! this.enabled || e.u > 0.5 || Math.hypot( x - e.lx, z - e.lz ) > 80 ) return;
		this._want( 'shutter' );
		this._shotAt( 'shutter', 'shutter', x, y, z, MIX.shutter - ( 1 - k ) * 8 + ( Math.random() - 0.5 ) * 3, 0.9 + Math.random() * 0.2, 0, 10 );

	}

	// (M15) the crests breaking near you (Whitecaps.rollers, as WhitecapSpray's are), each heard once, as it's seen
	// to start, where it is: as loud as it's long, the longest a little lower
	_whitecaps( dt ) {

		const caps = this._caps, e = this.env;
		if ( ! caps ) return;
		this._capT -= dt;
		if ( this._capT > 0 ) return;
		this._capT = CAP_LOOK;
		const seen = this._capSeen, now = this.ctx.currentTime;
		for ( const [ id, t ] of seen ) if ( now - t > 12 ) seen.delete( id );
		if ( e.u > 0.5 || e.onLand || e.open <= 0 ) return;
		const list = this._capNew;
		list.length = 0;
		caps.rollers( e.lx, e.lz, CAP_RANGE[ this.tier ], G.time.value, this._capAt );
		if ( ! list.length ) return;
		this._want( 'whitecap' );
		// (the nearest, as many as there's room for: in a gale the sea's wash carries the rest)
		list.sort( ( a, b ) => Math.hypot( a.x - e.lx, a.z - e.lz ) - Math.hypot( b.x - e.lx, b.z - e.lz ) );
		for ( const c of list ) {

			const playing = this._voices.whitecap;
			if ( playing && playing.length >= this.limits.whitecap ) break;
			const long = c.half * c.on;
			this._shotAt( 'whitecap', 'whitecap', c.x, G.seaLevel.value + 0.3, c.z, MIX.whitecap + clamp( 10 * Math.log10( Math.max( long, 0.05 ) / 2 ), - 6, 6 ) + ( Math.random() - 0.5 ) * 3, clamp( 1.15 - 0.04 * long, 0.8, 1.15 ) * ( 0.95 + Math.random() * 0.1 ), 0, 10 );

		}

	}

	// gulls and terns: each call from a real bird of the wildlife near the listener (the nearer, the
	// likelier - and louder); without the wildlife, gulls from somewhere over the shore
	_life( dt ) {

		const e = this.env;
		if ( e.day < 0.35 || e.u > 0.5 ) return;
		const flock = this._flock();
		this._gullT -= dt;
		if ( this._gullT <= 0 ) {

			if ( flock ) {

				const a = this._pickBird( flock, 'gull', 170 );
				this._gullT = a ? 5 + Math.random() * 15 : 3;
				// ((M13) hunched on the beach in a downpour or a gale, they call less)
				if ( a && Math.random() < 0.15 + 0.85 * e.gulls ) {

					const P = a.f.P.pos;
					this._shotAt( 'gull', 'gull', P[ 0 ], P[ 1 ], P[ 2 ], MIX.gull + ( Math.random() - 0.5 ) * 4, 0.93 + Math.random() * 0.14, 0, 10 );

				}

			} else if ( e.shoreDist < 300 ) {

				this._gullT = 7 + Math.random() * 18 + e.shoreDist * 0.05;
				if ( this._want( 'gull' ) ) this._gull();

			}

		}

		this._ternT -= dt;
		if ( this._ternT <= 0 ) {

			// ((M15) a flock working bait calling all the while, each of them often: farther heard, the more of them)
			const n = flock ? this._working( flock ) : 0;
			const a = flock ? ( n ? this._pickBird( flock, 'tern', FLOCK_HEARD ) : this._pickBird( flock, 'tern', 190 ) ) : null;
			this._ternT = a ? ( n ? lerp( FLOCK_CALL[ 0 ], FLOCK_CALL[ 1 ], Math.random() ) * Math.max( 1, 8 / n ) : 7 + Math.random() * 18 ) : 4;
			if ( a ) {

				const P = a.f.P.pos;
				this._shotAt( 'tern', 'tern', P[ 0 ], P[ 1 ], P[ 2 ], MIX.tern + ( Math.random() - 0.5 ) * 4, 0.95 + Math.random() * 0.1, 0, 10 );

			}

		}

	}

	// the wildlife's flying / perched sea birds (window.__app.wildlife.birds.agents), if any
	_flock() {

		const app = globalThis.__app, w = app && app.wildlife, b = w && w.birds;
		return b && Array.isArray( b.agents ) && b.agents.length ? b.agents : null;

	}

	// (M15) how many terns are working bait within FLOCK_HEARD m of you
	_working( agents ) {

		const e = this.env;
		let n = 0;
		for ( const a of agents ) {

			if ( ! a.working || a.kind !== 'tern' || a.visible === false || a.idle || ! a.f || ! a.f.P || ! a.f.P.pos ) continue;
			const P = a.f.P.pos;
			if ( Math.hypot( P[ 0 ] - e.lx, P[ 2 ] - e.lz ) < FLOCK_HEARD ) n ++;

		}

		return n;

	}

	// a random bird of this kind within `range` m of the listener, weighted to the near ones
	_pickBird( agents, kind, range ) {

		const e = this.env, c = this._cand || ( this._cand = [] );
		c.length = 0;
		let tot = 0;
		for ( const a of agents ) {

			if ( a.kind !== kind || a.visible === false || ! a.f || ! a.f.P || ! a.f.P.pos ) continue;
			const P = a.f.P.pos;
			const d = Math.hypot( P[ 0 ] - e.lx, P[ 1 ] - e.ly, P[ 2 ] - e.lz );
			if ( ! ( d < range ) ) continue;
			const w = 1 / ( 15 + d );
			c.push( a, w );
			tot += w;

		}

		if ( tot <= 0 ) return null;
		let r = Math.random() * tot;
		for ( let i = 0; i < c.length; i += 2 ) {

			r -= c[ i + 1 ];
			if ( r <= 0 ) return c[ i ];

		}

		return c[ c.length - 2 ];

	}

	// ------------------------------------------------------------------ island birds

	// hour of the day (state.timeOfDay, else the app's settings); null if unknown
	_hour() {

		if ( this.env.hour !== null ) return this.env.hour;
		const app = globalThis.__app, h = app && app.settings && app.settings.timeOfDay;
		return typeof h === 'number' && Number.isFinite( h ) ? ( ( h % 24 ) + 24 ) % 24 : null;

	}

	// songbird activity: { act: singers relative to a normal morning, chorus: dawn chorus 0..1, lull }
	_birdActivity() {

		const h = this._hour();
		if ( h === null ) return { act: smooth( 0.35, 0.6, this.env.day ), chorus: 0, lull: 0 };
		const on = smooth( 4.9, 5.7, h ) * ( 1 - smooth( 18.2, 19.3, h ) ); // awake: first light to dusk
		const chorus = smooth( 5.0, 5.8, h ) * ( 1 - smooth( 6.6, 7.9, h ) );
		const lull = smooth( 10.5, 12, h ) * ( 1 - smooth( 14.5, 16, h ) ); // the heat of the day
		const dusk = smooth( 17.2, 18.6, h );
		return { act: on * Math.max( 0, 1 + 2.5 * chorus - 0.6 * lull - 0.55 * dusk ), chorus: on * chorus, lull };

	}

	// a perch in the island's trees near the listener: 10-80 m away, 8 m+ inland (likelier deeper in),
	// 3-12 m above the ground; null when there is no land near (out at sea)
	_perch() {

		const e = this.env, app = globalThis.__app;
		const terrain = ( this._shore && this._shore.terrain ) || ( app && app.terrainData );
		for ( let k = 0; k < 8; k ++ ) {

			const a = Math.random() * Math.PI * 2, r = 10 + Math.random() * 70;
			const x = e.lx + Math.cos( a ) * r, z = e.lz + Math.sin( a ) * r;
			let inland, ground;
			if ( terrain && terrain.coastDistance && terrain.heightAt ) {

				const c = terrain.coastDistance( x, z );
				inland = - num( c && c.d, 1 );
				ground = num( terrain.heightAt( x, z ), 0 );

			} else {

				// no terrain (tests): the listener's own distance inland stands in
				inland = e.onLand ? e.shoreDist + ( Math.random() - 0.5 ) * r : - 1;
				ground = e.ly - 1.7;

			}

			if ( inland < 8 || Math.random() > 0.25 + 0.75 * smooth( 8, 45, inland ) ) continue;
			return { x, y: ground + 3 + Math.random() * 9, z };

		}

		return null;

	}

	// songbirds and doves: a new singer every few seconds (at dawn often, at midday rarely, at night
	// never), each a bout of 1-4 phrases from one perch - a different slice of one recording each time
	_birds( now, dt ) {

		const e = this.env, { act: act0, chorus: chorus0, lull } = this._birdActivity();
		const act = act0 * e.song, chorus = chorus0 * Math.min( 1, e.song );
		const inland = e.onLand ? smooth( 0, 45, e.shoreDist ) : 0;
		const hab = e.onLand ? 0.25 + 0.75 * inland : 0.25 * ( 1 - smooth( 20, 90, e.shoreDist ) );

		// the dawn chorus: many birds at once, diffuse; inland at full, from the beach distant, gone at sea
		const cg = chorus * ( e.onLand ? 0.3 + 0.7 * inland : 0.3 * ( 1 - smooth( 20, 150, e.shoreDist ) ) ) * ( 1 - e.u );
		this._bed( 'birds_dawn', dB( MIX.birdChorus ) * cg / dB( BANK.birds_dawn.lufs ), now, 2 );

		this._birdT -= dt;
		const rate = act * hab;
		if ( this._birdT <= 0 ) {

			this._birdT = rate > 0.02 ? ( 4 + Math.random() * 20 ) / rate : 3;
			if ( rate > 0.02 && e.u < 0.5 && this._singers.length < 3 ) {

				const p = this._perch();
				if ( p ) {

					const dove = Math.random() < 0.15 + 0.25 * lull;
					const bank = dove ? 'bird_dove' : 'bird_forest';
					const group = dove ? null : FOREST[ Math.floor( Math.random() * FOREST.length ) ];
					this._want( bank );
					p.bank = bank;
					p.group = group;
					p.n = 1 + Math.floor( Math.random() * ( dove ? 2 : 4 ) );
					p.t = Math.random() * 0.5;
					p.rate = 0.93 + Math.random() * 0.14;
					p.lvl = ( dove ? MIX.dove : MIX.bird ) + ( Math.random() - 0.5 ) * 6;
					this._singers.push( p );

				}

			}

		}

		for ( let i = this._singers.length - 1; i >= 0; i -- ) {

			const s = this._singers[ i ];
			s.t -= dt;
			if ( s.t > 0 ) continue;
			if ( s.n <= 0 || e.u > 0.5 || act < 0.01 ) {

				this._singers.splice( i, 1 );
				continue;

			}

			const info = BANK[ s.bank ];
			if ( ! this._want( s.bank ) ) {

				s.t = 1; // still loading
				continue;

			}

			let k = - 1;
			if ( s.group ) {

				k = s.group[ Math.floor( Math.random() * s.group.length ) ];
				if ( k === this._last[ s.bank ] ) k = s.group[ ( s.group.indexOf( k ) + 1 ) % s.group.length ];

			}

			const v = this._shotAt( s.bank, 'bird', s.x, s.y, s.z, s.lvl + ( Math.random() - 0.5 ) * 2, s.rate * ( 0.98 + Math.random() * 0.04 ), 0, 10, 1, k );
			const d = v ? info.slices[ this._last[ s.bank ] ][ 1 ] / s.rate : 0;
			s.n --;
			s.t = d + 0.8 + Math.random() * 4.5;

		}

	}

	// ------------------------------------------------------------------ the humpback (window.__app.whale)

	_whale( now, dt ) {

		const e = this.env, s = this._wh, app = globalThis.__app;
		const w = app && app.whale, b = w && w.ready && w.brain;
		if ( ! b || ! b.position ) {

			if ( this._beds.has( 'whale_song' ) ) this._bed( 'whale_song', 0, now, 1 );
			return;

		}

		const p = b.position, u = e.u;
		const d = Math.hypot( p.x - e.lx, p.y - e.ly, p.z - e.lz );

		// song: sung at depth while cruising (it stops to breathe); from above the surface only faint and
		// dull. Only heard near the whale.
		// ((M13) less in a wind's noise, as it turns to slapping and breaching: WhaleBrain.surfacing)
		s.sing += ( ( b.state === 'cruise' ? 1 / Math.max( 1, num( b.surfacing, 1 ) ) : 0.1 ) - s.sing ) * ( 1 - Math.exp( - dt / 4 ) );
		const audible = d < WHALE_RANGE && ! w.gone; // ((M13) not while it's gone offshore)
		if ( audible || this._beds.has( 'whale_song' ) ) {

			this._pos( this.songPan, p.x, p.y, p.z );
			this._ramp( this.songLP.frequency, Math.exp( lerp( Math.log( 420 ), Math.log( 16000 ), u ) ), 0.08 );
			this._ramp( this.songOut.gain, lerp( dB( - 20 ), 1, u ), 0.08 );
			this._bed( 'whale_song', audible ? dB( MIX.whaleSong ) * s.sing * ( 1 - smooth( WHALE_RANGE - 30, WHALE_RANGE, d ) ) / dB( BANK.whale_song.lufs ) : 0, now, 1.5 );

		}

		const wl = num( b.water, 0 ), fx = Math.sin( num( b.yaw, 0 ) ), fz = Math.cos( num( b.yaw, 0 ) );
		const blowing = b.blow > 0, fl = num( b.flukeUp, 0 );
		const near = d < WHALE_RANGE;
		if ( d < WHALE_RANGE * 1.5 ) for ( const n of WHALE_SET ) this._want( n );
		if ( near && s.breaches >= 0 ) {

			// the blow: an explosive exhale as the blowholes clear the water, at the head
			if ( blowing && ! s.blow ) this._shotAt( 'whale_blow', 'whale', p.x + fx * 4, wl + 1, p.z + fz * 4, MIX.whaleBlow + ( Math.random() - 0.5 ) * 3, 0.72 + Math.random() * 0.12, 0, 10 );
			// breach: bursting clear of the surface, then the crash back in
			if ( b.breaches > s.breaches ) this._shotAt( 'big_splash', 'whale', p.x, wl + 1, p.z, MIX.whaleBurst, 0.6 + Math.random() * 0.1, 0, 10 );
			if ( b.splashes > s.splashes ) {

				this._shotAt( 'big_splash', 'whale', p.x, wl + 0.5, p.z, MIX.whaleSplash, 0.5 + Math.random() * 0.08, 0, 12 );
				this._shotAt( 'surf_crash', 'whale', p.x + fx * 3, wl + 0.5, p.z + fz * 3, MIX.whaleSplash - 4, 0.72 + Math.random() * 0.08, now + 0.06, 12 );

			}

			// fluke-up dive: water sheeting off the raised flukes, then the flukes slipping under
			const tx = p.x - fx * 9, tz = p.z - fz * 9;
			if ( fl > 0.05 && s.fluke <= 0.05 ) this._shotAt( 'emerge', 'whale', tx, wl + 2, tz, MIX.whaleDrip, 0.7 + Math.random() * 0.1, 0, 8 );
			if ( fl === 0 && s.fluke > 0.8 ) this._shotAt( 'big_splash', 'whale', tx, wl, tz, MIX.whaleFluke, 0.78 + Math.random() * 0.1, 0, 10 );

		}

		s.blow = blowing;
		s.fluke = fl;
		s.breaches = num( b.breaches, 0 );
		s.splashes = num( b.splashes, 0 );

	}

	// ------------------------------------------------------------------ helpers

	// sounds playing now: the beds and the one-shots
	// (M14) a voice stopped and still sounding till it ends, counted (_fading) till then
	_fade( src ) {

		this._fading ++;
		src.addEventListener( 'ended', () => this._fading --, { once: true } );

	}

	_playing() {

		let n = this._beds.size + this._fading + ( this._passing ? 1 : 0 );
		for ( const k in this._voices ) n += this._voices[ k ].length;
		return n;

	}

	// smooth parameter ramp; skips negligible changes to keep the automation timeline short
	_ramp( param, v, tau ) {

		if ( ! Number.isFinite( v ) ) return;
		const last = param._t;
		if ( last !== undefined && Math.abs( v - last ) <= Math.abs( last ) * 0.004 + 1e-6 ) return;
		param._t = v;
		param.setTargetAtTime( v, this.ctx.currentTime, tau );

	}

	_pos( p, x, y, z ) {

		if ( p.positionX ) {

			this._ramp( p.positionX, x, 0.05 );
			this._ramp( p.positionY, y, 0.05 );
			this._ramp( p.positionZ, z, 0.05 );

		} else p.setPosition( x, y, z );

	}

	_warn( e ) {

		const msg = ( e && e.message ) || String( e );
		if ( this._warned.has( msg ) || this._warned.size > 20 ) return;
		this._warned.add( msg );
		console.warn( '[SoundScape]', e );

	}

}
