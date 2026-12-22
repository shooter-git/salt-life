import { LoadingManager } from '../engine/index.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { gltfLoader } from '@allthespaces/portal/three';

// Models whose textures stay compressed on the graphics card (KTX2, Basis Universal: tools/characters/ktx2.mjs), at a quarter
// of the memory or less. The transcoder (basis/README.md) turns them into the card's own format in a worker.
//
//   loadCompressed( url, renderer ) -> the glTF, or it fails: for a card with none of the formats, a transcoder that can't run
//     or doesn't answer, or a texture that doesn't read. (GLTFLoader alone would give the model without its textures.)
//
// Loaded on demand (import()): none of it's wanted before ready, nor on low.

const FILES = {
	'basis_transcoder.js': new URL( './basis/basis_transcoder.js', import.meta.url ).href,
	'basis_transcoder.wasm': new URL( './basis/basis_transcoder.wasm', import.meta.url ).href,
};
const PATH = 'basis-transcoder/'; // (only a name: KTX2Loader asks for PATH + the file)
const TIMEOUT = 60000; // ms for a model's textures: far more than they take, the first draws' stalls included

let shared = null, using = 0;

// one loader for the models loading now, its workers let go once they're in
function take( renderer ) {

	if ( ! shared ) {

		const manager = new LoadingManager();
		manager.setURLModifier( ( url ) => url.startsWith( PATH ) ? FILES[ url.slice( PATH.length ) ] : url );
		shared = new KTX2Loader( manager ).setTranscoderPath( PATH ).setWorkerLimit( 2 ).detectSupport( renderer );

	}

	using ++;
	return shared;

}

function letGo() {

	if ( -- using ) return;
	shared.dispose();
	shared = null;

}

export async function loadCompressed( url, renderer ) {

	const ktx2 = take( renderer );
	let timer = 0;
	try {

		const c = ktx2.workerConfig;
		// (on a card with none of these it would go up uncompressed, at four times what the 512² copy takes)
		if ( ! ( c.astcSupported || c.bptcSupported || c.etc2Supported || c.dxtSupported ) ) throw new Error( 'no compressed textures on this graphics card' );
		const loading = gltfLoader().setKTX2Loader( ktx2 ).loadAsync( url ).then( ( gltf ) => {

			gltf.scene.traverse( ( o ) => {

				if ( o.isMesh ) for ( const m of [ o.material ].flat() ) if ( ! m.map || ! m.map.isCompressedTexture ) throw new Error( `${ m.name }: its textures didn't load` );

			} );
			return gltf;

		} );
		return await Promise.race( [ loading, new Promise( ( _, no ) => timer = setTimeout( () => no( new Error( 'its textures took too long' ) ), TIMEOUT ) ) ] );

	} finally {

		clearTimeout( timer );
		letGo();

	}

}
