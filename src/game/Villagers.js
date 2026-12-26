import { hash } from './Weather.js';
import { secondsBetween } from './IslandClock.js';
import { WAYS } from './VillagerWays.js';

// (M22) The people who live on the island beside the traders (docs/m22/seasons.md): who they are, and where each is through the day.
// From the island's clock alone, as Pearl's boat and the turtles are, so everyone sees them in the same place and nothing's sent. Each
// has a few places and what they do there by the hour (DAY), and walks from one to the next by a way worked out beforehand
// (VillagerWays.js, from tools/villagers/ways.mjs: along the boardwalk and the paths, round the props), leaving at the hour and there
// when they've walked it, at their own pace in real seconds (IslandClock.secondsBetween). At night they're in; in a storm too (Folk).
// Pure (no three.js): test/villagers.mjs. Drawn and spoken to: Folk.js. What they know: Advice.js, and how they put it: Talk.js.
//   VILLAGERS                                 who: name, what they are, their look, their pace and their day
//   whereIs( id, hour, day, back ) -> { x, z, yaw, doing, place, walking, left }    back: m behind the clock (you've kept them talking)
//   everyone( hour, day, back, out ) -> the same for all, each stepping to the right of another they meet

// the places: where they stand (world x, z), and which way they face there (rad, as a Vendor's: 0 is south). Their doors are inside
// their own houses' steps (world/Village.js: S3 by the beach, S1 the other side of the pier, B by the plaza)
export const SPOTS = {
	ezraDoor: { x: 37.65, z: - 70.0, yaw: Math.PI, door: true },
	nets: { x: 41.95, z: - 63.5, yaw: - 2.9 }, // (the gill net on its rack, west of the pier foot)
	plazaBench: { x: 36.2, z: - 108.2, yaw: 0.9, seat: [ 36.62, - 107.87 ] },
	boats: { x: 45.4, z: - 63.2, yaw: 0.5 }, // (the rowboats on the sand)
	pierBench: { x: 54.75, z: 39.05, yaw: 0, seat: [ 54.75, 38.45 ] },
	inezDoor: { x: 26.35, z: - 109.3, yaw: Math.PI, door: true },
	stall: { x: 40.4, z: - 114.1, yaw: 0.05 },
	strand: { x: 28, z: - 56.5, yaw: 0.6 }, // (the tide line, for shells)
	cleveDoor: { x: 67.9, z: - 62.0, yaw: Math.PI, door: true },
	berth: { x: 60.7, z: 35.2, yaw: 1.4 }, // (the pier head's boat side)
	yard: { x: 82.6, z: - 57.4, yaw: 1.2 }, // (outside Marta's)
	lunch: { x: 43.6, z: - 110.4, yaw: - 2.6 }, // (in front of the stall)
	west: { x: 49.7, z: 34.9, yaw: - 1.5 },
	lounge: { x: 56.9, z: - 78.6, yaw: - 1.5 }, // (across the boardwalk from Joe)
	tobyDoor: { x: 26.65, z: - 109.25, yaw: Math.PI, door: true },
	line: { x: 56.0, z: 2.4, yaw: Math.PI / 2 }, // (his morning place along the pier)
	nan: { x: 42.7, z: - 112.6, yaw: - 2.1 }, // (by his grandmother's stall)
	sand: { x: 33.5, z: - 58.5, yaw: 0.2 },
	line2: { x: 54.0, z: 22.6, yaw: - Math.PI / 2 },
};

// who they are. day: [ the hour they leave the last place for this one, the place, what they do there ], the last one home to bed.
// doing: 'in' | 'stand' | 'work' | 'sit' | 'fish'. pace: m/s, real seconds. scale: their stride's against a grown-up's. radius: how near
// you talk to them (Inez across her counter)
export const VILLAGERS = {
	ezra: { name: 'Ezra', what: 'Old fisherman', model: 'models/characters/villager-ezra.glb', pace: 0.95, scale: 1, radius: 2.4,
		day: [ [ 5, 'nets', 'work' ], [ 8.6, 'plazaBench', 'sit' ], [ 11, 'ezraDoor', 'in' ], [ 14.2, 'boats', 'stand' ], [ 15.6, 'pierBench', 'sit' ], [ 19.1, 'ezraDoor', 'in' ] ] },
	inez: { name: 'Inez', what: 'Fruit and shells', model: 'models/characters/villager-inez.glb', pace: 1.1, scale: 1, radius: 3.2,
		day: [ [ 6.4, 'stall', 'work' ], [ 12.1, 'strand', 'stand' ], [ 13.6, 'stall', 'work' ], [ 18.2, 'inezDoor', 'in' ] ] },
	cleve: { name: 'Cleve', what: 'Boatman', model: 'models/characters/villager-cleve.glb', pace: 1.2, scale: 1, radius: 2.4,
		day: [ [ 5.4, 'berth', 'work' ], [ 9.6, 'yard', 'stand' ], [ 11.6, 'lunch', 'stand' ], [ 13, 'west', 'work' ], [ 17.2, 'lounge', 'stand' ], [ 19.8, 'cleveDoor', 'in' ] ] },
	toby: { name: 'Toby', what: 'Inez\'s grandson', model: 'models/characters/villager-toby.glb', pace: 1.2, scale: 0.79, radius: 2.4,
		day: [ [ 6.8, 'line', 'fish' ], [ 11.4, 'nan', 'stand' ], [ 13.1, 'sand', 'stand' ], [ 14.6, 'line2', 'fish' ], [ 18.8, 'tobyDoor', 'in' ] ] },
};
export const VILLAGER_IDS = Object.keys( VILLAGERS );

// the ways their days need, one between each two places in turn (what tools/villagers/ways.mjs works out)
export const legs = () => VILLAGER_IDS.flatMap( ( id ) => {

	const day = VILLAGERS[ id ].day;
	return day.map( ( d, i ) => [ day[ ( i + day.length - 1 ) % day.length ][ 1 ], d[ 1 ] ] );

} );

// each way with its length and its legs' starts along it
const _ways = new Map();
export function wayOf( from, to ) {

	const key = `${ from }>${ to }`;
	let w = _ways.get( key );
	if ( w ) return w;
	const a = SPOTS[ from ], b = SPOTS[ to ], p = WAYS[ key ] || [ [ a.x, a.z ], [ b.x, b.z ] ], at = [ 0 ];
	for ( let i = 1; i < p.length; i ++ ) at.push( at[ i - 1 ] + Math.hypot( p[ i ][ 0 ] - p[ i - 1 ][ 0 ], p[ i ][ 1 ] - p[ i - 1 ][ 1 ] ) );
	_ways.set( key, w = { p, at, length: at[ at.length - 1 ] } );
	return w;

}

// the point `s` m along a way
function along( w, s, out ) {

	const { p, at } = w;
	let i = 1;
	while ( i < p.length - 1 && at[ i ] < s ) i ++;
	const t = Math.min( 1, Math.max( 0, ( s - at[ i - 1 ] ) / Math.max( at[ i ] - at[ i - 1 ], 1e-6 ) ) );
	out[ 0 ] = p[ i - 1 ][ 0 ] + ( p[ i ][ 0 ] - p[ i - 1 ][ 0 ] ) * t;
	out[ 1 ] = p[ i - 1 ][ 1 ] + ( p[ i ][ 1 ] - p[ i - 1 ][ 1 ] ) * t;
	return out;

}

// each day a little earlier or later out of the door and off to the next place, by up to this (h): the same for everyone, by the day
const EARLY = 0.15;
const leaves = ( id, i, day ) => VILLAGERS[ id ].day[ i ][ 0 ] + ( hash( Math.imul( day, 31 ) + i, 0x71a6e + id.charCodeAt( 0 ) * 7919 ) - 0.5 ) * 2 * EARLY;

const _a = [ 0, 0 ], _b = [ 0, 0 ];
export function whereIs( id, hour, day, back = 0, out = {} ) {

	const V = VILLAGERS[ id ], plan = V.day;
	// the last place they set off for: today's, or (before the first of the day) last night's
	let i = plan.length - 1, on = day - 1;
	for ( let k = 0; k < plan.length; k ++ ) if ( hour >= leaves( id, k, day ) ) {

		i = k;
		on = day;

	}

	const [ , to, doing ] = plan[ i ], from = plan[ ( i + plan.length - 1 ) % plan.length ][ 1 ], S = SPOTS[ to ];
	const w = wayOf( from, to ), gone = secondsBetween( leaves( id, i, on ), on, hour, day ) * V.pace - back;
	out.place = to;
	out.left = Math.max( 0, w.length - gone );
	out.walking = gone < w.length;
	if ( ! out.walking ) {

		const at = S.seat && doing === 'sit' ? S.seat : null;
		out.x = at ? at[ 0 ] : S.x;
		out.z = at ? at[ 1 ] : S.z;
		out.yaw = S.yaw;
		out.doing = doing;
		return out;

	}

	const s = Math.max( 0, gone );
	along( w, s, _a );
	out.x = _a[ 0 ];
	out.z = _a[ 1 ];
	// (facing where they're going, round a corner over the better part of a metre)
	along( w, Math.min( w.length, s + 0.45 ), _b );
	along( w, Math.max( 0, s - 0.45 ), _a );
	out.yaw = Math.atan2( _b[ 0 ] - _a[ 0 ], _b[ 1 ] - _a[ 1 ] );
	out.doing = 'walk';
	return out;

}

// everyone, each of two who meet stepping to their own right as they pass (at most ASIDE m, within MEET m of each other), whoever's
// walking: the same for everyone here
export const ASIDE = 0.45, MEET = 2.2;
export function everyone( hour, day, back = null, out = {} ) {

	for ( const id of VILLAGER_IDS ) whereIs( id, hour, day, back ? back[ id ] || 0 : 0, out[ id ] || ( out[ id ] = {} ) );
	for ( const id of VILLAGER_IDS ) {

		const a = out[ id ];
		a.aside = 0;
		if ( ! a.walking || a.left < 1 ) continue;
		for ( const k of VILLAGER_IDS ) if ( k !== id && out[ k ].doing !== 'in' ) a.aside = Math.max( a.aside, asideOf( Math.hypot( a.x - out[ k ].x, a.z - out[ k ].z ) ) );

	}

	for ( const id of VILLAGER_IDS ) if ( out[ id ].aside ) step( out[ id ], out[ id ].aside );
	return out;

}

export const asideOf = ( d ) => ASIDE * Math.max( 0, 1 - Math.max( 0, d - 0.7 ) / ( MEET - 0.7 ) );
// `d` m to the right of the way they're going
export function step( a, d ) {

	a.x -= Math.cos( a.yaw ) * d;
	a.z += Math.sin( a.yaw ) * d;

}
