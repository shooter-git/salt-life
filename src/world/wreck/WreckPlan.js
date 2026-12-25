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

// ---- her hull's form (moved here from Wreck.js, M22): the keel's rise aft, the deck's height (its sheer, and the forecastle), the stem's rake
export const keelAt = ( x ) => x < 7 ? 1.4 * Math.pow( 1 - x / 7, 1.6 ) : 0;
export const deckAt = ( x ) => D + 0.55 * Math.pow( Math.abs( x / L - 0.42 ) / 0.58, 2 ) + 1.3 * sstep( L - 7.3, L - 7, x );
const stemX = ( y ) => L - 2.2 * Math.pow( 1 - Math.min( 1, Math.max( 0, y / D ) ), 1.3 );

export function halfBreadth( x, y ) {

	const base = y < BILGE ? ( B / 2 - BILGE ) + Math.sqrt( Math.max( 0, BILGE * BILGE - ( BILGE - y ) * ( BILGE - y ) ) ) : B / 2 + 0.04 * ( y - BILGE );
	let s = 1;
	const xf = 0.6 * L, xs = stemX( y );
	if ( x > xf ) {

		const k = Math.min( 1, Math.max( 0, ( x - xf ) / Math.max( 0.01, xs - xf ) ) );
		s = 1 - Math.pow( k, 1.5 + 1.1 * Math.min( 1, y / D ) );

	}

	if ( x < 6 ) {

		const k = 1 - x / 6;
		s *= 1 - 0.28 * k * k * ( 1 - Math.min( 1, y / D ) );

	}

	return Math.max( 0, base * s );

}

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
