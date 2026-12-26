import { fishWeightKg } from './FishTable.js';
import { UPGRADES } from './Gear.js';
import { poisson, randoms, soakOf, stormsSince, stringHash } from './Traps.js';

// (M22) Golden crab, as the rules have it (Chaceon fenneri): where a pot may be set and how the ground suits it, what's in one after its
// soak, its bait, its string, and what the save keeps. Pure (no three.js), for the tests under Node, as Traps.js is for the lobster:
// CrabWork.js does it at the crab boat's rail, world/boat/crabber/ is the boat. Sources and what's judgement: docs/m22/crab.md. Most of
// it's the SAFMC's own account of the fishery, from a day aboard the Nielsens' Lady Mary out of Fort Lauderdale (its plan, 1995, and
// Amendment 6, 2012), and Wenner et al. 1987's trapping off South Carolina and Georgia.
//   A STRING: pots tied along one line on the bottom, a buoy on a long warp at its end. One long haul for the first, and the rest come
//   over the rail behind it.
//   groundAt( depthAt, x, z ) -> { id, q, depth, slope, hollow, far, ... }, the ground under a place    qAt( ground ) -> how good
//   whyNot( { depth, id, speed } ) -> null, or why none can be set
//   soakOf( string, T, now ) (Traps')   grown( days )   meanCatch( q, days, baited )   potOf( string, i, T, now ) -> what's in one of them
//   haulS( m, ms )  nextS( ms ) -> s for the first pot of a string to come up, and for each behind it
//   newCrab()  cleanCrab( raw )  ownedPots( upgrades )  aboardPots( crab, upgrades )  baitPots / buyBait / baitCovers
//   settleStrings( strings, T, env ) -> the buoys a hurricane took    grappleS( string, off )    stringSaid( string, soak )

// ---- the ground. The crab's from 200 to about 900 m down (SAFMC); the most in Wenner's traps came from 458 to 549 m, 22 crabs and 18 kg
// a trap, fewer above and below. It lives on soft mud, and the traps are set on that, beside the hard bottom and the coral (SAFMC;
// Reed et al. 2020 counted 1.8 as many on the soft as on the hard). The island's drop-off is a volcano's, steeper than the Straits of
// Florida's slope: 22 to 31 degrees where the crab is. On one like it the mud slides off the spurs and gathers down the gullies, the
// canyon and the slope's foot, so what a place is made of goes by how steep it is and whether it lies in a hollow (judgement)
export const DEPTH = { top: 200, from: 230, best: [ 440, 570 ], to: 860, bottom: 900 };
// how well each fishes (q), and as the prompt and the sounder have it
export const GROUNDS = {
	mud: { name: 'soft mud', say: 'crab ground', q: 1 },
	broken: { name: 'mud and rubble', say: 'fair crab ground', q: 0.55 },
	rock: { name: 'bare rock', say: 'few crabs on it', q: 0.18 },
	steep: { name: 'a rock wall', say: 'a pot would roll down it', q: 0 },
	shallow: { name: 'the top of the drop-off', say: 'too shallow for crab', q: 0 },
	deep: { name: 'the deep', say: 'past the warp', q: 0 },
};
// (slope: m/m over the seabed map's 32 m texels, as Game.habitatAtPoint has it; hollow: m a place lies under what's round it, 160 m off)
export const STEEP = 0.8;
export const HOLLOW_M = 160;
const smooth = ( a, b, v ) => {

	const t = Math.min( 1, Math.max( 0, ( v - a ) / ( b - a ) ) );
	return t * t * ( 3 - 2 * t );

};

export function groundId( { depth, slope, hollow } ) {

	if ( depth < DEPTH.top ) return 'shallow';
	if ( depth > DEPTH.bottom ) return 'deep';
	if ( slope > STEEP ) return 'steep';
	// (the hollower it is, the steeper it can be and still hold its mud)
	const lie = hollow - ( slope - 0.45 ) * 22;
	return lie > 2.5 ? 'mud' : lie > - 3 ? 'broken' : 'rock';

}

// how the crab are by depth, 0..1 (Wenner's strata: most about 500 m, a third of that at 274 to 366, and thinning again past 730)
export const byDepth = ( depth ) => depth < DEPTH.top || depth > DEPTH.bottom ? 0 : ( 0.12 + 0.88 * smooth( DEPTH.from, DEPTH.best[ 0 ], depth ) ) * ( 1 - 0.75 * smooth( DEPTH.best[ 1 ], DEPTH.to, depth ) );

// Ground that's fished is fished down: a boat that had 100 lb a trap a week had 50 to 60 once another set near it (Lindberg and Wenner
// 1990, in SAFMC's plan). The island's others work what's close to the harbour, so it's `near` of what the far ground is, evening out by
// `far` m off (their distances and its size, judgement)
export const FISHED = { near: 0.62, from: 3000, far: 6500 };
export const byDistance = ( m ) => FISHED.near + ( 1 - FISHED.near ) * smooth( FISHED.from, FISHED.far, m );

// (the harbour's mouth, what the distances are from)
export const HARBOUR = { x: 44, z: 110 };

export const qAt = ( { id, depth, far } ) => ( GROUNDS[ id ] ? GROUNDS[ id ].q : 0 ) * byDepth( depth ) * byDistance( far );

// the ground at ( x, z ), from the seabed's own depths. depthAt( x, z ): m
export function groundAt( depthAt, x, z ) {

	const e = 32, depth = depthAt( x, z ), far = Math.hypot( x - HARBOUR.x, z - HARBOUR.z );
	if ( depth < DEPTH.top * 0.7 ) return { id: 'shallow', q: 0, depth, slope: 0, hollow: 0, far };
	const slope = Math.hypot( depthAt( x + e, z ) - depthAt( x - e, z ), depthAt( x, z + e ) - depthAt( x, z - e ) ) / ( 2 * e );
	let round = 0;
	for ( let i = 0; i < 8; i ++ ) round += depthAt( x + Math.cos( i * Math.PI / 4 ) * HOLLOW_M, z + Math.sin( i * Math.PI / 4 ) * HOLLOW_M ) / 8;
	const at = { depth, slope, hollow: depth - round, far };
	at.id = groundId( at );
	at.q = qAt( at );
	return at;

}
export const goodness = ( q ) => q > 0.8 ? 'the best of it' : q > 0.5 ? 'good crab ground' : q > 0.28 ? 'fair crab ground' : 'poor crab ground';

// ---- the string. A real one's 20 to 50 pots, 150 m apart, along up to 5 miles of line, and two hours to work (SAFMC). Hers is `most`
// pots about `gap` m apart, for ground that's patches of it on a slope: about 100 m, along the drop-off at one depth. The warp's a third
// longer than the water's deep, on a float that a current in the Straits would pull under (they fish without one there and grapple for
// the line); about the island there's none that strong
export const STRING = { most: 5, gap: 24 };
// how fast she can go to run one out (m/s: 4.5 knots; and she has to be going, or the next pot lands on the last), and to stay on the hauler
export const SET_SPEED = 2.4;
export const HAUL_SPEED = 2.6;
// The hauler. A crab boat's brings warp in at about 3 m/s (Marco's, 600 ft a minute: docs/m17/figures.md), so a pot's nearly three
// minutes up from 500 m; but the island's day goes by in half an hour, 48 times the world's pace, so hers is `ms`: a bit over a minute from
// there, and each pot behind it a few seconds. The first is the wait, for her hands to bait in and for you to hold her over the line
export const HAULER_MS = 7.5;
export const haulS = ( m, ms = HAULER_MS ) => Math.max( 4, m / ( ms > 0 ? ms : HAULER_MS ) );
export const SORT_S = [ 1.6, 2.4, 1.5 ]; // s to sort one at the table, by how many paid hands she has: you, one, two
export const nextS = ( ms = HAULER_MS ) => Math.max( 2.2, STRING.gap / ( ms > 0 ? ms : HAULER_MS ) );

// why a pot can't go over here (the prompt's words), or null
export function whyNot( { depth, id, speed = 0 } ) {

	if ( speed > SET_SPEED ) return 'Slow her down to set a pot';
	if ( id === 'shallow' ) return `Too shallow for crab: they're past ${ Math.round( DEPTH.top / 0.3048 / 10 ) * 10 } ft`;
	if ( id === 'deep' ) return `Too deep: the warp's good for ${ Math.round( DEPTH.bottom / 0.3048 / 10 ) * 10 } ft`;
	if ( id === 'steep' ) return 'A rock wall under you: a pot would roll down it';
	return null;

}

// ---- the soak. Nothing's down there to see day from night, so it's days. A pot fishes till its bait's gone, about a week (the Nielsens:
// fish heads and frames packed in a bait well, "7 days before they wear it down"), and after that the crabs find the way out: a string
// down ten days had fewer in it, and bigger. most: crabs come into a pot on the best ground in a full soak, before the escape gaps let
// the small ones go. A boat with a patch to itself had 100 lb a trap a week, and 50 to 60 once another came (Lindberg and Wenner 1990); 70 to
// 100 lb is a good season's, 20 to 30 what's hoped for now (SAFMC): so about 65 lb on the far ground, that nobody's on, and 25 to 35 by the
// harbour. tau: how fast they come (judgement: about half of them the first day)
export const SOAK = { most: 36, full: 7, tau: 1.7, fade: 8, fadeTau: 4, floor: 0.3 };
export const grown = ( days ) => days <= 0 ? 0 : Math.min( 1, ( 1 - Math.exp( - days / SOAK.tau ) ) / ( 1 - Math.exp( - SOAK.full / SOAK.tau ) ) );

// Bait, a pot's worth each: 1.2 to 1.6 kg of herring in Wenner's, fish heads and frames here, Joe's. Unbaited, next to nothing comes
// ("he doesn't believe you would catch a crab if you didn't put any bait in it")
export const BAIT = { bare: 0.05, days: 7, per: 5, price: 20 };

export function meanCatch( q, days, baited = true ) {

	const fade = days <= SOAK.fade ? 1 : SOAK.floor + ( 1 - SOAK.floor ) * Math.exp( - ( days - SOAK.fade ) / SOAK.fadeTau );
	return SOAK.most * q * grown( days ) * fade * ( baited ? 1 : BAIT.bare );

}

export const daysSaid = ( d ) => d < 0.25 ? 'just down' : d < 0.75 ? 'half a day down' : d < 1.5 ? 'a day down' : `${ Math.round( d ) } days down`;
// a string's pots without bait in them, how many
const bare = ( s ) => s.pots.filter( ( p ) => p.bait === false ).length;
export const baitSaid = ( s, soak ) => bare( s ) === s.pots.length ? 'no bait in them' : soak.days >= BAIT.days ? 'the bait\'s gone' : bare( s ) ? `${ bare( s ) } with no bait` : 'baited';
export const stringSaid = ( s, soak ) => `${ s.pots.length } pot${ s.pots.length === 1 ? '' : 's' } · ${ daysSaid( soak.days ) } · ${ baitSaid( s, soak ) }`;

// ---- the catch. Widths across the shell, cm: males 14.8 on average with a spread of 1.9 (Wenner's 1,640 males: 927 g, its spread 373, by
// the relation in FishTable, from the same paper's biggest), females smaller (86 of them, 443 g). Females are a quarter of what's caught
// high on the slope and one in twenty below (Lindberg and Lockhart 1993; Wenner). Only males may be sold, and the boats put back any under
// a pound and a quarter; a pot's escape gaps have let most of the small ones out before it's up, so few are put back at the rail (20 to 25
// from about 100 pots)
export const KEEP_KG = 0.567;
export const SIZES = { male: [ 14.8, 1.9 ], female: [ 11.6, 1.4 ], min: 8.5, max: 19.3, gap: 12.4, stays: 0.25, berried: 0.1 };
export const females = ( depth ) => 0.26 - 0.21 * smooth( 320, 450, depth );
// what else comes up: little (the giant isopods the most of it: two of them in 100 pots aboard the Lady Mary, more in the Gulf)
export const BYCATCH = { share: 0.12, kinds: [ [ 'Giant isopod', 0.5 ], [ 'Hagfish', 0.2 ], [ 'Deep-sea spider crab', 0.18 ], [ 'Conger eel', 0.12 ] ] };

// One pot of a string, the same however often it's asked: { crabs: [ { cm, kg, female, berried, keep } ], keep: how many, kg: of those,
// back: put back, females: of those, others: [ label ], soak }. The one place a haul's catch is made: what else might be in a pot is added here
export function potOf( string, i, T, now = Date.now() ) {

	const p = string.pots[ i ], soak = soakOf( string, T, now ), r = randoms( string.seed ^ Math.imul( i + 1, 0x9E3779B1 ) );
	const others = [], crabs = [];
	if ( r() < BYCATCH.share * Math.min( 1, soak.days ) ) {

		let w = r(), kind = BYCATCH.kinds[ 0 ][ 0 ];
		for ( const [ k, share ] of BYCATCH.kinds ) {

			kind = k;
			if ( ( w -= share ) <= 0 ) break;

		}

		others.push( kind );

	}

	const n = poisson( meanCatch( p.q, soak.days, p.bait !== false ), r, 80 ), share = females( p.depth );
	for ( let k = 0; k < n; k ++ ) {

		const female = r() < share, [ mean, sd ] = female ? SIZES.female : SIZES.male;
		const z = Math.sqrt( - 2 * Math.log( Math.max( 1e-6, r() ) ) ) * Math.cos( 2 * Math.PI * r() ), stays = r(), eggs = r();
		const cm = Math.round( Math.min( SIZES.max, Math.max( SIZES.min, mean + z * sd ) ) * 10 ) / 10;
		if ( cm < SIZES.gap && stays > SIZES.stays ) continue; // (out by the escape gap)
		const kg = fishWeightKg( 'goldenCrab', cm );
		crabs.push( { cm, kg, female, berried: female && eggs < SIZES.berried, keep: ! female && kg >= KEEP_KG } );

	}

	const kept = crabs.filter( ( c ) => c.keep );
	return { crabs, others, soak, keep: kept.length, kg: kept.reduce( ( s, c ) => s + c.kg, 0 ), back: crabs.length - kept.length, females: crabs.filter( ( c ) => c.female ).length };

}

// ---- a hurricane. Its waves don't reach a pot 200 m down, so nothing's lost, moved or opened (request 5's rule, docs/M22.md: what's been
// paid for is kept); all it can do is take the float, and nobody dives for a line down there. It's got up as the real boats, with no
// buoys at all, get theirs: a grapnel dragged across the line at its mark. (the share taken: as the lobster traps' in deep water)
export const STORM = { buoy: [ 0.06, 0.05 ] };
export const GRAPPLE = { m: 60, s: 25 }; // how near its line she has to be to drag for it, and how long it takes
export function settleStrings( strings, T, env ) {

	const gone = [];
	for ( const s of strings ) {

		for ( const h of stormsSince( s, T, env ) ) if ( s.buoy && randoms( s.seed ^ stringHash( String( h.key ) ) )() < STORM.buoy[ 0 ] + STORM.buoy[ 1 ] * Math.max( 1, h.cat || 1 ) ) {

			s.buoy = false;
			gone.push( s );

		}

	}

	return gone;

}
export const stormTold = ( n ) => n < 1 ? null : [ `${ n === 1 ? 'One of your crab strings has' : `${ n } of your crab strings have` } lost ${ n === 1 ? 'its' : 'their' } buoy in the hurricane. The pots are still fishing where you set them: the sea doesn't get down that far.`, `Take the crab boat to ${ n === 1 ? 'its mark' : 'their marks' } on your chart and drag the grapnel for the line.` ];

// ---- the save, per player: { strings: [ { pots: [ { x, z, q, depth, bait: false if it had none } ], T: the island's time set, at: ms set, seed,
// buoy, mark: chart mark's id, seen: reckoned to } ], bait: pots' worth of it, baited: how many of those on her deck have theirs in }. The
// buoy's at the last one set, and that's the first up: what's left of a string half hauled is what was set first
export const newCrab = () => ( { strings: [], bait: 0, baited: 0 } );
const most = () => UPGRADES.crabPots.levels.at( - 1 ).crabPots;

export function cleanCrab( raw ) {

	const out = newCrab();
	if ( ! raw || typeof raw !== 'object' ) return out;
	const count = ( n, max ) => Number.isInteger( n ) && n > 0 ? Math.min( n, max ) : 0;
	out.bait = count( raw.bait, 999 );
	out.baited = count( raw.baited, most() );
	let left = most();
	for ( const s of Array.isArray( raw.strings ) ? raw.strings : [] ) {

		if ( ! s || ! Number.isFinite( s.T ) || ! Array.isArray( s.pots ) ) continue;
		const pots = s.pots.filter( ( p ) => p && Number.isFinite( p.x ) && Number.isFinite( p.z ) ).slice( 0, Math.min( STRING.most, left ) )
			.map( ( p ) => ( { x: p.x, z: p.z, q: Number.isFinite( p.q ) ? Math.min( 1, Math.max( 0, p.q ) ) : 0, depth: Number.isFinite( p.depth ) ? p.depth : 400, ...( p.bait === false ? { bait: false } : {} ) } ) );
		if ( ! pots.length ) continue;
		left -= pots.length;
		out.strings.push( { pots, T: s.T, at: Number.isFinite( s.at ) ? s.at : null, seed: Number.isInteger( s.seed ) ? s.seed : 1, buoy: s.buoy !== false, mark: Number.isInteger( s.mark ) ? s.mark : null, seen: Number.isFinite( s.seen ) ? s.seen : s.T } );

	}

	return out;

}

export const ownedPots = ( upgrades ) => UPGRADES.crabPots.levels[ Math.max( 0, Math.min( UPGRADES.crabPots.levels.length - 1, upgrades.crabPots | 0 ) ) ].crabPots;
export const downPots = ( crab ) => crab.strings.reduce( ( n, s ) => n + s.pots.length, 0 );
export const aboardPots = ( crab, upgrades ) => Math.max( 0, ownedPots( upgrades ) - downPots( crab ) );
export const baitedPots = ( crab, upgrades ) => Math.max( 0, Math.min( crab.baited | 0, aboardPots( crab, upgrades ) ) );
// one more of those aboard baited from what's aboard -> whether there was one to
export function baitPot( crab, upgrades ) {

	if ( ( crab.bait | 0 ) < 1 || baitedPots( crab, upgrades ) >= aboardPots( crab, upgrades ) ) return false;
	crab.bait -= 1;
	crab.baited = baitedPots( crab, upgrades ) + 1;
	return true;

}

// a tub of it from Joe, for BAIT.per pots -> what it cost, or 0 if you couldn't
export function buyBait( crab, money ) {

	if ( money < BAIT.price ) return 0;
	crab.bait = ( crab.bait | 0 ) + BAIT.per;
	return BAIT.price;

}

export function baitCovers( crab, upgrades ) {

	const n = crab.bait | 0, own = ownedPots( upgrades );
	if ( n < 1 || own < 1 ) return null;
	const times = Math.floor( n / own ), over = n % own;
	return `bait for ${ n } pot${ n === 1 ? '' : 's' }${ times ? `: all ${ own } ${ times === 1 ? 'once' : times === 2 ? 'twice' : `${ times } times` }${ over ? `, and ${ over } over` : '' }` : ` of your ${ own }` }`;

}
