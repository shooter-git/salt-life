import { FISH, FISH_IDS } from './FishTable.js';
import { BAITS, baitWeight, onHand } from './Bait.js';
import { biteWeights, lampsLit, weatherMood } from './Bites.js';
import { hookOf, atHook, baitFits, rigWeight, waitOnRig } from './rigs/Presentation.js';
import { moonAt } from './IslandClock.js';
import { stageOf, tideBites, tidePlace } from '../world/shore/Tide.js';
import { seasonWeight, yearDay } from './Season.js';
import { hash } from './Weather.js';

// (M22) What a villager tells you of the fishing (docs/m22/seasons.md): what's biting, when to go and what to bring, worked out from the
// rules that decide the bites and nothing else: the kinds' own weights at the real place (Bites.biteWeights, what pickSpecies draws
// from), the rig's say on them and the wait for a bite (rigs/Presentation.js), for now and through the day ahead, with that hour's
// weather, tide, moon and season, over the baits you've got or can get and the ways you can fish. So it's true, and it's yours: nobody in
// a kayak is sent to the drop-off. Pure (no three.js): test/villagers.mjs holds what's advised against a random hour, place and bait.
//   PLACES_TOLD            the spots they know, each where it really is, the least boat that gets you there, and how it's fished
//   tipsFor( who, env ) -> { tips: [ { species, spot, T, from, to (T: as good as its best), why, how, bait, got, rate } ], none, far }
//   rateOf( env, tip or like ) -> bites of that kind a second, at a spot, an hour and with a bait
//   env: { T (now), weather( T ), habitat( spot ) (Game.habitatAtPoint's, with side, big and far), boats: [ ids ], state (GameState:
//          the baits and lures on hand), drop (an electric reel), leader (the leader track's level) }

const REACH = { foot: 0, kayak: 1, console: 2, lobster: 3, sportfisher: 4, crabber: 4 };

// where they'd send you: (x, z) in the world, what you need to get there, the ways to fish it (hookOf's: the depth down, 'floor' on
// the bottom), and how it's said. `find`: something afloat to look for there, as near as you'd fish it (Game.findsNear's, 0..1)
export const PLACES_TOLD = {
	pier: { x: 57.4, z: 24, reach: 'foot', say: 'off the pier', rigs: [ [ 'float', 2 ] ] },
	shore: { x: 20, z: - 27, reach: 'foot', say: 'in the shallows by the village beach', rigs: [ [ 'float', 0.6 ] ] },
	surf: { x: 40, z: - 868, reach: 'foot', say: 'in the surf on the north beach', rigs: [ [ 'float', 0.8 ] ] },
	flats: { x: - 520, z: - 4, reach: 'kayak', say: 'out on the west flats', rigs: [ [ 'float', 0.4 ] ] },
	creek: { x: - 478, z: - 158, reach: 'kayak', say: 'up the mangrove creek', rigs: [ [ 'float', 0.6 ] ] },
	bay: { x: 10, z: 95, reach: 'kayak', say: 'out in the bay', rigs: [ [ 'float', 4 ], [ 'troll', 1, 4 ] ] },
	reef: { x: - 78, z: 105, reach: 'kayak', say: 'over the reef', rigs: [ [ 'float', 4 ], [ 'bottom', 'floor' ] ] },
	windReef: { x: - 452, z: - 830, reach: 'console', say: 'on the windward reef', rigs: [ [ 'float', 4 ], [ 'bottom', 'floor' ] ] },
	shelf: { x: 0, z: 1000, reach: 'console', say: 'on the shelf, past the bay', rigs: [ [ 'bottom', 'floor' ] ] },
	dropoff: { x: 0, z: - 2200, reach: 'console', say: 'along the drop-off, north of the island', rigs: [ [ 'troll', 0.3, 7 ], [ 'troll', 0.3, 13 ] ] },
	weed: { x: 0, z: - 4500, reach: 'lobster', say: 'out in the blue, under a weedline', find: { weed: 0.9 }, rigs: [ [ 'troll', 0.3, 7 ], [ 'float', 4 ] ] },
	ledge: { x: 0, z: - 2500, reach: 'lobster', say: 'down on the north ledge', rigs: [ [ 'drop', 'floor' ] ] },
};

// who knows what: their places and the kinds they'd talk about. No two have a place in common
export const KNOWS = {
	toby: { places: [ 'pier' ], kinds: [ 'graySnapper', 'grunt', 'sergeant', 'jack', 'tarpon', 'needlefish', 'yellowtail', 'goliathGrouper', 'barracuda' ] },
	inez: { places: [ 'shore', 'surf', 'flats', 'creek' ], kinds: [ 'bonefish', 'permit', 'pompano', 'snook', 'redfish', 'trout', 'tarpon', 'graySnapper' ] },
	ezra: { places: [ 'reef', 'windReef' ], kinds: [ 'yellowtail', 'muttonSnapper', 'graySnapper', 'blackGrouper', 'barracuda', 'grunt' ] },
	cleve: { places: [ 'bay', 'shelf', 'dropoff', 'weed', 'ledge' ], kinds: [ 'wahoo', 'mahi', 'tuna', 'yellowfin', 'sailfish', 'whiteMarlin', 'blueMarlin', 'bluefin', 'redSnapper', 'blackGrouper', 'silkSnapper', 'cuberaSnapper', 'barracuda', 'jack' ] },
};

export const AHEAD = 20; // island hours they look ahead
const STEP = 1; // hours between those looked at
const ROUGH = [ 'gale', 'storm', 'hurricane' ]; // nobody's sent out in these (Orders.SHUT_FOR)
const SMALL_WIND = 11; // m/s: nor anyone in a kayak in more than this (about 21 knots: Seaworthy's kayak)

export const reaches = ( spot, boats ) => Math.max( 0, ...boats.map( ( b ) => REACH[ b ] || 0 ) ) >= REACH[ PLACES_TOLD[ spot ].reach ];
const wrap = ( T ) => ( ( T % 24 ) + 24 ) % 24;

// how long there is to wait, taken at the middle of its spread
const HALF = () => 0.5;

// the water at a spot at island time T, as Game.habitatOf has it for a line put down there (base: habitat( spot ))
const _stage = {};
export function waterAt( env, spot, T, rig ) {

	const P = PLACES_TOLD[ spot ], base = env.habitat( spot );
	const h = { ...base, weather: env.weather( T ), moon: moonAt( T ).lit, season: yearDay( T ) };
	for ( const k in P.find ) h[ k ] = Math.max( h[ k ] || 0, P.find[ k ] );
	h.tide = tideBites( tidePlace( P.x, P.z ), stageOf( T, _stage ), h.pier );
	const [ kind, depth, knots = 0 ] = rig.how, floor = base.depth, lure = BAITS[ rig.bait ]?.lure ? rig.bait : null;
	return atHook( h, hookOf( kind, depth === 'floor' ? floor : Math.min( depth, floor ), floor, { knots, lure, leader: rig.leader || 'mono' } ) );

}

// every kind's bites a second there and then, with that bait on that rig: into `out`, by FISH_IDS
export function rates( env, spot, T, rig, out = [] ) {

	const h = waterAt( env, spot, T, rig ), hour = wrap( T ), w = biteWeights( h, hour, rig.bait, out );
	if ( ! w ) return null;
	let sum = 0;
	for ( let i = 0; i < w.length; i ++ ) sum += ( w[ i ] *= rigWeight( h.hook, FISH_IDS[ i ] ) );
	const wait = waitOnRig( h, hour, HALF, rig.bait );
	if ( ! ( sum > 0 ) || ! Number.isFinite( wait ) ) return null;
	for ( let i = 0; i < w.length; i ++ ) w[ i ] /= sum * wait;
	return w;

}

export function rateOf( env, { species, spot, T, bait, how, leader } ) {

	const r = rates( env, spot, T, { bait, how, leader } );
	return r ? r[ FISH_IDS.indexOf( species ) ] : 0;

}

// the baits there are to be had for a rig: the frozen shrimp, what's on hand, what's sold, and what a cast net brings up (everyone has
// one). `got`: 'hand' | 'sold' | 'net'
export function baitsFor( kind, state ) {

	const out = [];
	if ( baitFits( kind, null ) ) out.push( { bait: null, got: 'hand' } );
	for ( const k in BAITS ) {

		const B = BAITS[ k ];
		if ( B.fly || ! baitFits( kind, B ) ) continue;
		if ( onHand( k, state ) ) out.push( { bait: k, got: 'hand' } );
		else if ( B.lure ) continue;
		else if ( B.price ) out.push( { bait: k, got: 'sold' } );
		else if ( B.live ) out.push( { bait: k, got: 'net' } );

	}

	return out;

}

// what's on their mind that day: which of what's biting they come out with first, by up to a third either way (all of it's as true)
const fancy = ( who, species, T ) => 0.7 + 0.6 * hash( Math.floor( T / 24 ), 0xfa9c7 + FISH_IDS.indexOf( species ) * 131 + who.charCodeAt( 0 ) );

// would you tell someone to put that on for that fish? What it's known to like, or what anything will take if it's no likes of its own
// (a shrimp, squid, a sardine, a bit of conch or mullet): a pompano's bites do come sooner on a live grunt, as everything's do, but
// nobody'd say it
const EATS = 1.2, ANY = [ null, 'liveShrimp', 'squid', 'sardine', 'conch', 'cutMullet' ];
const suits = ( bait, species ) => ( ANY.includes( bait ) && baitWeight( bait, species ) >= 1 ) || baitWeight( bait, species ) >= EATS;

// how much a kind's worth telling of, beside another: its price or what letting it go pays, by a typical one's weight, eased well down
const worth = ( id ) => {

	const f = FISH[ id ], kg = f.kg[ 0 ] + ( f.kg[ 1 ] - f.kg[ 0 ] ) / 3.2;
	return Math.pow( Math.max( 8, f.release || ( f.protected ? 40 : f.price * kg ) ), 0.35 );

};

// The best few of the kinds they know, for you, over the hours ahead: each at its best place, hour, bait and way. Ranked by how often
// they'd bite, what they're worth and whether they're in their run. None: `none` says why ('rough': there's weather coming that keeps
// everyone in; 'windy': too much for a small boat; 'far': their waters want a bigger boat than you've got). far: some of them do.
// tipsWork does it a bit at a time (Folk.js, as you walk up), tipsFor all at once
export function tipsFor( who, env, opts ) {

	const work = tipsWork( who, env, opts );
	for ( ;; ) {

		const { value, done } = work.next();
		if ( done ) return value;

	}

}

const WORTH_IT = 0.6;
export function* tipsWork( who, env, { n = 3 } = {} ) {

	const K = KNOWS[ who ], places = K.places.filter( ( s ) => reaches( s, env.boats ) ), small = ! env.boats.some( ( b ) => REACH[ b ] > 1 );
	const best = {}, top = {}, r = [], hours = [], yd = yearDay( env.T );
	let rough = 0, windy = 0, going = 0;
	for ( let i = 0; i <= AHEAD; i += STEP ) {

		const T = env.T + i, hour = wrap( T ), w = env.weather( T );
		if ( hour < 4.5 || hour > 22.5 ) continue;
		const bad = !! w && ( ROUGH.includes( w.id ) || !! w.boarded );
		if ( bad ) rough ++;
		else going ++;
		hours.push( { T, bad, windy: !! w && w.wind > SMALL_WIND } );

	}

	for ( const spot of places ) {

		const P = PLACES_TOLD[ spot ], afloat = P.reach !== 'foot';
		for ( const how of P.rigs ) {

			if ( how[ 0 ] === 'drop' && ! env.drop ) continue;
			if ( how[ 0 ] === 'troll' && ! env.boats.length ) continue;
			for ( const b of baitsFor( how[ 0 ], env.state ) ) {

				const kinds = K.kinds.filter( ( species ) => suits( b.bait, species ) );
				if ( ! kinds.length ) continue;
				for ( const h of hours ) {

					if ( ! going ) continue;
					const no = h.bad || ( h.windy && small && afloat );
					if ( no && ! h.bad ) windy ++;
					const { T } = h, got = rates( env, spot, T, { bait: b.bait, how, leader: env.leader }, r );
					if ( ! got ) continue;
					for ( const species of kinds ) {

						// (a touch sooner for what you've got on you, and for sooner: nobody's sent to the shop, or told tomorrow, for nothing)
						const rate = got[ FISH_IDS.indexOf( species ) ], keen = rate * ( b.got === 'hand' ? 1.1 : 1 ) * ( 1 - 0.006 * ( T - env.T ) );
						top[ species ] = Math.max( top[ species ] || 0, rate );
						if ( ! no && rate > 0 && ( ! best[ species ] || keen > best[ species ].keen ) ) best[ species ] = { species, spot, T, how, leader: env.leader, ...b, rate, keen };

					}

				}

				yield;

			}

		}

	}

	// (one whose good hours are all in weather that'd keep you in isn't worth telling of today)
	const tips = Object.values( best ).filter( ( t ) => t.rate >= WORTH_IT * top[ t.species ] ).map( ( t ) => ( { ...t, score: Math.sqrt( t.rate ) * worth( t.species ) * Math.pow( seasonWeight( t.species, yd ), 1.5 ) * fancy( who, t.species, env.T ) } ) ).sort( ( a, b ) => b.score - a.score ).slice( 0, n );
	for ( const t of tips ) {

		windowOf( env, t );
		yield;

	}

	return { tips, far: K.places.length > places.length, none: tips.length ? null : ! places.length ? 'far' : windy ? 'windy' : 'rough' };

}

// how long it's as good, near enough, either side of its best hour: { from, to } (T)
const NEAR = 0.7;
function windowOf( env, t ) {

	const good = ( T ) => T >= env.T - 0.01 && rateOf( env, { ...t, T } ) >= NEAR * t.rate;
	t.from = t.to = t.T;
	for ( let i = 1; i <= 8 && good( t.T - i * 0.5 ); i ++ ) t.from = t.T - i * 0.5;
	for ( let i = 1; i <= 8 && good( t.T + i * 0.5 ); i ++ ) t.to = t.T + i * 0.5;
	t.why = whyThen( env, t );

}

// what makes that hour the one: the greatest of the things that really raise it there. 'front' | 'lamps' | 'tide' | 'dusk' | 'dawn' |
// 'dark' | 'day' | ''
function whyThen( env, t ) {

	const hour = wrap( t.T ), f = FISH[ t.species ], m = weatherMood( env.weather( t.T ) );
	if ( m && m.front > 0.4 ) return 'front';
	if ( t.spot === 'pier' && f.lights && lampsLit( hour ) > 0.5 ) return 'lamps';
	const P = PLACES_TOLD[ t.spot ], tide = tideBites( tidePlace( P.x, P.z ), stageOf( t.T, _stage ), 0 );
	if ( tide > 1.25 ) return 'tide';
	if ( f.time === 'any' ) return '';
	return hour < 5.5 || hour > 19.5 ? 'dark' : hour < 8.5 ? 'dawn' : hour > 16.5 ? 'dusk' : 'day';

}

// the places' own water, for the game: habitatAtPoint and what goes with a place whatever the hour, once each. at( x, z, depth ): Game's
export function waters( { depthAt, habitatAtPoint, sideAt, bigAt, farAt } ) {

	const known = new Map();
	return ( spot ) => {

		let h = known.get( spot );
		if ( h ) return h;
		const { x, z } = PLACES_TOLD[ spot ], depth = depthAt( x, z );
		h = { ...habitatAtPoint( x, z, depth ), side: sideAt( x, z ), big: bigAt( x, z ), far: farAt( x, z ) };
		Object.defineProperty( h, 'depth', { value: depth } ); // (not a water type: out of the bites' sums)
		// (what's afloat there now isn't there for the day: PLACES_TOLD's find has what to look for)
		h.weed = h.debris = h.birds = 0;
		known.set( spot, h );
		return h;

	};

}

