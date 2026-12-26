// (M22) Plain-node tests of the island's year (game/Season.js; docs/m22/seasons.md): 28 days in four seasons from the island's time
// alone, the crawfish's closed season on its days, each kind's run commoner and scarcer but never nothing, and over the year every
// kind biting as often as it did; Joe's and Marta's lists and Pearl's rod challenge asking for what's about and never what's shut; the
// flats' schools; what goes back in the closed season and what's never taken from a save; what's said of it all.
import * as S from '../src/game/Season.js';
import { FISH, FISH_IDS } from '../src/game/FishTable.js';
import { biteWeights, habitatAt, pickSpecies } from '../src/game/Bites.js';
import { atHook, hookOf } from '../src/game/rigs/Presentation.js';
import { ordersFor } from '../src/game/Orders.js';
import { challengesFor } from '../src/game/Challenges.js';
import { flatsSchools, spawning } from '../src/game/Flats.js';
import { slateText } from '../src/game/ForecastSlate.js';
import { weatherAt } from '../src/game/Weather.js';
import { GameState } from '../src/game/GameState.js';
import { haulOf } from '../src/game/Traps.js';

let fails = 0;
const ok = ( c, msg ) => {

	if ( ! c ) { fails ++; console.log( 'FAIL', msg ); } else console.log( 'ok  ', msg );

};
const T = ( day, hour = 12 ) => ( day - 1 ) * 24 + hour;
const days = Array.from( { length: S.YEAR }, ( _, i ) => i + 1 );

// ---- the year
ok( S.seasonAt( T( 1, 0 ) ).id === 'winter' && S.seasonAt( T( 1 ) ).day === 1 && S.seasonAt( T( 1 ) ).monthName === 'January', 'day 1 is the first of winter, and stands for January' );
ok( [ 1, 8, 15, 22 ].every( ( d, i ) => S.seasonAt( T( d, 0 ) ).name === S.SEASONS[ i ].name && S.seasonAt( T( d, 23.99 ) ).day === 1 ), 'each season comes in at midnight, seven days on from the last' );
ok( S.seasonAt( T( 29 ) ).yearDay === 1 && S.seasonAt( T( 28 * 40 + 9 ) ).yearDay === 9, 'and it comes round every 28 days' );
ok( new Set( days.map( S.monthOf ) ).size === 12 && S.monthOf( 28 ) === 11, 'every month has its days' );
ok( days.every( ( d ) => S.tradeYearDay( d ) === S.yearDay( T( d ) ) ), 'a trading day has the day of the year it opened on' );

// ---- the law
const shut = days.filter( ( d ) => S.closedOn( 'lobster', d ) );
ok( shut[ 0 ] === 8 && shut.at( - 1 ) === 16 && shut.length === 9, `crawfish shut from day 8 to 16, as 1 April to 31 July (${ shut.length } days of 28; the real one's ${ ( 122 / 365 * 28 ).toFixed( 1 ) })` );
ok( FISH_IDS.filter( ( k ) => days.some( ( d ) => S.closedOn( k, d ) ) ).join() === 'lobster', 'and nothing else is' );
ok( S.lobsterBack( 30, false, 10, FISH.lobster.minCm ) === 'closed' && S.lobsterBack( 30, false, 17, FISH.lobster.minCm ) === null && S.lobsterBack( 20, false, 17, FISH.lobster.minCm ) === 'short' && S.lobsterBack( 30, true, 3, FISH.lobster.minCm ) === 'berried', 'a legal one goes back while it\'s shut, and is kept the day it opens' );
ok( S.shutSaid( 8 ).includes( 'in 9 days' ) && S.shutSaid( 16 ).includes( 'tomorrow' ) && S.shutSaid( 17 ) === '' && S.shutSaid( 7 ) === '', 'and it\'s said, with how long' );

// (a save made in the open season: what's in the box is hers, and still sold; a trap set then is hauled whole)
{

	const st = new GameState( { getItem: () => null, setItem: () => {}, removeItem: () => {} } );
	st.addFish( 'lobster', 1, 12, { method: 'trap', cm: 30, day: 7 } );
	const was = JSON.stringify( st.toJSON() );
	const back = st.addFish( 'lobster', 1, 12, { method: 'trap', cm: 30, day: 8, release: S.lobsterBack( 30, false, 8, FISH.lobster.minCm ) } );
	ok( ! back && st.lastCatch.why === 'closed' && st.inventory.length === 1 && ! st.roomFor(), 'over the change: one in the box stays in it, the next goes back, and no making room for it' );
	const st2 = new GameState( { getItem: () => null, setItem: () => {}, removeItem: () => {} } );
	st2.fromJSON( JSON.parse( was ) );
	const sold = st2.sell();
	ok( sold.count === 1 && sold.total > 0, `and Joe still buys it in the closed season ($${ sold.total })` );
	const trap = { x: 0, z: 0, T: T( 6, 18 ), seed: 99, buoy: true };
	ok( JSON.stringify( haulOf( trap, 1, 20, 12, T( 10 ) ) ) === JSON.stringify( haulOf( trap, 1, 20, 12, T( 10 ) ) ) && haulOf( trap, 1, 20, 12, T( 10 ) ).soak.nights >= 3, 'a trap set before it goes on soaking and is hauled as any is' );

}

// ---- the runs
for ( const k in S.RUNS ) {

	const w = days.map( ( d ) => S.seasonWeight( k, d ) ), lo = Math.min( ...w ), hi = Math.max( ...w ), mean = w.reduce( ( a, b ) => a + b, 0 ) / S.YEAR;
	ok( FISH[ k ] && Math.abs( mean - 1 ) < 1e-9 && lo >= ( k === 'bluefin' ? 0.09 : 1 / 3 ) && hi <= ( k === 'bluefin' ? 4 : 3 ) && lo < 0.8 && hi > 1.1, `${ k }: ${ lo.toFixed( 2 ) } to ${ hi.toFixed( 2 ) } of its usual, its year's mean 1, best ${ S.runText( k ) }` );

}

ok( S.seasonWeight( 'grunt', 9 ) === 1 && S.runText( 'grunt' ) === '' && S.runSaid( 'grunt', 9 ) === '', 'a kind nothing was found for is the same all year, and nothing\'s claimed' );

// over the year, each kind's bites at each spot come out as they were: by the weights, every spot, way and hour
{

	const far = 500, SPOTS = {
		flats: { depth: 2, reefDist: far, pierDist: far }, pier: { depth: 5, reefDist: far, pierDist: 3 }, bay: { depth: 9, reefDist: far, pierDist: far }, creek: { depth: 1.5, reefDist: far, pierDist: far, creek: 1 },
		reef: { depth: 6, reefDist: 10, pierDist: far }, shelf: { depth: 60, reefDist: far, pierDist: far }, surf: { depth: 1.2, reefDist: far, pierDist: far, beach: 1, windward: 1 },
		edge: { depth: 300, reefDist: far, pierDist: far, slope: 0.4, rig: true }, blue: { depth: 1200, reefDist: far, pierDist: far, weed: 0.3, debris: 0.1, birds: 0.1, rig: true } };
	const share = ( h, hour, bait ) => {

		const w = biteWeights( h, hour, bait ), n = {};
		FISH_IDS.forEach( ( id, i ) => ( n[ id ] = w[ i ] / w.total ) );
		return n;

	};
	let worst = [ 0 ];
	for ( const name in SPOTS ) {

		const spot = SPOTS[ name ], base = {}, year = {};
		for ( const hour of [ 6.5, 12, 18.5, 22 ] ) {

			const h = habitatAt( spot ), bait = spot.rig ? 'ballyhoo' : null;
			if ( spot.rig ) atHook( h, hookOf( 'troll', 0.3, spot.depth, { kind: 'troll', knots: 7, lines: 5, leader: 'heavy' } ) );
			const b = share( h, hour, bait );
			for ( const k in b ) base[ k ] = ( base[ k ] || 0 ) + b[ k ] / 4;
			for ( const d of days ) {

				const s = share( { ...h, season: d }, hour, bait );
				for ( const k in s ) year[ k ] = ( year[ k ] || 0 ) + s[ k ] / 4 / S.YEAR;

			}

		}

		for ( const k in base ) {

			if ( base[ k ] < 0.01 ) continue;
			const off = ( year[ k ] || 0 ) / base[ k ] - 1;
			if ( Math.abs( off ) > Math.abs( worst[ 0 ] ) ) worst = [ off, name, k ];

		}

	}

	ok( Math.abs( worst[ 0 ] ) < 0.1, `over a year each kind's share of the bites at each spot is as it was, to within ${ Math.abs( worst[ 0 ] * 100 ).toFixed( 0 ) }% (the furthest: ${ worst[ 2 ] } at the ${ worst[ 1 ] })` );
	// and never nothing: every kind that bites somewhere still does on its worst day
	const h = atHook( habitatAt( SPOTS.edge ), hookOf( 'troll', 0.3, 300, { kind: 'troll', knots: 7, lines: 5, leader: 'heavy' } ) );
	const winter = share( { ...h, season: 1 }, 12, 'ballyhoo' ), summer = share( { ...h, season: 12 }, 12, 'ballyhoo' );
	ok( winter.wahoo > 2 * summer.wahoo && summer.blueMarlin > 2 * winter.blueMarlin && winter.blueMarlin > 0 && summer.wahoo > 0, `on the drop-off: wahoo ${ ( winter.wahoo * 100 ).toFixed( 0 ) }% in January, ${ ( summer.wahoo * 100 ).toFixed( 0 ) }% in May and June; blue marlin ${ ( winter.blueMarlin * 100 ).toFixed( 1 ) }% and ${ ( summer.blueMarlin * 100 ).toFixed( 1 ) }%` );
	const none = pickSpecies( habitatAt( SPOTS.pier ), 12, () => 0.37 );
	ok( pickSpecies( { ...habitatAt( SPOTS.pier ), season: 0 }, 12, () => 0.37 ) === none, 'and with no season given, the bites are the year\'s' );

}

// ---- the lists
{

	let closed = 0, off = 0, n = 0, lob = 0, rodOff = 0;
	for ( let d = 1; d <= 28 * 60; d ++ ) {

		const yd = S.tradeYearDay( d );
		for ( const o of ordersFor( d ) ) {

			if ( S.closedOn( o.species, yd ) ) closed ++;
			if ( o.species === 'lobster' ) lob ++;
			if ( o.bait ) continue;
			n ++;
			if ( S.runState( o.species, yd ) === 'few' ) off ++;

		}

		if ( S.runState( challengesFor( d )[ 0 ].species, yd ) === 'few' ) rodOff ++;

	}

	ok( closed === 0 && lob > 20, `Joe never asks for crawfish while it's shut (and does ${ lob } days of 1,680)` );
	ok( off / n < 0.3 && rodOff / 1680 < 0.3, `${ ( off / n * 100 ).toFixed( 0 ) }% of what the slates ask for is out of its season, ${ ( rodOff / 16.8 ).toFixed( 0 ) }% of Pearl's rod challenges` );
	ok( JSON.stringify( ordersFor( 90 ) ) === JSON.stringify( ordersFor( 90 ) ), 'the same list for everyone, from the day alone' );

}

// ---- the flats
{

	const count = ( from, to ) => {

		let t = 0, b = 0, p = 0, n = 0;
		for ( let y = 0; y < 12; y ++ ) for ( let d = from; d <= to; d ++ ) for ( let h = 7; h < 19; h += 3 ) {

			for ( const s of flatsSchools( T( y * 28 + d, h ), { wind: 6, overcast: 0.2, hour: h } ) ) s.kind === 'tarpon' ? t ++ : s.kind === 'permit' ? p ++ : s.kind === 'bonefish' ? b ++ : 0;
			n ++;

		}

		return [ t / n, b / n, p / n ];

	};
	const may = count( 9, 14 ), dec = count( 23, 28 );
	ok( may[ 0 ] > 1.8 * dec[ 0 ] && dec[ 0 ] >= 0.9, `tarpon about the flats: ${ may[ 0 ].toFixed( 1 ) } at a time in April to June, ${ dec[ 0 ].toFixed( 1 ) } in October to December` );
	ok( dec[ 1 ] > may[ 1 ] * 0.8 && dec[ 1 ] > 0.5, `bonefish schools ${ dec[ 1 ].toFixed( 1 ) } and ${ may[ 1 ].toFixed( 1 ) }` );
	let summer = 0, other = 0;
	for ( let t = 0; t < 24 * 28 * 6; t += 0.5 ) if ( spawning( t ) ) S.monthOf( S.yearDay( t ) ) > 4 && S.monthOf( S.yearDay( t ) ) < 9 ? summer ++ : other ++;
	ok( summer === 0 && other > 20, 'the bonefish gather to spawn from October to May, and not in summer' );

}

// ---- what's said
ok( S.runSaid( 'wahoo', 1 ) === 'best November to February, now' && S.runSaid( 'bluefin', 1 ) === 'best May to June, in 9 days' && S.runSaid( 'lobster', 9 ) === 'closed April to July, opens in 8 days' && S.runText( 'pompano' ) === 'March to April and October to November', 'the life list says when each kind runs' );
ok( S.seasonNews( T( 6 ) )[ 0 ].text === 'Crawfish closes in 2 days' && S.seasonNews( T( 2 ) ).length === 0 && S.seasonNews( T( 17 ) )[ 0 ].text === 'Crawfish open from today' && S.seasonNews( T( 12 ) )[ 0 ].shut, 'what\'s shutting and opening, from a few days before' );
ok( days.filter( ( d ) => S.firstDaySaid( T( d ) ) ).join() === '1,8,15,22', 'a note on the first day of each season' );
{

	const w = weatherAt( 0, 'fair' ), slate = ( d ) => slateText( w, null, 'en-US', null, null, T( d ) );
	ok( slate( 9 ).season === 'Spring, day 2' && slate( 7 ).note === 'Crawfish closes tomorrow' && slateText( w, null, 'en-US' ).season === '', `Joe's slate has the season at its top, and the crawfish's in its note: "${ slate( 7 ).note }"` );

}

// what running claims, the weights bear out
ok( days.every( ( d ) => S.runningOn( d, 9 ).every( ( k ) => S.seasonWeight( k, d ) > 1.05 ) && S.runningOn( d, 9 ).length >= 3 ), 'what\'s said to be running is, every day of the year' );

if ( fails ) { console.log( `\n${ fails } FAILED` ); process.exit( 1 ); }
console.log( '\nall passed' );
