import { computeShoreField, fieldGround, shelter } from '../ShoreField.js';

// (M12) Solves another swell's shore field off the page's thread (a fast-marching solve: a few tenths
// of a second on a laptop, several on a phone): the island's own field's depths in, the new field's
// data back, transferred. (M13) At a sea level of its own (a storm surge's). (M14) Or a wind sea's, its lee
// taken out (`lee`: ShoreField.shelter).
self.onmessage = ( e ) => {

	try {

		const { ground, swellDir, seaLevel = 0, lee = false, keep = false } = e.data;
		const field = computeShoreField( fieldGround( ground ), { res: ground.res, swellDir, seaLevel } );
		// ((M14) a wind sea's: its lee taken out)
		if ( lee ) shelter( field, swellDir );
		// ((M16) its depths stay here: nothing's solved from them, only from the island's own)
		// ((M22) but its own, solved here too with a graphics card, as the island loads)
		if ( ! keep ) delete field.depth;
		self.postMessage( { field }, keep ? [ field.data.buffer, field.depth.buffer ] : [ field.data.buffer ] );

	} catch ( error ) {

		self.postMessage( { error: String( error && error.stack || error ) } );

	}

};
