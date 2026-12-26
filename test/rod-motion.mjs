// (M22) How a rod's cast, held against what a real one does (stream ROD: docs/m22/rod.md), in plain Node, every rod there is, stepped
// at 20, 60 and 144 frames a second:
//   - the blank's thrown back through the stroke, deepest before the line leaves, straight again within a tenth of a second or so,
//     past it once by under half as much, and still within a second; each rod by its own;
//   - the stroke's one motion: no jump in where it's held, its fastest just before the stop;
//   - the same at any frame rate; and the cast goes where, and as far as, it did before M22;
//   - a rod's its own length however far it's bent; another player's rod does the same from what their pose says.
//   node test/rod-motion.mjs
import { Group, PerspectiveCamera, Scene, Vector3 } from '../src/engine/index.js';
import { G } from '../src/core/Globals.js';
import { FishingRod } from '../src/game/FishingRod.js';
import { ACTIONS, CAST, RodMotion, curveOf } from '../src/game/rigs/RodMotion.js';
import { bendPoint } from '../src/game/rigs/RodBend.js';
import { RODS } from '../src/game/rigs/GearModels.js';
import { theirRod } from '../src/together/TheirRod.js';

let fails = 0;
const ok = ( c, msg ) => {

	if ( ! c ) fails ++;
	console.log( c ? 'ok  ' : 'FAIL', msg );

};
const HAND = [ 0, 0, 0 ], IDLE = { elev: 0.46, side: 0, hand: HAND, rate: 10 }, REST = { x: 0, z: 0 };

// a cast of `rod` at `fps`: its bend (back +) and how it's held, from letting go
const cast = ( rod, power, fps, top = false ) => {

	const m = new RodMotion( { elev: 0.46, side: 0, hand: HAND } ), dt = 1 / fps, T = [];
	m.fit( rod, top );
	m.windup( { elev: CAST.back, side: 0, hand: HAND } );
	for ( let i = 0; i < Math.round( 1.1 * fps ); i ++ ) m.step( dt, IDLE.back || { ...IDLE, elev: CAST.back }, REST );
	m.cast( { elev: CAST.follow, side: 0, hand: HAND }, power );
	for ( let t = dt; t < 1.6; t += dt ) {

		m.step( dt, { ...IDLE, elev: CAST.follow }, REST );
		T.push( { t, b: m.b.z * ( top ? - 1 : 1 ), e: m.elev } );

	}

	return { T, m };

};
const read = ( T ) => {

	const back = T.reduce( ( a, s ) => s.b > a.b ? s : a ), on = T.filter( ( s ) => s.t > back.t ), over = on.reduce( ( a, s ) => s.b < a.b ? s : a );
	return { back, over, straight: on.find( ( s ) => s.b <= 0 ).t, still: T.filter( ( s ) => Math.abs( s.b ) > 0.05 * back.b ).pop().t };

};

// ---- the blank through a cast
ok( ACTIONS.length === RODS.length, `every rod its own figures (${ RODS.length })` );
for ( let r = 0; r < RODS.length; r ++ ) {

	const A = ACTIONS[ r ], { T } = cast( r, 1, 240 ), R = read( T ), name = RODS[ r ].label;
	ok( Math.abs( R.back.b - A.load ) < 0.01 && R.back.t < A.stroke && R.back.t > 0.5 * A.stroke, `${ name }: bent back ${ ( R.back.b * 100 ).toFixed( 0 ) }% of its length at its deepest, ${ R.back.t.toFixed( 3 ) } s in, before the line leaves at ${ A.stroke } s` );
	ok( R.straight - R.back.t > 0.04 && R.straight - R.back.t < 0.15 && R.over.b < 0 && - R.over.b < 0.42 * R.back.b && R.still < 0.75, `     straight again ${ ( R.straight - R.back.t ).toFixed( 2 ) } s on, past it by ${ ( - R.over.b / R.back.b * 100 ).toFixed( 0 ) }% of that, still by ${ R.still.toFixed( 2 ) } s` );

}

const g = read( cast( 1, 1, 240 ).T ), s = read( cast( 2, 1, 240 ).T ), c = read( cast( 4, 1, 240 ).T );
ok( g.straight < s.straight && s.straight < c.straight + 0.02 && g.back.b > 2 * c.back.b, 'the light graphite\'s the quickest, the surf rod slower, the chair rod slower again and hardly bent: no two look the same' );
ok( read( cast( 1, 0.1, 240 ).T ).back.b < 0.5 * g.back.b, 'a soft cast bends it less than half as far' );
ok( read( cast( 3, 1, 240, true ).T ).back.b > 0.05, 'with its reel on top it\'s thrown back as any other (it bent forward, into the stroke)' );

// ---- the stroke
{

	const { T } = cast( 1, 1, 960 ), w = T.map( ( x, i ) => i ? ( T[ i - 1 ].e - x.e ) * 960 : 0 );
	const peak = w.indexOf( Math.max( ...w ) );
	let jerk = 0;
	for ( let i = 2; i < w.length; i ++ ) jerk = Math.max( jerk, Math.abs( w[ i ] - w[ i - 1 ] ) );
	ok( T[ peak ].t > 0.06 && T[ peak ].t < ACTIONS[ 1 ].stroke && w[ peak ] > 12 && w[ peak ] < 25 && jerk < 0.8, `the stroke speeds up to ${ w[ peak ].toFixed( 0 ) } rad/s at ${ T[ peak ].t.toFixed( 3 ) } s, and never changes speed by more than ${ jerk.toFixed( 2 ) } in a thousandth of a second (it was thrown to 51 at once)` );
	// (let go of while it's still being drawn back: on from there, as fast as it's going)
	const m = new RodMotion( { elev: 0.46, side: 0, hand: HAND } );
	m.fit( 1 );
	m.windup( { elev: CAST.back, side: 0, hand: HAND } );
	let was = m.elev, jump = 0, v = 0;
	const step = () => {

		m.step( 1 / 240, IDLE, REST );
		const v1 = ( m.elev - was ) * 240;
		jump = Math.max( jump, Math.abs( v1 - v ) );
		v = v1;
		was = m.elev;

	};
	for ( let i = 0; i < 36; i ++ ) step();
	m.cast( { elev: CAST.follow, side: 0, hand: HAND }, 0.15 );
	for ( let i = 0; i < 200; i ++ ) step();
	ok( jump < 2.2, `let go of on the way back, it turns round and goes: no jump (${ jump.toFixed( 1 ) } rad/s in a 240th of a second at most)` );

}

// ---- any frame rate
for ( const r of [ 0, 1, 2, 4 ] ) {

	const a = read( cast( r, 1, 60 ).T ), b = read( cast( r, 1, 144 ).T ), d = cast( r, 1, 20 ).T, f = cast( r, 1, 240 ).T;
	let off = 0;
	for ( const x of d ) off = Math.max( off, Math.abs( x.b - f.reduce( ( p, q ) => Math.abs( q.t - x.t ) < Math.abs( p.t - x.t ) ? q : p ).b ) );
	ok( Math.abs( a.back.b - b.back.b ) < 0.012 && Math.abs( a.straight - b.straight ) < 0.02 && off < 0.012, `${ RODS[ r ].label }: the same at 144, 60 and 20 frames a second (never ${ ( off * 100 ).toFixed( 1 ) }% of its length apart)` );

}

{

	const m = new RodMotion();
	m.fit( 1 );
	for ( let i = 0; i < 200; i ++ ) m.step( 0.1, IDLE, { x: 0.1, z: - 0.3 } );
	ok( Math.abs( m.b.z + 0.3 ) < 1e-3 && Math.abs( m.b.x - 0.1 ) < 1e-3, 'at ten frames a second it settles where it\'s pulled (it used to blow up)' );
	m.b.x = NaN;
	m.step( 1 / 60, IDLE, REST );
	ok( m.b.x === 0, 'and a broken bend starts again at rest' );

}

// ---- where a cast goes, as it did before M22 (measured at 60 frames a second, still air, from 2 m up)
{

	const WAS = [ [ [ 0, 0, 0 ], 22, 9.5, 16.37, 24.64 ], [ [ 1, 1, 1 ], 27, 9.74, 17.45, 29.63 ], [ [ 2, 1, 2 ], 34, 9.91, 18.93, 33.82 ], [ [ 2, 2, 2 ], 34, 9.88, 18.63, 33.24 ], [ [ 3, 3, 3 ], 27, 9.71, 17.34, 29.5 ], [ [ 4, 5, 5 ], 27, 9.71, 17.34, 29.5 ] ];
	G.windSpeed.value = 0;
	const cpu = new Float32Array( 32 );
	for ( let i = 0; i < 8; i ++ ) cpu[ i * 4 + 3 ] = - 6;
	const camera = new PerspectiveCamera( 60, 1.6, 0.1, 500 );
	camera.position.set( 0, 2, 0 );
	camera.lookAt( 0, 2, 10 );
	camera.updateMatrixWorld( true );
	let worst = 0, late = 0, slack = 0, stray = 0;
	for ( const [ [ rod, reel, line ], castM, ...far ] of WAS ) [ 0.1, 0.5, 1 ].forEach( ( power, k ) => {

		const R = new FishingRod( { scene: new Scene(), camera, query: { allocate: () => 0, setPoint() {}, cpuValid: true, cpu }, terrain: { heightAt: () => - 6 } } );
		R.setGear( { castM, reelSpeed: 1, model: { rod, reel, line } } );
		R.equip( true );
		const step = () => R.update( 1 / 60, { visible: true } );
		for ( let i = 0; i < 90; i ++ ) step();
		R.startWindup();
		for ( let i = 0; i < Math.round( power * 66 ); i ++ ) step();
		R.release();
		let t = 0;
		while ( R.state === 'flick' ) step(), t += 1 / 60;
		late = Math.max( late, t );
		// (the float where it's drawn, as it leaves: on the end of its bit of line, and on its way in a line that never doubles back)
		slack = Math.max( slack, R.lineMat.uniforms.lineB.value.distanceTo( R.lineTip ) );
		let z = - 9;
		while ( R.state === 'flying' ) {

			step();
			const at = R.lineMat.uniforms.lineB.value.z;
			stray = Math.max( stray, z - at );
			z = at;

		}

		worst = Math.max( worst, Math.abs( R.bobber.z - far[ k ] ) );

	} );
	ok( worst < 0.85, `every cast goes as far as it did, within ${ worst.toFixed( 2 ) } m (the most with the reels on top, whose rods bent the wrong way)` );
	ok( late < 0.151, `the line leaves ${ late.toFixed( 3 ) } s after you let go at most (it was 0.1)` );
	ok( slack < 1 && stray < 0.02, `the float leaves from the end of its line, ${ slack.toFixed( 2 ) } m off the tip at most, and goes straight on` );

}

// ---- its length, bent
{

	let worst = 0;
	for ( let r = 0; r < RODS.length; r ++ ) for ( const b of [ 0.1, 0.25, 0.42 ] ) {

		const fit = { x: 0.5, y: 2.3 }, p = curveOf( r, b );
		let len = 0, was = null;
		for ( let i = 0; i <= 200; i ++ ) {

			const q = bendPoint( new Vector3( 0, 0.5 + 1.8 * i / 200, 0 ), fit, { x: 0, y: 0, z: - 1, w: b }, { x: p, y: 2.3 } );
			if ( was ) len += q.distanceTo( was );
			was = q;

		}

		worst = Math.max( worst, Math.abs( len / 1.8 - 1 ) );

	}

	ok( worst < 0.005, `bent as far as it goes a blank's its own length, within ${ ( worst * 100 ).toFixed( 2 ) }%` );

}

// ---- another player's, from what their pose says ten times a second
{

	const rod = new FishingRod( { scene: new Scene(), camera: new PerspectiveCamera(), query: { allocate: () => 0, setPoint() {}, cpuValid: false }, terrain: { heightAt: () => - 6 } } );
	const o = { tackle: rod.tackle(), avatar: { hand: ( out ) => out.set( 0, 1.1, 0 ) } }, figure = new Group(), scene = new Scene(), gear = { rod: 1, reel: 1, line: 1 };
	const c = { rod: 1, bobber: null, tension: 0, fp: null, fl: null, fw: 0, gear }, L = o.tackle.line.material.uniforms, at = [];
	const go = ( n ) => {

		for ( let i = 0; i < n; i ++ ) {

			theirRod( o, c, figure, 1 / 60, { scene, on: true } );
			at.push( { e: o.rod.m.elev, b: o.rod.m.b.z, tip: L.lineA.value.clone(), line: o.tackle.line.visible, end: L.lineB.value.clone(), state: c.rod } );

		}

	};
	go( 30 );
	c.rod = 2;
	go( 70 );
	c.rod = 3;
	for ( let i = 0; i < 9; i ++ ) {

		c.bobber = new Vector3( 0, 3.5 + i * 0.4, 2 + i * 2 );
		go( 6 );

	}

	c.rod = 4;
	go( 30 );
	let turn = 0, leap = 0;
	for ( let i = 1; i < at.length; i ++ ) {

		turn = Math.max( turn, Math.abs( at[ i ].e - at[ i - 1 ].e ) );
		if ( at[ i ].line && at[ i - 1 ].line && at[ i ].state === 3 ) leap = Math.max( leap, at[ i ].end.distanceTo( at[ i - 1 ].end ) );

	}

	const thrown = at.filter( ( x ) => x.state === 3 ), deep = Math.max( ...thrown.map( ( x ) => x.b ) );
	ok( turn < 0.35 && Math.abs( deep - ACTIONS[ 1 ].load ) < 0.04, `another player's is thrown the same: bent back ${ ( deep * 100 ).toFixed( 0 ) }%, and never turned more than ${ turn.toFixed( 2 ) } rad in a frame (it went from over their shoulder to level in one)` );
	ok( leap < 2.6 && thrown[ 0 ].end.distanceTo( thrown[ 0 ].tip ) < 0.45, `their float hangs from its tip till it's let go, and goes from there (${ leap.toFixed( 1 ) } m in a frame at most, their pose's own steps)` );

}

console.log( fails ? `${ fails } FAILED` : 'all passed' );
process.exit( fails ? 1 : 0 );
