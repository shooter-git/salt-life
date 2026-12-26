// (M22) Where the wreck's plating's rusted through: one test, in the shader (WRECK_HOLES_GLSL: discarded) and here (holeAt),
// that agree to the last pixel, so what stops a spear is what's drawn (WreckSteel.js). Pure (no three.js).
//   Its noise is hashed on whole numbers, in 32-bit integers, which are exact on every graphics card: a hash by fract() of
// big products, as it was, is whatever each card's floats round it to. And a hole stays where it is: its height's over the
// mean sea, not over the tide.
//   holeAt( u, v, kind, my, open, y ) -> how far into a hole: over 0.5 it's one, 0.25 to 0.5 its ragged rim
//     u, v: the plating's metres; kind: Wreck.js' KIND; my: the plating's height to its top edge (hull) or how near the tear
//     (deck); open: how far inside an opening torn in her (Wreck.js' OPENINGS), 1 well in, 0 clear of it; y: m over mean sea

export const FRAME = 0.6; // m between her frames

function hash( i, j, s ) {

	let n = Math.imul( i, 0x5f356495 ) ^ Math.imul( j, 0x32c2ae35 ) ^ Math.imul( s, 0x27d4eb2f );
	n = Math.imul( n ^ ( n >>> 15 ), 0x2c1b3c6d );
	n = Math.imul( n ^ ( n >>> 12 ), 0x297a2d39 );
	n ^= n >>> 15;
	return ( n >>> 8 ) / 16777216;

}

function noise( x, y, s ) {

	const i = Math.floor( x ), j = Math.floor( y );
	let u = x - i, v = y - j;
	u = u * u * ( 3 - 2 * u );
	v = v * v * ( 3 - 2 * v );
	const a = hash( i, j, s ), b = hash( i + 1, j, s ), c = hash( i, j + 1, s ), d = hash( i + 1, j + 1, s );
	return ( a + ( b - a ) * u ) * ( 1 - v ) + ( c + ( d - c ) * u ) * v;

}

const smooth = ( a, b, x ) => {

	const t = Math.min( 1, Math.max( 0, ( x - a ) / ( b - a ) ) );
	return t * t * ( 3 - 2 * t );

};

export function holeAt( u, v, kind, my, open, y ) {

	if ( kind > 2.5 ) return 0;
	const k = Math.round( kind ), s = 11 + k * 5, qx = u * 0.55, qy = v * 0.8;
	const n = noise( qx, qy, s ) * 0.55 + noise( qx * 2.07 + 3.1, qy * 2.07 + 3.1, s + 1 ) * 0.28 + noise( qx * 4.3 + 7.7, qy * 4.3 + 7.7, s + 2 ) * 0.17 + ( noise( u * 4.2, v * 4.2, s + 3 ) - 0.5 ) * 0.22;
	// (an opening torn in her: its edge ragged by the same noise)
	const torn = open > 0.01 ? smooth( 0.2, 0.8, open + ( n - 0.5 ) * 0.9 ) : 0;
	let zone, bay = 1;
	if ( k === 0 ) {

		// (the hull: between its frames, the upper strakes over the sea first; a row of portholes)
		const fr = u / FRAME - Math.floor( u / FRAME );
		bay = smooth( 0.06, 0.22, fr ) * ( 1 - smooth( 0.78, 0.94, fr ) );
		const down = my - v;
		zone = ( 1 - smooth( 0.9, 3.4, down ) ) * smooth( - 0.8, 0.4, y );
		if ( down < 2.2 ) {

			const m = u + 1.2, px = m - 2.4 * Math.floor( m / 2.4 ) - 1.2, py = down - 1.45;
			if ( px * px + py * py < 0.19 * 0.19 ) return 1;

		}

	} else if ( k === 1 ) zone = 0.55 + my * 0.6; // (the deck: more of it gone near the break)
	else zone = 0.75;
	return Math.max( torn, bay * zone * smooth( 0.5, 0.68, n ) );

}

export const WRECK_HOLES_GLSL = /* glsl */`
float wkHash2( ivec2 p, int s ) {
	uint n = ( uint( p.x ) * 0x5f356495u ) ^ ( uint( p.y ) * 0x32c2ae35u ) ^ ( uint( s ) * 0x27d4eb2fu );
	n = ( n ^ ( n >> 15u ) ) * 0x2c1b3c6du;
	n = ( n ^ ( n >> 12u ) ) * 0x297a2d39u;
	n ^= n >> 15u;
	return float( n >> 8u ) / 16777216.0;
}
float wkNoise2( vec2 x, int s ) {
	vec2 fl = floor( x ), f = x - fl;
	ivec2 i = ivec2( fl );
	f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( wkHash2( i, s ), wkHash2( i + ivec2( 1, 0 ), s ), f.x ), mix( wkHash2( i + ivec2( 0, 1 ), s ), wkHash2( i + ivec2( 1, 1 ), s ), f.x ), f.y );
}
float wkSs( float a, float b, float x ) { float t = clamp( ( x - a ) / ( b - a ), 0.0, 1.0 ); return t * t * ( 3.0 - 2.0 * t ); }
// how far into a hole (wreck/WreckHoles.js' holeAt, line for line): > 0.5 a hole, 0.25 to 0.5 its ragged rim
float wkHole( vec2 uv, float kind, float my, float open, float y ) {
	if ( kind > 2.5 ) return 0.0;
	int k = int( kind + 0.5 ), s = 11 + k * 5;
	vec2 q = uv * vec2( 0.55, 0.8 );
	float n = wkNoise2( q, s ) * 0.55 + wkNoise2( q * 2.07 + 3.1, s + 1 ) * 0.28 + wkNoise2( q * 4.3 + 7.7, s + 2 ) * 0.17 + ( wkNoise2( uv * 4.2, s + 3 ) - 0.5 ) * 0.22;
	float torn = open > 0.01 ? wkSs( 0.2, 0.8, open + ( n - 0.5 ) * 0.9 ) : 0.0;
	float zone, bay = 1.0;
	if ( k == 0 ) {
		float fr = fract( uv.x / ${ FRAME.toFixed( 2 ) } );
		bay = wkSs( 0.06, 0.22, fr ) * ( 1.0 - wkSs( 0.78, 0.94, fr ) );
		float down = my - uv.y;
		zone = ( 1.0 - wkSs( 0.9, 3.4, down ) ) * wkSs( - 0.8, 0.4, y );
		if ( down < 2.2 ) {
			vec2 ph = vec2( mod( uv.x + 1.2, 2.4 ) - 1.2, down - 1.45 );
			if ( dot( ph, ph ) < 0.19 * 0.19 ) return 1.0;
		}
	} else if ( k == 1 ) zone = 0.55 + my * 0.6;
	else zone = 0.75;
	return max( torn, bay * zone * wkSs( 0.5, 0.68, n ) );
}
`;
