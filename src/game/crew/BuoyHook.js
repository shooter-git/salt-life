import { Group, Matrix4, Mesh, Quaternion, Vector3 } from '../../engine/index.js';
import { SPRAY } from '../../fx/Spray.js';
import { cylinder, mergePrepared, prepare, rod } from '../../world/boat/GeoKit.js';

// (M22) A buoy got in by the lobster boat's deckhand (docs/m22/orders.md): a grapnel on a line, swung back and thrown out past it from by
// the hauler, and the buoy drawn in alongside on it, hand over hand. From there it's TrapWork's haul as it always was: gaffed over the
// rail, the warp on the hauler, the trap up. Two steps of that job before 'gaff', 'throw' and 'draw', so they go in her owner's pose as
// the rest of the work at her rail does, and everyone sees them.
//   THROW                       its times; drawS( m ) s to draw one in from m off
//   handsAt( phase, t, total, r, l )   where the hand's two hands are at it, in his own frame (x to his left, z ahead): rigs/Mate.js' Deckhand
//   const h = new BuoyHooks( game )    begin()   draw( key, M, W, j, o )   end()     the line and the grapnel, each that's out
export const THROW = { back: 0.75, fly: 1.15, speed: 0.9, past: 0.9, up: 2.1, slip: 4 }; // s, s, m/s, m past the buoy, m up at the top of it; and m further off than he threw that it'll stand
export const throwS = THROW.back + THROW.fly;
export const drawS = ( m ) => 0.4 + Math.max( 0, m ) / THROW.speed;

const _r = new Vector3(), _l = new Vector3(), _a = new Vector3(), _b = new Vector3(), _q = new Quaternion(), _y = new Vector3( 0, 1, 0 ), DOWN = new Vector3( 0, - 1, 0 ), _m = new Matrix4(), _s = new Vector3( 1, 1, 1 ), _p = new Vector3(), _e = new Vector3(), _hand = new Vector3();
const clamp01 = ( t ) => Math.min( 1, Math.max( 0, t ) );
const ease = ( t ) => t * t * ( 3 - 2 * t );

// his hands: swung back with it and thrown; hand over hand on the line; and while the hauler runs, one on its lever, one on the rail
export function handsAt( phase, t, total, r = _r, l = _l ) {

	if ( phase === 'throw' ) {

		// (it swings low behind him, comes over, and he follows it through)
		const u = clamp01( t / THROW.back ), back = Math.sin( u * Math.PI * 0.5 ), over = ease( clamp01( ( t - THROW.back * 0.72 ) / 0.34 ) ), down = ease( clamp01( ( t - THROW.back - 0.2 ) / 0.7 ) );
		r.set( - 0.34 + over * 0.12, 1.0 + 0.32 * back * ( 1 - over ) + over * 0.72 - down * 0.62, 0.15 - 0.55 * back * ( 1 - over ) + over * 0.36 );
		l.set( 0.24, 1.08 - down * 0.02, 0.32 );

	} else if ( phase === 'draw' ) {

		const a = t * Math.PI * 1.7, reach = ( k ) => 0.34 + 0.17 * Math.cos( k );
		r.set( - 0.1, 1.1 + 0.07 * Math.sin( a ), reach( a ) );
		l.set( 0.1, 1.1 + 0.07 * Math.sin( a + Math.PI ), reach( a + Math.PI ) );

	} else if ( phase === 'sort' ) {

		// ((M22) the crab boat's: over the table, a crab at a time from one hand to the other; into the chest and out; a pot put over her stern)
		const a = t * 5.2;
		r.set( - 0.16 + 0.17 * Math.sin( a ), 1.0 + 0.07 * Math.abs( Math.cos( a ) ), 0.44 + 0.08 * Math.cos( a ) );
		l.set( 0.17 + 0.15 * Math.sin( a + 2.4 ), 1.0 + 0.07 * Math.abs( Math.cos( a + 2.4 ) ), 0.45 + 0.08 * Math.sin( a ) );

	} else if ( phase === 'bait' ) {

		const a = t * 3.1;
		r.set( - 0.14, 0.96 + 0.1 * Math.sin( a ), 0.42 );
		l.set( 0.15, 0.98 + 0.08 * Math.sin( a + 1.9 ), 0.4 );

	} else if ( phase === 'launch' ) {

		const u = ease( clamp01( t / 0.8 ) );
		r.set( - 0.24, 1.0 - 0.12 * u, 0.3 + 0.28 * u );
		l.set( 0.24, 1.0 - 0.12 * u, 0.3 + 0.28 * u );

	} else {

		r.set( - 0.2, 1.12, 0.34 );
		l.set( 0.22, 1.02, 0.36 );

	}

	return r;

}

// a folding grapnel: its shank and ring, and four hooks turned up. Its origin at the ring, hanging down
function grapnel() {

	const IRON = { color: 0x8d9498, rough: 0.45, metal: 0.6 }, V = ( x, y, z ) => new Vector3( x, y, z ), out = [ prepare( rod( V( 0, 0, 0 ), V( 0, - 0.3, 0 ), 0.012, 8 ), IRON ) ];
	const eye = cylinder( 0.022, 0.022, 0.012, 12 );
	eye.rotateX( Math.PI / 2 );
	out.push( prepare( eye, IRON ) );
	for ( let i = 0; i < 4; i ++ ) {

		const a = i * Math.PI / 2 + 0.4, c = Math.cos( a ), s = Math.sin( a );
		out.push( prepare( rod( V( 0, - 0.3, 0 ), V( c * 0.1, - 0.27, s * 0.1 ), 0.009, 6 ), IRON ), prepare( rod( V( c * 0.1, - 0.27, s * 0.1 ), V( c * 0.125, - 0.17, s * 0.125 ), 0.008, 6, 0.002 ), IRON ) );

	}

	return mergePrepared( out );

}

export class BuoyHooks {

	constructor( game ) {

		this.game = game;
		this.out = new Map(); // whose it is -> { group, line, hook, used, splashed }
		this.geometry = null;

	}

	begin() {

		for ( const h of this.out.values() ) h.used = false;

	}

	end() {

		for ( const [ key, h ] of this.out ) if ( ! h.used ) {

			h.group.removeFromParent();
			h.line.material.dispose();
			this.out.delete( key );

		}

	}

	_of( key, material ) {

		let h = this.out.get( key );
		if ( h ) return h;
		const g = this.game;
		this.geometry = this.geometry || grapnel();
		h = { group: new Group(), line: g.rodeCopy(), hook: new Mesh( this.geometry, material ), splashed: false };
		h.group.name = 'BuoyHook';
		h.line.material.uniforms.lineShow.value = 1.4; // (a light line, not her anchor's)
		h.hook.frustumCulled = false;
		h.group.add( h.line, h.hook );
		g.app.scene.add( h.group );
		this.out.set( key, h );
		return h;

	}

	// j: the job (TrapWork's, or someone else's as their poses have it): phase, t, total, trap, o (its buoy off it), bottom. o: { spot (where
	// he stands on her: Mate.mateSpot), reach (over her rail), material, colours, trapAt() draws the trap on the bottom, buoy( x, z ) the
	// buoy riding there, wave( x, z ) -> the sea's height }. -> where the buoy is now
	draw( key, W, j, o ) {

		const h = this._of( key, o.material ), S = o.spot, bx = j.trap.x + j.o.x, bz = j.trap.z + j.o.z, app = this.game.app;
		h.used = true;
		// his right hand, in the world
		handsAt( j.phase, j.t, j.total );
		_hand.copy( _r ).applyMatrix4( _m.compose( _p.set( S.x, S.y, S.z ), _q.setFromAxisAngle( _y, S.yaw ), _s ) ).applyMatrix4( W );
		const over = _b.copy( o.reach ).applyMatrix4( W ), dx = bx - over.x, dz = bz - over.z, d = Math.hypot( dx, dz ) || 1;
		const at = j.from || ( j.from = { x: bx, z: bz } );
		at.x = bx;
		at.z = bz;
		const u = h.line.material.uniforms;
		h.line.visible = true;
		if ( j.phase === 'throw' ) {

			const f = clamp01( ( j.t - THROW.back ) / THROW.fly ), tx = bx + dx / d * THROW.past, tz = bz + dz / d * THROW.past, sea = o.wave( tx, tz );
			if ( f <= 0 ) {

				// (hanging from his hand on a fathom of line, swinging with it)
				const swing = Math.sin( clamp01( j.t / THROW.back ) * Math.PI ) * 0.45;
				_a.set( - dx / d * swing, - 0.42, - dz / d * swing ).add( _hand );

			} else _a.set( _hand.x + ( tx - _hand.x ) * f, _hand.y + ( sea - _hand.y ) * f + Math.sin( f * Math.PI ) * THROW.up, _hand.z + ( tz - _hand.z ) * f );

			h.hook.position.copy( _a );
			h.hook.quaternion.setFromUnitVectors( DOWN, _e.set( f > 0 ? dx / d : 0, f > 0 ? Math.cos( f * Math.PI ) - 0.4 : - 1, f > 0 ? dz / d : 0 ).normalize() );
			if ( f >= 1 && ! h.splashed ) {

				h.splashed = true;
				if ( app.audio && app.audio.plop ) app.audio.plop( _a );
				if ( app.spray ) app.spray.emit( _p.set( _a.x, sea + 0.05, _a.z ), _e.set( 0, 1.4, 0 ), 8, 0.03, SPRAY.DROPLET, { spread: 0.7, jitter: 0.1 } );

			}

			// (the line streaming after it, bellied up behind)
			u.lineA.value.copy( _hand );
			u.lineB.value.copy( _a );
			u.lineCtl.value.copy( _hand ).lerp( _a, 0.5 );
			u.lineCtl.value.y += f > 0 ? Math.sin( f * Math.PI ) * 0.9 : - 0.05;

		} else {

			// (drawn in: the hook caught under the buoy, the line from his hands to it, tight as he pulls)
			const k = ease( clamp01( ( j.t - 0.25 ) / Math.max( 0.1, j.total - 0.4 ) ) );
			at.x = bx - dx * k;
			at.z = bz - dz * k;
			const sea = o.wave( at.x, at.z );
			h.hook.position.set( at.x - dx / d * 0.16, sea + 0.05, at.z - dz / d * 0.16 );
			h.hook.quaternion.setFromUnitVectors( DOWN, _e.set( dx / d, - 0.2, dz / d ).normalize() );
			u.lineA.value.copy( _hand );
			u.lineB.value.copy( h.hook.position );
			u.lineCtl.value.copy( _hand ).lerp( h.hook.position, 0.55 );
			u.lineCtl.value.y -= 0.12 + 0.1 * Math.sin( j.t * Math.PI * 1.7 * 2 );

		}

		o.trapAt();
		o.buoy( at.x, at.z );
		return at;

	}

}

