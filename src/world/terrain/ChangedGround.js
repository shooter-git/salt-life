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
