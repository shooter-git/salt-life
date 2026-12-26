#!/usr/bin/env node
// (M22) The villagers' ways between their places (game/Villagers.js), worked out once from the real village and kept in
// game/VillagerWays.js, so nothing looks for a path while the game runs. In the running game: what a walker's body clears (its own
// colliders) and climbs, on a 25 cm grid; the shortest way between each two places, keeping to the boardwalk, the paths and the pier
// where there's one and a little clear of what stands about; then its corners alone.
//   npx vite --port 5317 --strictPort &
//   node --import ./tools/on-gpu.mjs tools/villagers/ways.mjs [port]
// Run it again when the village, the pier or a place in SPOTS moves. (Playwright is All the Spaces' checkout's, as the other tools')
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ATS = process.env.ALL_THE_SPACES || fileURLToPath( new URL( '../../../all-the-spaces', import.meta.url ) );
const { chromium } = await import( `${ ATS }/node_modules/playwright/index.mjs` );
const { SPOTS, legs } = await import( '../../src/game/Villagers.js' );
const [ port = '5317' ] = process.argv.slice( 2 );
const b = await chromium.launch( { args: [ '--use-angle=swiftshader' ] } ), p = await b.newPage( { viewport: { width: 640, height: 360 } } );
p.on( 'pageerror', ( e ) => console.log( 'pageerror', e.message ) );
await p.goto( `http://127.0.0.1:${ port }/?tier=low&weather=fair&hour=10&fullsea&gpupath` );
await p.waitForFunction( () => window.__app && window.__app._started, null, { timeout: 300000 } );
const got = await p.evaluate( ( { SPOTS, list } ) => {

	const a = window.__app, T = a.terrainData, C = a.colliders || a.player.colliders, v = a.camera.position.clone();
	const x0 = 0, z0 = - 122, s = 0.25, W = 400, H = 664, N = W * H;
	const y = new Float32Array( N ), cost = new Float32Array( N );
	for ( let j = 0; j < H; j ++ ) for ( let i = 0; i < W; i ++ ) {

		const x = x0 + i * s, z = z0 + j * s, t = T.heightAt( x, z ), k = j * W + i;
		const g = C.groundHeightAt( x, z, Math.max( t, 0 ) + 2.9 );
		y[ k ] = Math.max( t, g );
		const clear = ( r ) => {

			v.set( x, y[ k ] + 0.05, z );
			C.resolveCapsule( v, r, 1.7, 0.35 );
			return Math.hypot( v.x - x, v.z - z ) < 0.02;

		};
		// (the sea and its edge: no; a body's width clear of things; dearer off the boards, and close by something)
		cost[ k ] = y[ k ] < 0.45 || ! clear( 0.3 ) ? 0 : ( g > t + 0.08 ? 1 : 1.7 ) * ( clear( 0.55 ) ? 1 : 1.8 );

	}

	// (well clear of a step's or a deck's edge: they'd be half off it)
	for ( let k = W; k < N - W; k ++ ) if ( cost[ k ] && [ 1, - 1, W, - W ].some( ( d ) => y[ k ] - y[ k + d ] > 0.3 ) ) cost[ k ] *= 4;

	const cell = ( [ x, z ] ) => {

		// (the nearest there's room at: a place may be right up against what they're working at)
		let best = - 1, d = 1.5;
		for ( let k = 0; k < N; k ++ ) if ( cost[ k ] ) {

			const e = Math.hypot( x0 + ( k % W ) * s - x, z0 + Math.floor( k / W ) * s - z );
			if ( e < d ) { d = e; best = k; }

		}

		return best;

	};
	const find = ( A, B ) => {

		const g = new Float32Array( N ).fill( Infinity ), from = new Int32Array( N ).fill( - 1 ), heap = [ [ 0, A ] ];
		g[ A ] = 0;
		const bx = B % W, bz = Math.floor( B / W ), h = ( k ) => Math.hypot( k % W - bx, Math.floor( k / W ) - bz );
		const push = ( e ) => { heap.push( e ); for ( let i = heap.length - 1; i > 0; ) { const q = ( i - 1 ) >> 1; if ( heap[ q ][ 0 ] <= heap[ i ][ 0 ] ) break; [ heap[ q ], heap[ i ] ] = [ heap[ i ], heap[ q ] ]; i = q; } };
		const pop = () => { const top = heap[ 0 ], last = heap.pop(); if ( heap.length ) { heap[ 0 ] = last; for ( let i = 0; ; ) { let m = i; for ( const c of [ 2 * i + 1, 2 * i + 2 ] ) if ( c < heap.length && heap[ c ][ 0 ] < heap[ m ][ 0 ] ) m = c; if ( m === i ) break; [ heap[ m ], heap[ i ] ] = [ heap[ i ], heap[ m ] ]; i = m; } } return top; };
		const done = new Uint8Array( N );
		while ( heap.length ) {

			const [ , k ] = pop();
			if ( done[ k ] ) continue;
			done[ k ] = 1;
			if ( k === B ) break;
			for ( let dz = - 1; dz <= 1; dz ++ ) for ( let dx = - 1; dx <= 1; dx ++ ) {

				const i = k % W + dx, j = Math.floor( k / W ) + dz, q = j * W + i;
				if ( ( ! dx && ! dz ) || i < 0 || j < 0 || i >= W || j >= H || ! cost[ q ] || Math.abs( y[ q ] - y[ k ] ) > 0.42 ) continue;
				const e = g[ k ] + Math.hypot( dx, dz ) * ( cost[ q ] + cost[ k ] ) / 2;
				if ( e < g[ q ] ) { g[ q ] = e; from[ q ] = k; push( [ e + h( q ), q ] ); }

			}

		}

		if ( from[ B ] < 0 && A !== B ) return null;
		const out = [];
		for ( let k = B; k >= 0; k = from[ k ] ) out.push( [ x0 + ( k % W ) * s, z0 + Math.floor( k / W ) * s ] );
		return out.reverse();

	};
	const ways = {};
	for ( const [ f, t ] of list ) {

		const A = SPOTS[ f ], B = SPOTS[ t ], way = find( cell( [ A.x, A.z ] ), cell( [ B.x, B.z ] ) );
		ways[ `${ f }>${ t }` ] = way && [ [ A.x, A.z ], ...way, [ B.x, B.z ] ];

	}

	return { ways };

}, { SPOTS, list: legs() } );
await b.close();

// its corners: the points that leave the rest within 12 cm of the line, after the grid's steps are smoothed out of it
const smooth = ( w ) => {

	let q = w;
	for ( let n = 0; n < 6; n ++ ) q = q.map( ( p, i ) => ( i < 2 || i > q.length - 3 ? p : [ ( q[ i - 1 ][ 0 ] + p[ 0 ] * 2 + q[ i + 1 ][ 0 ] ) / 4, ( q[ i - 1 ][ 1 ] + p[ 1 ] * 2 + q[ i + 1 ][ 1 ] ) / 4 ] ) );
	return q;

};
const thin = ( w, e ) => {

	if ( w.length < 3 ) return w;
	const [ a, z ] = [ w[ 0 ], w[ w.length - 1 ] ], l = Math.hypot( z[ 0 ] - a[ 0 ], z[ 1 ] - a[ 1 ] ) || 1e-6;
	let far = 0, at = 0;
	for ( let i = 1; i < w.length - 1; i ++ ) {

		const d = l > 0.01 ? Math.abs( ( w[ i ][ 0 ] - a[ 0 ] ) * ( z[ 1 ] - a[ 1 ] ) - ( w[ i ][ 1 ] - a[ 1 ] ) * ( z[ 0 ] - a[ 0 ] ) ) / l : Math.hypot( w[ i ][ 0 ] - a[ 0 ], w[ i ][ 1 ] - a[ 1 ] );
		if ( d > far ) { far = d; at = i; }

	}

	return far > e ? [ ...thin( w.slice( 0, at + 1 ), e ).slice( 0, - 1 ), ...thin( w.slice( at ), e ) ] : [ a, z ];

};
const lines = [];
let missing = 0;
for ( const [ k, w ] of Object.entries( got.ways ) ) {

	if ( ! w ) { console.log( 'NO WAY', k ); missing ++; continue; }
	const t = thin( smooth( w ), 0.12 ).map( ( [ x, z ] ) => [ Math.round( x * 100 ) / 100, Math.round( z * 100 ) / 100 ] );
	const m = t.reduce( ( n, p, i ) => n + ( i ? Math.hypot( p[ 0 ] - t[ i - 1 ][ 0 ], p[ 1 ] - t[ i - 1 ][ 1 ] ) : 0 ), 0 );
	console.log( `${ k }: ${ m.toFixed( 0 ) } m, ${ t.length } points` );
	lines.push( `	'${ k }': [ ${ t.map( ( [ x, z ] ) => `[ ${ String( x ).replace( '-', '- ' ) }, ${ String( z ).replace( '-', '- ' ) } ]` ).join( ', ' ) } ],` );

}

if ( ! missing ) writeFileSync( new URL( '../../src/game/VillagerWays.js', import.meta.url ), `// (M22) The villagers' ways between their places (Villagers.js), as [ x, z ] corners: made by tools/villagers/ways.mjs, not by hand\nexport const WAYS = {\n${ lines.join( '\n' ) }\n};\n` );
process.exit( missing ? 1 : 0 );
