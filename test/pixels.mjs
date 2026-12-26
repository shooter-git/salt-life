// (M22) how many of the screen's pixels are drawn (post/Pixels.js): fewer when frames are slow for having them to draw, by how
// long they take on a screen that shows them only at its own beat; all of them where they're not what's slow; and never to and fro

import { LEAST, Pixels } from '../src/post/Pixels.js';

let fails = 0;
const ok = ( c, m ) => {

	console.log( `${ c ? 'ok  ' : 'FAIL' } ${ m }` );
	if ( ! c ) fails ++;

};

// `secs` s of frames on a card taking `fixed` ms and `per` more a megapixel, and a processor taking `cpu`: two on their way at
// once, each shown at the next beat of a 60 Hz screen -> the scale and the frames a second in each five seconds
function run( P, full, { fixed, per, cpu, secs = 90 } ) {

	const beat = 1000 / 60, out = [];
	let t = 0, last = 0, seed = 7, done = 0, before = 0, n = 0, from = 0;
	const near = () => 1 + 0.06 * ( 2 * ( ( seed = seed * 16807 % 2147483647 ) / 2147483647 ) - 1 );
	while ( t < secs * 1000 ) {

		const c = t + cpu * near();
		const next = Math.max( c, done );
		before = done;
		done = Math.max( before, c ) + ( fixed + per * full / 1e6 * P.scale ** 2 ) * near();
		t = Math.max( Math.round( t / beat ) + 1, Math.ceil( next / beat - 1e-6 ) ) * beat;
		P.frame( t - last, t );
		last = t;
		n ++;
		if ( t - from > 5000 ) {

			out.push( { scale: P.scale, fps: n * 1000 / ( t - from ) } );
			n = 0;
			from = t;

		}

	}

	return out;

}

const BIG = 2560 * 1319, late = ( r ) => r.slice( 3 );
const made = ( full, o ) => {

	const P = new Pixels();
	P.fit( full );
	return run( P, full, o );

};

{

	const r = made( BIG, { fixed: 9, per: 5, cpu: 12 } );
	ok( r.every( ( x ) => x.scale === 1 ), 'a machine that keeps up draws every pixel' );

}

for ( const [ name, o ] of Object.entries( { 'at 16 to 20 a second': { fixed: 16, per: 11.5, cpu: 20 }, 'at 50 ms, on the beat': { fixed: 12, per: 11.5, cpu: 25 }, 'slower still': { fixed: 18, per: 13, cpu: 22 } } ) ) {

	const r = late( made( BIG, o ) );
	ok( r.every( ( x ) => x.fps > 27 && x.scale >= 0.5 ), `a laptop's own graphics on a big screen, ${ name }: ${ r[ 0 ].fps.toFixed( 0 ) } a second at ${ r[ 0 ].scale }` );
	const turns = r.filter( ( x, i ) => i && Math.abs( x.scale - r[ i - 1 ].scale ) > 0.02 ).length;
	ok( turns <= 5, `...and not to and fro (${ turns } changes in ${ r.length * 5 } s)` );

}

{

	const r = late( made( BIG, { fixed: 5, per: 1.5, cpu: 50 } ) );
	ok( r.filter( ( x ) => x.scale === 1 ).length >= r.length - 2, 'frames held up by the processor keep their pixels' );

}

{

	const P = new Pixels();
	P.fit( BIG );
	ok( Math.abs( P.min ** 2 * BIG - LEAST ) < 1000, `the least on a 2560 screen: ${ P.min.toFixed( 3 ) } of it, what 70% of 1920 x 1080 has` );
	P.fit( 1920 * 1080 );
	ok( Math.abs( P.min - 0.7 ) < 1e-9, '70% on a 1080-line screen, as before' );
	P.fit( 1280 * 720 );
	ok( P.min === 0.7, '...and on a smaller' );
	P.fit( 3840 * 2160 );
	ok( P.min === 0.5, 'half of a 4K one, no less' );

}

if ( fails ) {

	console.error( `${ fails } failed` );
	process.exit( 1 );

}

console.log( 'pixels: all passed' );
