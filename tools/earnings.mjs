#!/usr/bin/env node
// (M16) What fishing earns, for tuning Marta's prices (docs/m16/opening.md): the game's own bites, weights and prices, played
// out as a steady hand would: cast, wait for the bite, fight, and when the cooler's full run in and sell to Joe. No wanted
// lists or orders. Dollars an hour of play, after fuel.
//   node tools/earnings.mjs [--hours 400] [--without bluefin] [--seasons]
// ((M22) --seasons: the hour's money in each of the island's four (game/Season.js), beside the year's: docs/m22/seasons.md)
// ((M22) and her spread trolled from the sportfisher (rig: the game's own hook, its waits and its strikes), about the drop-off,
// the blue and the birds, then after bluefin alone, where and when they bite best; how much of the hour's money is bluefin, and
// the hours between them. --without: a kind that never bites, to set the hour beside: docs/m22/bluefin.md)
import { habitatAt, pickSpecies, rollWeight, biteDelay } from '../src/game/Bites.js';
import { FISH, fishValue, releaseBonus } from '../src/game/FishTable.js';
import { ABLE } from '../src/game/Seaworthy.js';
import { atHook, hookOf, pickOnRig, waitOnRig } from '../src/game/rigs/Presentation.js';
import { fuelBurn, fuelPrice, UPGRADES } from '../src/game/Gear.js';
import { BAIT as POT_BAIT, SORT_S, potOf } from '../src/game/Crab.js';
import { CHILLER_LH } from '../src/game/Seaworthy.js';

const far = 500;
const SPOTS = {
	flats: { depth: 2, reefDist: far, pierDist: far },
	pier: { depth: 5, reefDist: far, pierDist: 3 },
	bay: { depth: 9, reefDist: far, pierDist: far },
	creek: { depth: 1.5, reefDist: far, pierDist: far, creek: 1 },
	reef: { depth: 6, reefDist: 10, pierDist: far },
	shelf: { depth: 60, reefDist: far, pierDist: far },
	edge: { depth: 300, reefDist: far, pierDist: far, slope: 0.4 },
	blue: { depth: 1200, reefDist: far, pierDist: far, weed: 0.3, debris: 0.1, birds: 0.1 },
	birds: { depth: 300, reefDist: far, pierDist: far, slope: 0.4, birds: 1 }, // ((M22) birds working bait on the drop-off)
};

// a stage of the game: where they fish, the gear, the box, and the run in: seconds under way (0 walking or paddling) and
// the rest of the time a trip costs (tying up, walking to Joe, selling). ((M17) line: the line's level, at its label)
const LINE = UPGRADES.line.levels.map( ( l ) => l.lineKg );
// ((M22) the sportfisher's best: 130 lb on the 130-class from the chair, the mate at her helm ($200 a trip, and $20 of bait),
// her big fish box, and in to sell while it's still got room for a big one (sellAt); lands: kg, tools/fight-sweep.mjs)
const BEST = { boat: 'sportfisher', lineKg: LINE[ 5 ], reel: 2.6, holdKg: 600, sellAt: 350, ashore: 90, run: 520, drag: true, lands: 500, trip: 220, fight: 0.6 };
const SPREAD = { kind: 'troll', depth: 0.3, knots: 7, lines: 5, leader: 'heavy' };
const STAGES = [
	{ name: 'kayak, bare', boat: 'kayak', spot: [ 'flats', 'pier', 'bay' ], lineKg: LINE[ 0 ], reel: 1.1, holdKg: 12, ashore: 150, run: 0 },
	{ name: 'kayak, line and rod and crate', boat: 'kayak', spot: [ 'flats', 'pier', 'bay', 'creek' ], lineKg: LINE[ 1 ], reel: 1.6, holdKg: 25, ashore: 170, run: 0 },
	{ name: 'console, inshore gear', boat: 'console', spot: [ 'reef', 'reef', 'bay', 'creek' ], lineKg: LINE[ 1 ], reel: 1.6, holdKg: 60, ashore: 70, run: 60 },
	{ name: 'console, near offshore', boat: 'console', spot: [ 'reef', 'shelf', 'shelf' ], lineKg: LINE[ 2 ], reel: 2.2, holdKg: 60, ashore: 70, run: 240 },
	{ name: 'lobster boat, bare', boat: 'lobster', spot: [ 'reef', 'shelf', 'shelf' ], lineKg: LINE[ 2 ], reel: 2.2, holdKg: 30, ashore: 70, run: 360 },
	{ name: 'lobster boat, upgraded', boat: 'lobster', spot: [ 'reef', 'shelf', 'shelf', 'edge' ], lineKg: LINE[ 3 ], reel: 2.2, holdKg: 160, ashore: 70, run: 500 },
	{ name: 'sportfisher, edge and blue', boat: 'sportfisher', spot: [ 'edge', 'blue' ], lineKg: LINE[ 3 ], reel: 2.6, holdKg: 300, ashore: 90, run: 520, drag: true },
	{ ...BEST, name: 'sportfisher, trolling', spot: [ 'edge', 'edge', 'blue', 'blue', 'birds' ], rig: SPREAD, bait: 'ballyhoo' },
	{ ...BEST, name: '  for bluefin, trolling', spot: [ 'edge' ], rig: SPREAD, bait: 'ballyhoo', hours: [ 8, 18 ], windy: true },
	{ ...BEST, name: '  ... under the birds', spot: [ 'birds' ], rig: SPREAD, bait: 'ballyhoo', hours: [ 8, 18 ], windy: true },
	{ ...BEST, name: '  ... a mullet on the kite', spot: [ 'edge' ], rig: { kind: 'kite', depth: 0.3, leader: 'heavy' }, bait: 'mullet', hours: [ 8, 18 ], windy: true },
];
// (past about 3.9 times its line's breaking strength a fish is mostly lost: twice the 8 lb line's old 7 kg, the lines
// having held about 1.9 times their labels before M17. With the two-speed's drag, up to about 200 kg: tools/fight-sweep.mjs
// has a blue marlin landed from the chair to there on 60 lb, docs/m17/lines.md)
const LOST = 2 * 7 / LINE[ 0 ], DRAG_LANDS = 200;

let seed = 11;
const rng = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;

function play( st, hours = 400, season = - 1 ) {

	let t = 0, money = 0, hold = 0, fish = 0, giants = 0, giantPay = 0, best = 0;
	const seen = {}, rig = st.rig;
	const [ h0, h1 ] = st.hours || [ 6, 19 ];
	const burn = st.boat === 'kayak' ? 0 : fuelBurn( ABLE[ st.boat ].cruise.rpm, st.boat, !! st.twin ) * fuelPrice( st.boat ); // ((M17) a twin's two: st.twin)
	while ( t < hours * 3600 ) {

		const hour = h0 + rng() * ( h1 - h0 ), spot = SPOTS[ st.spot[ Math.floor( rng() * st.spot.length ) ] ], h = habitatAt( spot );
		if ( season >= 0 ) h.season = season * 7 + 1 + Math.floor( rng() * 7 );
		if ( st.windy ) h.weather = { wind: 15.5 };
		if ( rig ) atHook( h, hookOf( rig.kind, rig.depth, spot.depth, rig ) );
		t += rig ? waitOnRig( h, hour, rng, st.bait ) + 10 : 6 + biteDelay( h, hour, rng ) + 2; // cast (or let out again), wait, strike
		const id = rig ? pickOnRig( h, hour, rng, st.bait ) : pickSpecies( h, hour, rng );
		if ( ! id ) continue;
		const f = FISH[ id ], kg = rollWeight( id, rng, st.bait || null, h.weather || null );
		// (the fight: its stamina as CatchMinigame has it, a little of it out of the band, and the line back on the reel)
		const fightS = f.stamina * Math.pow( Math.max( kg / f.kg[ 1 ], 0.15 ), 0.35 ) * 1.3 * ( st.fight || 1 ) + 25 / st.reel;
		// (past what its line lands, half the fight for nothing)
		if ( kg > st.lineKg * LOST && ! ( st.drag && kg < ( st.lands || DRAG_LANDS ) ) ) {

			t += fightS / 2;
			continue;

		}

		t += fightS + 4; // (and the catch card)
		fish ++;
		seen[ id ] = ( seen[ id ] || 0 ) + 1;
		if ( f.release ) money += releaseBonus( id, kg, false );
		if ( f.protected ) continue;
		const pays = fishValue( id, kg );
		money += pays;
		if ( f.grade ) {

			giants ++;
			giantPay += pays;
			best = Math.max( best, pays );

		}

		hold += kg;
		if ( hold >= ( st.sellAt || st.holdKg ) ) {

			hold = 0;
			t += st.ashore + st.run * 2;
			money -= burn * st.run * 2 + ( st.trip || 0 );

		}

	}

	const top = Object.entries( seen ).sort( ( a, b ) => b[ 1 ] - a[ 1 ] ).slice( 0, 4 ).map( ( [ k, n ] ) => `${ k } ${ Math.round( n / fish * 100 ) }%` ).join( ', ' );
	return { perH: money / hours, fishH: fish / hours, top, giantH: giantPay / hours, every: hours / giants, best };

}

// (M22) The crab boat (docs/m22/crab.md): out to her strings, each hauled, baited and set again as she goes, home and sold, over and over;
// what's in the pots goes by how long that took (the island's clock, 48 to ours, and `rest` hours slept through between trips, `restS` of
// play). By the game's own soak, catch and prices, less her hands' days, bait, and her engine's and her chiller's fuel. q: the ground
function crabs( { name, run, q, pots, hands, rest = 9, restS = 45, holdKg = 600, trips = 60 } ) {

	const strings = pots / 5, haul = 420 / 7.5 + 4 * 24 / 7.5 + 5 * ( 1.5 + SORT_S[ hands ] + ( hands ? 0.5 : 2.5 ) + 0.7 ), set = 4 * 24 / 1.7 + ( hands ? 0 : 5 * 4 ), between = 45;
	const trip = run * 2 + strings * ( haul + set + between ) + 140 + restS, out = trip * 48 / 3600, days = ( out + rest ) / 24;
	let money = 0, kg = 0;
	for ( let k = 1; k <= trips; k ++ ) {

		let got = 0;
		for ( let s = 0; s < strings; s ++ ) for ( let i = 0; i < 5; i ++ ) got += potOf( { pots: Array.from( { length: 5 }, () => ( { q, depth: 480 } ) ), T: 0, at: null, seed: k * 97 + s * 7919 }, i, days * 24, 0 ).kg;
		got = Math.min( holdKg, got );
		kg += got;
		const fuel = fuelBurn( 0.7, 'crabber' ) * run * 2 + fuelBurn( 0.25, 'crabber' ) * strings * 200 + CHILLER_LH * out;
		money += got * FISH.goldenCrab.price - pots * POT_BAIT.price / POT_BAIT.per - UPGRADES.crabHands.levels[ hands ].handsDay * Math.ceil( out / 24 ) - fuel * fuelPrice( 'crabber' );

	}

	return { name, perH: money / ( trips * trip / 3600 ), trip: trip / 60, kg: kg / trips, days, each: money / trips };

}

const arg = ( k ) => ( process.argv.includes( k ) ? process.argv[ process.argv.indexOf( k ) + 1 ] : null );
const none = arg( '--without' );
if ( none && FISH[ none ] ) FISH[ none ].rarity = 0;
if ( process.argv.includes( '--seasons' ) ) {

	const hours = + ( arg( '--hours' ) || 400 );
	console.log( `${ ''.padEnd( 30 ) }    year  winter  spring  summer  autumn` );
	for ( const st of STAGES ) {

		const cells = [ - 1, 0, 1, 2, 3 ].map( ( k ) => {

			seed = 11;
			return ( '$' + Math.round( play( st, hours, k ).perH ) ).padStart( 7 );

		} );
		console.log( `${ st.name.padEnd( 30 ) } ${ cells.join( ' ' ) }` );

	}

} else for ( const st of STAGES ) {

	seed = 11; // (each stage its own run: the ones before it don't shift it)
	const r = play( st, + ( arg( '--hours' ) || 400 ) );
	console.log( `${ st.name.padEnd( 30 ) } $${ Math.round( r.perH ).toString().padStart( 5 ) } /h  ${ r.fishH.toFixed( 0 ).padStart( 3 ) } fish/h  ${ r.top }${ r.giantH > 0 ? `; bluefin $${ Math.round( r.giantH ) } of it, one every ${ r.every.toFixed( 1 ) } h, the best $${ r.best }` : '' }` );

}

if ( ! process.argv.includes( '--seasons' ) ) for ( const c of [
	{ name: 'crab boat, a string, alone', run: 460, q: 0.55, pots: 5, hands: 0 },
	{ name: 'crab boat, 10 pots, one hand', run: 460, q: 0.55, pots: 10, hands: 1 },
	{ name: 'crab boat, 20 pots, near', run: 460, q: 0.55, pots: 20, hands: 2 },
	{ name: 'crab boat, 20 pots, the hump', run: 1200, q: 0.95, pots: 20, hands: 2, holdKg: 1200 },
] ) {

	const r = crabs( c );
	console.log( `${ r.name.padEnd( 30 ) } $${ Math.round( r.perH ).toString().padStart( 5 ) } /h  a trip of ${ r.trip.toFixed( 0 ) } min, ${ r.days.toFixed( 1 ) } days' soak, ${ Math.round( r.kg ) } kg, $${ Math.round( r.each ) } clear` );

}
