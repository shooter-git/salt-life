import { WORLD } from '../WorldLayout.js';

// (M15) Where the wreck on the windward reef lies: a small steel coaster, 40 m, that ran onto the reef's crest
// bow first, heading in for the island, and broke in two. Its bow section is wedged on the crest, listing to
// port, its forecastle out of the water; its stern section tore off and slid down the fore reef, turned and
// heeled to starboard, its stern 10 m down. Pure (no three.js): the reef's layout keeps its corals out of the
// hull (inWreck), the fish find it (wreckSpots), Wreck.js builds it.
//   WRECK: the ship's measures; SECTIONS: each piece's ship-frame span and how it lies (where its fore end is
//     along the reef's seaward line, its keel's depth at each end, its list, a turn)
//   toWorld( section, x, y, z ) -> [ wx, wy, wz ]   (ship frame: x aft to fore, y up from the keel, z to starboard)
//   toShip( section, wx, wy, wz ) -> [ x, y, z ]   (M22: and back)
//   openAt( section, x, y, side )   (M22) how far inside one of the OPENINGS torn in her sides
//   inWreck( x, z, pad ) -> whether ( x, z ) is under the hull (pad m round it)

export const WRECK = {
	length: 40, beam: 7.6, depth: 3.7, // m: overall, at its widest, keel to main deck amidships
	breakAt: 17, // m from the stern: where it broke
};

const R = WORLD.northReef;
const UP = ( () => {

	const l = Math.hypot( 0.35, 0.94 );
	return { x: - 0.35 / l, z: - 0.94 / l }; // (seaward from the reef's middle: up the trades' sea)

} )();

const L = WRECK.length, B = WRECK.beam, D = WRECK.depth, BILGE = 1.1; // (BILGE: the bilge's radius)
export const HOUSE = { x0: 1.6, x1: 8.6, w: 3, h: 2.4, wheel: { x0: 3.4, x1: 7.6, w: 2.3, h: 2.1 } }; // the house aft and the wheelhouse on it

export const sstep = ( a, b, x ) => {

	const t = Math.min( 1, Math.max( 0, ( x - a ) / ( b - a ) ) );
	return t * t * ( 3 - 2 * t );

};

// ---- her hull's form (moved here from Wreck.js, M22): the keel's line (cut up under her counter aft, over her propeller and
// rudder), the deck's height (its sheer, and the forecastle), the stem's rake
export const keelAt = ( x ) => x < 5.5 ? 2.6 * ( 1 - ( x / 5.5 ) * ( x / 5.5 ) ) : 0;
export const deckAt = ( x ) => D + 0.55 * Math.pow( Math.abs( x / L - 0.42 ) / 0.58, 2 ) + 1.3 * sstep( L - 7.3, L - 7, x );
export const stemX = ( y ) => L - 3.4 * Math.pow( 1 - Math.min( 1, Math.max( 0, y / ( D + 2.4 ) ) ), 1.15 );

export function halfBreadth( x, y ) {

	// (its bilge follows the keel up aft, rounder there)
	const yb = y - ( x < 5.5 ? keelAt( x ) : 0 ), r = BILGE + 0.5 * sstep( 6, 1, x );
	const base = yb < r ? ( B / 2 - r ) + Math.sqrt( Math.max( 0, r * r - ( r - yb ) * ( r - yb ) ) ) : B / 2 + 0.04 * ( yb - r );
	let s = 1;
	const xf = 0.6 * L, xs = stemX( y );
	if ( x > xf ) {

		const k = Math.min( 1, Math.max( 0, ( x - xf ) / Math.max( 0.01, xs - xf ) ) );
		s = 1 - Math.pow( k, 1.5 + 1.1 * Math.min( 1, y / D ) );

	}

	// (drawn in to her counter)
	if ( x < 4.5 ) s *= Math.sqrt( 1 - 0.55 * Math.pow( 1 - x / 4.5, 2 ) );
	return Math.max( 0, base * s );

}

// (M22) openings torn in her sides, big enough to swim through and to see the light through: which piece, which side (1
// starboard), where along her and how high, how far across and up (half, m). In her plating (Wreck.js: aMeta.z, ragged by the
// shader's noise: WreckHoles.js); her frames are gone across them
export const OPENINGS = [
	{ piece: 'stern', side: - 1, x: 12.6, y: 2.35, rx: 1.25, ry: 0.95 }, { piece: 'stern', side: - 1, x: 7, y: 2.6, rx: 1.05, ry: 0.8 },
	{ piece: 'stern', side: 1, x: 7.2, y: 3, rx: 1.05, ry: 0.8 },
	{ piece: 'bow', side: - 1, x: 21.2, y: 2, rx: 1.3, ry: 0.9 }, { piece: 'bow', side: 1, x: 22.4, y: 1.8, rx: 1.4, ry: 0.95 },
];

// how far inside an opening a place on her side is: 1 well in, 0 clear of it, 0.5 at its edge
export function openAt( piece, x, y, side ) {

	let k = 0;
	for ( const o of OPENINGS ) if ( o.piece === piece && o.side === side ) k = Math.max( k, 1.5 - Math.hypot( ( x - o.x ) / o.rx, ( y - o.y ) / o.ry ) );
	return Math.min( 1, Math.max( 0, k ) );

}

// (M22) her hatches (one aft now too, over the hold her break opens): [ along from, to ]; and the bulkhead between that hold and
// her engine room, with a doorway in it ( z from, to, y from, to )
export const HATCHES = [ [ 10.6, 14.6 ], [ 0.43 * L, 0.54 * L ], [ 0.65 * L, 0.75 * L ] ];
export const BULKHEAD = { x: 9.3, door: [ - 1.9, - 0.7, 0.35, 2.5 ] };

// (M22) what lies about her: between the pieces, down her port side and off her stern, so there's something of hers in sight all
// the way from one end to the other (WreckDebris.js builds each on the ground as it is there; the reef's corals keep off them).
// [ what, whose frame, along her, off her middle (+ to starboard), its turn (rad), the ground it takes (m) ]
export const DEBRIS = [
	[ 'boom', 'stern', 18.8, - 4.7, 0.2, 1 ], [ 'cover', 'stern', 20.6, 1.6, 0.4, 1.3 ], [ 'winch', 'stern', 19.4, - 1.4, 1.1, 1.3 ], [ 'plate', 'stern', 18.6, 3.9, 0.9, 1.3 ],
	[ 'plate', 'stern', 22.4, - 2, 2.2, 1.2 ], [ 'rib', 'stern', 21.4, 3.6, 0.3, 1 ], [ 'rib', 'stern', 17.6, - 6.6, 1.3, 1 ], [ 'cover', 'stern', 15.4, - 6.2, - 0.3, 1.3 ],
	[ 'pipes', 'stern', 12.4, - 5.9, 0.2, 1.4 ], [ 'port', 'stern', 11, - 5.4, 0, 0.5 ], [ 'plate', 'stern', 9.4, - 6.3, 0.5, 1.3 ], [ 'boiler', 'stern', 4.4, - 6.6, 0.35, 1.7 ],
	[ 'cover', 'stern', 0.6, - 5.2, 1.2, 1.3 ], [ 'plate', 'stern', - 1.6, - 3.6, 0.1, 1.2 ], [ 'port', 'stern', - 2.6, - 4.7, 0, 0.5 ], [ 'pipes', 'bow', 21, 5.8, 0.4, 1.4 ],
	[ 'plate', 'bow', 26.6, 5.7, 1.9, 1.2 ], [ 'rib', 'bow', 18.2, - 5.4, 0.7, 1 ],
];
// her port anchor's chain: from under her bow, down her port side to where the anchor was let go, off her stern (its last point):
// follow it up to her bow or down to her stern
export const CHAIN = [ [ 'bow', 34, - 4.3 ], [ 'bow', 31, - 5.5 ], [ 'bow', 26, - 6.5 ], [ 'bow', 20, - 7 ], [ 'stern', 19.6, - 7.8 ], [ 'stern', 14, - 7.9 ], [ 'stern', 8.4, - 8.9 ], [ 'stern', 2.4, - 8.9 ], [ 'stern', - 3, - 7.6 ], [ 'stern', - 6.4, - 6.2 ] ];

// each piece: its span along the ship (x0..x1), where its forward end and its aft end lie along the reef's
// seaward line (m out from its middle), its keel's height at each (m, the sea level 0), its list (rad, + to
// starboard), a turn off its line (rad) and a step to one side (m)
export const SECTIONS = {
	bow: { x0: WRECK.breakAt, x1: WRECK.length, fore: 14, aft: 37, keelFore: - 1.6, keelAft: - 3.3, list: - 0.21, turn: 0.03, side: 0 },
	stern: { x0: 0, x1: WRECK.breakAt, fore: 40.5, aft: 57, keelFore: - 4.1, keelAft: - 10.2, list: 0.24, turn: - 0.2, side: 2.2 },
};

// a piece's frame in the world: its fore end's point, its fore-to-aft way (unit, x z), across it, its pitch
function frameOf( s ) {

	const len = s.aft - s.fore, c = Math.cos( s.turn ), si = Math.sin( s.turn );
	// (its fore-to-aft way: seaward, turned)
	const ax = UP.x * c - UP.z * si, az = UP.x * si + UP.z * c;
	const fx = R.center.x + UP.x * s.fore - UP.z * s.side, fz = R.center.z + UP.z * s.fore + UP.x * s.side;
	return { fx, fz, ax, az, len, pitch: Math.atan2( s.keelFore - s.keelAft, len ) };

}

const FRAMES = { bow: frameOf( SECTIONS.bow ), stern: frameOf( SECTIONS.stern ) };

// a point of a piece, in the ship's frame, to the world: its fore end at ( x1, keel ), the ship's x running
// aft along its way (and down its pitch), z to starboard, heeled by its list about its keel's line
export function toWorld( name, x, y, z ) {

	const s = SECTIONS[ name ], F = FRAMES[ name ];
	// (heeled: about the ship's x axis, through the keel)
	const cl = Math.cos( s.list ), sl = Math.sin( s.list );
	const yh = y * cl - z * sl, zh = y * sl + z * cl;
	// (pitched: about the fore end, the keel's line falling aft)
	const back = s.x1 - x, cp = Math.cos( F.pitch ), sp = Math.sin( F.pitch );
	const along = back * cp + yh * sp, up = - back * sp + yh * cp;
	// (the ship's starboard, heading in for the island: its way in is -( ax, az ); starboard is to its right)
	const stx = F.az, stz = - F.ax;
	return [ F.fx + F.ax * along + stx * zh, s.keelFore + up, F.fz + F.az * along + stz * zh ];

}

// (M22) and back: a point of the world in a piece's ship frame -> [ x, y, z ] (toWorld undone)
export function toShip( name, wx, wy, wz ) {

	const s = SECTIONS[ name ], F = FRAMES[ name ], dx = wx - F.fx, dy = wy - s.keelFore, dz = wz - F.fz;
	const along = dx * F.ax + dz * F.az, zh = dx * F.az - dz * F.ax;
	const cp = Math.cos( F.pitch ), sp = Math.sin( F.pitch ), back = along * cp - dy * sp, yh = along * sp + dy * cp;
	const cl = Math.cos( s.list ), sl = Math.sin( s.list );
	return [ s.x1 - back, yh * cl + zh * sl, - yh * sl + zh * cl ];

}

// (M22) does a surface of hers at ( x, y, z ), facing n, face away from her middle (its plating's outside)?
export function outward( x, y, z, n ) {

	const name = pieceAt( x, z ), [ sx ] = toShip( name, x, y, z ), m = toWorld( name, sx, WRECK.depth * 0.6, 0 );
	return ( x - m[ 0 ] ) * n.x + ( y - m[ 1 ] ) * n.y + ( z - m[ 2 ] ) * n.z > 0;

}

// (M22) which of her two pieces a place is nearer
export function pieceAt( x, z ) {

	const F = FRAMES.stern;
	return ( x - F.fx ) * F.ax + ( z - F.fz ) * F.az > - 2 ? 'stern' : 'bow';

}

// its heading in the world (rad, three's yaw of the ship's +x: fore), for the colliders
export const yawOf = ( name ) => Math.atan2( FRAMES[ name ].az, - FRAMES[ name ].ax );

// is ( x, z ) under the hull (pad m round it)? Each piece as a rectangle along its way
export function inWreck( x, z, pad = 1 ) {

	for ( const name of [ 'bow', 'stern' ] ) {

		const s = SECTIONS[ name ], F = FRAMES[ name ];
		const dx = x - F.fx, dz = z - F.fz;
		const along = dx * F.ax + dz * F.az, across = Math.abs( dx * F.az - dz * F.ax );
		if ( along > - pad && along < F.len + pad && across < WRECK.beam / 2 + pad ) return true;

	}

	return false;

}

// (M22) does the reef leave ( x, z ) clear for her (r m about it)? Under her and close in, under what's lain about her, along the
// chain, and a way open off her stern, where her propeller's seen
let _lain = null;
export function clearOfWreck( x, z, r ) {

	if ( inWreck( x, z, r + 0.3 ) ) return true;
	if ( ! _lain ) {

		_lain = DEBRIS.map( ( [ , piece, sx, sz, , size ] ) => {

			const p = toWorld( piece, sx, 0, sz );
			return [ p[ 0 ], p[ 2 ], size ];

		} );
		for ( let k = 0; k + 1 < CHAIN.length; k ++ ) for ( let t = 0; t < 1; t += 0.1 ) {

			const a = toWorld( CHAIN[ k ][ 0 ], CHAIN[ k ][ 1 ], 0, CHAIN[ k ][ 2 ] ), b = toWorld( CHAIN[ k + 1 ][ 0 ], CHAIN[ k + 1 ][ 1 ], 0, CHAIN[ k + 1 ][ 2 ] );
			_lain.push( [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, a[ 2 ] + ( b[ 2 ] - a[ 2 ] ) * t, 0.35 ] );

		}

		for ( const [ sx, sz, size ] of [ [ - 1.5, 0, 2.2 ], [ - 2.5, - 3, 2.4 ], [ - 6.4, - 6.2, 1.3 ], [ 1.5, - 4.6, 1.8 ] ] ) {

			const p = toWorld( 'stern', sx, 0, sz );
			_lain.push( [ p[ 0 ], p[ 2 ], size ] );

		}

	}

	for ( const q of _lain ) if ( Math.hypot( x - q[ 0 ], z - q[ 1 ] ) < q[ 2 ] + r ) return true;
	return false;

}

// (M22) a fish of the reef's (one with no business in her: wreck/WreckLife.js has those) kept out of her hull and her house:
// moved the shortest way out if it's in her, r m clear of her sides, into out ([ x, y, z ]) -> true; false where it's clear
export function offHull( x, y, z, r, out ) {

	const F0 = FRAMES.stern, mx = F0.fx - 3 * F0.ax, mz = F0.fz - 3 * F0.az;
	if ( ( x - mx ) * ( x - mx ) + ( z - mz ) * ( z - mz ) > 900 ) return false;
	const name = pieceAt( x, z ), s = SECTIONS[ name ], q = toShip( name, x, y, z );
	const sx = q[ 0 ], sy = q[ 1 ], sz = q[ 2 ];
	if ( sx < s.x0 - r || sx > s.x1 + r ) return false;
	const cx = Math.min( s.x1, Math.max( s.x0, sx ) ), deck = deckAt( cx ) + 1;
	let w = halfBreadth( cx, Math.min( deck, Math.max( keelAt( cx ), sy ) ) ), top = deck;
	if ( sy > deck - 0.2 && cx > HOUSE.x0 - r && cx < HOUSE.x1 + r ) {

		const up = sy > deck - 1 + HOUSE.h;
		w = up ? HOUSE.wheel.w : HOUSE.w;
		top = deck - 1 + HOUSE.h + ( cx > HOUSE.wheel.x0 - r && cx < HOUSE.wheel.x1 + r ? HOUSE.wheel.h : 0 );

	}

	const side = w + r - Math.abs( sz ), over = top + r - sy;
	if ( side <= 0 || over <= 0 || sy < keelAt( cx ) - 0.5 ) return false;
	const end = name === 'stern' ? s.x1 + r - sx : sx - s.x0 + r; // (out through the break)
	if ( end < side && end < over ) q[ 0 ] += name === 'stern' ? end : - end;
	else if ( over < side ) q[ 1 ] += over;
	else q[ 2 ] += sz < 0 ? - side : side;
	const p = toWorld( name, q[ 0 ], q[ 1 ], q[ 2 ] );
	out[ 0 ] = p[ 0 ];
	out[ 1 ] = p[ 1 ];
	out[ 2 ] = p[ 2 ];
	return true;

}

// spots about it for the fish: along each piece's sides, a couple of metres off its plating (never over its
// deck: they'd swim through the steel), [ [ x, z ], … ]
export function wreckSpots() {

	const out = [];
	for ( const name of [ 'bow', 'stern' ] ) {

		const s = SECTIONS[ name ];
		for ( let x = s.x0 + 1; x < s.x1 - 0.5; x += 3 ) for ( const z of [ - WRECK.beam / 2 - 2, WRECK.beam / 2 + 2 ] ) {

			const [ wx, , wz ] = toWorld( name, x, 0, z );
			out.push( [ wx, wz ] );

		}

	}

	return out;

}
