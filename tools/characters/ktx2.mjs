// A copy of a character's .glb with its textures at 1024² and compressed for the graphics card (KTX2, Basis Universal), and
// nothing else changed: the same mesh, skin and clips, byte for byte. Each image is replaced by the file of its name in
// <tex dir> (textures.sh's output).
//   node tools/characters/ktx2.mjs <in.glb> <tex dir> <out.glb>
// The colours, the hair and the roughness as ETC1S (small, half a byte to a byte a pixel on the card); the normal maps as UASTC
// (a byte: ETC1S's blocks show in the light), as All the Spaces has its rooms' textures. The encoder (ktx2-encoder, MIT) and
// sharp are its checkout's (../all-the-spaces, or ALL_THE_SPACES).
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ATS = process.env.ALL_THE_SPACES || fileURLToPath( new URL( '../../../all-the-spaces', import.meta.url ) );
const sharp = createRequire( join( ATS, 'packages/qa-browser/package.json' ) )( 'sharp' );
const { encodeToKTX2 } = await import( pathToFileURL( join( ATS, 'packages/space-builder/node_modules/ktx2-encoder/dist/node/index.js' ) ) );
const [ src, tex, out ] = process.argv.slice( 2 );

async function encode( name, mime ) {

	const file = join( tex, name + ( mime === 'image/png' ? '.png' : '.jpg' ) );
	const { data, info } = await sharp( file ).ensureAlpha().raw().toBuffer( { resolveWithObject: true } );
	const normal = name.endsWith( '_normal' ), srgb = ! normal && ! name.endsWith( '_orm' );
	const log = console.log;
	console.log = () => {}; // (the encoder tells of every mipmap)
	const ktx = await encodeToKTX2( new Uint8Array( data ), {
		...( normal ? { isUASTC: true, uastcLDRQualityLevel: 2, needSupercompression: true } : { isUASTC: false, qualityLevel: 255, compressionLevel: 2 } ),
		isNormalMap: normal, isPerceptual: srgb, isSetKTX2SRGBTransferFunc: srgb, generateMipmap: true, enableDebug: false,
		imageDecoder: async () => ( { width: info.width, height: info.height, data: new Uint8Array( data ) } ),
	} );
	console.log = log;
	console.log( `  ${ name } ${ info.width }² ${ ( ktx.length / 1024 ).toFixed( 0 ) } KB` );
	return Buffer.from( ktx );

}

const b = readFileSync( src ), n = b.readUInt32LE( 12 ), gltf = JSON.parse( b.subarray( 20, 20 + n ) ), body = b.subarray( 28 + n );
const fresh = new Map();
for ( const image of gltf.images ) {

	fresh.set( image.bufferView, await encode( image.name, image.mimeType ) );
	image.mimeType = 'image/ktx2';

}

for ( const t of gltf.textures ) {

	t.extensions = { KHR_texture_basisu: { source: t.source } };
	delete t.source;

}

for ( const k of [ 'extensionsUsed', 'extensionsRequired' ] ) gltf[ k ] = [ ...( gltf[ k ] || [] ), 'KHR_texture_basisu' ];
const parts = [];
let at = 0;
const put = ( d ) => { parts.push( d ); at += d.length; }, pad = () => at % 4 && put( Buffer.alloc( 4 - at % 4 ) );
for ( const [ i, v ] of [ ...gltf.bufferViews.entries() ].sort( ( p, q ) => ( p[ 1 ].byteOffset || 0 ) - ( q[ 1 ].byteOffset || 0 ) ) ) {

	const from = v.byteOffset || 0, d = fresh.get( i ) || body.subarray( from, from + v.byteLength );
	pad();
	v.byteOffset = at;
	v.byteLength = d.length;
	put( d );

}

pad();
gltf.buffers[ 0 ].byteLength = at;
let json = Buffer.from( JSON.stringify( gltf ) );
json = Buffer.concat( [ json, Buffer.alloc( ( 4 - json.length % 4 ) % 4, 0x20 ) ] );
const head = Buffer.alloc( 20 ), bin = Buffer.alloc( 8 );
head.write( 'glTF' );
head.writeUInt32LE( 2, 4 );
head.writeUInt32LE( 28 + json.length + at, 8 );
head.writeUInt32LE( json.length, 12 );
head.write( 'JSON', 16 );
bin.writeUInt32LE( at, 0 );
bin.write( 'BIN\0', 4 );
writeFileSync( out, Buffer.concat( [ head, json, bin, ...parts ] ) );
console.log( `${ out } ${ ( ( 28 + json.length + at ) / 1048576 ).toFixed( 2 ) } MB` );
process.exit( 0 );
