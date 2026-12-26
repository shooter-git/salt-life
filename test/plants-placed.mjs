// (M22) The ground the plants are placed from, quicker (terrain/ChangedGround.js), and how far a spot is from the nearest building or
// boardwalk (VegSite.obstacleDist, by cell): each against the long way round, on both bakes, the same to the last bit. One plant put
// anywhere else moves every one after it (they're all placed from one random stream).
//   node test/plants-placed.mjs
import { readFileSync } from 'node:fs';

const { decodeIsland } = await import( '../src/world/terrain/IslandDecode.js' );
const { TerrainData } = await import( '../src/world/TerrainData.js' );
const { asItWas } = await import( '../src/world/terrain/ChangedGround.js' );
const { VegSite } = await import( '../src/world/vegetation/Scatter.js' );
let failed = 0;
const ok = ( c, s ) => {

	console.log( ( c ? 'ok   ' : 'FAIL ' ) + s );
	if ( ! c ) failed ++;

};

let s = 7;
const rnd = () => ( s = ( Math.imul( s, 1664525 ) + 1013904223 ) >>> 0 ) / 4294967296;
for ( const bake of [ 'island.bin', 'island-1024.bin' ] ) {

	const T = new TerrainData( 7, decodeIsland( new Uint8Array( readFileSync( new URL( `../public/world/${ bake }`, import.meta.url ) ) ) ) );
	const quick = asItWas( T ), half = T.size / 2, cut = [ ...T._uncut.keys() ];
	let wrong = 0, near = 0, changed = 0;
	const N = 200000, slow = Object.create( T.uncut, { changedNear: { value: null } } ), footprints = [], paths = [];
	// (half of them all over, half about where it's been cut)
	const spot = ( n ) => {

		if ( n % 2 ) return [ ( rnd() * 2 - 1 ) * half * 1.02, ( rnd() * 2 - 1 ) * half * 1.02 ];
		const k = cut[ Math.floor( rnd() * cut.length ) ];
		return [ T.origin + ( k % T.res + rnd() * 4 - 1.5 ) * T.texel, T.origin + ( Math.floor( k / T.res ) + rnd() * 4 - 1.5 ) * T.texel ];

	};

	for ( let n = 0; n < 40; n ++ ) footprints.push( { x: 40 + rnd() * 120 - 60, z: - 110 + rnd() * 120 - 60, r: 1 + rnd() * 6 } );
	for ( let n = 0; n < 6; n ++ ) paths.push( { points: Array.from( { length: 9 }, ( _, k ) => [ 20 + k * 6 + rnd() * 4, - 150 + n * 14 + rnd() * 6 ] ), width: 1.4 + rnd() } );
	const a = new VegSite( quick, { footprints, paths } ), b = new VegSite( slow, { footprints, paths } );
	const masks = [ 'rock', 'sand', 'path', 'gully', 'scarp' ];
	for ( let n = 0; n < N; n ++ ) {

		const [ x, z ] = spot( n );
		if ( quick.heightAt( x, z ) !== T.uncut.heightAt( x, z ) ) wrong ++;
		if ( T.uncut.heightAt( x, z ) !== T.heightAt( x, z ) ) changed ++;
		if ( quick.changedNear( Math.floor( ( x - T.origin ) / T.texel - 0.5 ), Math.floor( ( z - T.origin ) / T.texel - 0.5 ) ) ) near ++;
		const m = T[ masks[ n % masks.length ] ];
		if ( a._mask( m, x, z ) !== b._mask( m, x, z ) ) wrong ++;

	}

	ok( wrong === 0 && changed > 1000, `${ bake }: ${ N } spots, the height and a mask at each as uncut has them (${ changed } on ground that's changed, ${ near } looked up, ${ wrong } wrong)` );

	// every building and boardwalk asked, as it was
	const every = ( x, z ) => {

		const B = a.obstacleBounds;
		if ( x < B.x0 - 25 || x > B.x1 + 25 || z < B.z0 - 25 || z > B.z1 + 25 ) return 1e9;
		return Math.min( ...a.footprints.map( ( f ) => Math.hypot( x - f.x, z - f.z ) - f.r ), ...a.segments.map( ( g ) => a._offSegment( g, x, z ) ) );

	};

	let off = 0, asked = 0;
	for ( let n = 0; n < 40000; n ++ ) {

		const x = 40 + ( rnd() * 2 - 1 ) * 130, z = - 100 + ( rnd() * 2 - 1 ) * 130;
		if ( a.obstacleDist( x, z ) !== every( x, z ) ) off ++;
		const q = a._nearest( x, z );
		asked += q.F.length + q.G.length;

	}

	ok( off === 0, `${ bake }: 40,000 spots, as far from the nearest of ${ a.footprints.length } buildings and ${ a.segments.length } pieces of boardwalk, ${ ( asked / 40000 ).toFixed( 1 ) } of them asked at each (${ off } wrong)` );

}

console.log( failed ? `${ failed } failed` : 'all passed' );
process.exit( failed ? 1 : 0 );
