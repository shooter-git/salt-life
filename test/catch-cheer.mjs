// (M22) What the islanders do at a catch (stream ROD: docs/m22/rod.md), in plain Node: which gesture for which fish, never the same
// twice running, the same on every screen; and another player's, from the catch message and the pose there have always been.
//   node test/catch-cheer.mjs
import { existsSync, readFileSync } from 'node:fs';
import { Vector3 } from '../src/engine/index.js';
import { FISH } from '../src/game/FishTable.js';
import { GESTURES, gestureFor, holdOf, sortOf } from '../src/game/CatchCheer.js';
import { cheers, theyCaught } from '../src/together/Cheers.js';

let fails = 0;
const ok = ( c, msg ) => {

	if ( ! c ) fails ++;
	console.log( c ? 'ok  ' : 'FAIL', msg );

};

ok( sortOf( { s: 'muttonSnapper', kg: 3 } ) === 'fish' && sortOf( { s: 'muttonSnapper', kg: 6.5 } ) === 'big' && sortOf( { s: 'muttonSnapper', kg: 3, rec: true } ) === 'big', 'an ordinary snapper, a trophy, and one that\'s an island record' );
ok( sortOf( { s: 'chromis', kg: 0.05 } ) === 'tiny' && sortOf( { s: 'grunt', kg: 0.31 } ) === 'tiny' && sortOf( { s: 'grunt', kg: 0.7 } ) === 'fish', 'a tiny one: a hand\'s length, or as small as its kind comes' );
ok( sortOf( { s: 'tarpon', kg: 20 } ) === 'free' && sortOf( { s: 'tarpon', kg: 44 } ) === 'free' && sortOf( { s: 'blueMarlin', kg: 300, rec: true } ) === 'big', 'a protected one\'s waved off as it goes, unless it\'s a record' );
ok( sortOf( { s: 'nosuchfish', kg: 1 } ) === null && gestureFor( null ) === null, 'a kind this game doesn\'t know: nothing' );
ok( Object.keys( FISH ).every( ( s ) => FISH[ s ].kg.every( ( kg ) => gestureFor( sortOf( { s, kg } ), kg * 1000 ) ) ), `every one of the ${ Object.keys( FISH ).length } kinds has one, smallest and biggest` );
{

	let last = null, again = 0;
	const seen = new Set();
	for ( let i = 0; i < 200; i ++ ) {

		const g = gestureFor( 'fish', 700 + ( i * 137 ) % 900, last );
		if ( g === last ) again ++;
		seen.add( last = g );

	}

	ok( again === 0 && seen.size === 2 && gestureFor( 'big', 4100, 'arms' ) !== 'arms', 'never the same twice running' );
	ok( gestureFor( 'big', 41000, null ) === gestureFor( 'big', 41000, null ), 'and the same on every screen' );

}

ok( holdOf( 'yellowtail', 0.9 ) === 'one' && holdOf( 'muttonSnapper', 5 ) === 'two' && holdOf( 'blueMarlin', 200 ) === null && holdOf( 'tarpon', 30 ) === null, 'a small one held up in one hand, a big one across two, a giant not at all' );

// ---- the clips are there: six, for a man and a woman
{

	const f = new URL( '../public/models/characters/gestures.glb', import.meta.url );
	ok( existsSync( f ), 'gestures.glb' );
	const b = readFileSync( f ), names = JSON.parse( b.subarray( 20, 20 + b.readUInt32LE( 12 ) ) ).animations.map( ( a ) => a.name );
	ok( [ 'm:', 'f:' ].every( ( x ) => GESTURES.every( ( g ) => names.includes( x + g ) ) ) && b.length < 600e3, `all ${ names.length } in it, ${ ( b.length / 1024 ).toFixed( 0 ) } KB` );

}

// ---- another player's
{

	const player = ( x, rod = 1 ) => {

		const did = [];
		return { did, shown: true, cur: { rod }, avatar: { group: { position: new Vector3( x, 0, 0 ) }, once: ( n ) => did.push( n ) } };

	};
	const run = ( o, s, rod = o.cur.rod ) => {

		o.cur.rod = rod;
		for ( let i = 0; i < s * 60; i ++ ) cheers( o, o.cur, 1 / 60 );

	};
	const robin = player( 0 ), near = player( 6, 0 ), fishing = player( 9, 4 ), far = player( 60, 0 ), all = new Map( [ robin, near, fishing, far ].entries() );
	run( robin, 8, 5 );
	theyCaught( robin, { s: 'muttonSnapper', kg: 6.6 }, all );
	run( robin, 3, 6 );
	for ( const q of [ near, fishing, far ] ) run( q, 3 );
	ok( robin.did.length === 1 && [ 'arms', 'cheer_01' ].includes( robin.did[ 0 ] ), `a trophy landed: ${ robin.did[ 0 ] }` );
	ok( near.did.join() === 'clap' && fishing.did.join() === 'pump' && ! far.did.length, 'whoever\'s near claps, one with a rod in hand shakes a fist, one along the beach sees nothing' );
	run( robin, 1, 1 );
	ok( robin.did.length === 1, 'and no shrug as the fish comes off' );
	run( robin, 6, 5 );
	run( robin, 2, 4 );
	ok( robin.did[ 1 ] === 'shrug', 'one that threw the hook: a shrug' );
	run( robin, 1, 5 );
	run( robin, 2, 1 );
	ok( robin.did.length === 2, 'but not for one only just on' );
	run( robin, 6, 5 );
	theyCaught( robin, { s: 'tarpon', kg: 20 }, all );
	run( robin, 4, 6 );
	const held = robin.did.length;
	run( robin, 0.5, 1 );
	ok( held === 2 && robin.did[ 2 ] === 'wave_01', 'a tarpon: nothing while it\'s held, a wave as it\'s let go' );

}

// ---- you, with your fish (game/CatchMoment.js): which catches it's for, and that it's seen from somewhere clear
{

	const { CatchMoment, openAboard } = await import( '../src/game/CatchMoment.js' );
	const m = Object.create( CatchMoment.prototype ), log = { grunt: { count: 2 }, jack: { count: 9 } };
	m.game = { state: { log } };
	const w = ( o ) => !! m.worth( { species: 'grunt', kg: 0.4, ...o } );
	ok( w( { newSpecies: true } ) && w( { islandRecord: true } ) && w( { slams: [ 'grand' ] } ) && w( { kg: 1.2 } ), 'a first of its kind, an island record, a slam and a trophy are each worth it' );
	ok( ! w( {} ) && ! w( { slams: [] } ) && ! m.worth( null ), 'an ordinary fish isn\'t' );
	ok( ! w( { record: true } ) && !! m.worth( { species: 'jack', kg: 2, record: true } ), 'your best yet is, once you\'ve had a few: not the second you\'ve caught' );
	const pane = [ { center: new Vector3( 0, 1.5, 1 ), half: new Vector3( 1, 0.5, 0.02 ) } ], at = ( x, z ) => new Vector3( x, 1.4, z );
	ok( ! openAboard( pane, at( 0, 0 ), at( 0, 2 ) ) && openAboard( pane, at( 0, 0 ), at( 0, - 2 ) ) && openAboard( pane, at( 0, 0 ), at( 2, 0 ) ) && openAboard( [], at( 0, 0 ), at( 0, 2 ) ), 'aboard, not from the far side of a windshield' );

}

console.log( fails ? `${ fails } FAILED` : 'all passed' );
process.exit( fails ? 1 : 0 );
