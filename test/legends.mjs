// (M22) The legends under Node (docs/m22/legends.md): every row of game/Legends.js against the game it's in. Its water is water its kind
// lives in, on the real island and seabed; its season, hours, tide, moon and weather come together, often enough; what it takes, how and
// from what boat are so; what's said of it is what the row says and nothing else; the tackle its row names lands it; its look comes back
// out of the seed. Then the hunt: told of, narrowed down, met, lost, met again, had and paid for, by a beginner in a kayak and by
// someone with everything, with the save read back at every step; and two games claiming at once.
//   node test/legends.mjs
import { readFileSync } from 'node:fs';
import { TerrainData } from '../src/world/TerrainData.js';
import { decodeIsland } from '../src/world/terrain/IslandDecode.js';
import { Offshore, decodeSeabed } from '../src/world/terrain/Offshore.js';
import { WORLD } from '../src/world/WorldLayout.js';
import { BOATS } from '../src/world/boat/Boats.js';
import { LOOKS, lookIndex, rowOfSeed, seedOf, ORDINARY } from '../src/world/fish/LegendLooks.js';
import { PATTERN, SPECIES } from '../src/world/fish/FishSpecies.js';
import { Game } from '../src/game/Game.js';
import { GameState } from '../src/game/GameState.js';
import { FISH, FISH_IDS, fishValue, isTrophy, spearRule } from '../src/game/FishTable.js';
import { BAITS, baitWeight } from '../src/game/Bait.js';
import { UPGRADES, defaultUpgrades, gearStats } from '../src/game/Gear.js';
import { activity, hookWeight } from '../src/game/Bites.js';
import { atHook, baitFits, hookOf, rigWeight } from '../src/game/rigs/Presentation.js';
import { Rigs } from '../src/game/rigs/Rigs.js';
import { CatchMinigame } from '../src/game/CatchMinigame.js';
import { spearTerms } from '../src/game/Speargun.js';
import { bottomAt } from '../src/game/Traps.js';
import { groundAt } from '../src/game/Crab.js';
import { RUNS, seasonWeight, seasonAt, closedOn, yearDay } from '../src/game/Season.js';
import { weatherAt } from '../src/game/Weather.js';
import {
	LEGENDS, LEGEND_IDS, SETS, LOST, OPEN, MOST, SLOW, REST, FACTS, about, wants, hear, learn, heard, openOnes, nextTale, cluesOf, owedBy, meets, lose, land, claim, canReach, resting,
	taleOf, clueOf, factsOf, fightOf, legendCm, said, setOf, newHunt, cleanHunt, hoursIn, inWater, byWay, onBait,
} from '../src/game/Legends.js';

let fails = 0;
const ok = ( c, msg ) => {

	if ( ! c ) { fails ++; console.log( 'FAIL', msg ); } else console.log( 'ok  ', msg );

};
const none = ( bad, msg ) => ok( ! bad.length, `${ msg }${ bad.length ? `: not ${ bad.slice( 0, 8 ).join( ', ' ) }` : '' }` );
const lcg = ( s ) => {

	let x = s >>> 0;
	return () => ( ( x = ( x * 1664525 + 1013904223 ) >>> 0 ) / 4294967296 );

};
const ids = LEGEND_IDS, L = LEGENDS;

// ---- the table
{

	none( FISH_IDS.filter( ( k ) => ! L[ k ] ), `one of each of the ${ FISH_IDS.length } kinds` );
	ok( new Set( ids.map( ( k ) => L[ k ].name ) ).size === ids.length && new Set( ids.map( ( k ) => L[ k ].tale ) ).size === ids.length, 'no two of one name, or one story' );
	ok( ids.filter( ( k ) => /\bold\b/i.test( L[ k ].name ) ).length <= 2, 'not a pile of Old Somethings' );
	none( ids.filter( ( k ) => ! ( L[ k ].kg > FISH[ k ].kg[ 1 ] * 1.05 && L[ k ].kg < FISH[ k ].kg[ 1 ] * 2.3 ) ), 'each past its kind\'s biggest, by a twentieth to a bit over double' );
	none( ids.filter( ( k ) => ! isTrophy( k, L[ k ].kg ) || ! Number.isFinite( fishValue( k, L[ k ].kg ) ) ), 'each a trophy' );
	ok( ! L.bluefin || fishValue( 'bluefin', L.bluefin.kg ) <= fishValue( 'bluefin', FISH.bluefin.kg[ 1 ] ), `and the bluefin worth no more than the biggest: $${ fishValue( 'bluefin', 1e4 ) } at any size past it` );
	const worth = ids.filter( ( k ) => ! FISH[ k ].protected ).reduce( ( a, k ) => a + fishValue( k, L[ k ].kg ), 0 ), pays = ids.reduce( ( a, k ) => a + L[ k ].pays, 0 ) + Object.values( SETS ).reduce( ( a, s ) => a + s.pays, 0 );
	ok( pays > 15000 && pays < 50000, `all of them pay $${ pays } in all, sets and all, the least $${ Math.min( ...ids.map( ( k ) => L[ k ].pays ) ) } and the most $${ Math.max( ...ids.map( ( k ) => L[ k ].pays ) ) } (the fish themselves, $${ worth })` );
	none( ids.filter( ( k ) => ! SETS[ L[ k ].set ] || ! setOf( 'all' ).includes( k ) ), 'each in a set' );

}

// ---- its look
{

	none( ids.filter( ( k ) => ! LOOKS[ k ] || ! ( LOOKS[ k ].tint || LOOKS[ k ].patch ) ), 'a look for each, coloured its own way' );
	const f32 = new Float32Array( 1 );
	// (as the swimming fish carry it: the pattern's number with the seed after it, in a 32-bit float)
	none( ids.filter( ( k ) => {

		f32[ 0 ] = PATTERN[ SPECIES[ FISH[ k ].model ] ? FISH[ k ].model : k ] + seedOf( k );
		return rowOfSeed( f32[ 0 ] - Math.floor( f32[ 0 ] ) ) !== lookIndex( k ) || rowOfSeed( Math.fround( seedOf( k ) ) ) !== lookIndex( k );

	} ), 'and it comes back out of the seed' );
	f32[ 0 ] = 48 + ORDINARY;
	ok( rowOfSeed( f32[ 0 ] % 1 ) === 0 && rowOfSeed( ( 47 + 0.99999 * 0.9 ) % 1 ) === 0, 'no ordinary fish\'s seed is one' );

}

// ---- its water, on the real island
const read = ( f ) => readFileSync( new URL( `../public/world/${ f }`, import.meta.url ) );
const terrain = new TerrainData( 7, decodeIsland( read( 'island.bin' ) ), { offshore: new Offshore( decodeSeabed( read( 'offshore.bin' ) ) ) } );
const P = Game.prototype, game = { app: { terrainData: terrain, finds: null }, _pier: WORLD.pier, findsNear: P.findsNear, windwardAt: P.windwardAt, sandAt: P.sandAt, windReefAt: P.windReefAt, habitatAtPoint: P.habitatAtPoint };
const depthAt = ( x, z ) => Math.max( 0, - terrain.heightAt( x, z ) );
const waterAt = ( x, z ) => P.habitatAtPoint.call( game, x, z, depthAt( x, z ) );
const suits = ( k, h ) => Object.entries( FISH[ k ].habitat ).reduce( ( a, [ w, v ] ) => a + v * h[ w ], 0 );
const inCircle = ( k ) => {

	const A = L[ k ].at, out = [];
	for ( let r = 0; r <= 4; r ++ ) for ( let a = 0; a < Math.max( 1, r * 6 ); a ++ ) out.push( [ A.x + Math.cos( a / Math.max( 1, r * 6 ) * 6.2832 ) * A.r * r / 4.2, A.z + Math.sin( a / Math.max( 1, r * 6 ) * 6.2832 ) * A.r * r / 4.2 ] );
	return out;

};
{

	const share = {}, line = ids.filter( ( k ) => Object.keys( FISH[ k ].habitat ).length );
	for ( const k of line ) {

		const best = Math.max( ...Object.values( FISH[ k ].habitat ) ), pts = inCircle( k );
		share[ k ] = pts.filter( ( [ x, z ] ) => suits( k, waterAt( x, z ) ) > 0.12 * best && depthAt( x, z ) > 0.35 ).length / pts.length;

	}

	// (the creek's a few metres across: a circle on it's mostly mangrove)
	const NARROW = new Set( [ 'graySnapper', 'snook' ] );
	none( line.filter( ( k ) => share[ k ] < ( NARROW.has( k ) ? 0.2 : 0.5 ) ).map( ( k ) => `${ k } ${ share[ k ].toFixed( 2 ) }` ), 'each circle is water its kind lives in, half of it at the least (the creek\'s a fifth)' );
	none( ids.filter( ( k ) => L[ k ].at.r > 450 || L[ k ].at.r < 15 ), 'and no more than 450 m from its middle to its edge' );
	// how deep, for how it's taken: a float's hook reaches a bottom fish only in shallow water; a sinker by hand 250 m; a diver 25
	const mid = ( k ) => depthAt( L[ k ].at.x, L[ k ].at.z );
	none( ids.filter( ( k ) => L[ k ].ways.includes( 'bottom' ) && mid( k ) > 250 || L[ k ].ways.includes( 'spear' ) && mid( k ) > 22 || L[ k ].ways.includes( 'net' ) && mid( k ) > 4 || L[ k ].ways.includes( 'hand' ) && mid( k ) > 15 ).map( ( k ) => `${ k } ${ mid( k ).toFixed( 0 ) } m` ), 'and it\'s as deep as how it\'s taken goes' );
	if ( L.lobster ) {

		const reef = WORLD.reef, spots = inCircle( 'lobster' ).filter( ( [ x, z ] ) => bottomAt( { reefDist: Math.hypot( x - reef.center.x, z - reef.center.z ) - reef.radius, sand: P.sandAt.call( game, x, z ) } ) === 'edge' && depthAt( x, z ) > 1.5 && depthAt( x, z ) < 36 );
		ok( spots.length > 12, `and there's a ridge to set a trap on in the crawfish's (${ spots.length } of ${ inCircle( 'lobster' ).length } spots)` );

	}

	if ( L.goldenCrab ) {

		const q = inCircle( 'goldenCrab' ).map( ( [ x, z ] ) => groundAt( depthAt, x, z ) ), good = q.filter( ( g ) => g.q >= 0.25 );
		ok( good.length > q.length * 0.4 && depthAt( L.goldenCrab.at.x, L.goldenCrab.at.z ) > 300, `and mud for a crab pot in the golden crab's (${ good.length } of ${ q.length } spots, ${ depthAt( L.goldenCrab.at.x, L.goldenCrab.at.z ).toFixed( 0 ) } m down)` );

	}

	// how far it is, for the least boat
	const FAR = { foot: 1100, kayak: 1000, console: 2700, lobster: 5200, sportfisher: 7200, crabber: 9000 }, home = [ 57, 0 ];
	none( ids.filter( ( k ) => FAR[ L[ k ].boat ] && Math.hypot( L[ k ].at.x - home[ 0 ], L[ k ].at.z - home[ 1 ] ) > FAR[ L[ k ].boat ] ), 'none further than its boat goes' );
	// (on foot: a cast from the pier, the beach, or a wade)
	const pier = ( x, z ) => Math.hypot( x - WORLD.pier.x, Math.max( 0, z - WORLD.pier.zEnd ) );
	none( ids.filter( ( k ) => L[ k ].boat === 'foot' && ! ( pier( L[ k ].at.x, L[ k ].at.z ) < L[ k ].at.r + 12 || inCircle( k ).some( ( [ x, z ] ) => depthAt( x, z ) < 1.2 ) ) ), 'and one that needs none is a cast from the pier or a wade' );

}

// ---- when
{

	const bad = [], shut = [], run = [], gap = [], often = {};
	for ( const k of ids ) {

		const W = L[ k ].when;
		if ( W.hours && ! L[ k ].ways.some( ( w ) => [ 'net', 'spear', 'hand', 'trap', 'pot' ].includes( w ) ) ) {

			let a = 0, n = 0;
			for ( let h = 0; h < 24; h += 0.5 ) if ( hoursIn( W.hours, h ) ) a += activity( FISH[ k ].time, h ), n ++;
			if ( a / n < 0.42 ) bad.push( `${ k } ${ ( a / n ).toFixed( 2 ) }` );

		}

		if ( W.season && RUNS[ k ] ) {

			let a = 0, n = 0;
			for ( let d = 1; d <= 28; d ++ ) if ( W.season.includes( seasonAt( ( d - 1 ) * 24 ).id ) ) a += seasonWeight( k, d ), n ++;
			if ( a / n < 0.95 ) run.push( `${ k } ${ ( a / n ).toFixed( 2 ) }` );

		}

		if ( [ W.tide, W.moon, W.weather ].filter( Boolean ).length > 2 ) bad.push( k + ' wants too much' );
		// over ten island years: how many hours of it there are a year, and the longest there's none
		let hours = 0, last = 0, most = 0;
		for ( let T = 6; T < 280 * 24; T += 0.5 ) {

			const w = wants( k, { T, weather: W.weather ? weatherAt( T ) : null } );
			if ( w === null ) {

				hours += 0.5;
				most = Math.max( most, T - last );
				last = T;
				if ( closedOn( k, yearDay( T ) ) ) shut.push( k );

			}

		}

		often[ k ] = hours / 10;
		if ( hours / 10 < 6 || most > 24 * 40 ) gap.push( `${ k } ${ ( hours / 10 ).toFixed( 0 ) } h a year, ${ ( most / 24 ).toFixed( 0 ) } days without` );

	}

	none( bad, 'each about at an hour its kind feeds' );
	none( run, 'and in a season its kind isn\'t scarce in' );
	none( [ ...new Set( shut ) ], 'never one the law\'s shut' );
	none( gap, 'its season, its hours and the rest come together, six hours a year or more, and never more than 40 days between' );
	const sorted = Object.entries( often ).sort( ( a, b ) => a[ 1 ] - b[ 1 ] );
	console.log( `     the least often: ${ sorted.slice( 0, 5 ).map( ( [ k, h ] ) => `${ k } ${ h.toFixed( 0 ) } h` ).join( ', ' ) } a year; every day of it: ${ sorted.filter( ( s ) => s[ 1 ] > 150 ).length } kinds` );

}

// ---- how, on what, with what
{

	const RIG = [ 'float', 'bottom', 'troll', 'kite', 'drop', 'fly' ], bad = [], boats = [], gear = [], lands = [];
	const LEVEL = { lures: [ 'jig', 'plug', 'skirt' ], flies: [ 'flyShrimp', 'flyCrab', 'flyTarpon' ] };
	for ( const k of ids ) {

		const R = L[ k ], rigs = R.ways.filter( ( w ) => RIG.includes( w ) );
		if ( R.boat !== 'foot' && ! BOATS[ R.boat ] ) boats.push( k );
		for ( const [ t, lv ] of Object.entries( R.gear ) ) if ( ! UPGRADES[ t ] || ! UPGRADES[ t ].levels[ lv ] || ( UPGRADES[ t ].on && UPGRADES[ t ].on !== R.boat ) ) gear.push( `${ k } ${ t }` );
		if ( R.ways.includes( 'spear' ) && ( spearRule( k, legendCm( k ) ) !== 'ok' ) ) bad.push( `${ k } isn't speared` );
		if ( R.ways.includes( 'net' ) && ! FISH[ k ].net ) bad.push( `${ k } isn't netted` );
		if ( R.ways.includes( 'net' ) && gearStats( { ...defaultUpgrades(), ...R.gear } ).holdCm < legendCm( k ) ) bad.push( `${ k } goes through its net` );
		if ( R.ways.includes( 'hand' ) && ! FISH[ k ].hand ) bad.push( `${ k } isn't taken by hand` );
		if ( ! rigs.length ) continue;
		// each bait it's said to take fits one of its ways, is one it likes as well as most, and by one of them its kind would have it then
		const hour = R.when.hours ? ( R.when.hours[ 0 ] + ( ( R.when.hours[ 1 ] - R.when.hours[ 0 ] + 24 ) % 24 ) / 2 ) % 24 : 12, d = depthAt( R.at.x, R.at.z );
		for ( const b of R.baits || [ 'shrimp' ] ) {

			const bait = b === 'shrimp' ? null : b;
			if ( bait && ! BAITS[ bait ] ) { bad.push( `${ k }: no such bait, ${ b }` ); continue; }
			const on = rigs.filter( ( w ) => baitFits( w, bait && BAITS[ bait ] ) );
			if ( ! on.length ) bad.push( `${ k }: ${ b } goes on none of its rigs` );
			if ( baitWeight( bait, k ) < ( bait ? 0.75 : 0.35 ) ) bad.push( `${ k } doesn't care for ${ b }` );
			const x = Math.max( ...on.map( ( w ) => {

				// (on a fly it's a fish you've seen that takes: Bites.seenTake)
				if ( w === 'fly' ) return FISH[ k ].sight?.eats[ bait ] || 0;
				const lure = bait && BAITS[ bait ].lure ? bait : null, knots = w === 'troll' ? ( k === 'wahoo' ? 11 : 7 ) : 0;
				const hook = hookOf( w, w === 'bottom' || w === 'drop' ? d - 1 : w === 'float' || w === 'fly' ? Math.min( 6, d - 0.3 ) : 0.3, d, { lure, knots } );
				return hookWeight( k, hook, hour, 0 ) * rigWeight( hook, k );

			} ) );
			if ( ! ( x > 0.04 ) ) bad.push( `${ k } wouldn't take ${ b } so` );

		}

		for ( const w of rigs ) if ( ! ( R.baits || [ 'shrimp' ] ).some( ( b ) => baitFits( w, b === 'shrimp' ? null : BAITS[ b ] ) ) ) bad.push( `${ k }: nothing it takes goes on ${ w }` );
		// (a lure or a fly of its level's got to be in the gear, unless it takes something else too)
		for ( const t in LEVEL ) if ( R.baits && R.baits.every( ( b ) => LEVEL[ t ].includes( b ) ) && ! ( R.gear[ t ] >= Math.min( ...R.baits.map( ( b ) => LEVEL[ t ].indexOf( b ) + 1 ) ) ) ) gear.push( `${ k } wants ${ t }` );

	}

	none( boats, 'each reached by a boat there is' );
	none( gear, 'each wanting gear that\'s sold, for the boat it\'s for' );
	none( bad, 'each on what it takes, the way it\'s taken' );

	// the fight, on the least tackle its row names, by a careful hand: the leader its teeth or its bill want tied on, a big one from the
	// chair with the mate backing her down
	const WIRE = { wahoo: 'wire', barracuda: 'wire' };
	const slow = [];
	for ( const k of ids ) {

		const R = L[ k ], w = R.ways[ 0 ];
		if ( [ 'net', 'hand', 'trap', 'pot' ].includes( w ) ) continue;
		const st = gearStats( { ...defaultUpgrades(), ...R.gear }, R.boat === 'foot' ? 'kayak' : R.boat ), n = 24;
		let won = 0, t = 0;
		for ( let i = 0; i < n; i ++ ) {

			let T, most = null;
			if ( w === 'spear' ) {

				const q = spearTerms( st, { distance: 3, kg: R.kg } );
				T = q.terms;
				most = q.maxDistance;

			} else {

				const rig = Object.assign( Object.create( Rigs.prototype ), { game: { state: { stats: st, leaderPick: WIRE[ k ] || ( FISH[ k ].release || k === 'bluefin' || k === 'swordfish' ? 'heavy' : null ) }, rod: { rig: w, hookM: w === 'bottom' ? 30 : 0 }, hookBait: null },
					app: { boatCtl: { speed: 0 }, player: { riding: false }, boat: { chair: {} } }, inChair: !! R.gear.sfChair, kit: null } );
				T = { ...rig.fightTerms( { species: k, kg: R.kg } ), distance: { troll: 60, kite: 50, bottom: 40 }[ w ] || 22 };

			}

			const g = new CatchMinigame( { species: k, kg: R.kg, ...T, own: fightOf( k ), rng: lcg( i * 7919 + 3 ) } );
			if ( most !== null ) g.maxDistance = most;
			let s = 'fighting';
			while ( s === 'fighting' && g.time < 3000 ) s = g.update( 1 / 30, g.tension < 0.68 && g.surge < 0.6 && ! ( g.bow > 0 && g.leap > 0 ), R.gear.sfMate ? - 1.2 : R.gear.sfChair ? - 0.4 : 0 );
			if ( s === 'caught' ) won ++, t += g.time;

		}

		if ( won / n < 0.75 ) lands.push( `${ k } ${ won } of ${ n }` );
		slow.push( [ k, won ? t / won : 0, won / n ] );
		if ( R.gear.landing === undefined && w !== 'spear' && ! FISH[ k ].protected && R.kg > st.landKg ) lands.push( `${ k } shakes off at the side` );

	}

	none( lands, 'each landed on the tackle its row names, three times in four or more' );
	slow.sort( ( a, b ) => b[ 1 ] - a[ 1 ] );
	console.log( `     the longest fights: ${ slow.slice( 0, 6 ).map( ( [ k, s, p ] ) => `${ k } ${ ( s / 60 ).toFixed( 1 ) } min (${ Math.round( p * 100 ) }%)` ).join( ', ' ) }` );
	none( ids.filter( ( k ) => fightOf( k ).stamina < FISH[ k ].stamina || fightOf( k ).runs < ( FISH[ k ].runs || 1 ) * 0.9 ), 'none of them easier than its kind' );

}

// ---- what's said is what's so
{

	const bad = [], loose = [], left = [];
	const HOURS = /\b(dawn|dusk|noon|midnight|morning|evening|night|sunrise|sunset|daylight|winter|spring|summer|autumn|january|february|march|april|may|june|july|august|september|october|november|december|full moon|new moon|flood|ebb)\b/gi;
	// (the words that are its own row's: 'after dark' and 'a night' for a trap and a hand that take it then, 'daylight' the same)
	const FINE = { lobster: [ 'night', 'daylight' ], goldenCrab: [ 'night', 'daylight' ], swordfish: [ 'night' ], wahoo: [ 'morning' ] }; // (a name's; and nine in the morning's in its hours)
	for ( const k of ids ) {

		const R = L[ k ], all = R.tale + ' ' + ( R.clue.say || R.clue.sign );
		const has = ( w ) => new RegExp( `\\{${ w }1?\\}`, 'i' ).test( all );
		if ( ! /\{at\}/i.test( R.tale ) ) bad.push( `${ k }: its tale doesn't say where` );
		for ( const w of [ 'season', 'hours', 'tide', 'moon', 'weather' ] ) {

			if ( R.when[ w ] && ! has( w ) ) bad.push( `${ k }: ${ w } never told` );
			if ( ! R.when[ w ] && has( w ) ) bad.push( `${ k }: ${ w } told, and it doesn't want any` );

		}

		if ( R.baits && ! has( 'bait' ) ) bad.push( `${ k }: its bait never told` );
		if ( ! has( 'way' ) ) bad.push( `${ k }: how it's taken never told` );
		const raw = all.replace( /\{\w+\}/g, '' ).match( HOURS ) || [];
		const stray = raw.filter( ( w ) => ! ( FINE[ k ] || [] ).includes( w.toLowerCase() ) );
		if ( stray.length ) loose.push( `${ k } '${ stray.join( '\', \'' ) }'` );
		if ( /[{}]|undefined|  /.test( taleOf( k ) + clueOf( k ) + factsOf( k ).map( ( f ) => f.text ).join() ) ) left.push( k );
		if ( ! [ 'toby', 'inez', 'ezra', 'cleve', 'joe', 'marta', 'pearl' ].includes( R.who ) || ( R.clue.who && ( R.clue.who === R.who || ! [ 'toby', 'inez', 'ezra', 'cleve', 'joe', 'marta', 'pearl' ].includes( R.clue.who ) ) ) || ! R.clue.who === ! R.clue.sign ) bad.push( `${ k }: who says` );

	}

	none( bad, 'each tale says where, each clue the rest, and nothing it doesn\'t want' );
	none( loose, 'no season, hour or tide said that isn\'t the row\'s own' );
	none( left, 'every word filled in' );
	none( ids.filter( ( k ) => /\b(red dead|van der linde|jeremy gill|rdr)\b/i.test( JSON.stringify( L[ k ] ) ) ), 'nothing of anyone else\'s' );
	ok( [ 'toby', 'inez', 'ezra', 'cleve', 'joe', 'marta', 'pearl' ].every( ( w ) => ids.some( ( k ) => L[ k ].who === w ) ), `everyone has a story: ${ [ 'toby', 'inez', 'ezra', 'cleve', 'joe', 'marta', 'pearl' ].map( ( w ) => `${ w } ${ ids.filter( ( k ) => L[ k ].who === w ).length }` ).join( ', ' ) }; ${ ids.filter( ( k ) => L[ k ].clue.sign ).length } told by what's found there` );

}

// ---- the hunt
const store = () => {

	const m = new Map();
	return { getItem: ( k ) => m.get( k ) ?? null, setItem: ( k, v ) => m.set( k, String( v ) ) };

};
const again = ( st ) => {

	const n = new GameState( st.storage );
	n.load();
	return n;

};
const WHO = [ 'toby', 'inez', 'ezra', 'cleve', 'joe', 'marta', 'pearl' ];
{

	// how long it's to be waited for, everything right, a bite every so often
	const rng = lcg( 11 ), waits = [];
	for ( let i = 0; i < 4000; i ++ ) {

		const H = newHunt();
		hear( H, 'grunt', 'toby', 1 );
		let t = 0;
		for ( ;; ) {

			const dt = 4 + rng() * 40;
			t += dt;
			if ( meets( H, 'grunt', dt, rng ) ) break;

		}

		waits.push( t );

	}

	waits.sort( ( a, b ) => a - b );
	const mean = waits.reduce( ( a, b ) => a + b, 0 ) / waits.length;
	ok( mean > 120 && mean < 360 && waits[ waits.length - 1 ] <= MOST + 44, `met in ${ ( mean / 60 ).toFixed( 1 ) } min of fishing it right, on average, half of them in ${ ( waits[ 2000 ] / 60 ).toFixed( 1 ) }, and never more than ${ ( waits[ waits.length - 1 ] / 60 ).toFixed( 1 ) }` );
	// and towed: a strike a minute or so on two lines, two in three of them taken up by what else is there
	const tow = [];
	for ( let i = 0; i < 2000; i ++ ) {

		const H = newHunt();
		hear( H, 'tuna', 'cleve', 1 );
		let t = 0;
		for ( ;; ) {

			const dt = 15 + rng() * 45;
			t += dt + 45; // (and the fight with whatever it was)
			if ( meets( H, 'tuna', dt * SLOW.troll, rng ) ) break;

		}

		tow.push( t );

	}

	tow.sort( ( a, b ) => a - b );
	ok( tow[ 1000 ] < 360 && tow[ 1999 ] < 1000, `trolling, half in ${ ( tow[ 1000 ] / 60 ).toFixed( 1 ) } min with the other fish fought between, and never more than ${ ( tow[ 1999 ] / 60 ).toFixed( 1 ) }` );
	const S = newHunt();
	let n = 0;
	for ( let i = 0; i < 4000; i ++ ) if ( meets( S, 'grunt', 20, rng ) ) n ++;
	ok( n / 4000 < 0.04 && n > 0, 'someone who\'s heard nothing may stumble on one, a quarter as often' );

}

{

	// a beginner: the kayak they start with and nothing bought
	const st = new GameState( store() ), first = WHO.map( ( w ) => nextTale( st.legends, w, st, 30 ) );
	none( first.filter( ( k ) => k && ! [ 'foot', 'kayak' ].includes( L[ k ].boat ) ), `a beginner's told of ones they can have: ${ first.filter( Boolean ).map( ( k ) => L[ k ].name ).join( ', ' ) }` );
	const can = ids.filter( ( k ) => canReach( k, st ) );
	ok( can.length >= 6 && can.length < ids.length / 2, `${ can.length } of the ${ ids.length } with the first rod and a kayak: ${ can.join( ', ' ) }` );
	for ( const w of WHO ) for ( let i = 0; i < 9; i ++ ) {

		const k = nextTale( st.legends, w, st, 30 );
		if ( k ) hear( st.legends, k, w, 1 );

	}

	// gear that's kept for a boat you haven't got's no use; each boat's own are told with her, and only with her
	const w = new GameState( store() );
	for ( const [ k, t ] of Object.entries( UPGRADES ) ) w.upgrades[ k ] = t.levels.length - 1;
	const by = {};
	for ( const b of Object.keys( BOATS ) ) {

		w.fleet = { [ b ]: { fuel: null, hull: 0 } };
		by[ b ] = ids.filter( ( k ) => canReach( k, w ) );

	}

	ok( by.kayak.every( ( k ) => by.console.includes( k ) ) && by.lobster.includes( 'lobster' ) && ! by.sportfisher.includes( 'lobster' ) && ! by.crabber.includes( 'bluefin' ) && ( ! L.goldenCrab || by.crabber.includes( 'goldenCrab' ) && ! by.sportfisher.includes( 'goldenCrab' ) && ! by.lobster.includes( 'goldenCrab' ) ), `with all the gear, by the boat: ${ Object.entries( by ).map( ( [ b, l ] ) => `${ b } ${ l.length }` ).join( ', ' ) }` );
	ok( openOnes( st.legends ).length === Math.min( OPEN, can.length ), `no more than ${ OPEN } on the go at once` );

}

{

	// someone with everything, every one of them, the save read back at each step, each lost once in a way of its own first
	let st = new GameState( store() ), told = 0, paid = 0, bad = [], sets = [], T = 30;
	const how = Object.keys( LOST ), rng = lcg( 5 );
	for ( const [ k, t ] of Object.entries( UPGRADES ) ) st.upgrades[ k ] = t.levels.length - 1;
	for ( const b of Object.keys( BOATS ) ) st.fleet[ b ] = { fuel: null, hull: 0 };
	const at0 = st.money;
	st.save();
	for ( let turn = 0; turn < 400 && Object.keys( st.legends.done ).length < ids.length; turn ++ ) {

		T += 24 * 3;
		for ( const w of WHO ) {

			const k = nextTale( st.legends, w, st, T );
			if ( ! k ) continue;
			if ( taleOf( k ).length < 40 ) bad.push( k );
			hear( st.legends, k, w, Math.floor( T / 24 ) );
			told ++;
			st.save();
			st = again( st );
			if ( openOnes( st.legends ).length > OPEN ) bad.push( 'too many open' );

		}

		for ( const w of [ ...WHO, null ] ) for ( const k of cluesOf( st.legends, w ) ) learn( st.legends, k, Math.floor( T / 24 ) );
		st.save();
		st = again( st );
		for ( const k of openOnes( st.legends ) ) {

			if ( st.legends.on[ k ].clue === undefined ) { bad.push( `${ k } never told the rest` ); continue; }
			// the next time it's about, within a year and a bit
			let t = T;
			const env = ( x ) => ( { T: x, weather: L[ k ].when.weather ? weatherAt( x ) : null } );
			while ( ! about( st.legends, k, env( t ) ) && t < T + 24 * 45 ) t += 0.5;
			if ( t >= T + 24 * 45 ) { bad.push( `${ k } never about` ); continue; }
			// fished for with everything right, and lost
			const d = Math.floor( t / 24 );
			for ( let i = 0; i < 30 && ! meets( st.legends, k, 30, rng ); i ++ );
			lose( st.legends, k, how[ told % how.length ], t, d );
			st.save();
			st = again( st );
			const on = st.legends.on[ k ];
			if ( ! on.lost || on.lost.n !== 1 || ! ( on.right >= MOST / 2 ) || on.lost.how !== 'missed' && ( ! resting( st.legends, k, t + 1 ) || resting( st.legends, k, t + REST + 0.1 ) ) || st.legends.done[ k ] ) bad.push( `${ k } lost` );
			// and had
			const f = st.addFish( k, L[ k ].kg, t % 24, { day: d, place: null, method: 'rod', release: L[ k ].back ? 'legend' : null, legend: { x: L[ k ].at.x, z: L[ k ].at.z } } );
			st = again( st );
			const done = st.legends.done[ k ];
			if ( ! done || done.paid || done.kg !== L[ k ].kg || done.day !== d || done.kept !== !! f || ( FISH[ k ].protected || L[ k ].back ) && f ) bad.push( `${ k } had` );
			st.inventory = [];

		}

		for ( const w of WHO ) for ( const k of owedBy( st.legends, w ) ) {

			const was = st.money, twice = again( st ), r = st.payLegend( k );
			if ( ! r || st.money !== was + r.pays ) bad.push( `${ k } paid` );
			paid += r ? r.pays : 0;
			sets.push( ...r.sets );
			// reloaded, and an older copy of the game with it not yet paid: neither's paid again
			if ( again( st ).payLegend( k ) || twice.payLegend( k ) || st.payLegend( k ) ) bad.push( `${ k } paid twice` );
			if ( again( st ).money !== st.money ) bad.push( `${ k }'s money and its mark not in one save` );

		}

	}

	none( [ ...new Set( bad ) ], `all ${ ids.length }, told of, narrowed down, lost, met again, had and paid for, the save read back at each step` );
	const all = ids.reduce( ( a, k ) => a + L[ k ].pays, 0 ) + Object.values( SETS ).reduce( ( a, s ) => a + s.pays, 0 );
	ok( Object.keys( st.legends.done ).length === ids.length && told === ids.length && st.money - at0 === all && paid === all, `each told once, and $${ all } paid, to the dollar` );
	ok( sets.length === 4 && sets[ sets.length - 1 ] === 'all', 'each set paid once, everything last' );
	ok( nextTale( st.legends, 'cleve', st, T ) === null && openOnes( st.legends ).length === 0, 'and nothing left to tell' );

}

{

	// two games on one save, claiming at once
	const s = store(), a = new GameState( s );
	hear( a.legends, 'grunt', 'toby', 0 );
	a.addFish( 'grunt', L.grunt.kg, 19, { day: 0, legend: { x: 0, z: 0 } } );
	const b = again( a ), c = again( a );
	const got = [ b.payLegend( 'grunt' ), a.payLegend( 'grunt' ), c.payLegend( 'grunt' ) ];
	ok( got.filter( Boolean ).length === 1 && again( a ).money === L.grunt.pays && again( a ).legends.done.grunt.paid, 'two claims racing: one\'s paid' );
	// had once is had: another of its kind that big is only a big one
	ok( ! about( b.legends, 'grunt', { T: 19, weather: weatherAt( 19 ) } ) && ! land( b.legends, 'grunt', { kg: 9 } ) && b.legends.done.grunt.kg === L.grunt.kg, 'and there\'s only the one' );
	// let go off its card, or the cooler emptied: it's had all the same
	const d = new GameState( store() );
	d.addFish( 'grunt', L.grunt.kg, 19, { day: 0, legend: { x: 0, z: 0 } } );
	d.freeLast();
	ok( d.legends.done.grunt && ! d.legends.done.grunt.kept && d.inventory.length === 0 && owedBy( d.legends, 'toby' ).includes( 'grunt' ), 'let go, it still counts, and one never told of is paid for by whoever would have told it' );

}

{

	// what's in a save from before, and nonsense in one
	const s = store();
	s.setItem( 'tidewater.save.v1', JSON.stringify( { v: 1, money: 50, log: { grunt: { count: 30, bestKg: 1.2 }, tarpon: { count: 2, bestKg: 44 } } } ) );
	const o = new GameState( s );
	o.load();
	ok( JSON.stringify( o.legends ) === JSON.stringify( newHunt() ) && o.log.grunt.count === 30, 'an old save\'s heard of none, whatever\'s in its log' );
	const H = cleanHunt( { on: { grunt: { by: 'nobody', day: 'x', right: 1e9, rest: 'x', lost: { n: - 1, how: 'eaten' } }, tarpon: { by: 'toby', day: 3, clue: 4, lost: { n: 2, how: 'cut', day: 5 } }, unicorn: { by: 'toby' } }, done: { jack: { kg: 'heavy' }, snook: { kg: 20, paid: 1, place: 'mars' } }, sets: { reef: 'yes', nothing: true } } );
	ok( ! heard( H, 'grunt' ) && H.on.grunt.right === MOST && ! H.on.grunt.lost && H.on.tarpon.clue === 4 && H.on.tarpon.lost.n === 2 && ! H.done.jack && H.done.snook.paid === false && H.done.snook.place === null && ! H.sets.reef, 'nonsense in one\'s left out' );
	ok( H.on.unicorn && JSON.stringify( cleanHunt( JSON.parse( JSON.stringify( H ) ) ) ) === JSON.stringify( H ), 'a newer game\'s kinds are kept as they are, and it reads back as it was written' );
	ok( cleanHunt( null ).on && cleanHunt( [] ).done && ! claim( newHunt(), 'grunt' ), 'nothing\'s nothing' );

}

ok( inWater( 'grunt', L.grunt.at.x + 1, L.grunt.at.z ) && ! inWater( 'grunt', 500, 500 ) && byWay( 'grunt', 'bottom' ) && ! byWay( 'grunt', 'troll' ) && onBait( 'grunt', null ) && ! onBait( 'grunt', 'squid' ) && FACTS.length === 7 && said( 'grunt', 'hours' ).includes( '6:00 PM' ), 'its water, its ways and its baits are the row\'s' );

if ( fails ) {

	console.log( `${ fails } failed` );
	process.exit( 1 );

}
