import { Vector3 } from '../../engine/index.js';
import { WORLD } from '../../world/WorldLayout.js';
import { TIDE_HIGHEST } from '../IslandClock.js';

// (M16) Where the boats you own are kept, each sized to her (the sportfisher overlaps the pier at the lobster boat's):
//   the lobster boat, on the east side of the pier head, as ever;
//   ((M22) laid out afresh, docs/m22/harbour.md: her bow lay hard by the lobster boat's along the head's seaward face, and the way out
//   was round her)
//   the sportfisher on the pier head's west side, bow to the sea and nothing ahead of her, her cockpit by the open rail;
//   the center console on the seaward side of the finger off the stem's west side, bow out;
//   the crab boat along the finger's other side, bow out (16 m by 5 m, drawing 1.5 m). Nothing else goes there, whether you've one or
//   not: the visitors' spares along the stem start past it, together/Berths.js
//   the kayak at the water's edge by the pier's foot, bow to the sea: nobody ties a kayak to a pier. She lies up the sand from
//   there, clear of the wash (ashore: world/boat/kayak/Shore.js, from this point; ashoreOf below, what's drawn of her).
// Each a { position, heading }, her origin at the waterline.
export const BERTHS = {
	kayak: { position: new Vector3( 44, 0, - 38 ), heading: 0, ashore: true }, // ((M16) on the open sand, in plain sight from where a new game starts)
	console: { position: new Vector3( 49, 0, 25.35 ), heading: - Math.PI / 2 },
	lobster: { position: WORLD.boatDock.position, heading: WORLD.boatDock.heading },
	sportfisher: { position: new Vector3( 44.5, 0, 39.2 ), heading: 0 },
	crabber: { position: new Vector3( 44.6, 0, 18.65 ), heading: - Math.PI / 2 },
};

export const berthOf = ( id ) => BERTHS[ id ] || BERTHS.lobster;

// (M22) The way out of each berth to open water, and back in by the same points the other way round (for whoever steers her with
// nobody at her helm): waypoints [ x, z ] from just off her berth, clear of the pier, of every other berth and of the spares, in water
// she floats in at the lowest tide. approachOf( id ) -> { out: [ [ x, z ], ... ] }
const WAYS = {
	kayak: [ [ 40, - 26 ], [ 28, - 4 ], [ 24, 30 ], [ 24, 80 ], [ 24, 110 ] ],
	console: [ [ 38, 25.35 ], [ 29, 34 ], [ 27, 60 ], [ 27, 110 ] ],
	lobster: [ [ 64.5, 52 ], [ 66, 80 ], [ 66, 110 ] ],
	sportfisher: [ [ 44.5, 60 ], [ 44.5, 85 ], [ 44.5, 110 ] ],
	// ((M22) well out past the finger's end before she turns, and as far to straighten up in, coming back: 16 m of her, on one screw)
	crabber: [ [ 30, 17.6 ], [ - 10, 16.6 ], [ - 22, 30 ], [ - 18, 66 ], [ 0, 110 ] ],
};
// fend: (the crab boat's) [ x, z ] m/s: the trades set her on to the finger she lies under the lee of, and she's too long to swing clear of it, so
// her hands push her off as her lines are let go
const FEND = { crabber: [ 0, - 0.8 ] };
export const approachOf = ( id ) => ( { out: ( WAYS[ id ] || WAYS.lobster ).map( ( p ) => p.slice() ), fend: FEND[ id ] || null } );

// (M22) Her lines: come in within LINES_M of her berth, more or less along it (LINES_RAD), bow in or bow out, and she's worked into it
// as you leave her helm (Game.makeFast). Bow in, the sportfisher lies further in, so her cockpit's by the pier still.
// lieAt( id, x, z, yaw ) -> { x, z, heading } | null: where they take her
const LINES_M = 7, LINES_RAD = 0.9, BOW_IN = { sportfisher: [ 44.5, 34.7 ] };
export function lieAt( id, x, z, yaw ) {

	const B = berthOf( id );
	if ( B.ashore ) return null;
	const turn = Math.atan2( Math.sin( yaw - B.heading ), Math.cos( yaw - B.heading ) ), round = Math.abs( turn ) > Math.PI / 2;
	const [ bx, bz ] = ( round && BOW_IN[ id ] ) || [ B.position.x, B.position.z ];
	if ( Math.hypot( x - bx, z - bz ) > LINES_M || Math.min( Math.abs( turn ), Math.PI - Math.abs( turn ) ) > LINES_RAD ) return null;
	return { x: bx, z: bz, heading: B.heading + ( round ? Math.PI : 0 ) };

}

// (M22) where whoever steers her in under orders brings her to, for her lines to take her the rest of the way: right into her berth, but for
// the crab boat, held off to windward of the finger. -> { x, z, heading }
const OFF = { crabber: [ 0, - 1.8 ] };
export function comeIn( id ) {

	const B = berthOf( id ), o = OFF[ id ] || [ 0, 0 ], L = lieAt( id, B.position.x, B.position.z, B.heading + Math.PI ) || { x: B.position.x, z: B.position.z, heading: B.heading };
	return { x: L.x + o[ 0 ], z: L.z + o[ 1 ], heading: L.heading };

}

// (M22) where they were kept before: a save made with her lying there has her at her berth as it is now (App.pickUp), not in the
// one that's there instead
const WAS = { console: [ 46.1, 36.5 ], sportfisher: [ 55, 43.2 ] };
const WAS_M = 5;
export const atOldBerth = ( id, x, z ) => !! WAS[ id ] && Math.hypot( x - WAS[ id ][ 0 ], z - WAS[ id ][ 1 ] ) < WAS_M;

// a boat kept on the sand: where she lies, up it from her berth till she's this far over the sea, and her slope.
// -> { position, heading, pitch } ((M17) over the tide's highest, as the kayak you're in is pulled up: kayak/Shore.js's
// DRY past IslandClock's TIDE_HIGHEST)
const CLEAR = TIDE_HIGHEST + 0.5;
export function ashoreOf( id, terrain, lift = 0.1 ) {

	const B = berthOf( id ), P = B.position;
	let z = P.z, n = 0;
	while ( terrain.heightAt( P.x, z ) < CLEAR && n ++ < 60 ) z -= 0.5;
	const y = terrain.heightAt( P.x, z ), rise = ( terrain.heightAt( P.x, z + 1.5 ) - terrain.heightAt( P.x, z - 1.5 ) ) / 3;
	return { position: new Vector3( P.x, y + lift, z ), heading: B.heading, pitch: - Math.atan( rise ) };

}
