// (v2.10.0) how many samples a pixel laptops draw with (post/Smoothing.js): given up when frames are slow, taken back when it
// didn't help, and never to and fro for long

import { Smoothing } from '../src/post/Smoothing.js';

let fails = 0;
const ok = ( c, m ) => {

	console.log( `${ c ? 'ok  ' : 'FAIL' } ${ m }` );
	if ( ! c ) fails ++;

};

// `s` seconds of frames, cost( samples ) ms each, on a 60 Hz screen (a frame waits for the next refresh) -> its samples through it
function run( S, st, s, cost, full = true ) {

	const seen = [], end = st.now + s * 1000;
	while ( st.now < end ) {

		const ms = Math.max( 1, Math.ceil( cost( S.samples ) / ( 1000 / 60 ) - 1e-6 ) ) * 1000 / 60;
		st.now += ms;
		st.spent = S.frame( ms, st.now, full );
		if ( seen[ seen.length - 1 ] !== S.samples ) seen.push( S.samples );

	}

	return seen;

}

{

	const calls = [], S = new Smoothing( ( n ) => calls.push( n ) ), st = { now: 1000 };
	ok( run( S, st, 60, () => 9 ).join() === '4' && ! calls.length && ! st.spent, 'a fast laptop keeps its four samples' );

}

{

	const S = new Smoothing( () => {} ), st = { now: 1000 };
	const seen = run( S, st, 15, ( n ) => 12 + n * 1.5 );
	ok( seen.join() === '4,2', `a frame a little too long gives up two of them, and no more (${ seen.join() })` );

}

{

	const S = new Smoothing( () => {} ), st = { now: 1000 };
	const seen = run( S, st, 30, ( n ) => ( { 4: 48, 2: 32, 0: 26 } )[ n ] );
	ok( seen.includes( 2 ), `a slow one steps down (${ seen.join() })` );
	ok( run( S, st, 1, () => 60 ) && st.spent, 'and once there\'s nothing more to give, says so: the pixels are next' );

}

{

	const S = new Smoothing( () => {} ), st = { now: 1000 };
	const seen = run( S, st, 12, () => 33 );
	ok( seen.join() === '4,2,4' && st.spent, `frames held up by the processor: its samples put back, and left there for now (${ seen.join() })` );
	let steps = 0, was = S.samples;
	for ( let k = 0; k < 600; k ++ ) {

		run( S, st, 1, () => 33 );
		if ( S.samples !== was ) steps ++;
		was = S.samples;

	}

	ok( steps <= 12, `and seldom tried again (${ steps } changes in ten minutes)` );

}

{

	// (a device that's just too slow for four, all the time)
	const S = new Smoothing( () => {} ), st = { now: 1000 };
	let ups = 0, was = 4;
	for ( let k = 0; k < 1800; k ++ ) {

		run( S, st, 1, ( n ) => 12 + n * 1.5 );
		if ( S.samples > was ) ups ++;
		was = S.samples;

	}

	ok( ups === 3 && S.samples === 2, `up again ${ ups } times in half an hour, then it stays down` );

}

{

	// (slow for a while: a storm, then fair again)
	const S = new Smoothing( () => {} ), st = { now: 1000 };
	run( S, st, 10, ( n ) => 14 + n );
	const down = S.samples;
	ok( down < 4 && run( S, st, 5, () => 8, false ) && S.samples === down, 'while the picture has fewer pixels, those come back first' );
	run( S, st, 30, () => 8 );
	ok( S.samples === 4, 'and once frames are quick again, its samples' );

}

{

	const S = new Smoothing( () => {} ), st = { now: 1000 };
	for ( let k = 0; k < 40; k ++ ) {

		run( S, st, 3, () => 9 );
		S.frame( 900, st.now += 900 );
		S.frame( 70, st.now += 70 );

	}

	ok( S.samples === 4, 'a hidden tab or a hitch now and then changes nothing' );

}

if ( fails ) process.exit( 1 );
