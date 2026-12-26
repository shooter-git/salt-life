import { placePlants, plantsTransfer } from './ScatterJob.js';

// (M22) Places the plants off the page's thread (ScatterJob)
self.onmessage = ( e ) => {

	try {

		const out = placePlants( e.data );
		self.postMessage( { out }, plantsTransfer( out ) );

	} catch ( error ) {

		self.postMessage( { error: String( error && error.stack || error ) } );

	}

};
