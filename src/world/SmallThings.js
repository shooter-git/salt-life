// (M22) Low's triangles too small to see: of the village and what's lying about it a third were in things under half a metre (a
// hinge, a shackle, a coil's turns), drawn as far off as the houses. A mesh's things are put in order of size, the biggest first,
// so the small ones can be left off the end of what's drawn, further off than they'd be SEEN pixels across. No three.js, for the
// tests under Node.
//   const cuts = biggestFirst( index, position, start, count )   index's range put in that order, and how much of it is
//                                                               things at least each of SIZES across: [ [ size, count ], ... ]
//   drawnAt( cuts, d, all ) -> how much of the range ( `all`: the whole of it) to draw from d m off

export const SIZES = [ 0.8, 0.5, 0.3, 0.2, 0.1 ]; // m
const SEEN = 3 / 514; // of a pixel's angle on a 720-line screen at the game's field of view (a phone held upright: the same, near enough)

// A thing: a run of triangles that share vertices with each other and none with what's before. The builders put down a box's
// face, a tube or a stone at a time, so each comes out by itself, and nothing need be looked up
export function biggestFirst( index, position, start, count ) {

	const n = count / 3, size = new Uint8Array( n ), kinds = SIZES.length + 1, many = new Uint32Array( kinds );
	let from = 0, first = Infinity, last = - 1; // (the run's: where it began, and its vertices')
	let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = - Infinity, y1 = - Infinity, z1 = - Infinity;
	for ( let t = 0; t <= n; t ++ ) {

		const q = start + t * 3, a = index[ q ], b = index[ q + 1 ], c = index[ q + 2 ], lo = a < b ? a < c ? a : c : b < c ? b : c, hi = a > b ? a > c ? a : c : b > c ? b : c;
		if ( t && ( t === n || lo > last || hi < first ) ) {

			const s = Math.hypot( x1 - x0, y1 - y0, z1 - z0 );
			let k = 0;
			while ( k < SIZES.length && s < SIZES[ k ] ) k ++;
			size.fill( k, from, t );
			many[ k ] += t - from;
			from = t;
			first = x0 = y0 = z0 = Infinity;
			last = x1 = y1 = z1 = - Infinity;
			if ( t === n ) break;

		}

		if ( lo < first ) first = lo;
		if ( hi > last ) last = hi;
		for ( let k = 0; k < 3; k ++ ) {

			const v = index[ q + k ] * 3, x = position[ v ], y = position[ v + 1 ], z = position[ v + 2 ];
			if ( x < x0 ) x0 = x;
			if ( x > x1 ) x1 = x;
			if ( y < y0 ) y0 = y;
			if ( y > y1 ) y1 = y;
			if ( z < z0 ) z0 = z;
			if ( z > z1 ) z1 = z;

		}

	}

	// (each kind in the order it was in)
	const was = index.slice( start, start + count ), at = new Uint32Array( kinds );
	for ( let k = 1; k < kinds; k ++ ) at[ k ] = at[ k - 1 ] + many[ k - 1 ];
	const cuts = SIZES.map( ( s, k ) => [ s, ( at[ k ] + many[ k ] ) * 3 ] );
	for ( let t = 0; t < n; t ++ ) {

		const to = start + 3 * at[ size[ t ] ] ++;
		for ( let k = 0; k < 3; k ++ ) index[ to + k ] = was[ t * 3 + k ];

	}

	return cuts;

}

export function drawnAt( cuts, d, all ) {

	for ( const [ s, count ] of cuts ) if ( s <= d * SEEN ) return count;
	return all;

}
