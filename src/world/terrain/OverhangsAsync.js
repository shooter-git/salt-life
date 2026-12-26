import { classicWorker } from '../../core/ClassicWorker.js';
import OverhangWorker from './OverhangWorker.js?worker&inline';

// (M22) The overhangs' and the sea caves' shapes made in a worker (terrain/Overhangs.js: overhangData), on the ground as it is now
// -> a promise of them for the rocks to put together (Rocks' `made`), or of null: to be made on the page.
//   sites: [ { site, opts } ], as buildOverhang takes them. (Not in Rocks.js: Node, for the tests, has no such import)
export function overhangsMade( terrain, sites ) {

	return new Promise( ( resolve, reject ) => {

		const worker = classicWorker( OverhangWorker ), T = terrain;
		worker.onmessage = ( e ) => {

			worker.terminate();
			if ( e.data.error ) reject( new Error( e.data.error ) );
			else resolve( e.data.made );

		};

		worker.onerror = ( e ) => {

			worker.terminate();
			reject( e );

		};

		worker.postMessage( { sites, ground: { res: T.res, texel: T.texel, origin: T.origin, size: T.size, heights: T.heights } } );

	} ).catch( ( e ) => {

		console.warn( 'Rocks: the overhangs made on the page (no worker)', e && e.message );
		return null;

	} );

}
