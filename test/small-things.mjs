// (M22) low: things put in order of size, and the smallest left out from far off (world/SmallThings.js)

import { biggestFirst, drawnAt, SIZES } from '../src/world/SmallThings.js';

let fails = 0;
const ok = ( c, m ) => {

	console.log( `${ c ? 'ok  ' : 'FAIL' } ${ m }` );
	if ( ! c ) fails ++;

};

// quads `s` m across, one after another, four vertices each, as the village's builder puts them down
const position = [], index = [ 7, 7, 7 ], sizes = [ 0.05, 2, 0.15, 0.4, 1, 0.25, 0.05, 0.6 ];
sizes.forEach( ( s, k ) => {

	const v = k * 4, a = s / Math.SQRT2;
	position.push( k * 5, 0, 0, k * 5 + a, 0, 0, k * 5 + a, a, 0, k * 5, a, 0 );
	index.push( v, v + 1, v + 2, v, v + 2, v + 3 );

} );
index.push( 9, 9, 9 );
const I = new Uint32Array( index ), start = 3, count = sizes.length * 6;
const cuts = biggestFirst( I, new Float32Array( position ), start, count );
const order = [];
for ( let t = 0; t < sizes.length; t ++ ) order.push( sizes[ I[ start + t * 6 ] >> 2 ] );
ok( order.join() === '2,1,0.6,0.4,0.25,0.15,0.05,0.05', 'the biggest first, each kind in the order it was in' );
ok( I[ 0 ] === 7 && I[ I.length - 1 ] === 9, 'nothing outside its range touched' );
ok( [ ...I ].sort().join() === [ ...index ].sort().join(), 'every triangle still there' );
ok( cuts.length === SIZES.length && cuts.every( ( [ s, n ], k ) => n === 6 * sizes.filter( ( x ) => x >= SIZES[ k ] ).length ), 'how many there are of each size and over' );
ok( drawnAt( cuts, 0, count ) === count && drawnAt( cuts, 12, count ) === count, 'all of it close by' );
ok( drawnAt( cuts, 20, count ) === count - 12, 'not the smallest from 20 m' );
ok( drawnAt( cuts, 60, count ) === 24, 'none under 30 cm from 60 m' );
ok( drawnAt( cuts, 500, count ) === 12, 'the big ones however far' );
if ( fails ) process.exit( 1 );
