import { KeptMask } from './Flats.js';

// (M22) The ground as it was before the caves, the north beach, the trail and the flats were cut (TerrainData.uncut), for placing the
// plants from, quicker: uncut looks up what each spot had been, four texels of it for a height and four more for each mask, over the
// whole island, though little of it's changed. Here a grid says where any of it has, in blocks of 16 texels, and anywhere else the
// ground's read as it is. It gives what uncut gives. Made once they've all been cut. (Not in TerrainData.js: the island's bake is
// keyed on it.)
//   asItWas( terrain ) -> the ground as it was, with changedNear( i, j ): whether any of the four texels from ( i, j ) on may have changed
export function asItWas( T ) {

	const U = T.uncut;
	if ( ! U || ! T._uncut ) return U || T;
	const res = T.res, o = T.origin, t = T.texel, n = ( res >> 4 ) + 1, C = new Uint8Array( n * n );
	// (a texel's in the four of the spots up to one before it)
	const mark = ( k ) => {

		const i = k % res, j = ( k - i ) / res, i0 = Math.max( 0, i - 1 ) >> 4, j0 = Math.max( 0, j - 1 ) >> 4;
		C[ ( j >> 4 ) * n + ( i >> 4 ) ] = C[ ( j >> 4 ) * n + i0 ] = C[ j0 * n + ( i >> 4 ) ] = C[ j0 * n + i0 ] = 1;

	};

	for ( const k of T._uncut.keys() ) mark( k );
	for ( const K of T._masksBefore ? T._masksBefore.values() : [] ) {

		const M = K instanceof KeptMask ? K.before : K;
		if ( M ) for ( const k of M.keys() ) mark( k );

	}

	const W = T._flats && T._flats.heights.W;
	if ( W ) for ( let q = 0; q < W.changed.length; q ++ ) if ( W.changed[ q ] ) mark( ( W.j0 + Math.floor( q / W.w ) ) * res + W.i0 + q % W.w );

	const changedNear = ( i, j ) => i < 0 || j < 0 || i >= res || j >= res || C[ ( j >> 4 ) * n + ( i >> 4 ) ] === 1;
	return Object.create( U, { changedNear: { value: changedNear }, heightAt: { value: ( x, z ) => changedNear( Math.floor( ( x - o ) / t - 0.5 ), Math.floor( ( z - o ) / t - 0.5 ) ) ? U.heightAt( x, z ) : T.heightAt( x, z ) } } );

}

// (M22) The same ground whole, in arrays of its own, for a worker to place the plants from (vegetation/ScatterJob.js): where it's been
// changed, what it was
export function groundAsItWas( T ) {

	const res = T.res, F = T._flats, MB = T._masksBefore;
	const windowed = ( out, kept ) => {

		const W = kept.W;
		for ( let q = 0; q < W.changed.length; q ++ ) if ( W.changed[ q ] ) out[ ( W.j0 + Math.floor( q / W.w ) ) * res + W.i0 + q % W.w ] = kept.data[ q ];

	};

	// (what was kept first last: what the flats found had been changed already, some of it)
	const heights = T.heights.slice();
	if ( F ) windowed( heights, F.heights );
	if ( T._uncut ) for ( const [ k, h ] of T._uncut ) heights[ k ] = h;
	const ground = { res, texel: T.texel, origin: T.origin, size: T.size, heights };
	for ( const name of [ 'rock', 'sand', 'path', 'gully', 'scarp' ] ) {

		const a = T[ name ], was = a && MB && MB.get( a ), out = ground[ name ] = a && a.slice();
		if ( ! was ) continue;
		if ( was instanceof KeptMask ) windowed( out, was.kept );
		const before = was instanceof KeptMask ? was.before : was;
		if ( before ) for ( const [ k, v ] of before ) out[ k ] = v;

	}

	return ground;

}
