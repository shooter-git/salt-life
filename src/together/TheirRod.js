import { MathUtils, Matrix4, Vector3 } from '../engine/index.js';
import { bowRod, fitRodMesh, hangLure } from '../game/FishingRod.js';
import { DEFAULT_GEAR, LINES, modelOf } from '../game/rigs/GearModels.js';
import { CAST, RodMotion, curveOf, flyShare } from '../game/rigs/RodMotion.js';
import { FlyLine, loopShape, newPoints } from '../game/rigs/FlyLine.js';
import { FLY_LINE_COLOR, FLY_LINE_GLOW } from '../game/rigs/FlyRod.js';
import { G } from '../core/Globals.js';
import { FLY, strokeTime } from '../game/FlyCast.js';

// Another player's rod in their hand, its reel and its line, as their pose says (moved out of Together's _place, (M22): docs/m22/rod.md).
// (M22) Their line leaves the blank where it's bent to (FishingRod's bowRod, as yours does): it left from where a straight rod's
// tip would be, a metre and more off in the air with a fish on.
// (M22) And it's held, cast and bent as yours is (rigs/RodMotion.js): it went from one pose to the next in a frame, and a cast was the
// rod over their shoulder, then level, with its line already out. Their pose says when they've drawn back and let go; the stroke's
// played here from then, and the line leaves as it does in their own hands.
//   theirRod( o, c, g, dt, { scene, on } ) -> whether their line's out
//     o: the other player (their avatar, tackle and fly line), c: their pose now, g: their figure's group; on: whether a rod's drawn

// how it's held (rad above level: past a right angle, back over the shoulder), by what the pose says it's doing (Together's ROD)
const ROD_ELEV = [ 0, 0.5, CAST.back, CAST.follow, 0.45, 0.95, 0.9, 1.2 ];
const HAND = [ 0, 0, 0 ], POSE = { elev: 0, side: 0, hand: HAND, rate: 10 }, DRAWN = { elev: CAST.back, side: 0, hand: HAND }, THROWN = { elev: CAST.follow, side: 0, hand: HAND }, PULL = { x: 0, z: 0 };
const LEFT_S = 0.3; // s: their float from their tip to where their pose has it, as it leaves (a tenth of a second or two behind)
// ((M21) an older game's fly rod, drawn by its weight: GearModels')
const OLD_FLY = { 8: modelOf( { fly: 8 } ), 10: modelOf( { fly: 10 } ), 12: modelOf( { fly: 12 } ) };
const _hand = new Vector3(), _d = new Vector3(), _q = new Vector3(), _p = new Vector3(), _e = new Vector3(), _tip = new Vector3();
const _x = new Vector3(), _y = new Vector3(), _z = new Vector3(), _up = new Vector3( 0, 1, 0 ), _m = new Matrix4();

export function theirRod( o, c, g, dt, { scene, on } ) {

	const T = o.tackle;
	T.rod.visible = on;
	if ( ! on ) {

		if ( o.flyLine ) o.flyLine.hide();
		T.line.visible = T.bobber.visible = false;
		o.rod = null;
		return false;

	}

	// in their right hand, toward their bobber when the line is out
	o.avatar.hand( _hand );
	_d.set( 0, 0, 1 ).applyQuaternion( g.quaternion ).setY( 0 );
	if ( c.bobber && c.rod >= 4 ) {

		_q.copy( c.bobber ).sub( _hand ).setY( 0 );
		if ( _q.lengthSq() > 0.25 ) _d.copy( _q );

	}

	_d.normalize();
	const R = o.rod || ( o.rod = { m: new RodMotion(), was: null, t: 0, power: 0, aim: _d.clone(), tip: new Vector3(), lure: { at: new Vector3(), was: new Vector3(), on: false }, left: null } );
	_d.copy( R.aim.lerp( _d, 1 - Math.exp( - dt * 9 ) ).setY( 0 ).normalize() );
	// ((M19) a false cast: the rod back and forth through its strokes, as FlyCast's own)
	const casting = c.rod === 7 && c.fp !== null && c.fl !== null, flyRod = c.fw > 0;
	let elev = ROD_ELEV[ c.rod ] ?? 0.5;
	if ( casting ) {

		const u = Math.abs( c.fp ), Tt = strokeTime( c.fl ), t = u * Tt, s = flyShare( t / FLY.stroke ), E = FLY.elev;
		elev = c.fp < 0 ? E.follow + ( E.back - E.follow ) * s : E.back + ( E.fwd - E.back ) * s + ( E.follow - E.fwd ) * MathUtils.clamp( ( t - FLY.stroke ) / ( Tt - FLY.stroke ), 0, 1 );

	}

	// ((M21) their rod and reel as their pose says (gr), each its own model (rigs/GearModels.js, shared with every mesh of the
	// same), the line its colour; from a game that doesn't say, as before: (M19) their fly rod by its weight, else the
	// spinning rod. Held where the model's held, its reel on top if it rides there, at its own length)
	const gear = c.gear || ( flyRod ? OLD_FLY[ c.fw >= 12 ? 12 : c.fw >= 10 ? 10 : 8 ] : DEFAULT_GEAR );
	if ( gear !== T.rod.userData.gear ) {

		T.rod.userData.model = fitRodMesh( T.rod, gear );
		T.rod.userData.gear = gear;
		const L = LINES[ gear.line ] || LINES[ 0 ];
		T.line.material.color.setHex( L.color );
		T.line.material.roughness = L.braid ? 0.75 : 0.35;
		T.line.material.uniforms.lineShow.value = gear.rod >= 5 ? 1.8 : 1;

	}

	const fit = T.rod.userData.model.fit, m = R.m;
	m.fit( gear.rod, fit.top );
	// drawn back, let go of, or on to something else
	R.t += dt;
	if ( c.rod !== R.was ) {

		if ( c.rod === 2 ) m.windup( DRAWN );
		else if ( c.rod === 3 && R.was !== null && R.was !== 7 ) {

			R.power = R.was === 2 ? Math.min( 1, R.t / 1.1 ) : 0.5;
			m.cast( THROWN, R.power );
			R.left = null;

		} else m.stop();
		if ( R.was === null ) Object.assign( m.p, { e: elev, ve: 0 } );
		R.was = c.rod;
		R.t = 0;

	}

	// what bends it: a fish on, or its line, toward where that goes; else its own weight; a fly line as it's thrown
	const pull = c.rod === 5 ? 0.06 + 0.3 * c.tension : c.rod === 6 ? 0.14 : c.rod === 4 ? 0.02 : 0;
	const e = T.rod.matrix.elements;
	if ( pull && c.bobber ) {

		_q.copy( c.bobber ).applyMatrix4( _m.copy( T.rod.matrix ).invert() ).setY( 0 );
		if ( _q.lengthSq() > 1e-6 ) _q.normalize();
		PULL.x = _q.x * pull;
		PULL.z = _q.z * pull;

	} else {

		PULL.x = - e[ 1 ] * 0.012;
		PULL.z = - e[ 9 ] * 0.012;

	}

	if ( casting ) {

		const u = Math.abs( c.fp ) * strokeTime( c.fl ) / FLY.stroke;
		if ( u < 1 ) PULL.z -= ( c.fp < 0 ? FLY.bend.back : FLY.bend.fwd ) * u;

	}

	POSE.elev = elev;
	POSE.rate = casting ? 60 : 10;
	m.step( dt, POSE, PULL, c.rod === 5 ? 1.7 : c.rod === 4 ? 1.4 : 1 );
	// (over their shoulder its reel's still on the side it was, not turned about as it passes upright)
	_y.copy( _d ).multiplyScalar( Math.cos( m.elev ) ).addScaledVector( _up, Math.sin( m.elev ) );
	_z.copy( _d ).multiplyScalar( - Math.sin( m.elev ) ).addScaledVector( _up, Math.cos( m.elev ) );
	if ( fit.top ) _z.negate();
	_x.crossVectors( _y, _z );
	_m.makeBasis( _x, _y, _z ).setPosition( _p.copy( _hand ).addScaledVector( _y, - fit.hold ) );
	T.rod.matrix.copy( _m );
	T.rod.matrixWorldNeedsUpdate = true;
	const U = T.rod.material.uniforms, bend = Math.hypot( m.b.x, m.b.z );
	_q.set( 0, 0, 0 );
	if ( bend > 1e-5 ) _q.set( m.b.x / bend, 0, m.b.z / bend );
	bowRod( T.rod.material, fit, _q, bend, curveOf( gear.rod, bend ), _tip ).applyMatrix4( _m );
	// (what's on their line, hanging from the tip as they draw back and throw; gone once they've let go of it and it's in the air)
	const hangs = ! flyRod && ( c.rod === 2 || ( c.rod === 3 && ! R.left && !! m.move && ( R.t < m.T || ! c.bobber ) ) );
	if ( hangs ) hangLure( R.lure, R.lure.on ? R.tip : _tip, _tip, c.rod === 2 ? 0.08 + R.t / 0.25 : 1, dt );
	else if ( R.lure.on ) {

		R.lure.on = false;
		if ( c.rod === 3 && c.bobber ) R.left = { by: R.lure.at.clone().sub( c.bobber ), t: 0 };

	}

	R.tip.copy( _tip );
	// ((M19) and the loop in the air, as theirs unrolls)
	if ( casting ) {

		const u = Math.abs( c.fp ), back = c.fp < 0, t = u * strokeTime( c.fl );
		o.flyPts = o.flyPts || newPoints();
		o.flyLine = o.flyLine || new FlyLine( scene );
		loopShape( o.flyPts, _tip, _e.copy( _d ).multiplyScalar( back ? - 1 : 1 ), c.fl, ( FLY.speed / 2 ) * Math.max( 0, t - FLY.stroke ), FLY.loop.good, back ? FLY.rise.back : FLY.rise.fwd );
		o.flyLine.show( o.flyPts );

	} else if ( o.flyLine ) o.flyLine.hide();

	// ((M21) their reel: its crank turning as their line comes in (a fish brought in, a line reeled back), the rotor or the
	// spool with it, a spinning reel's bail open as they cast)
	const out = c.bobber && c.rod >= 4 ? _tip.distanceTo( c.bobber ) : null, ud = T.rod.userData, was = ud.out;
	const rate = out !== null && was !== null && was !== undefined && dt > 0 ? Math.max( 0, ( was - out ) / dt - 0.3 ) : 0;
	ud.out = out;
	const turn = Math.min( 1.6, rate / 0.8 ) * Math.PI * 2 * dt, spin = fit.kind === 'spin';
	ud.crank = ( ud.crank || 0 ) + turn;
	ud.spun = ( ud.spun || 0 ) + Math.min( turn * fit.ratio, 3.1 * Math.PI * 2 * dt ) * ( spin || fit.kind === 'fly' ? 1 : - 1 );
	U.reelAnim.value.set( spin ? ud.spun : 0, spin && ( c.rod === 2 || c.rod === 3 ) ? 1 : 0, ud.crank, spin ? 0 : ud.spun );

	// the line to the bobber
	if ( R.left && ( R.left.t += dt ) > LEFT_S ) R.left.by.setScalar( 0 );
	const lineOn = c.rod >= 3 && !! c.bobber && ! hangs;
	T.line.visible = lineOn || hangs;
	T.bobber.visible = ( lineOn || hangs ) && c.rod !== 6;
	if ( lineOn || hangs ) {

		const L = T.line.material.uniforms, at = _p.copy( hangs ? R.lure.at : c.bobber );
		if ( lineOn && R.left && c.rod === 3 ) at.addScaledVector( R.left.by, 1 - MathUtils.smoothstep( R.left.t, 0, LEFT_S ) );
		L.lineA.value.copy( _tip );
		L.lineB.value.copy( at );
		const far = _tip.distanceTo( at ), taut = c.rod === 5 ? Math.min( 1, c.tension * 1.5 ) : 0;
		L.lineCtl.value.copy( _tip ).lerp( at, 0.5 ).y -= hangs ? 0 : far * ( c.rod === 3 ? 0.03 : 0.07 ) * ( 1 - taut ) + Math.min( 0.02, far * 0.1 );
		T.bobber.position.copy( at );

	}

	// ((M22) a fly line's glow by day, as in your own hands: without it theirs was black against the sky)
	if ( gear.rod >= 5 ) T.line.material.emissive.setHex( FLY_LINE_COLOR ).multiplyScalar( FLY_LINE_GLOW * ( 1 - Math.min( 1, G.night.value ) ) );
	else T.line.material.emissive.setHex( 0 );
	return lineOn;

}
