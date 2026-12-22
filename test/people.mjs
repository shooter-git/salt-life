// The people's models at their two sizes (tools/characters): each has its 512² copy, the same mesh, skin and clips byte for
// byte for the islanders (tools/characters/ktx2.mjs), only the textures bigger and compressed; and which one each tier asks for,
// the 512² one where the compressed one fails (App.loadPersonModel).
//   node test/people.mjs
import { existsSync, readFileSync } from 'node:fs';

let failed = 0;
const check = ( ok, what ) => {

	console.log( ( ok ? 'ok   ' : 'FAIL ' ) + what );
	if ( ! ok ) failed ++;

};

const file = ( name ) => new URL( `../public/models/characters/${ name }.glb`, import.meta.url );
function read( name ) {

	const b = readFileSync( file( name ) ), n = b.readUInt32LE( 12 ), gltf = JSON.parse( b.subarray( 20, 20 + n ) ), at = 28 + n;
	const view = ( i ) => {

		const v = gltf.bufferViews[ i ], from = at + ( v.byteOffset || 0 );
		return b.subarray( from, from + v.byteLength );

	};

	return { gltf, view, images: new Map( gltf.images.map( ( i ) => [ i.bufferView, i ] ) ) };

}

// a KTX2's, JPEG's or PNG's width, and a KTX2's compression (KTX2: Basis' colour model, 163 ETC1S or 166 UASTC) and mipmaps
function size( d ) {

	if ( d[ 0 ] === 0xab ) return { width: d.readUInt32LE( 20 ), levels: d.readUInt32LE( 40 ), model: d[ d.readUInt32LE( 48 ) + 12 ] };
	if ( d[ 0 ] === 0x89 ) return { width: d.readUInt32BE( 16 ) };
	for ( let i = 2; i < d.length; i += 2 + d.readUInt16BE( i + 2 ) ) if ( d[ i + 1 ] >= 0xc0 && d[ i + 1 ] <= 0xc2 ) return { width: d.readUInt16BE( i + 7 ) };
	return { width: 0 };

}

for ( const n of [ 'joe', 'marta', 'pearl' ] ) check( existsSync( file( n ) ) && existsSync( file( n + '-512' ) ), `${ n }: both sizes` );
for ( const n of [ 'player-m1', 'player-m2', 'player-f1', 'player-f2' ] ) {

	const a = read( n ), b = read( n + '-512' );
	let same = a.gltf.bufferViews.length === b.gltf.bufferViews.length;
	for ( let i = 0; same && i < a.gltf.bufferViews.length; i ++ ) if ( ! a.images.has( i ) ) same = a.view( i ).equals( b.view( i ) );
	check( same, `${ n }: the same mesh, skin and clips at both sizes` );
	const big = [ ...a.images ].map( ( [ v, i ] ) => ( { name: i.name, ...size( a.view( v ) ) } ) ), small = [ ...b.images.keys() ].map( ( v ) => size( b.view( v ) ).width );
	check( big.every( ( i ) => i.width === ( i.name.endsWith( '_orm' ) ? 512 : 1024 ) ) && small.every( ( w ) => w === 512 ), `${ n }: 1024² (the roughness 512²), and 512² throughout` );
	check( a.gltf.images.every( ( i ) => i.mimeType === 'image/ktx2' ) && big.every( ( i ) => i.model === ( i.name.endsWith( '_normal' ) ? 166 : 163 ) && i.levels === Math.log2( i.width ) + 1 ), `${ n }: compressed (the normal maps the finer way), with all their mipmaps` );
	check( a.gltf.textures.every( ( t ) => t.source === undefined && t.extensions.KHR_texture_basisu ) && a.gltf.extensionsRequired.includes( 'KHR_texture_basisu' ), `${ n }: said to be` );

}

// (App itself wants a page: its rule read from the source, with loaders that say what they were asked for)
const src = readFileSync( new URL( '../src/App.js', import.meta.url ), 'utf8' ), body = src.match( /\tasync loadPersonModel\( url \) \{([\s\S]*?)\n\t\}/ )[ 1 ].replace( /await import\([^)]*\)/, 'compressed' );
const load = ( tier, n, fails = false ) => new ( Object.getPrototypeOf( async () => {} ).constructor )( 'url', 'gltfLoader', 'compressed', 'console', body ).call(
	{ tier }, `models/characters/${ n }.glb`,
	() => ( { loadAsync: async ( u ) => u.split( '/' ).pop() } ),
	{ loadCompressed: async ( u ) => { if ( fails ) throw new Error( 'no' ); return u.split( '/' ).pop() + ' compressed'; } },
	{ warn() {} } );
check( await load( 'low', 'joe' ) === 'joe-512.glb' && await load( 'low', 'player-m1' ) === 'player-m1-512.glb', 'low: everyone at 512², nothing compressed' );
for ( const tier of [ 'mid', 'high' ] ) {

	check( await load( tier, 'joe' ) === 'joe.glb' && await load( tier, 'player-m1' ) === 'player-m1.glb compressed', `${ tier }: everyone at 1024², the islanders compressed` );
	check( await load( tier, 'player-m1', true ) === 'player-m1-512.glb', `${ tier }: an islander's 512² copy where the compressed one fails` );

}

console.log( failed ? `${ failed } failed` : 'all passed' );
process.exit( failed ? 1 : 0 );
