// (M22) Plain-node tests of the villagers (docs/m22/seasons.md). Where they are (game/Villagers.js): each in the same place for
// everyone from the clock alone, in at night, at each of their places by the time they're due off again, walking at a walking pace with
// no jumps, their ways kept in VillagerWays.js, nobody through anybody. And what they tell you (game/Advice.js, over the real island
// and seabed): the places are where they're said to be; what's advised raises that kind's bites against a random hour, place or bait,
// over eight weeks and four sorts of player; nobody's sent where they can't go, out in a storm, or for a bait they can't get; and how
// it's put (game/Talk.js): the same all day, different by the day, nobody's words another's.
//
//   node test/villagers.mjs

import { readFileSync } from 'node:fs';
import { TerrainData } from '../src/world/TerrainData.js';
import { decodeIsland } from '../src/world/terrain/IslandDecode.js';
import { Offshore, decodeSeabed } from '../src/world/terrain/Offshore.js';
import { WORLD } from '../src/world/WorldLayout.js';
import { Game } from '../src/game/Game.js';
import { FISH } from '../src/game/FishTable.js';
import { BAITS } from '../src/game/Bait.js';
import { placeOf } from '../src/game/Places.js';
import { secondsBetween, advance, DAY_RATE } from '../src/game/IslandClock.js';
import { weatherAt, edgeAt } from '../src/game/Weather.js';
import { VILLAGERS, VILLAGER_IDS, SPOTS, legs, wayOf, whereIs, everyone } from '../src/game/Villagers.js';
import { WAYS } from '../src/game/VillagerWays.js';
import { KNOWS, PLACES_TOLD, AHEAD, baitsFor, rateOf, reaches, tipsFor, waters } from '../src/game/Advice.js';
import { ASKS, hello, nextRun, say, trapsSaid } from '../src/game/Talk.js';
import { closedOn, runState, seasonWeight, yearDay } from '../src/game/Season.js';

let fails = 0;
const ok = ( c, msg ) => {

	if ( ! c ) { fails ++; console.log( 'FAIL', msg ); } else console.log( 'ok  ', msg );

};
let seed = 5;
const rng = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;
const pick = ( l ) => l[ Math.floor( rng() * l.length ) ];

// ---- where they are
{

	ok( legs().every( ( [ a, b ] ) => WAYS[ `${ a }>${ b }` ] && SPOTS[ a ] && SPOTS[ b ] ), `a way worked out for each of the ${ legs().length } legs of their days` );
	ok( JSON.stringify( everyone( 9.2, 12 ) ) === JSON.stringify( everyone( 9.2, 12 ) ), 'the same place for everyone, from the hour and the day' );
	ok( VILLAGER_IDS.every( ( id ) => [ 22, 0, 3, 4.5 ].every( ( h ) => whereIs( id, h, 9 ).doing === 'in' ) ), 'in at night' );
	ok( VILLAGER_IDS.every( ( id ) => VILLAGERS[ id ].pace >= 0.8 && VILLAGERS[ id ].pace <= 1.4 ), 'at a walking pace' );
	// a day through, a frame at a time: no jump further than their pace takes them, but from the door to their seats
	let worst = 0, late = [], met = Infinity, meets = 0, through = 0;
	for ( const day of [ 5, 6 ] ) {

		let hour = 0, d = day, last = null;
		for ( let t = 0; d === day; t ++ ) {

			const at = everyone( hour, d ), now = Object.fromEntries( VILLAGER_IDS.map( ( id ) => [ id, { ...at[ id ] } ] ) );
			if ( last ) for ( const id of VILLAGER_IDS ) {

				const a = last[ id ], b = now[ id ], m = Math.hypot( a.x - b.x, a.z - b.z );
				if ( ( a.doing === 'sit' ) === ( b.doing === 'sit' ) ) worst = Math.max( worst, m / ( VILLAGERS[ id ].pace * 0.25 ) );

			}

			for ( let i = 0; i < 4; i ++ ) for ( let k = i + 1; k < 4; k ++ ) {

				const a = now[ VILLAGER_IDS[ i ] ], b = now[ VILLAGER_IDS[ k ] ];
				if ( a.doing === 'in' || b.doing === 'in' || ! ( a.walking || b.walking ) ) continue;
				const m = Math.hypot( a.x - b.x, a.z - b.z );
				if ( m < 2 ) meets ++;
				if ( m < 0.4 ) through ++;
				met = Math.min( met, m );

			}

			last = now;
			( { hour, day: d } = advance( hour, d, DAY_RATE, 0.25 ) );

		}

	}

	ok( worst < 3.2, `no jumps: the fastest any moves is ${ worst.toFixed( 1 ) } times their pace, stepping aside` );
	ok( through === 0, `nobody through anybody (the nearest two pass, ${ met.toFixed( 2 ) } m; ${ ( meets / 4 ).toFixed( 0 ) } s of two days within 2 m of each other)` );
	for ( const id of VILLAGER_IDS ) {

		const day = VILLAGERS[ id ].day;
		day.forEach( ( [ h, to ], i ) => {

			const next = day[ ( i + 1 ) % day.length ][ 0 ], from = day[ ( i + day.length - 1 ) % day.length ][ 1 ];
			const there = wayOf( from, to ).length / VILLAGERS[ id ].pace, got = secondsBetween( h, 1, next, next > h ? 1 : 2 );
			if ( there > got - 40 ) late.push( `${ id } to ${ to }` );

		} );

	}

	ok( ! late.length, `each is at each place a good while before they're off again${ late.length ? `: not ${ late.join( ', ' ) }` : '' }` );
	const a = whereIs( 'cleve', 9.6 + 0.5, 3 ), b = whereIs( 'cleve', 9.6 + 0.5, 3, 20 );
	ok( a.walking && b.walking && b.left > a.left + 19, 'kept talking on his way, he falls behind the clock by as far as he\'d have walked' );

}

// ---- what they tell you, over the real island
const read = ( f ) => new Uint8Array( readFileSync( new URL( `../public/world/${ f }`, import.meta.url ) ) );
const land = new TerrainData( 7, decodeIsland( read( 'island.bin' ) ), { offshore: new Offshore( decodeSeabed( read( 'offshore.bin' ) ) ) } );
const P = Game.prototype, game = { app: { terrainData: land, finds: null }, _pier: WORLD.pier, findsNear: P.findsNear, windwardAt: P.windwardAt, sandAt: P.sandAt, windReefAt: P.windReefAt, habitatAtPoint: P.habitatAtPoint };
const habitat = waters( { depthAt: ( x, z ) => Math.max( 0, - land.heightAt( x, z ) ), habitatAtPoint: ( x, z, d ) => P.habitatAtPoint.call( game, x, z, d ),
	sideAt: ( x, z ) => P.windwardAt.call( game, x, z ), bigAt: ( x, z ) => P.windReefAt.call( game, x, z ), farAt: edgeAt } );
{

	const want = { pier: 'bay', shore: 'bay', surf: 'northBeach', flats: 'coast', creek: 'creek', bay: 'bay', reef: 'bay', windReef: 'windReef', shelf: 'shelf', dropoff: 'dropoff', weed: 'blue', ledge: 'ledge' };
	const got = Object.fromEntries( Object.entries( PLACES_TOLD ).map( ( [ k, p ] ) => [ k, placeOf( habitat( k ), p.x, p.z ) ] ) ), off = Object.keys( want ).filter( ( k ) => want[ k ] !== got[ k ] );
	ok( ! off.length, `each place they tell of is where it's said to be${ off.length ? `: not ${ off.map( ( k ) => `${ k } (${ got[ k ] })` ).join( ', ' ) }` : '' }` );
	ok( habitat( 'pier' ).pier > 0.9 && habitat( 'reef' ).reef > 0.9 && habitat( 'flats' ).shallows > 0.9, 'the pier, the reef and the flats too' );
	const all = Object.values( KNOWS ).flatMap( ( k ) => k.places );
	ok( new Set( all ).size === all.length && all.length === Object.keys( PLACES_TOLD ).length, 'no two know the same place' );

}

const PLAYERS = [
	{ name: 'a kayak, nothing bought', boats: [ 'kayak' ], state: { bait: {}, upgrades: {} }, drop: false, leader: 'mono' },
	{ name: 'a console, shrimp and a jig', boats: [ 'kayak', 'console' ], state: { bait: { liveShrimp: 6 }, upgrades: { lures: 1 } }, drop: false, leader: 'fluoro' },
	{ name: 'the lobster boat, everything', boats: [ 'console', 'lobster' ], state: { bait: { ballyhoo: 6, squid: 6 }, upgrades: { lures: 3 } }, drop: true, leader: 'fluoro' },
];
{

	const score = { hour: [], place: [], bait: [] }, by = {};
	let told = 0, worse = 0, unreachable = 0, storm = 0, wrongBait = 0, gone = 0, late = 0;
	const lines = {}, targets = {};
	for ( let day = 1; day <= 56; day += 3 ) for ( const who of VILLAGER_IDS ) {

		const you = PLAYERS[ ( ( day - 1 ) / 3 + who.length ) % PLAYERS.length ], T = ( day - 1 ) * 24 + pick( [ 6.5, 9.5, 13, 17 ] );
		const env = { T, weather: ( t ) => weatherAt( t ), habitat, ...you }, r = tipsFor( who, env ), key = [];
		for ( const t of r.tips ) {

			told ++;
			if ( ! reaches( t.spot, you.boats ) || ( t.how[ 0 ] === 'drop' && ! you.drop ) ) unreachable ++;
			if ( [ 'gale', 'storm', 'hurricane' ].includes( weatherAt( t.T ).id ) ) storm ++;
			const b = baitsFor( t.how[ 0 ], you.state ).find( ( x ) => x.bait === t.bait );
			if ( ! b || ( BAITS[ t.bait ] && BAITS[ t.bait ].lure && ! ( you.state.upgrades.lures >= BAITS[ t.bait ].level ) ) ) wrongBait ++;
			if ( ! ( t.from <= t.T && t.to >= t.T ) || t.T < T || t.T > T + AHEAD ) late ++;
			if ( closedOn( t.species, yearDay( t.T ) ) ) gone ++;
			// against a random hour that day, a random one of the places they know that you can get to, a random bait that fits the rig
			const mean = ( n, f ) => { let x = 0; for ( let i = 0; i < n; i ++ ) x += f(); return x / n; };
			const out = () => { for ( ;; ) { const x = T + rng() * 24; if ( ! [ 'gale', 'storm', 'hurricane' ].includes( weatherAt( x ).id ) ) return x; } };
			const hour = mean( 16, () => rateOf( env, { ...t, T: out() } ) );
			const spots = Object.keys( PLACES_TOLD ).filter( ( s ) => reaches( s, you.boats ) );
			const place = mean( 16, () => rateOf( env, { ...t, spot: pick( spots ) } ) );
			const baits = baitsFor( t.how[ 0 ], you.state );
			const bait = mean( 16, () => rateOf( env, { ...t, bait: pick( baits ).bait } ) );
			for ( const [ k, x ] of [ [ 'hour', hour ], [ 'place', place ], [ 'bait', bait ] ] ) {

				const gain = t.rate / Math.max( x, 1e-9 );
				score[ k ].push( gain );
				if ( gain < 1 ) worse ++;
				if ( gain < 1 && process.argv.includes( '-v' ) ) console.log( who, t.species, t.spot, t.how.join( '/' ), t.bait, t.got, ( t.T % 24 ).toFixed( 1 ), k, gain.toFixed( 2 ) );

			}

			by[ who ] = ( by[ who ] || 0 ) + 1;

		}

		for ( const { id } of ASKS ) key.push( say( who, id, { result: r, T, locale: 'en-US' } ) );
		( lines[ who ] ||= new Set() ).add( key.join( ' / ' ) );
		if ( process.argv.includes( '-v' ) ) console.log( day, who, you.name, r.none || r.tips.map( ( t ) => t.species ).join( ' ' ), '|', key.length ? '' : '', say( who, 'biting', { result: r, T, locale: 'en-US' } ) );
		if ( r.tips[ 0 ] ) ( targets[ who ] ||= new Set() ).add( r.tips[ 0 ].species );
		if ( key.some( ( l ) => ! l || /undefined|null|NaN|\{|\}/.test( l ) || l.length > 190 ) ) ok( false, `a line gone wrong: ${ key.join( ' / ' ) }` );

	}

	const mid = ( l ) => [ ...l ].sort( ( a, b ) => a - b )[ Math.floor( l.length / 2 ) ];
	ok( told > 120, `${ told } tips over eight weeks: ${ Object.entries( by ).map( ( [ k, n ] ) => `${ k } ${ n }` ).join( ', ' ) }` );
	ok( worse / told / 3 < 0.03, `what's advised is worse than chance in ${ ( worse / told / 3 * 100 ).toFixed( 1 ) }% of them` );
	ok( mid( score.hour ) > 1.25 && mid( score.place ) > 1.5 && mid( score.bait ) > 1.3, `that kind bites, at the middle of them, ${ mid( score.hour ).toFixed( 1 ) } times as often as at a random hour, ${ mid( score.place ).toFixed( 1 ) } as at a random place and ${ mid( score.bait ).toFixed( 1 ) } as on a random bait` );
	ok( ! unreachable && ! storm && ! wrongBait && ! gone && ! late, 'nobody sent where they can\'t go, out in a storm, for a bait they can\'t have, after what\'s shut, or at an hour that\'s gone' );
	ok( VILLAGER_IDS.every( ( id ) => lines[ id ].size > 12 && targets[ id ].size >= 3 ), `they've something different to say by the day (${ VILLAGER_IDS.map( ( id ) => `${ id } ${ targets[ id ].size } kinds` ).join( ', ' ) })` );
	const mine = VILLAGER_IDS.map( ( id ) => new Set( Array.from( { length: 60 }, ( _, d ) => hello( id, d * 24 ) ) ) );
	ok( mine.every( ( s, i ) => s.size === 3 && mine.every( ( o, k ) => k === i || ! [ ...s ].some( ( l ) => o.has( l ) ) ) ), 'and each their own way of saying it' );

}

// the seasons in it: what's told of comes round with the year, and it's in its run when they say so
{

	const you = PLAYERS[ 2 ], fair = weatherAt( 0, 'fair' ), at = ( day, who = 'cleve' ) => tipsFor( who, { T: ( day - 1 ) * 24 + 9, weather: () => fair, habitat, ...you }, { n: 14 } ).tips;
	const rank = ( day, id, who ) => { const i = at( day, who ).findIndex( ( t ) => t.species === id ); return i < 0 ? 99 : i; };
	ok( rank( 2, 'wahoo' ) < rank( 12, 'wahoo' ) && rank( 12, 'blueMarlin' ) < rank( 2, 'blueMarlin' ), 'Cleve\'s wahoo sooner in January than in June, his blue marlin the other way about' );
	ok( rank( 11, 'tarpon', 'toby' ) < rank( 26, 'tarpon', 'toby' ), 'Toby\'s tarpon in May sooner than in November' );
	let bad = 0, n = 0;
	for ( let day = 1; day <= 28; day ++ ) for ( const who of VILLAGER_IDS ) {

		const next = nextRun( who, ( day - 1 ) * 24 + 10 );
		if ( ! next ) continue;
		n ++;
		if ( runState( next.species, ( day - 1 + next.days ) % 28 + 1 ) !== 'run' || seasonWeight( next.species, ( day - 1 + next.days ) % 28 + 1 ) <= seasonWeight( next.species, day ) ) bad ++;

	}

	ok( n > 60 && ! bad, 'and what they say is coming, comes, on the day they say' );
	ok( /Shut till August/.test( trapsSaid( 9 * 24, 5 ) ) && /in 7 days/.test( trapsSaid( 9 * 24, 5 ) ) && /5 nights/.test( trapsSaid( 3 * 24, 5 ) ), 'Ezra has the crawfish\'s season right' );

}

// weather: nobody's sent out in what'd drown them
{

	const env = ( id, boats ) => ( { T: 9, weather: () => weatherAt( 0, id ), habitat, ...PLAYERS[ 0 ], boats } );
	ok( VILLAGER_IDS.every( ( id ) => tipsFor( id, env( 'gale', [ 'sportfisher' ] ) ).none === 'rough' ) && tipsFor( 'ezra', { ...env( 'fair', [ 'kayak' ] ), weather: () => ( { ...weatherAt( 0, 'fair' ), wind: 13 } ) } ).none === 'windy', 'in a gale they all say stay in; in a stiff wind, the old man to a kayak' );
	ok( tipsFor( 'cleve', env( 'fair', [ 'kayak' ] ) ).tips.every( ( t ) => t.spot === 'bay' ), 'and Cleve sends a kayak no further than the bay' );

}

void FISH;
if ( fails ) { console.log( `\n${ fails } FAILED` ); process.exit( 1 ); }
console.log( '\nall passed' );
