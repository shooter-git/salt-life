// (M22) The wreck's own fish under Node (world/wreck/WreckLife.js, through Fish.js): their ways round her and through her clear of
// her real steel and of the bottom, with room for the biggest of each kind; holding with their heads to the tide; going round; to
// cover when a diver comes at them fast, and out again once it's quiet; a slow stalker let near; none in a plate, ever.
//   node test/wreck-fish.mjs
import { readFileSync } from 'node:fs';
import { Group, Vector3 } from 'three';
import { TerrainData } from '../src/world/TerrainData.js';
import { decodeIsland } from '../src/world/terrain/IslandDecode.js';
import { WORLD } from '../src/world/WorldLayout.js';
import { FishSchools } from '../src/world/Fish.js';
import { wreckGeometries } from '../src/world/Wreck.js';
import { wreckDebris } from '../src/world/wreck/WreckDebris.js';
import { WreckSteel, packSteel } from '../src/world/wreck/WreckSteel.js';
import { ROUTES, routeOf, routeAt } from '../src/world/wreck/WreckLife.js';
import { toWorld, wreckSpots } from '../src/world/wreck/WreckPlan.js';
import { tideState } from '../src/game/IslandClock.js';

let failed = 0;
const check = ( ok, what ) => {

	console.log( ( ok ? 'ok   ' : 'FAIL ' ) + what );
	if ( ! ok ) failed ++;

};

const read = ( n ) => decodeIsland( readFileSync( new URL( '../public/world/' + n, import.meta.url ) ) );
const terrain = new TerrainData( 7, read( 'island-1024.bin' ) ), ground = ( x, z ) => terrain.heightAt( x, z );
const steel = new WreckSteel( packSteel( [ ...Object.values( wreckGeometries() ).map( ( g ) => ( { position: g.attributes.position.array, index: g.index.array, uv: g.attributes.uv.array, meta: g.attributes.aMeta.array } ) ), wreckDebris( ground ) ] ) );
const N = WORLD.northReef;
const make = () => new FishSchools( { parent: new Group(), terrain, ground: null, tier: 'low', center: WORLD.reef.center, radius: WORLD.reef.radius + 10, north: { center: N.center, radius: N.radius, anchors: wreckSpots(), wreck: wreckSpots() } } );

// ---- the ways themselves
{

	const o = new Float32Array( 7 );
	for ( const name of Object.keys( ROUTES ) ) {

		const R = routeOf( name );
		let least = Infinity, dry = Infinity, turn = 0, was = null;
		for ( let s = 0; s < R.length; s += 0.1 ) {

			routeAt( R, s, o );
			const q = steel.nearest( o[ 0 ], o[ 1 ], o[ 2 ], 3, {} );
			least = Math.min( least, ( q ? q.d : 3 ) - o[ 6 ], o[ 1 ] - ground( o[ 0 ], o[ 2 ] ) - o[ 6 ] );
			dry = Math.min( dry, - o[ 1 ] );
			if ( was ) turn = Math.max( turn, Math.acos( Math.min( 1, o[ 3 ] * was[ 0 ] + o[ 4 ] * was[ 1 ] + o[ 5 ] * was[ 2 ] ) ) / 0.1 );
			was = [ o[ 3 ], o[ 4 ], o[ 5 ] ];

		}

		check( least >= 0 && dry > 0.85 && turn < 5, `${ name }: ${ R.length.toFixed( 0 ) } m round, clear of her steel and the bottom by its room and ${ ( least * 100 ).toFixed( 0 ) } cm, ${ dry.toFixed( 1 ) } m down at the shallowest, its tightest turn ${ ( 1 / turn ).toFixed( 1 ) } m` );

	}

}

const own = ( F ) => F.groups.filter( ( g ) => g.route );
const inside = ( F ) => {

	// (how near the middle of any of them has come to steel, for how thick it is)
	let least = Infinity;
	for ( const g of own( F ) ) for ( let k = 0; k < g.count; k ++ ) {

		const i = g.offset + k;
		if ( F.held[ i ] ) continue;
		const q = steel.nearest( F.pos[ i * 3 ], F.pos[ i * 3 + 1 ], F.pos[ i * 3 + 2 ], 1, {} );
		least = Math.min( least, ( q ? q.d : 1 ) - F.size[ i ] * 0.1 );

	}

	return least;

};

// ---- left alone: they hold, go round, heads to the tide
{

	const F = make(), away = new Vector3( - 462, - 3, - 800 );
	let least = Infinity, rounds = 0, held = 0, facing = 0, faced = 0;
	const seaward = new Vector3( ...toWorld( 'bow', 17, 0, 0 ) ).sub( new Vector3( ...toWorld( 'bow', 40, 0, 0 ) ) ).setY( 0 ).normalize();
	for ( let t = 0; t < 180; t += 0.1 ) {

		F.islandT = 10;
		F.update( 0.1, away );
		if ( Math.round( t * 10 ) % 5 === 0 ) least = Math.min( least, inside( F ) );
		for ( const g of own( F ) ) {

			if ( g.way.state === 'round' ) rounds ++;
			else if ( g.way.state === 'hold' ) held ++;
			if ( g.way.state === 'hold' && g.way.t < 18 ) for ( let k = 0; k < g.count; k ++ ) {

				const i3 = ( g.offset + k ) * 3, v = new Vector3( F.vel[ i3 ], 0, F.vel[ i3 + 2 ] ).normalize().dot( seaward ) * ( tideState( 10 ).flood ? 1 : - 1 );
				faced ++;
				if ( v > - 0.05 ) facing ++;

			}

		}

	}

	check( own( F ).length === 7 && rounds > 0 && held > rounds * 0.4, `three minutes alone: holding alongside, and going round now and then (${ ( rounds / ( rounds + held ) * 100 ).toFixed( 0 ) }% of the time)` );
	check( facing / faced > 0.9, `held, with their heads to the tide (${ ( facing / faced * 100 ).toFixed( 0 ) }% of them)` );
	check( least > 0, `none in a plate all that while (the nearest ${ ( least * 100 ).toFixed( 0 ) } cm clear of its flank)` );

}

// ---- a diver: how near each lets one come, slowly and fast; to cover, and out again
{

	const near = ( name, speed ) => {

		const F = make(), g = own( F ).find( ( q ) => q.sp.name === name ), eye = new Vector3(), i3 = g.offset * 3;
		for ( let t = 0; t < 3; t += 0.1 ) F.update( 0.1, eye.set( - 462, - 3, - 800 ) );
		g.way.t = 60;
		const at = () => new Vector3( F.pos[ i3 ], F.pos[ i3 + 1 ], F.pos[ i3 + 2 ] );
		// (in from off her port side, the way that's open)
		const from = at().add( new Vector3( ...toWorld( 'stern', 8, 2, - 20 ) ).sub( new Vector3( ...toWorld( 'stern', 8, 2, 0 ) ) ).setY( 0 ).setLength( 11 ) );
		eye.copy( from );
		F.diver.has = false;
		let d = Infinity, gone = null, least = Infinity;
		for ( let t = 0; t < 40 && gone === null; t += 0.05 ) {

			const to = at().sub( eye ), l = to.length();
			d = l;
			eye.addScaledVector( to, Math.min( 1, speed * 0.05 / l ) );
			F.update( 0.05, eye );
			if ( g.way.state === 'cover' ) gone = d;
			if ( d < 0.4 ) gone = d;

		}

		// on after it a moment, then away and still
		let there = false, out = 0;
		for ( let t = 0; t < 14; t += 0.05 ) {

			F.update( 0.05, eye );
			least = Math.min( least, inside( F ) );
			there = there || g.way.there;

		}

		const c = at(), hid = there && steel.hit( eye, c ) < 1;
		eye.set( - 462, - 3, - 800 );
		F.diver.has = false;
		for ( let t = 0; t < 100; t += 0.1 ) {

			F.update( 0.1, eye );
			least = Math.min( least, inside( F ) );
			if ( ! out && g.way.state === 'hold' ) out = t;

		}

		return { gone, there, hid, out, least };

	};
	for ( const name of [ 'blackGrouper', 'muttonSnapper', 'graySnapper', 'goliathGrouper' ] ) {

		const slow = near( name, 0.35 ), fast = near( name, 2.5 );
		check( slow.gone < 3.4 && fast.gone > slow.gone * 1.7, `${ name }: a slow stalker gets within ${ slow.gone.toFixed( 1 ) } m, one kicking hard ${ fast.gone.toFixed( 1 ) } m` );
		check( fast.there && fast.out > 3 && fast.out < 88, `   then it's in cover${ fast.hid ? ', her steel between you' : '' }, and holding alongside again ${ fast.out.toFixed( 0 ) } s after you've gone` );
		check( Math.min( slow.least, fast.least ) > 0, '   and never through a plate, however fast it went' );

	}

}

// ---- one off the shaft makes its way back; two games lay them out alike; what it costs
{

	const F = make(), eye = new Vector3( - 462, - 3, - 800 ), g = own( F ).find( ( q ) => q.route === 'hold' ), i = g.offset;
	for ( let t = 0; t < 2; t += 0.1 ) F.update( 0.1, eye );
	F.hold( i, ...toWorld( 'stern', 14, 3, - 11 ), new Vector3( 1, 0, 0 ), 0, 1 );
	F.update( 0.1, eye );
	F.release( i );
	let t = 0;
	for ( ; t < 60 && ( F.aux[ i * 8 + 2 ] || t < 0.5 ); t += 0.1 ) F.update( 0.1, eye );
	check( t < 40 && t > 1, `one torn off a shaft is back among its own in ${ t.toFixed( 0 ) } s` );
	const A = make(), B = make();
	check( A.pos.every( ( v, k ) => v === B.pos[ k ] ) && A.size.every( ( v, k ) => v === B.size[ k ] ), 'two games lay the same fish out in the same places' );
	const t0 = performance.now();
	for ( let k = 0; k < 2000; k ++ ) for ( const q of own( A ) ) A.stepGroup( q, 1 / 60, eye );
	const us = ( performance.now() - t0 ) / 2;
	check( us < 400, `all of them stepped in ${ us.toFixed( 0 ) } us a frame here` );

}

console.log( failed ? `${ failed } failed` : 'all passed' );
process.exit( failed ? 1 : 0 );
