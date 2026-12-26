// (M22) Golden crab (src/game/Crab.js; docs/m22/crab.md): the ground out there (the real seabed's), where a pot may be set, its soak and
// its bait, what comes up, a hurricane, and what the save keeps.   node test/crab.mjs
import { readFileSync } from 'node:fs';
import * as C from '../src/game/Crab.js';
import { FISH, fishWeightKg, fishValue, spearRule } from '../src/game/FishTable.js';
import { TerrainData } from '../src/world/TerrainData.js';
import { decodeIsland } from '../src/world/terrain/IslandDecode.js';
import { Offshore, decodeSeabed } from '../src/world/terrain/Offshore.js';

let failed = 0;
const check = ( ok, what ) => {

	console.log( `${ ok ? 'ok  ' : 'FAIL' } ${ what }` );
	if ( ! ok ) failed ++;

};
const mean = ( a ) => a.reduce( ( s, v ) => s + v, 0 ) / Math.max( 1, a.length );

// ---- where they are
{

	const read = ( f ) => new Uint8Array( readFileSync( new URL( `../public/world/${ f }`, import.meta.url ) ) );
	const T = new TerrainData( 7, decodeIsland( read( 'island.bin' ) ), { offshore: new Offshore( decodeSeabed( read( 'offshore.bin' ) ) ) } );
	const depthAt = ( x, z ) => Math.max( 0, - T.heightAt( x, z ) );
	const n = { mud: 0, broken: 0, rock: 0, steep: 0 }, good = [], best = [];
	for ( let x = - 9000; x < 9500; x += 96 ) for ( let z = - 9000; z < 9500; z += 96 ) {

		const g = C.groundAt( depthAt, x, z );
		if ( ! ( g.id in n ) ) continue;
		n[ g.id ] ++;
		if ( g.q > 0.5 ) good.push( g.far );
		if ( g.q > 0.9 ) best.push( g.far );

	}

	const all = n.mud + n.broken + n.rock + n.steep, share = ( k ) => n[ k ] / all;
	check( share( 'mud' ) > 0.2 && share( 'mud' ) < 0.5 && share( 'rock' ) > 0.2 && share( 'broken' ) > 0.15, `the slope's a mix: ${ Object.keys( n ).map( ( k ) => `${ k } ${ Math.round( 100 * share( k ) ) }%` ).join( ', ' ) }` );
	good.sort( ( a, b ) => a - b );
	best.sort( ( a, b ) => a - b );
	check( good[ 0 ] > 2000 && good[ 0 ] < 2800, `good crab ground from ${ ( good[ 0 ] / 1000 ).toFixed( 1 ) } km off the harbour` );
	check( best[ 0 ] > 4500 && best.length > 20, `the best of it only further out: from ${ ( best[ 0 ] / 1000 ).toFixed( 1 ) } km` );
	// (a string's length along the slope can lie on one patch of it)
	let run = 0, longest = 0;
	for ( let x = 0; x < 1200; x += 24 ) {

		run = C.groundAt( depthAt, x, 2424 ).id === 'mud' ? run + 24 : 0;
		longest = Math.max( longest, run );

	}

	check( longest >= C.STRING.gap * ( C.STRING.most - 1 ), `down the canyon there's ${ longest } m of mud to run a string over` );

}

// ---- the rules of a place
check( C.whyNot( { depth: 120, id: 'shallow' } ).startsWith( 'Too shallow' ) && C.whyNot( { depth: 1200, id: 'deep' } ).startsWith( 'Too deep' ) && C.whyNot( { depth: 480, id: 'steep' } ).startsWith( 'A rock wall' ), 'too shallow, too deep, too steep: each said' );
check( C.whyNot( { depth: 480, id: 'rock' } ) === null && C.whyNot( { depth: 480, id: 'mud', speed: 5 } ).startsWith( 'Slow' ), 'rock\'s only poor, and she can\'t be going fast' );
check( C.groundId( { depth: 500, slope: 0.5, hollow: 8 } ) === 'mud' && C.groundId( { depth: 500, slope: 0.5, hollow: - 8 } ) === 'rock' && C.groundId( { depth: 500, slope: 0.9, hollow: 8 } ) === 'steep', 'mud in the hollows, rock on the spurs' );
check( C.byDepth( 500 ) === 1 && C.byDepth( 300 ) < 0.5 && C.byDepth( 850 ) < 0.4 && C.byDepth( 190 ) === 0, `best about 500 m: ${ [ 210, 300, 400, 500, 650, 800 ].map( ( d ) => `${ d } m ${ C.byDepth( d ).toFixed( 2 ) }` ).join( ', ' ) }` );
check( C.byDistance( 2500 ) < 0.7 && C.byDistance( 7000 ) === 1, 'fished down close in' );

// ---- the soak, the bait
check( C.grown( 1 ) > 0.4 && C.grown( 1 ) < 0.55 && C.grown( 3 ) > 0.8 && C.grown( 7 ) === 1, `a day ${ C.grown( 1 ).toFixed( 2 ) } of it, three ${ C.grown( 3 ).toFixed( 2 ) }` );
check( C.meanCatch( 1, 12 ) < 0.75 * C.meanCatch( 1, 7 ) && C.meanCatch( 1, 40 ) > 0.25 * C.meanCatch( 1, 7 ), 'past its bait they find the way out, down to a floor' );
check( C.meanCatch( 1, 5, false ) < 1.2, 'next to nothing with no bait' );
{

	const T0 = 24 * 40, string = ( seed, q, over = {} ) => ( { pots: Array.from( { length: 5 }, () => ( { x: 0, z: 0, q, depth: 500, ...over } ) ), T: T0, at: null, seed } );
	const kg = [], keep = [], back = [], crabs = [];
	let odd = 0;
	for ( let seed = 1; seed <= 300; seed ++ ) for ( let i = 0; i < 5; i ++ ) {

		const p = C.potOf( string( seed, 1 ), i, T0 + 24 * 5, 0 );
		kg.push( p.kg );
		keep.push( p.keep );
		back.push( p.back );
		odd += p.others.length;
		crabs.push( ...p.crabs );

	}

	check( mean( kg ) > 9 && mean( kg ) < 14, `a pot on the best ground, five days: ${ mean( keep ).toFixed( 1 ) } to keep, ${ mean( kg ).toFixed( 1 ) } kg (20 to 30 lb a pot is what's hoped for), ${ mean( back ).toFixed( 2 ) } put back` );
	check( mean( kg ) * 5 * FISH.goldenCrab.price > 280, `a string of five: $${ Math.round( mean( kg ) * 5 * FISH.goldenCrab.price ) }` );
	check( mean( back ) * 100 > 10 && mean( back ) * 100 < 160, `${ Math.round( mean( back ) * 100 ) } put back of 100 pots` );
	check( odd / 1500 > 0.08 && odd / 1500 < 0.16, 'something else in one pot in eight' );
	const males = crabs.filter( ( c ) => ! c.female );
	check( Math.abs( mean( males.map( ( c ) => c.kg ) ) - 0.98 ) < 0.08, `a male's ${ mean( males.map( ( c ) => c.kg ) ).toFixed( 2 ) } kg (0.93 in Wenner's, whose traps kept the small ones)` );
	check( crabs.every( ( c ) => ! c.keep || ! c.female && c.kg >= C.KEEP_KG ), 'only males of a pound and a quarter are kept' );
	check( Math.max( ...crabs.map( ( c ) => c.kg ) ) <= FISH.goldenCrab.kg[ 1 ], 'none past the biggest on record' );
	const a = C.potOf( string( 7, 1 ), 2, T0 + 30, 0 ), b = C.potOf( string( 7, 1 ), 2, T0 + 30, 0 ), other = C.potOf( string( 7, 1 ), 3, T0 + 30, 0 );
	check( JSON.stringify( a ) === JSON.stringify( b ) && JSON.stringify( a.crabs ) !== JSON.stringify( other.crabs ), 'the same pot has the same in it however often it\'s asked, and each its own' );
	const high = [], low = [];
	for ( let seed = 1; seed <= 200; seed ++ ) {

		high.push( ...C.potOf( string( seed, 1, { depth: 260 } ), 0, T0 + 120, 0 ).crabs );
		low.push( ...C.potOf( string( seed, 1, { depth: 600 } ), 0, T0 + 120, 0 ).crabs );

	}

	check( mean( high.map( ( c ) => + c.female ) ) > 2 * mean( low.map( ( c ) => + c.female ) ), 'more females high on the slope' );

}

// ---- the hauler
check( C.haulS( 500 ) < 70 && C.haulS( 500, 11.5 ) < 45 && C.nextS() < 5, `the first of a string is up from 500 m in ${ Math.round( C.haulS( 500 ) ) } s (${ Math.round( C.haulS( 500, 11.5 ) ) } on the bigger hauler), each behind it in ${ C.nextS().toFixed( 1 ) }` );

// ---- a hurricane: nothing's lost, and at worst a buoy
{

	let took = 0, of = 0, kept = true;
	for ( let seed = 1; seed <= 120; seed ++ ) {

		const T0 = seed * 24, strings = [ { pots: [ { x: 1, z: 2, q: 0.5, depth: 480 }, { x: 3, z: 4, q: 0.6, depth: 490 } ], T: T0, at: null, seed: seed * 77, buoy: true, mark: 4, seen: T0 } ];
		const was = JSON.stringify( strings[ 0 ].pots ), gone = C.settleStrings( strings, T0 + 24 * 60, { since: 0 } );
		of ++;
		took += gone.length;
		kept &&= JSON.stringify( strings[ 0 ].pots ) === was && strings[ 0 ].T === T0 && strings[ 0 ].mark === 4;

	}

	check( kept, 'every pot where it was set, still fishing, its mark kept' );
	check( took > 0 && took < of, `${ took } of ${ of } lost a buoy in two months` );
	check( C.stormTold( 0 ) === null && C.stormTold( 2 ).length === 2, `told: ${ C.stormTold( 1 ).join( ' ' ) }` );

}

// ---- the save
{

	const c = C.cleanCrab( { strings: [ { pots: [ { x: 1, z: 2, q: 0.7, depth: 480 }, { x: NaN, z: 2 }, { x: 3, z: 4, q: 9, bait: false } ], T: 5, seed: 3, mark: 7 }, { pots: 'x', T: 1 }, null, { pots: [], T: 3 } ], bait: 7, baited: 3.5 } );
	check( c.strings.length === 1 && c.strings[ 0 ].pots.length === 2 && c.strings[ 0 ].pots[ 1 ].q === 1 && c.strings[ 0 ].pots[ 1 ].bait === false && c.bait === 7 && c.baited === 0, 'read back clean, nonsense dropped' );
	check( JSON.stringify( C.cleanCrab( JSON.parse( JSON.stringify( c ) ) ) ) === JSON.stringify( c ), 'and the same again' );
	check( JSON.stringify( C.cleanCrab( undefined ) ) === JSON.stringify( C.newCrab() ), 'an old save has none' );
	const many = C.cleanCrab( { strings: Array.from( { length: 9 }, () => ( { pots: Array.from( { length: 5 }, () => ( { x: 1, z: 1 } ) ), T: 1 } ) ) } );
	check( C.downPots( many ) === 20, 'never more down than she can own' );
	const up = { crabPots: 2 }, k = C.newCrab();
	check( C.buyBait( k, 5 ) === 0 && C.buyBait( k, 50 ) === C.BAIT.price && k.bait === C.BAIT.per, 'bait bought by the tub' );
	for ( let i = 0; i < 9; i ++ ) C.baitPot( k, up );
	check( k.bait === 0 && C.baitedPots( k, up ) === 5 && C.aboardPots( k, up ) === 10, 'and a pot\'s worth into each' );

}

// ---- the kind
check( Math.abs( fishWeightKg( 'goldenCrab', 19.3 ) - 2.091 ) < 0.02, 'a 193 mm one weighs what Wenner\'s did' );
check( spearRule( 'goldenCrab', 15 ) === 'byHand' && fishValue( 'goldenCrab', 1 ) >= 6, 'not speared, and worth something' );

console.log( failed ? `${ failed } FAILED` : 'all ok' );
process.exit( failed ? 1 : 0 );
