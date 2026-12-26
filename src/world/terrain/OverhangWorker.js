import { TerrainData } from '../TerrainData.js';
import { overhangData, overhangTransfer } from './Overhangs.js';

// (M22) Makes the overhangs' and the sea caves' first shapes off the page's thread as the island loads (OverhangsAsync.js)
self.onmessage = ( e ) => {

	try {

		const { sites, ground } = e.data, terrain = Object.assign( Object.create( TerrainData.prototype ), ground );
		const made = sites.map( ( { site, opts } ) => overhangData( site, terrain, opts ) );
		self.postMessage( { made }, overhangTransfer( made ) );

	} catch ( error ) {

		self.postMessage( { error: String( error && error.stack || error ) } );

	}

};
