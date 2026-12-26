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

	const n = count / 3, size = new Float32Array( n ), kinds = SIZES.length + 1, many = new Uint32Array( kinds );
	const lo = [ 0, 0, 0 ], hi = [ 0, 0, 0 ];
	let from = 0, first = Infinity, last = - 1; // (the run's: where it began, and its vertices')
	const kindOf = ( s ) => {

		let k = 0;
		while ( k < SIZES.length && s < SIZES[ k ] ) k ++;
		return k;

	};

	const end = ( t ) => {

		const k = kindOf( Math.hypot( hi[ 0 ] - lo[ 0 ], hi[ 1 ] - lo[ 1 ], hi[ 2 ] - lo[ 2 ] ) );
		size.fill( k, from, t );
		many[ k ] += t - from;
		from = t;
		lo.fill( Infinity );
		hi.fill( - Infinity );

	};

	lo.fill( Infinity );
	hi.fill( - Infinity );
	for ( let t = 0; t < n; t ++ ) {

		const q = start + t * 3, a = index[ q ], b = index[ q + 1 ], c = index[ q + 2 ];
		if ( t && ( Math.min( a, b, c ) > last || Math.max( a, b, c ) < first ) ) {

			end( t );
			first = Infinity;
			last = - 1;

		}

		first = Math.min( first, a, b, c );
		last = Math.max( last, a, b, c );
		for ( const v of [ a, b, c ] ) for ( let x = 0; x < 3; x ++ ) {

			const p = position[ v * 3 + x ];
			if ( p < lo[ x ] ) lo[ x ] = p;
			if ( p > hi[ x ] ) hi[ x ] = p;

		}

	}

	end( n );
	// (each kind in the order it was in)
	const was = index.slice( start, start + count ), at = new Uint32Array( kinds );
	for ( let k = 1; k < kinds; k ++ ) at[ k ] = at[ k - 1 ] + many[ k - 1 ];
	const cuts = SIZES.map( ( s, k ) => [ s, ( at[ k ] + many[ k ] ) * 3 ] );
	for ( let t = 0; t < n; t ++ ) index.set( was.subarray( t * 3, t * 3 + 3 ), start + 3 * at[ size[ t ] ] ++ );
	return cuts;

}

export function drawnAt( cuts, d, all ) {

	for ( const [ s, count ] of cuts ) if ( s <= d * SEEN ) return count;
	return all;

}
