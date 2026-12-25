import { DEBRIS, CHAIN, toWorld } from './WreckPlan.js';
import { Builder, KIND, PAINT, hash, noise2, anchor, chain } from './WreckBuilder.js';

// (M22) What lies about the wreck (WreckPlan.js' DEBRIS and CHAIN say what and where), built on the ground as it is under each
// piece: hatch covers, a cargo winch, a derrick boom, plates curled off the break, ribs, pipes, a boiler off her port quarter,
// and her port anchor's chain from her bow down to the anchor off her stern. In the reef's worker, with its layout
// (ReefLayout.placeWreck), since what it lies on is the reef's; Wreck.js draws it in her own material, one draw.
//   wreckDebris( groundAt( x, z ) ) -> { position, normal, color, uv, meta, index } (typed arrays, in the world)

const PARTS = {

	// a hatch cover: planked steel in three panels, two stiffeners across it, a lifting ring
	cover( b, k ) {

		const bend = 0.12 + 0.14 * hash( k, 3 );
		sheet( b, 2.2, 1.4, 6, 4, PAINT.deck, ( u, v ) => 0.1 + bend * ( u * 2 - 1 ) ** 2, 0.12, k );
		for ( const x of [ - 0.62, 0.62 ] ) b.box( x, 0.04 + bend * 0.32, 0, 0.05, 0.06, 0.68, PAINT.steel );
		b.ring( [ 0, 0.16, 0.3 ], [ 1, 0, 0 ], [ 0, 1, 0 ], 0.1, 0.022, PAINT.steel, { n: 8, m: 4 } );

	},

	// a plate off her side, curled and ragged
	plate( b, k ) {

		const curl = 0.35 + 0.5 * hash( k, 1 );
		sheet( b, 1.7 + hash( k, 5 ) * 0.7, 1.2 + hash( k, 6 ) * 0.5, 6, 4, PAINT.side, ( u, v ) => 0.04 + curl * u * u + 0.12 * noise2( u * 3 + k, v * 3 ), 0.4, k );

	},

	// a rib: a bent bar, on its side, one end up
	rib( b, k ) {

		b.tube( Array.from( { length: 8 }, ( _, j ) => { const t = j / 7; return [ - 1.4 + 2.8 * t, 0.08 + 0.9 * t * t * ( 0.6 + hash( k, 2 ) * 0.6 ), 0.7 * Math.sin( t * 2.2 ) - 0.4 ]; } ), 0.07, PAINT.steel, 5 );

	},

	// the cargo winch: its bed, its drum between two flanges, a gypsy at the end, still some wire on it
	winch( b ) {

		b.box( 0, 0.1, 0, 0.75, 0.1, 0.55, PAINT.steel );
		for ( const z of [ - 0.42, 0.42 ] ) b.box( 0, 0.45, z, 0.28, 0.35, 0.06, PAINT.steel );
		b.tube( [ [ 0, 0.62, - 0.4 ], [ 0, 0.62, 0.4 ] ], 0.2, 0x5a4a38, 10 );
		for ( const z of [ - 0.34, 0.34 ] ) b.ring( [ 0, 0.62, z ], [ 1, 0, 0 ], [ 0, 1, 0 ], 0.3, 0.05, PAINT.steel, { n: 14, m: 4 } );
		b.tube( [ [ 0, 0.62, 0.45 ], [ 0, 0.62, 0.62 ], [ 0, 0.62, 0.8 ] ], 0.14, PAINT.steel, 8 );
		b.box( - 0.5, 0.42, - 0.1, 0.16, 0.24, 0.2, PAINT.steel );

	},

	// a length or two of pipe and a flange
	pipes( b, k ) {

		for ( let j = 0; j < 3; j ++ ) {

			const a = ( hash( k, j ) - 0.5 ) * 0.9, l = 1 + hash( k + 1, j ) * 0.6, z = ( j - 1 ) * 0.5, y = 0.09 + 0.05 * j;
			b.tube( [ [ - l * Math.cos( a ), y, z - l * Math.sin( a ) ], [ 0, y, z ], [ l * Math.cos( a ), y + 0.12 * j, z + l * Math.sin( a ) ] ], 0.07 + 0.03 * ( j % 2 ), PAINT.steel, 7 );

		}

		b.ring( [ 0.5, 0.16, - 0.8 ], [ 1, 0, 0 ], [ 0, 0.3, 0.95 ], 0.2, 0.045, PAINT.steel, { n: 10, m: 4 } );

	},

	// a porthole's rim, its glass gone
	port( b ) {

		b.ring( [ 0, 0.07, 0 ], [ 1, 0, 0 ], [ 0, 0.25, 0.97 ], 0.21, 0.045, 0xb08a4a, { n: 14, m: 5 } );

	},

	// the donkey boiler, on its side: a riveted drum, three furnace mouths in its end, its uptake broken off short
	boiler( b ) {

		const R = 1.02, H = 1.25, rows = [];
		for ( let i = 0; i <= 6; i ++ ) rows.push( Array.from( { length: 19 }, ( _, j ) => {

			const a = j / 18 * Math.PI * 2, r = R * ( i === 0 || i === 6 ? 0.96 : 1 ) + 0.03 * ( noise2( i * 0.8, j * 0.5 ) - 0.5 );
			return { p: [ - H + 2 * H * i / 6, R * 0.82 + Math.sin( a ) * r, Math.cos( a ) * r ], col: PAINT.side, uv: [ - H + 2 * H * i / 6, a * R ], meta: [ KIND.SOLID, 0 ] };

		} ) );
		b.grid( rows );
		for ( const x of [ - H * 0.98, - 0.4, 0.4, H * 0.98 ] ) b.ring( [ x, R * 0.82, 0 ], [ 0, 1, 0 ], [ 0, 0, 1 ], R + 0.005, 0.035, PAINT.steel, { n: 18, m: 3 } );
		for ( const s of [ - 1, 1 ] ) b.disc( [ s * H * 0.97, R * 0.82, 0 ], [ 0, 1, 0 ], [ 0, 0, 1 ], R * 0.97, PAINT.side, { n: 18, rings: 2, kind: KIND.SOLID } );
		for ( const [ y, z ] of [ [ 0.5, - 0.48 ], [ 0.5, 0.48 ], [ 1.2, 0 ] ] ) {

			b.ring( [ - H * 1.0, y, z ], [ 0, 1, 0 ], [ 0, 0, 1 ], 0.27, 0.05, PAINT.steel, { n: 12, m: 4 } );
			b.disc( [ - H * 0.995, y, z ], [ 0, 1, 0 ], [ 0, 0, 1 ], 0.26, 0x050403, { n: 12, rings: 1, kind: KIND.SOLID } );

		}

		b.tube( [ [ 0.5, R * 1.75, 0 ], [ 0.52, R * 2.2, 0.06 ] ], 0.24, PAINT.steel, 9 );

	},
};

// a sheet w by h, lifted by up( u, v ), its edges ragged (rag m of them, by the hole test's noise)
function sheet( b, w, h, nu, nv, col, up, rag, k ) {

	const rows = [];
	for ( let j = 0; j <= nv; j ++ ) rows.push( Array.from( { length: nu + 1 }, ( _, i ) => {

		const u = i / nu, v = j / nv, edge = Math.min( u * w, ( 1 - u ) * w, v * h, ( 1 - v ) * h );
		return { p: [ ( u - 0.5 ) * w, up( u, v ), ( v - 0.5 ) * h ], col, uv: [ u * w + k * 7.3, v * h + k * 3.1 ], meta: [ KIND.PLATE, 1, Math.max( 0, 0.75 - edge / rag ) ] };

	} ) );
	b.grid( rows );

}

export function wreckDebris( groundAt ) {

	const b = new Builder();
	DEBRIS.forEach( ( [ what, piece, sx, sz, turn, r ], k ) => {

		if ( what === 'boom' ) return;
		const [ x, , z ] = toWorld( piece, sx, 0, sz ), from = b.count, q = r * 0.7;
		PARTS[ what ]( b, k );
		// (lying on the ground as it slopes there, a little sunk in it)
		const gx = ( groundAt( x + q, z ) - groundAt( x - q, z ) ) / ( 2 * q ), gz = ( groundAt( x, z + q ) - groundAt( x, z - q ) ) / ( 2 * q ), y = ( groundAt( x, z ) * 2 + groundAt( x + q, z ) + groundAt( x - q, z ) + groundAt( x, z + q ) + groundAt( x, z - q ) ) / 6 - 0.06;
		const l = Math.hypot( gx, 1, gz ), n = [ - gx / l, 1 / l, - gz / l ], c = Math.cos( turn ), s = Math.sin( turn );
		let e = [ c, 0, s ];
		const d = e[ 0 ] * n[ 0 ] + e[ 2 ] * n[ 2 ];
		e = e.map( ( v, i ) => v - n[ i ] * d );
		const el = Math.hypot( ...e );
		e = e.map( ( v ) => v / el );
		const f = [ e[ 1 ] * n[ 2 ] - e[ 2 ] * n[ 1 ], e[ 2 ] * n[ 0 ] - e[ 0 ] * n[ 2 ], e[ 0 ] * n[ 1 ] - e[ 1 ] * n[ 0 ] ];
		b.move( from, ( X, Y, Z ) => [ x + e[ 0 ] * X + n[ 0 ] * Y + f[ 0 ] * Z, y + e[ 1 ] * X + n[ 1 ] * Y + f[ 1 ] * Z, z + e[ 2 ] * X + n[ 2 ] * Y + f[ 2 ] * Z ] );

	} );

	// the derrick boom, from by the bow piece toward the stern one, its heel up on the reef: along the way you'd go
	const run = ( piece, x, z, up ) => {

		const p = toWorld( piece, x, 0, z );
		return [ p[ 0 ], groundAt( p[ 0 ], p[ 2 ] ) + up, p[ 2 ] ];

	};
	const A = run( 'stern', 22.8, - 3.4, 0.55 ), Z = run( 'stern', 14.6, - 5.2, 0.14 ), at = ( t ) => A.map( ( v, i ) => v + ( Z[ i ] - v ) * t );
	b.tube( Array.from( { length: 9 }, ( _, k ) => at( k / 8 ) ), 0.15, PAINT.steel, 8 );
	for ( const t of [ 0.02, 0.5, 0.98 ] ) {

		const c = at( t ), l = Math.hypot( Z[ 0 ] - A[ 0 ], Z[ 1 ] - A[ 1 ], Z[ 2 ] - A[ 2 ] ), w = [ Z[ 0 ] - A[ 0 ], Z[ 1 ] - A[ 1 ], Z[ 2 ] - A[ 2 ] ].map( ( v ) => v / l );
		const u = [ - w[ 2 ], 0, w[ 0 ] ], v = [ w[ 1 ] * u[ 2 ] - w[ 2 ] * u[ 1 ], w[ 2 ] * u[ 0 ] - w[ 0 ] * u[ 2 ], w[ 0 ] * u[ 1 ] - w[ 1 ] * u[ 0 ] ];
		b.ring( c, u, v, 0.17, 0.05, PAINT.steel, { n: 10, m: 4 } );

	}

	// the chain, smooth through its points, on the ground, buried here and there; the anchor at its end, on its side, a fluke up
	const P = CHAIN.map( ( [ piece, x, z ] ) => toWorld( piece, x, 0, z ) ), pts = [];
	for ( let k = 0; k + 1 < P.length; k ++ ) for ( let t = 0; t < 1; t += 0.12 ) {

		const [ p0, p1, p2, p3 ] = [ P[ Math.max( 0, k - 1 ) ], P[ k ], P[ k + 1 ], P[ Math.min( P.length - 1, k + 2 ) ] ];
		const [ x, z ] = [ 0, 2 ].map( ( i ) => 0.5 * ( 2 * p1[ i ] + ( p2[ i ] - p0[ i ] ) * t + ( 2 * p0[ i ] - 5 * p1[ i ] + 4 * p2[ i ] - p3[ i ] ) * t * t + ( 3 * p1[ i ] - p0[ i ] - 3 * p2[ i ] + p3[ i ] ) * t * t * t ) );
		pts.push( [ x, groundAt( x, z ) + 0.07, z ] );

	}

	chain( b, pts, { skip: ( d ) => noise2( d * 0.45, 7.7 ) < 0.3 } );
	const e = P[ P.length - 1 ], y = groundAt( e[ 0 ], e[ 2 ] ), was = P[ P.length - 2 ], dl = Math.hypot( was[ 0 ] - e[ 0 ], was[ 2 ] - e[ 2 ] ), dx = ( was[ 0 ] - e[ 0 ] ) / dl, dz = ( was[ 2 ] - e[ 2 ] ) / dl;
	anchor( b, [ e[ 0 ] - dx * 0.8, y + 0.42, e[ 2 ] - dz * 0.8 ], { along: [ - dz * 0.75, 0.66, dx * 0.75 ], up: [ dx, 0, dz ], out: [ dz * 0.66, 0.75, - dx * 0.66 ] }, 1.25 );

	const g = b.geometry();
	g.computeVertexNormals();
	const A3 = ( n ) => g.attributes[ n ].array, N = A3( 'normal' );
	for ( let i = 0; i < N.length; i += 3 ) if ( N[ i ] ** 2 + N[ i + 1 ] ** 2 + N[ i + 2 ] ** 2 < 0.5 ) N.set( [ 0, 1, 0 ], i );
	return { position: A3( 'position' ), normal: N, color: A3( 'color' ), uv: A3( 'uv' ), meta: A3( 'aMeta' ), index: g.index.array };

}
