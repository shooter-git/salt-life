// (M22) The bluefin (docs/m22/bluefin.md): its size from ICCAT's relation, where and on what it bites and how seldom, what it's
// worth by its size with every other kind's price as it was, room for the biggest, the gaff, and its fight: long runs, going
// down and circling under the boat, on the 80-class, the 130-class, with the mate, and on light tackle.
//
//   node test/bluefin.mjs

import { FISH, FISH_IDS, fishLengthCm, fishValue, isTrophy, spearRule } from '../src/game/FishTable.js';
import { SPECIES, SKIN, PATTERN } from '../src/world/fish/FishSpecies.js';
import { fishGeometry } from '../src/world/fish/FishGeometry.js';
import { habitatAt, rollWeight } from '../src/game/Bites.js';
import { baitWeight } from '../src/game/Bait.js';
import { atHook, hookOf, leaderRisk, leapsOf, pickOnRig } from '../src/game/rigs/Presentation.js';
import { Rigs } from '../src/game/rigs/Rigs.js';
import { CatchMinigame, SOUND } from '../src/game/CatchMinigame.js';
import { gearStats, defaultUpgrades, UPGRADES } from '../src/game/Gear.js';
import { GameState } from '../src/game/GameState.js';
import { keepCatch, meltKgH, shortOf } from '../src/game/Seaworthy.js';
import { ordersFor } from '../src/game/Orders.js';
import { weekOrder } from '../src/game/WeekOrder.js';
import { cell } from '../tools/fight-sweep.mjs';

let failed = 0;
const ok = ( good, what ) => {

	console.log( `${ good ? 'ok  ' : 'FAIL' } ${ what }` );
	if ( ! good ) failed ++;

};
let seed = 9;
const rng = () => ( ( seed = ( seed * 1664525 + 1013904223 ) >>> 0 ) / 4294967296 );
const F = FISH.bluefin, [ LO, HI ] = F.kg;
const medianOf = ( bait ) => new Array( 4001 ).fill( 0 ).map( () => rollWeight( 'bluefin', rng, bait ) ).sort( ( a, b ) => a - b )[ 2000 ];

// ---- its size: ICCAT's for the western stock (Rodriguez-Marin et al. 2015), its fork 0.92 of its length on these lobes
{

	const S = SPECIES.bluefin, fork = S.body + S.caudal.len * S.caudal.fork;
	let worst = 0;
	for ( let kg = LO; kg <= HI; kg += 30 ) worst = Math.max( worst, Math.abs( 1.77054e-5 * ( 0.92 * fishLengthCm( 'bluefin', kg ) ) ** 3.001252 / kg - 1 ) );
	ok( worst < 0.01 && Math.abs( fork - 0.92 ) < 0.01, `${ LO } to ${ HI } kg is ${ fishLengthCm( 'bluefin', LO ).toFixed( 0 ) } to ${ fishLengthCm( 'bluefin', HI ).toFixed( 0 ) } cm, within ${ ( worst * 100 ).toFixed( 1 ) }% of ICCAT's; its fork at ${ fork.toFixed( 3 ) } of its length` );
	const m = medianOf( 'ballyhoo' );
	ok( m > 190 && m < 240, `half of those on a trolled ballyhoo over ${ m.toFixed( 0 ) } kg (Bimini's 1956 tournament: 213)` );
	ok( HI <= 679 && ! F.protected && ! F.release && ! F.bag && spearRule( 'bluefin', 250 ) === 'notTarget', 'none past the rod and reel record; kept, and not a fish to spear' );

}

// ---- the model: a bluefin, not a yellowfin (its pectorals and its second dorsal short, its body deeper, its head bigger)
{

	const B = SPECIES.bluefin, Y = SPECIES.yellowfin, top = ( S ) => Math.max( ...S.top.map( ( p ) => p[ 1 ] ) ) + Math.max( ...S.bot.map( ( p ) => p[ 1 ] ) );
	const tall = ( S ) => S.dorsal.find( ( d ) => ! d.spiny ).h[ 0 ][ 1 ];
	ok( PATTERN.bluefin !== undefined && SKIN.bluefin && B.pattern === PATTERN.bluefin && new Set( Object.values( PATTERN ) ).size === Object.keys( PATTERN ).length && Object.keys( PATTERN ).every( ( k, i, a ) => Object.values( PATTERN ).includes( i ) && i < a.length ), 'a skin of its own, the patterns numbered without a gap (the skins\' table is by row)' );
	ok( B.pectoral.len < 0.8 * B.opercle * B.body && tall( B ) < tall( Y ) && top( B ) > top( Y ) && B.opercle > Y.opercle, 'its pectorals under 80% of its head, its second dorsal shorter than a yellowfin\'s, deeper, its head bigger' );
	const tris = [ 0, 1, 2, 3 ].map( ( lod ) => fishGeometry( B, { lod, pose: 'swim' } ).index.count / 3 );
	ok( tris[ 0 ] < 5500 && tris[ 1 ] < 1000 && tris[ 2 ] < 320 && tris[ 3 ] < 100, `no heavier than the others of its build (${ tris.join( ', ' ) } triangles)` );

}

// ---- the price: a kilo's rises with its size, and nothing else's has moved by a cent
{

	const was = ( id, kg ) => {

		const f = FISH[ id ], t = ( kg - f.kg[ 0 ] ) / Math.max( f.kg[ 1 ] - f.kg[ 0 ], 1e-6 );
		return f.protected ? 0 : Math.max( 1, Math.round( f.price * kg * ( 1 + 0.25 * Math.max( 0, t - 0.7 ) / 0.3 ) ) + ( f.bounty || 0 ) );

	};
	let same = 0, moved = [];
	for ( const id of FISH_IDS ) if ( ! FISH[ id ].grade ) for ( let i = 0; i <= 40; i ++ ) {

		const [ a, b ] = FISH[ id ].kg, kg = a + ( b - a ) * i / 40;
		if ( fishValue( id, kg ) === was( id, kg ) ) same ++;
		else moved.push( id );

	}

	ok( ! moved.length && FISH_IDS.filter( ( id ) => FISH[ id ].grade ).join() === 'bluefin', `every other kind's price as it was (${ same } weights)` );
	const top = fishValue( 'bluefin', HI ), mid = fishValue( 'bluefin', medianOf( null ) ), big = fishValue( 'bluefin', medianOf( 'ballyhoo' ) ), small = fishValue( 'bluefin', LO ) / LO, yf = fishValue( 'yellowfin', LO ) / LO;
	ok( top >= 41500 && top <= 42500, `the biggest, ${ HI } kg: $${ top }` );
	ok( mid > 2000 && mid < 5000 && big > 3000 && big < 7000, `a typical one $${ mid }, on a trolled ballyhoo $${ big }` );
	ok( Math.abs( small / yf - 1 ) < 0.15, `the smallest close to a yellowfin's price ($${ small.toFixed( 0 ) } a kg, a yellowfin of its weight $${ yf.toFixed( 0 ) })` );
	let up = true;
	for ( let kg = LO + 5; kg <= HI; kg += 5 ) if ( fishValue( 'bluefin', kg ) / kg < fishValue( 'bluefin', kg - 5 ) / ( kg - 5 ) - 0.01 ) up = false;
	ok( up && isTrophy( 'bluefin', 400 ) && ! isTrophy( 'bluefin', 300 ), 'the heavier, the more a kilo' );
	// (Joe's lists and the week's order never ask for one: double a giant's price would buy the sportfisher twice)
	let asked = false;
	for ( let d = 0; d < 1500; d ++ ) if ( ordersFor( d ).some( ( o ) => o.species === 'bluefin' ) || weekOrder( d * 864e5 * 7 ).species === 'bluefin' ) asked = true;
	ok( ! asked, 'never on a wanted list or the week\'s order' );

}

// ---- rare: some of the marlin's bites on the same spread, none on shrimp, none on the shelf
{

	const spread = ( where, bait, kind = 'troll' ) => {

		const c = {}, n = 60000;
		for ( let i = 0; i < n; i ++ ) {

			const h = atHook( habitatAt( { reefDist: 5000, pierDist: 5000, ...where } ), hookOf( kind, 0.3, where.depth, { knots: 7, lines: 5, leader: 'heavy' } ) );
			const id = pickOnRig( h, 11, rng, bait );
			c[ id ] = ( c[ id ] || 0 ) + 1 / n;

		}

		return c;

	};
	const edge = spread( { depth: 300, slope: 0.5 }, 'ballyhoo' ), blue = spread( { depth: 1500 }, 'ballyhoo' ), shelf = spread( { depth: 60 }, 'ballyhoo' );
	ok( edge.bluefin > 0.0008 && edge.bluefin < 0.02 && edge.bluefin < edge.blueMarlin && blue.bluefin > 0 && blue.bluefin < blue.blueMarlin / 2, `on a spread along the drop-off ${ ( edge.bluefin * 100 ).toFixed( 2 ) }% of the strikes (a blue marlin ${ ( edge.blueMarlin * 100 ).toFixed( 1 ) }%), in the blue ${ ( blue.bluefin * 100 ).toFixed( 2 ) }%` );
	ok( ! shelf.bluefin, 'none on the shelf' );
	ok( baitWeight( null, 'bluefin' ) < 0.05 && baitWeight( 'mullet', 'bluefin' ) > baitWeight( 'ballyhoo', 'bluefin' ) && baitWeight( 'conch', 'bluefin' ) < 0.1, 'a big live mullet above all, then ballyhoo; next to nothing on shrimp' );

}

// ---- room for it, sold and kept
{

	const kit = ( u ) => gearStats( { ...defaultUpgrades(), ...u }, 'sportfisher' );
	const base = kit( {} ), box = kit( { sfFishBox: 1 } );
	const room = ( s, ice ) => {

		let kg = LO;
		while ( kg <= HI && shortOf( { cap: s.holdKg, fish: 0, ice, melt: meltKgH( s.holdKg, true ) }, kg ) <= 1e-6 ) kg += 1;
		return kg - 1;

	};
	ok( room( box, 600 ) >= HI && room( box, 0 ) >= HI, `her big fish box (${ box.holdKg } kg) takes the biggest, iced to the lid or not` );
	ok( room( base, 200 ) > 280 && room( base, 200 ) < 300, `the box she comes with one to ${ room( base, 200 ) } kg` );
	const st = new GameState( { load: () => null, save: () => {} } );
	st.boat = 'sportfisher';
	ok( st.addFish( 'bluefin', 420, 11, { day: 3, place: 'dropoff' } ) === null && ! st.lastCatch.kept && ! st.roomFor( st.lastCatch ), 'too big for that one, even empty: let go' );
	st.upgrades.sfFishBox = 1;
	const f = st.addFish( 'bluefin', 420, 11, { day: 3, place: 'dropoff' } );
	const was = st.money, sold = f && st.sell( [ f.id ] );
	ok( f && f.value === fishValue( 'bluefin', 420 ) && st.money === was + f.value && sold.count === 1 && st.log.bluefin.bestKg === 420, `in the big box, a 420 kg one kept, sold for $${ f && f.value } and in the log` );
	// (and it ages as any fish does: a day without ice loses it, a day on ice doesn't touch it)
	const g = () => [ { kg: 420, value: 30000 } ], iced = keepCatch( g(), 200, 24, 0.67 ), warm = keepCatch( g(), 0, 9, 0.67 ), off = keepCatch( g(), 0, 13, 0.67 );
	ok( iced.fish[ 0 ].value === 30000 && warm.fish[ 0 ].value === 22500 && off.fish.length === 0, `iced a day it's worth all of it; nine hours warm $${ warm.fish[ 0 ].value }; thirteen, nothing` );
	ok( UPGRADES.landing.levels[ 1 ].landKg >= HI, `a gaff gets the biggest aboard (${ UPGRADES.landing.levels[ 1 ].landKg } kg)` );

}

// ---- the fight
{

	const at = ( line, reel, hold, kg, mate = false ) => cell( { line, reel, hold, key: hold, electric: false, mate }, 'bluefin', kg, 20 );
	const say = ( c ) => `${ Math.round( 100 * c.caught ) }%${ c.caught ? ` in ${ ( c.t / 60 ).toFixed( 1 ) } min` : '' }`;
	const typical = 214;
	const c80 = at( 4, 4, 'chair', typical ), s80 = at( 4, 4, 'harness', typical ), c60 = at( 3, 3, 'chair', typical );
	const m80 = cell( { line: 4, reel: 4, hold: 'chair', key: 'chair', electric: false }, 'blueMarlin', typical, 20 );
	ok( c80.caught >= 0.6 && c80.t > 8 * 60 && c80.t > 1.3 * m80.t, `a typical one, ${ typical } kg, on the 80-class from the chair: ${ say( c80 ) } (a blue marlin of its weight ${ say( m80 ) })` );
	ok( s80.caught <= 0.1 && c60.caught <= 0.1, `standing ${ say( s80 ) }; on 60 lb from the chair ${ say( c60 ) }` );
	const big = at( 5, 5, 'chair', 350 ), big80 = at( 4, 4, 'chair', 350 ), top = at( 5, 5, 'chair', HI ), topMate = at( 5, 5, 'chair', HI, true );
	ok( big.caught >= 0.8 && big80.caught <= 0.1, `350 kg: on the 130-class ${ say( big ) }, on the 80-class ${ say( big80 ) }` );
	ok( topMate.caught >= 0.8 && top.caught <= 0.5, `the biggest: on the 130-class with the mate backing down ${ say( topMate ) }, without him ${ say( top ) }` );
	const light = [ [ 0, 0, 'hand' ], [ 1, 1, 'hand' ], [ 2, 2, 'hand' ], [ 2, 2, 'harness' ] ].map( ( [ l, r, h ] ) => at( l, r, h, LO + 5 ).caught );
	ok( light.every( ( x ) => x <= 0.05 ), `the smallest on 8, 15 and 30 lb: ${ light.map( ( x ) => `${ Math.round( x * 100 ) }%` ).join( ', ' ) }` );
	ok( leaderRisk( 'fluoro', 'bluefin' ).wear > 0 && leaderRisk( 'heavy', 'bluefin' ).wear === 0 && ! leapsOf( 'bluefin' ), 'it wears through fluorocarbon and not 200 lb mono, and never jumps' );

	// (how it goes: on top and away, then down, then round and round under you, and up beaten)
	const run = ( species, floorM ) => {

		let s = 77, deep = 0, circles = 0, early = 0, longest = 0, on = 0;
		const g = new CatchMinigame( { species, kg: 214, lineKg: UPGRADES.line.levels[ 4 ].lineKg, reelSpeed: 2.6, dragKg: 24, holdKg: 40, spoolM: 868, chair: true, twoSpeed: true, landAt: 3, tired: 0.3, distance: 60, floorM, rng: () => ( ( s = ( s * 1664525 + 1013904223 ) >>> 0 ) / 4294967296 ) } );
		while ( g.state === 'fighting' && g.time < 2400 ) {

			g.update( 1 / 30, g.tension < 0.68 && g.surge < 0.6 );
			if ( g.time < 15 ) early = Math.max( early, g.hookM );
			deep = Math.max( deep, g.hookM );
			if ( g.circling ) circles += 1 / 30;
			on = g._surgeT > 0 ? on + 1 / 30 : 0;
			longest = Math.max( longest, on );

		}

		return { st: g.state, deep, circles, early, longest, end: g.hookM };

	};
	const b = run( 'bluefin', Infinity ), y = run( 'blueMarlin', Infinity ), shoal = run( 'bluefin', 40 );
	ok( b.st === 'caught' && b.early < 5 && b.deep > 60 && b.deep <= SOUND.m && b.end < 3, `on top at first (${ b.early.toFixed( 0 ) } m down), then to ${ b.deep.toFixed( 0 ) } m, and up at the end` );
	ok( b.circles > 60 && b.longest > 1.4 * y.longest, `${ b.circles.toFixed( 0 ) } s circling under the boat; its runs to ${ b.longest.toFixed( 1 ) } s, a marlin's ${ y.longest.toFixed( 1 ) }` );
	ok( y.deep === 0 && ! y.circles && shoal.deep <= 38 + 1e-6, `a marlin stays up; over 40 m of water it goes no deeper than ${ shoal.deep.toFixed( 0 ) }` );
	const T = Object.assign( Object.create( Rigs.prototype ), { game: { state: { stats: gearStats( { ...defaultUpgrades(), line: 5, reel: 5, rod: 3, leader: 3, landing: 1 }, 'sportfisher' ), leaderPick: null }, rod: { rig: 'troll', hookM: 0 }, hookBait: null }, app: { boatCtl: { speed: 0 }, player: { riding: false }, boat: {}, terrainData: { heightAt: () => - 420 } }, inChair: false, kit: null } ).fightTerms( { species: 'bluefin', kg: 300, at: { x: 0, z: 0 } } );
	ok( Math.abs( T.floorM - 420 ) < 1 && T.landAt === 3 && T.tired === 0.3 && T.wear === 0, 'the game tells it how much water it has' );

}

console.log( failed ? `${ failed } failed` : 'all passed' );
process.exit( failed ? 1 : 0 );
