import { MathUtils, Matrix4, Vector3 } from '../engine/index.js';
import { BEND_P, bowRod, fitRodMesh } from '../game/FishingRod.js';
import { DEFAULT_GEAR, LINES, modelOf } from '../game/rigs/GearModels.js';
import { FlyLine, loopShape, newPoints } from '../game/rigs/FlyLine.js';
import { FLY, strokeTime } from '../game/FlyCast.js';

// Another player's rod in their hand, its reel and its line, as their pose says (moved out of Together's _place, (M22): docs/m22/rod.md).
// (M22) Their line leaves the blank where it's bent to (FishingRod's bowRod, as yours does): it left from where a straight rod's
// tip would be, a metre and more off in the air with a fish on.
//   theirRod( o, c, g, dt, { scene, on } ) -> whether their line's out
//     o: the other player (their avatar, tackle and fly line), c: their pose now, g: their figure's group; on: whether a rod's drawn

// how it's held (rad above level: past a right angle, back over the shoulder), by what the pose says it's doing (Together's ROD)
const ROD_ELEV = [ 0, 0.5, 1.95, 0.18, 0.45, 0.95, 0.9, 1.2 ];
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
	// ((M19) a false cast: the rod back and forth through its strokes, as FlyCast's own)
	const casting = c.rod === 7 && c.fp !== null && c.fl !== null, flyRod = c.fw > 0;
	let elev = ROD_ELEV[ c.rod ] ?? 0.5;
	if ( casting ) {

		const u = Math.abs( c.fp ), Tt = strokeTime( c.fl ), t = u * Tt, s = Math.min( 1, t / FLY.stroke ), E = FLY.elev;
		elev = c.fp < 0 ? E.follow + ( E.back - E.follow ) * s : E.back + ( E.fwd - E.back ) * s + ( E.follow - E.fwd ) * MathUtils.clamp( ( t - FLY.stroke ) / ( Tt - FLY.stroke ), 0, 1 );

	}

	_y.copy( _d ).multiplyScalar( Math.cos( elev ) ).addScaledVector( _up, Math.sin( elev ) ).normalize();
	_z.copy( _up ).addScaledVector( _y, - _y.y );
	if ( _z.lengthSq() < 1e-6 ) _z.set( 0, 0, 1 );
	_z.normalize();
	_x.crossVectors( _y, _z ).normalize();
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

	const fit = T.rod.userData.model.fit;
	if ( fit.top ) {

		_x.negate();
		_z.negate();

	}

	_m.makeBasis( _x, _y, _z ).setPosition( _p.copy( _hand ).addScaledVector( _y, - fit.hold ) );
	T.rod.matrix.copy( _m );
	T.rod.matrixWorldNeedsUpdate = true;
	// a fish on bends the blank toward the line; and the line leaves it where it's bent to
	const U = T.rod.material.uniforms;
	let bend = 0, load = 0.15;
	_q.set( 0, 0, 0 );
	if ( c.rod === 5 && c.bobber ) {

		_d.copy( c.bobber ).sub( _tip.copy( _p ).addScaledVector( _y, fit.L ) ).normalize();
		_q.set( _d.dot( _x ), 0, _d.dot( _z ) );
		if ( _q.lengthSq() > 1e-6 ) _q.normalize();
		bend = 0.06 + 0.3 * c.tension;
		load = Math.min( 1, c.tension * 1.1 );

	}

	bowRod( T.rod.material, fit, _q, bend, BEND_P( load ), _tip ).applyMatrix4( _m );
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
	const lineOn = c.rod >= 3 && !! c.bobber;
	T.line.visible = lineOn;
	T.bobber.visible = lineOn && c.rod !== 6;
	if ( lineOn ) {

		const L = T.line.material.uniforms;
		L.lineA.value.copy( _tip );
		L.lineB.value.copy( c.bobber );
		const far = _tip.distanceTo( c.bobber ), taut = c.rod === 5 ? Math.min( 1, c.tension * 1.5 ) : 0;
		L.lineCtl.value.copy( _tip ).lerp( c.bobber, 0.5 ).y -= far * 0.07 * ( 1 - taut ) + 0.02;
		T.bobber.position.copy( c.bobber );

	}

	return lineOn;

}
