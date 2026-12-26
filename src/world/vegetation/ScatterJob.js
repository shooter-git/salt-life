import { TerrainData } from '../TerrainData.js';
import { groundAsItWas } from '../terrain/ChangedGround.js';
import { drain, grassMaskSteps, scatterSteps, VegSite } from './Scatter.js';

// (M22) The plants' placing as a job for a worker (ScatterWorker), begun as soon as the village stands and done while the page
// makes the rocks, the sea and the boat: it was 3 s of the load on a desktop, 5 on a laptop. The same plants to the bit
// as placed on the page, from the same code (Scatter.js), on copies of what it reads.
//   plantsInput( ... ) -> { input, transfer }   the ground as it was before anything was cut into it, and what's kept clear
//   placePlants( input ) -> { plants, mask }    where they all are (packed), and the grass's map ({ data, res })
//   unpacked( plants ) -> scatterSteps' records

export function plantsInput( { terrain, obstacles, detail, seed, ferns, grass } ) {

	const ground = groundAsItWas( terrain );
	return {
		input: { ground, obstacles, detail: { width: detail.width, data: detail.data }, seed, ferns, grass },
		transfer: [ ground.heights, ground.rock, ground.sand, ground.path, ground.gully, ground.scarp ].filter( Boolean ).map( ( a ) => a.buffer ),
	};

}

export function placePlants( { ground, obstacles, detail, seed, ferns, grass } ) {

	const site = new VegSite( Object.assign( Object.create( TerrainData.prototype ), ground ), { ...obstacles, detail } );
	return { plants: packed( drain( scatterSteps( site, seed, { ferns } ) ) ), mask: grass ? drain( grassMaskSteps( site ) ) : null };

}

// 65,000 plants of eleven numbers each: as arrays of numbers they're handed over, not copied object by object
function packed( recs ) {

	return Object.entries( recs ).map( ( [ name, list ] ) => {

		if ( ! Array.isArray( list ) || ! list.length ) return { name, list };
		const keys = Object.keys( list[ 0 ] ), n = keys.length, data = new Float64Array( list.length * n );
		list.forEach( ( p, i ) => {

			for ( let k = 0; k < n; k ++ ) data[ i * n + k ] = p[ keys[ k ] ];

		} );
		return { name, keys, data };

	} );

}

export function unpacked( plants ) {

	const recs = {};
	for ( const { name, list, keys, data } of plants ) {

		if ( ! data ) {

			recs[ name ] = list;
			continue;

		}

		const n = keys.length, out = recs[ name ] = new Array( data.length / n );
		for ( let i = 0; i < out.length; i ++ ) {

			const p = out[ i ] = {};
			for ( let k = 0; k < n; k ++ ) p[ keys[ k ] ] = data[ i * n + k ];

		}

	}

	return recs;

}

export const plantsTransfer = ( { plants, mask } ) => [ ...plants.filter( ( p ) => p.data ).map( ( p ) => p.data.buffer ), ...( mask ? [ mask.data.buffer ] : [] ) ];
