import { FISH, fishWeightKg } from './FishTable.js';
import { UPGRADES } from './Gear.js';
import { lastHurricane } from './Weather.js';

// (M16) Lobster traps, as the rules have them: where one may be set and how the bottom suits it, what's in it after
// its soak, what a hurricane does to it, and what the save and the group's save keep. Pure (no three.js), for the tests
// under Node; TrapWork.js does it all at the rail, world/boat/TrapModel.js draws it. Sources: docs/m16/traps.md.
//   bottomAt( { depth, reefDist, windReef, patch, sand, grass, creek, onMap } ) -> a BOTTOMS id
//   whyNot( { depth, bottom, speed, dock } ) -> null, or why one can't be set here
//   soakOf( trap, T, now ) -> { hours, days, nights }    grown( nights )    meanCatch( q, soak, baited )    haulOf( trap, q, sizeCm, T, now ) -> what comes up
//   (M17) BAIT, baitSaid( trap, soak ), buyBait( traps, money ) -> what it cost: trap bait, ((M19) Joe's,) used up in a soak
//   settle( traps, T, env ) -> [ what the hurricanes did ]    trapsTold( events ) -> Marta's paragraphs    ((M22) backTold( n ))
//   newTraps()  cleanTraps( raw )  ownedTraps( upgrades )  aboardTraps( traps, upgrades )
//   (M22) soakSaid( trap, soak ), baitCovers( traps, upgrades ): how one that's down is, and how far your bait goes, said
//   (v2.8.0) baitedAboard( traps, upgrades ), baitOne( traps, upgrades ) -> whether one was: bait loaded into a trap on her deck
//   (M19) haulS( m, haulerMs ) -> s a trap takes to come up
//   buoyRecord( ... )  cleanBuoys( raw, now )  buoyOffset( x, z, depth )  buoyColours( id )  (M22) buoyGrown( d, k, mine )

// 120 ft of warp (the most on a trap: over that the buoy's pulled under); the shallowest it's worth setting in (m); the
// fastest she can be going and set one, or stay on the hauler (m/s: a walking pace, 3 knots)
export const WARP_M = 36.6;
export const SHALLOW_M = 1.5;
export const SET_SPEED = 1.6;
export const HAUL_SPEED = 2.4;
// what a hydraulic hauler brings a warp in at (m/s: 236 ft a minute). (M17) Within what makers give for theirs, not measured on a
// lobster boat (none found): Hydro-Slave's 10 in hanging hauler about 166 ft a minute, Mustad's line haulers up to 425 and 500,
// Marco's crab hauler 600; a small boat's pump would put hers at 150 to 250 (docs/m17/figures.md)
export const HAULER_MS = 1.2;
// (M19) how long a trap takes to come up from `m` below her block (s), on her hauler (m/s: Gear's haulerMs, the bigger head and
// pump's 1.9: a Hydro-Slave 12 in head on an 11 gpm pump, 380 ft a minute, derived: docs/m19/sources-boats-bait.md, section 6)
export const haulS = ( m, ms = HAULER_MS ) => Math.max( 1, m / ( ms > 0 ? ms : HAULER_MS ) );

// The bottoms: how well each fishes (q: of the best's), and how its lobsters run in length against the reef's (cm):
// the grass and the mangroves are the nurseries, full of shorts (NOAA Fisheries' species page: nearshore nurseries)
export const BOTTOMS = {
	edge: { name: 'the reef\'s edge', say: 'the best of it', q: 1, sizeCm: 1.5 },
	hard: { name: 'hard bottom', say: 'good ground', q: 0.8, sizeCm: 0.5 },
	shelf: { name: 'sand and rubble', say: 'fair ground', q: 0.45, sizeCm: 2 },
	grass: { name: 'seagrass', say: 'mostly shorts', q: 0.35, sizeCm: - 4 },
	sand: { name: 'open sand', say: 'poor ground', q: 0.12, sizeCm: 0 },
	mud: { name: 'mangrove mud', say: 'poor ground', q: 0.05, sizeCm: - 5 },
	coral: { name: 'live coral', say: 'it\'d crush it', q: 0, sizeCm: 0 },
};

// what the bottom under ( x, z ) is. reefDist: m from the bay's reef (< 0 over it); windReef, patch, sand, grass, creek:
// 0..1 of the windward reef's platform, the bank's patch reefs, the 4 m sand, the meadows, the mangroves; onMap: over
// the island's own map, where those are known
export function bottomAt( { reefDist = Infinity, windReef = 0, patch = 0, sand = 0, grass = 0, creek = 0, onMap = true } ) {

	if ( creek > 0.3 ) return 'mud';
	if ( reefDist < - 8 || windReef > 0.85 ) return 'coral';
	if ( reefDist < 35 || windReef > 0.05 || patch > 0.1 ) return 'edge';
	if ( ! onMap ) return 'shelf';
	if ( grass > 0.4 ) return 'grass';
	if ( sand > 0.5 ) return 'sand';
	return 'hard';

}

// why one can't be set here (the prompt's words), or null. dock: m from the dock and the pier
export function whyNot( { depth, bottom, speed = 0, dock = Infinity } ) {

	if ( dock < 30 ) return 'Not in the fairway: take her clear of the dock';
	if ( speed > SET_SPEED ) return 'Slow her down to set a trap';
	if ( depth < SHALLOW_M ) return 'Too shallow to set a trap';
	if ( depth > WARP_M ) return `Too deep: the warp's ${ Math.round( WARP_M / 0.3048 ) } ft`;
	if ( bottom === 'coral' ) return 'Live coral under you: it\'d crush it. Set off the reef\'s edge';
	return null;

}

// ---- the soak: catch rises with it at a decreasing rate, and with a long one may peak and fall as the bait goes and
// they find the way out (Austin's fit to Florida's traps). A spiny lobster forages by night and shelters by day, so
// it's the nights that count. most: lobsters in a trap on the best bottom soaked `full` nights, the fishery's two weeks: from
// Florida's 24 kg a trap a season in 1969-70, when there were few traps, in about 14 hauls, at 0.7 kg, 55% legal: 3.6 a
// haul. (M17) How it comes to that: Austin's own fit (Fishery Bulletin 75: 213, 1977) to Robinson and Dimitriou's 1963 Florida
// traps, catch a trap-day 2.94 B^-0.90 over a B-day soak (R^2 0.86), so a haul's catch goes as B^0.10: of the two weeks' catch,
// (n / 14)^0.1, 77% after the first night, 86% after three, 93% after a week (`grown`). Within the first night it comes in
// as the night goes. M16's 1 - e^(-n / 3) had 29%, 64% and 91% (docs/m17/figures.md). After `fade` days the trap's fishing
// out, toward `floor` of it (a long soak fishing worse: the 2024 video study of Florida's traps; the floor and the fade's
// time are judgement)
// (M19) most 3.85, the user's (docs/M19.md): M17's figures left judgement were taken to their sources' middle
export const SOAK = { most: 3.85, full: 14, power: 0.1, fade: 14, fadeTau: 14, floor: 0.4, nightFrom: 19.5, nightH: 10 };
// of the `full` soak's catch after n nights
export const grown = ( n ) => ( n <= 0 ? 0 : n < 1 ? n * Math.pow( 1 / SOAK.full, SOAK.power ) : Math.min( 1, Math.pow( n / SOAK.full, SOAK.power ) ) );

// the island's hours from T0 to T1 that were night, in nights
export function nightsIn( T0, T1 ) {

	if ( ! ( T1 > T0 ) ) return 0;
	const { nightFrom, nightH } = SOAK;
	let h = 0;
	for ( let k = Math.floor( ( T0 - nightFrom ) / 24 ), n = Math.floor( ( T1 - nightFrom ) / 24 ); k <= n; k ++ ) {

		const a = k * 24 + nightFrom;
		h += Math.max( 0, Math.min( T1, a + nightH ) - Math.max( T0, a ) );

	}

	return h / nightH;

}

// how long it's soaked: by the island's clock, or by the real one in a room whose clock is behind where you set it
export function soakOf( trap, T, now = Date.now() ) {

	const hours = Math.max( 0, T - trap.T, Number.isFinite( trap.at ) ? ( now - trap.at ) / 3600e3 : 0 );
	return { hours, days: hours / 24, nights: nightsIn( trap.T, trap.T + hours ) };

}

// (M17) Trap bait, Marta's ((M19) Joe's now, with the rest of the bait) (`price` for `per` traps): fish heads and cowhide, as the Keys' and the Bahamas' trappers use. A trap's a
// shelter a spiny lobster comes to unbaited, and bait brings more: live shorts, the best of it, about three times an unbaited trap's
// catch (Heatwole et al. 1988 and Butler et al. 2022, as Marine Ecology Progress Series 696: 43 has them); dead bait less. Taken
// here: an unbaited trap fishes `bare` of what a baited one does. And it's used up: eaten and gone off in days (a dead lobster in a
// trap kept it fishing worse about 5 days, MEPS 696: 43), and after `nights` of its soak the trap fishes as an unbaited one. Both
// chosen to fit those: no figure for cowhide or fish heads was found. SOAK.most is a baited trap's, as Florida's traps were
export const BAIT = { bare: 0.35, nights: 5, per: 4, price: 8 };

// lobsters to expect in it, on a bottom of quality q ((M17) baited, or not: its bait drawing them for BAIT.nights, and after that
// only as the trap itself does)
export function meanCatch( q, { days, nights }, baited = true ) {

	const fade = days <= SOAK.fade ? 1 : SOAK.floor + ( 1 - SOAK.floor ) * Math.exp( - ( days - SOAK.fade ) / SOAK.fadeTau );
	const drawn = BAIT.bare * grown( nights ) + ( baited ? ( 1 - BAIT.bare ) * grown( Math.min( nights, BAIT.nights ) ) : 0 );
	return SOAK.most * q * drawn * fade;

}

// (M17) what's said of its bait as it comes up: none in it, or used up, or nothing
export const baitSaid = ( trap, soak ) => trap.bait === false ? 'no bait in it' : soak.nights >= BAIT.nights ? 'the bait\'s long gone' : '';
// (M22) and of one still down, wherever it's told of (its mark on your chart, its buoy as you come up to it, the prompt to gaff it):
// how long it's soaked, and its bait
export const nightsSaid = ( n ) => n < 0.5 ? 'not a night down yet' : n < 1.5 ? 'a night down' : `${ Math.round( n ) } nights down`;
export const soakSaid = ( trap, soak ) => `${ nightsSaid( soak.nights ) } · ${ trap.bait === false ? 'no bait in it' : soak.nights >= BAIT.nights ? 'its bait\'s used up' : 'baited' }`;

// (M17) a bag of bait from Marta ((M19) Joe), for BAIT.per traps (traps: the save's): -> what it cost, or 0 if you couldn't
export function buyBait( traps, money ) {

	if ( money < BAIT.price ) return 0;
	traps.bait = ( traps.bait | 0 ) + BAIT.per;
	return BAIT.price;

}

// a number 0..1, and on, from a seed
export function randoms( seed ) {

	let s = seed >>> 0;
	return () => {

		s = ( s + 0x6D2B79F5 ) >>> 0;
		let t = s;
		t = Math.imul( t ^ ( t >>> 15 ), t | 1 );
		t ^= t + Math.imul( t ^ ( t >>> 7 ), t | 61 );
		return ( ( t ^ ( t >>> 14 ) ) >>> 0 ) / 4294967296;

	};

}

export function poisson( mean, r, most = 12 ) {

	const L = Math.exp( - mean );
	let k = 0, p = r();
	while ( p > L && k < most ) {

		k ++;
		p *= r();

	}

	return k;

}

// A third of Florida's traps came up with something else in them; lobster catches were lower in those. Stone crabs,
// grunts, spider crabs and sea urchins were two thirds of it (GCFI's survey of 21,309 traps). `s`: a fish of the catch table; the rest
// are only seen, and go back
const BYCATCH = { share: 0.33, lobsters: 0.75, kinds: [
	{ s: 'grunt', w: 0.27 }, { label: 'Stone crab', w: 0.2 }, { label: 'Spider crab', w: 0.1 }, { label: 'Long-spined urchin', w: 0.08 },
	{ s: 'lionfish', w: 0.12 }, { s: 'sergeant', w: 0.08 }, { s: 'wrasse', w: 0.08 }, { label: 'Hermit crab', w: 0.07 },
] };
// a lobster's length in a trap (cm, mean and spread): how many are legal, of the gauge's 22.4 cm (3 in of carapace), goes
// by the bottom and the depth; a little over half on a reef's edge, as in the fishery. Berried: as the dens' (Fish.js).
// ((M19) The gauge is the Bahamas' 24.3 cm now, 3 1/4 in of carapace: about half on the reef's edge are legal)
export const SIZES = { mean: 20.5, perM: 0.08, most: 2.5, sd: 4.2, min: 15, max: 42, berried: 0.06, berriedFrom: 20 };

// What comes up, the same however often it's asked of the same soak: { lobsters: [ { cm, kg, berried } ], others: [
// { species, label, kg, cm } ], soak }. q, sizeCm: its bottom's (BOTTOMS, as it was set); depth: m
export function haulOf( trap, q, sizeCm, depth, T, now = Date.now() ) {

	const soak = soakOf( trap, T, now ), r = randoms( trap.seed ), others = [];
	const fished = 1 - Math.exp( - soak.nights / 2 );
	if ( r() < BYCATCH.share * fished ) {

		let w = r(), kind = BYCATCH.kinds[ 0 ];
		for ( const k of BYCATCH.kinds ) {

			kind = k;
			if ( ( w -= k.w ) <= 0 ) break;

		}

		const F = kind.s && FISH[ kind.s ];
		if ( F ) {

			const kg = F.kg[ 0 ] + ( F.kg[ 1 ] - F.kg[ 0 ] ) * 0.3 * r() * r();
			others.push( { species: kind.s, label: F.name, kg } );

		} else others.push( { species: null, label: kind.label || 'Hermit crab' } );

	}

	const n = poisson( meanCatch( q, soak, trap.bait !== false ) * ( others.length ? BYCATCH.lobsters : 1 ), r ), lobsters = [];
	for ( let i = 0; i < n; i ++ ) {

		const z = Math.sqrt( - 2 * Math.log( Math.max( 1e-6, r() ) ) ) * Math.cos( 2 * Math.PI * r() );
		const mean = SIZES.mean + sizeCm + Math.min( SIZES.most, depth * SIZES.perM );
		const cm = Math.round( Math.min( SIZES.max, Math.max( SIZES.min, mean + z * SIZES.sd ) ) );
		lobsters.push( { cm, kg: fishWeightKg( 'lobster', cm ), berried: cm >= SIZES.berriedFrom && r() < SIZES.berried } );

	}

	return { lobsters, others, soak };

}

// ---- what a hurricane does. (M22) A pot stays where it was set, whatever the storm (docs/M22.md, the user's: what's been paid for is
// kept), so what M16 took from Irma's traps, lost, dragged off or ashore, is gone. What it still does: its waves reach down to some, the
// fewer the deeper they're set (`touched`, `reach`: their share at a depth, by its category), and one they reach has its door knocked
// open, so what was in it gets out and it's fishing from new; and of those, `buoy` have the warp chafed through and the buoy gone. That
// trap's down at its mark still, and a diver ties on another (TrapWork). The share's judgement: a big one on the shallows has about two
// buoys in five, as Irma (Category 4) had two traps in five of the Keys'
export const STORM = { touched: [ 0.35, 0.15, 0.1 ], reach: [ 10, 6 ], buoy: 0.5 };

export function touchedBy( cat, depth ) {

	const [ a, b, floor ] = STORM.touched, [ d0, d1 ] = STORM.reach;
	return Math.min( 0.95, ( a + b * cat ) * Math.exp( - depth / ( d0 + d1 * cat ) ) + floor );

}

// the hurricanes whose eye has passed since something set at `t.T` was last reckoned (`t.seen`), the first first; and it's reckoned to T
// ((M22) the crab pots' too: Crab.js)
export function stormsSince( t, T, { pick = null, since = 0 } = {} ) {

	const from = Number.isFinite( t.seen ) ? t.seen : t.T, storms = [];
	t.seen = Math.max( from, T );
	if ( ! ( T > from ) ) return storms;
	for ( let at = T, h; ( h = lastHurricane( at, Math.max( 0, at - from ), pick, since ) ); at = h.onset - 1e-6 ) {

		if ( h.tc > from && h.tc <= T ) storms.unshift( h );
		if ( h.onset <= from || storms.length > 16 ) break;

	}

	return storms;

}

// Each trap on the sea, from when it was last reckoned to T, for every hurricane whose eye has passed: what it did, the same for
// everyone (the trap's seed and the storm's). traps: the save's. env: { depth( x, z ) -> m, pick, since, now }.
// -> [ { fate: 'buoy' (gone) | 'open' (only knocked open), trap, mark } ]. None's ever lost or moved ((M22))
export function settle( traps, T, env ) {

	const { depth, pick = null, since = 0, now = Date.now() } = env, events = [];
	for ( const t of traps.set ) {

		const storms = stormsSince( t, T, { pick, since } );
		for ( const h of storms ) {

			const r = randoms( t.seed ^ stringHash( String( h.key ) ) );
			if ( r() >= touchedBy( Math.max( 1, h.cat || 1 ), Math.max( 0, depth( t.x, t.z ) ) ) ) continue;
			// (bait used up before it came isn't bait again for the soak starting over)
			if ( t.bait !== false && nightsIn( t.T, h.tc ) >= BAIT.nights ) t.bait = false;
			t.T = h.tc;
			t.at = now;
			const cut = t.buoy && r() < STORM.buoy, was = events.find( ( e ) => e.trap === t );
			if ( cut ) t.buoy = false;
			if ( was ) was.fate = cut ? 'buoy' : was.fate;
			else events.push( { fate: cut ? 'buoy' : 'open', trap: t, mark: t.mark ?? null } );

		}

	}

	return events;

}

export const stringHash = ( s ) => {

	let h = 0x811c9dc5;
	for ( let i = 0; i < s.length; i ++ ) h = Math.imul( h ^ s.charCodeAt( i ), 0x01000193 );
	return h;

};

const said = ( n, one, more ) => n === 1 ? one : more.replace( '#', n );

// Marta's words on what a hurricane did to your traps: her note's paragraphs, or null with nothing to say
export function trapsTold( events ) {

	if ( ! events.length ) return null;
	const out = [], cut = events.filter( ( e ) => e.fate === 'buoy' ).length, open = events.length - cut;
	if ( cut ) out.push( `${ said( cut, 'One of your buoys', '# of your buoys' ) } went in the hurricane, the warp chafed through. The trap${ cut > 1 ? 's are' : '\'s' } still down where you set ${ cut > 1 ? 'them, at their marks on your chart: dive on them' : 'it, at its mark on your chart: dive on it' } and tie on another.` );
	if ( open ) out.push( `The sea got down to ${ said( open, 'one', '#' ) } ${ cut ? 'more' : 'of your traps' } and knocked ${ open > 1 ? 'them' : 'it' } open. ${ open > 1 ? 'They haven\'t' : 'It hasn\'t' } shifted, but what was in ${ open > 1 ? 'them' : 'it' } got out, and ${ open > 1 ? 'they\'ve' : 'it\'s' } been fishing afresh since.` );
	return out;

}

// (M22) and on those an older game's hurricanes had, `n` of them, back on your deck: told once
export const backTold = ( n ) => [ n === 1 ? 'The trap a hurricane took off you has turned up, and it\'s back aboard the lobster boat with a new warp and buoy, nothing to pay.' : `The ${ n } traps the hurricanes took off you have turned up, and they're back aboard the lobster boat with new warps and buoys, nothing to pay.`,
	'And from here on a trap stays where you set it, whatever blows through.' ];

// ---- the save, per player: { set: [ { x, z, T: the island's time set, at: ms set, seed, buoy, mark: chart mark's id,
// seen: reckoned to, q, size: its bottom's, (M17) bait: false if it was set with none } ], (M17) bait: how many traps' worth of bait you
// have, (v2.8.0) baited: how many of those on her deck have theirs in, (M22) back: how many an older game's storms had lost (its
// `lost`), back on her deck and not told of yet }
export const newTraps = () => ( { set: [], bait: 0, baited: 0, back: 0 } );

const round = ( v ) => Math.round( v * 10 ) / 10;

export function cleanTraps( raw ) {

	const out = newTraps();
	if ( ! raw || typeof raw !== 'object' ) return out;
	const most = UPGRADES.traps.levels.at( - 1 ).traps, count = ( n, max ) => Number.isInteger( n ) && n > 0 ? Math.min( n, max ) : 0;
	out.bait = count( raw.bait, 999 );
	out.baited = count( raw.baited, most );
	// ((M22) a storm's losses are the player's again: only the telling of it's kept)
	out.back = Math.min( most, count( raw.back, most ) + count( raw.lost, most ) );
	for ( const t of Array.isArray( raw.set ) ? raw.set : [] ) {

		if ( ! t || ! Number.isFinite( t.x ) || ! Number.isFinite( t.z ) || ! Number.isFinite( t.T ) ) continue;
		// ((M17) one set before bait was sold had it, as M16 reckoned them)
		out.set.push( { x: t.x, z: t.z, T: t.T, at: Number.isFinite( t.at ) ? t.at : null, seed: Number.isInteger( t.seed ) ? t.seed : 1, buoy: t.buoy !== false, mark: Number.isInteger( t.mark ) ? t.mark : null, seen: Number.isFinite( t.seen ) ? t.seen : t.T, q: Number.isFinite( t.q ) ? t.q : null, size: Number.isFinite( t.size ) ? t.size : 0, ...( t.bait === false ? { bait: false } : {} ) } );

	}

	out.set = out.set.slice( 0, most );
	return out;

}

// how many you've bought (whichever boat you're in: they're the lobster boat's), and how many are on her deck
export const ownedTraps = ( upgrades ) => UPGRADES.traps.levels[ Math.max( 0, Math.min( UPGRADES.traps.levels.length - 1, upgrades.traps | 0 ) ) ].traps;
export const aboardTraps = ( traps, upgrades ) => Math.max( 0, ownedTraps( upgrades ) - traps.set.length );

// (v2.8.0) Bait's loaded into a trap on her deck, one at a time, as a trapper baits his before he sets them or as he re-baits one
// hauled at the rail (TrapWork, B at her hauler): a trap's set baited only if it was, the baited ones first. How many of those
// aboard are baited (never more than are aboard), and one more of them baited from what's aboard -> whether there was one to bait
export const baitedAboard = ( traps, upgrades ) => Math.max( 0, Math.min( traps.baited | 0, aboardTraps( traps, upgrades ) ) );
export function baitOne( traps, upgrades ) {

	if ( ( traps.bait | 0 ) < 1 || baitedAboard( traps, upgrades ) >= aboardTraps( traps, upgrades ) ) return false;
	traps.bait = ( traps.bait | 0 ) - 1;
	traps.baited = baitedAboard( traps, upgrades ) + 1;
	return true;

}

// (M22) how far the bait you have goes, for whoever's selling it or loading it: 'bait for 12 traps: all 8 once, and 4 over'. A trap's
// worth is one soak's. None: null
export function baitCovers( traps, upgrades ) {

	const n = traps.bait | 0, own = ownedTraps( upgrades );
	if ( n < 1 || own < 1 ) return null;
	const times = Math.floor( n / own ), over = n % own, all = own === 2 ? 'both' : `all ${ own }`;
	return `bait for ${ n } trap${ n === 1 ? '' : 's' }${ times ? `: ${ all } ${ times === 1 ? 'once' : times === 2 ? 'twice' : `${ times } times` }${ over ? `, and ${ over } over` : '' }` : ` of your ${ own }` }`;

}

// ---- the buoys everyone sees: portal.save.shared 'buoys', { [ owner's id ]: { v: 1, n: their name, b: [ [ x, z ] ], at:
// ms } }. Only written by their owner. As in Florida, each owner's buoys are their own colours; no one else's to haul.
// (v2.8.0) Each a big round float now, bright orange or yellow to be seen far off and among whitecaps (TrapModel.buoyGeometry), and
// the owner's own colour a band round it: [ the float, its band ]. Not the Keys' painted bullets: chosen to be seen, not as they are
export const BUOYS_KEPT_MS = 60 * 24 * 3600e3;
export const FLOAT = { orange: 0xff5f0a, yellow: 0xffcc12 };
const COLOURS = [ [ FLOAT.orange, 0x1d4f9c ], [ FLOAT.yellow, 0x1a1b1d ], [ FLOAT.orange, 0xf4f1ea ], [ FLOAT.yellow, 0xd6303a ], [ FLOAT.orange, 0x2f7a3c ], [ FLOAT.yellow, 0x1d4f9c ], [ FLOAT.orange, 0x1a1b1d ], [ FLOAT.yellow, 0x7a4fc3 ] ];
export const buoyColours = ( id ) => COLOURS[ id ? ( stringHash( String( id ) ) >>> 0 ) % COLOURS.length : 0 ];

// ((M22) c: their crab strings' buoys (CrabWork.buoysOut), which a game from before them doesn't look for)
export const buoyRecord = ( { name, traps, at, crab = [] } ) => ( { v: 1, n: String( name || '' ).slice( 0, 40 ), b: traps.set.filter( ( t ) => t.buoy ).map( ( t ) => [ round( t.x ), round( t.z ) ] ), ...( crab.length ? { c: crab } : {} ), at } );

export function cleanBuoys( raw, now = Date.now() ) {

	const out = {};
	if ( ! raw || typeof raw !== 'object' ) return out;
	for ( const [ id, r ] of Object.entries( raw ) ) {

		if ( ! r || r.v !== 1 || ! Number.isFinite( r.at ) || now - r.at > BUOYS_KEPT_MS || ! Array.isArray( r.b ) ) continue;
		const good = ( list ) => ( Array.isArray( list ) ? list : [] ).filter( ( p ) => Array.isArray( p ) && p.length === 2 && p.every( Number.isFinite ) ).slice( 0, 8 ), b = good( r.b ), c = good( r.c );
		if ( b.length || c.length ) out[ id ] = { v: 1, n: typeof r.n === 'string' ? r.n : '', b, ...( c.length ? { c } : {} ), at: r.at };

	}

	return out;

}

// (M22) How much bigger than it is a buoy's drawn, `d` m off, so it's still made out: a real 43 cm float's 5 minutes of arc across at
// 300 m, five times what an eye needs, but on a screen it's under a pixel (at 1280 x 720 one was lost by 150 m: docs/m22/traps.md). So
// it's never drawn smaller than `least` CSS pixels across (yours, and someone else's a little less), as the flares are (DaysOut), and never
// over `most` times its size. k: CSS px a radian in the middle of the view (half its height over the tangent of half its angle, so a
// phone's grow from nearer and a glass's zoom less). True to a few percent inside 30 m at 720 px, and it comes on smoothly
export const SEEN = { across: 0.43, least: { mine: 5, theirs: 4 }, most: 7 };
export function buoyGrown( d, k, mine = true ) {

	const px = SEEN.across / Math.max( 0.1, d ) * k, want = ( mine ? SEEN.least.mine : SEEN.least.theirs ) / Math.max( 1e-6, px );
	return Math.min( SEEN.most, Math.pow( 1 + Math.pow( want, 4 ), 0.25 ) );

}

// where a trap's buoy lies off it (m): the warp's scope, the same on every device. depth: m
export function buoyOffset( x, z, depth ) {

	const r = randoms( stringHash( `${ Math.round( x * 10 ) },${ Math.round( z * 10 ) }` ) ), a = r() * Math.PI * 2, m = Math.min( 6, Math.max( 0.5, depth * 0.25 ) ) * ( 0.5 + 0.5 * r() );
	return { x: Math.cos( a ) * m, z: Math.sin( a ) * m };

}
