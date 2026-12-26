// (M22) The wreck's steel under Node (world/wreck/WreckSteel.js, WreckHoles.js): a ray meets the triangles that are drawn and
// goes through their holes, against every triangle tried in turn; a diver's kept out of the plating; what's packed for it.
//   node test/wreck.mjs    (against her drawn surface, on a graphics card: tools/wreck/rays.mjs)
import { Vector3, Ray, Triangle } from 'three';
import { WreckSteel, packSteel } from '../src/world/wreck/WreckSteel.js';
import { holeAt } from '../src/world/wreck/WreckHoles.js';
import { toWorld, toShip, SECTIONS } from '../src/world/wreck/WreckPlan.js';
import { wreckDebris } from '../src/world/wreck/WreckDebris.js';
import { Player } from '../src/player/Player.js';
import { wreckGeometries } from '../src/world/Wreck.js';

let failed = 0;
const check = ( ok, what ) => {

	console.log( ( ok ? 'ok   ' : 'FAIL ' ) + what );
	if ( ! ok ) failed ++;

};

let seed = 9;
const rng = () => ( ( seed = ( seed * 1664525 + 1013904223 ) >>> 0 ) / 4294967296 );
const parts = Object.values( wreckGeometries() ).map( ( g ) => ( { position: g.attributes.position.array, index: g.index.array, uv: g.attributes.uv.array, meta: g.attributes.aMeta.array } ) );
const debris = wreckDebris( ( x, z ) => - 5 + 0.03 * x % 1 );
parts.push( debris );
console.log( `     what lies about her: ${ debris.index.length / 3 } triangles` );
let t0 = performance.now();
const packed = packSteel( parts ), bytes = Object.values( packed ).reduce( ( s, a ) => s + a.byteLength, 0 ), ms = performance.now() - t0;
const S = new WreckSteel( packed );
console.log( `     ${ packed.I.length / 3 } triangles, ${ ( bytes / 1e6 ).toFixed( 2 ) } MB packed in ${ ms.toFixed( 0 ) } ms` );
check( bytes < 3.5e6, 'what it holds: under 3.5 MB, and only while the windward reef\'s here' );

{

	let off = 0;
	for ( const name of [ 'bow', 'stern' ] ) for ( let k = 0; k < 50; k ++ ) {

		const p = [ rng() * 40, rng() * 8 - 1, rng() * 8 - 4 ], q = toShip( name, ...toWorld( name, ...p ) );
		off = Math.max( off, ...p.map( ( v, i ) => Math.abs( v - q[ i ] ) ) );

	}

	check( off < 1e-9, 'from the ship to the world and back' );

}

// ---- the tree against every triangle
{

	const ray = new Ray(), tri = new Triangle(), p = new Vector3(), b = new Vector3(), a = new Vector3(), bary = new Vector3();
	const slow = ( a, c ) => {

		const len = a.distanceTo( c );
		ray.origin.copy( a );
		ray.direction.subVectors( c, a ).normalize();
		let best = Infinity;
		for ( const g of parts ) for ( let t = 0; t < g.index.length; t += 3 ) {

			const [ i, j, k ] = [ g.index[ t ], g.index[ t + 1 ], g.index[ t + 2 ] ];
			tri.a.fromArray( g.position, i * 3 );
			tri.b.fromArray( g.position, j * 3 );
			tri.c.fromArray( g.position, k * 3 );
			if ( ! ray.intersectTriangle( tri.a, tri.b, tri.c, false, p ) ) continue;
			const d = p.distanceTo( a );
			if ( d > len || d >= best || ! tri.getBarycoord( p, bary ) ) continue;
			const mix = ( A, n, c ) => A[ i * n + c ] * bary.x + A[ j * n + c ] * bary.y + A[ k * n + c ] * bary.z;
			if ( holeAt( mix( g.uv, 2, 0 ), mix( g.uv, 2, 1 ), g.meta[ i * 3 ], mix( g.meta, 3, 1 ), mix( g.meta, 3, 2 ), p.y ) > 0.5 ) continue;
			best = d;

		}

		return best;

	};
	let apart = 0, met = 0;
	const N = 160;
	for ( let k = 0; k < N; k ++ ) {

		const name = k % 2 ? 'bow' : 'stern', s = SECTIONS[ name ], at = () => toWorld( name, s.x0 - 3 + rng() * ( s.x1 - s.x0 + 6 ), rng() * 7, ( rng() - 0.5 ) * 12 );
		a.set( ...at() );
		b.set( ...at() );
		const d = slow( a, b ), h = S.hit( a, b ) * a.distanceTo( b );
		if ( Number.isFinite( d ) ) met ++;
		if ( Number.isFinite( d ) !== Number.isFinite( h ) || Number.isFinite( d ) && Math.abs( d - h ) > 0.002 ) apart ++;

	}

	check( apart === 0 && met > N * 0.4, `${ N } rays anywhere about her: the same surface as with every triangle tried (${ met } met steel)` );
	t0 = performance.now();
	for ( let k = 0; k < 20000; k ++ ) S.hit( a.set( ...toWorld( 'stern', rng() * 20, rng() * 7, - 7 ) ), b.set( ...toWorld( 'stern', rng() * 20, rng() * 7, 7 ) ) );
	console.log( `     ${ ( ( performance.now() - t0 ) / 20 ).toFixed( 1 ) } us a ray` );

}

// ---- a diver: swum hard at her from all round, never through a plate
{

	const p = new Vector3(), from = new Vector3(), v = new Vector3();
	let through = 0, inside = 0;
	for ( let k = 0; k < 400; k ++ ) {

		const name = k % 2 ? 'bow' : 'stern', s = SECTIONS[ name ], x = s.x0 + rng() * ( s.x1 - s.x0 );
		p.set( ...toWorld( name, x, 0.6 + rng() * 5, ( k & 2 ? 1 : - 1 ) * 7 ) );
		if ( ! S.clear( p.x, p.y, p.z, 0.33 ) ) continue;
		v.set( ...toWorld( name, x + rng() * 4 - 2, 1 + rng() * 2, 0 ) ).sub( p ).setLength( 3 / 30 );
		for ( let t = 0; t < 120; t ++ ) {

			from.copy( p );
			p.add( v );
			Player.prototype.offSteel.call( null, S, p, from, [ 0 ] );
			if ( S.hit( from, p ) < 1 ) through ++;

		}

		if ( ! S.clear( p.x, p.y, p.z, 0.2 ) ) inside ++;

	}

	check( through === 0 && inside === 0, 'a diver kicking hard at her for 4 s, 400 times over: never through her steel, nor in it' );

}

console.log( failed ? `${ failed } failed` : 'all passed' );
process.exit( failed ? 1 : 0 );
