import * as THREE from '../engine/index.js';
import { WORLD } from '../world/WorldLayout.js';
import { TUMBLE_H } from '../ocean/ShoreWaves.js';
import { G } from '../core/Globals.js';
import { updateSeat, sitDown } from '../world/boat/kayak/Seat.js';

// (M13) The wind on someone standing in it: what it drives them along at (m/s) against their footing, in
// wind U (m/s). A person's drag (1/2 rho Cd A U^2, Cd A about 0.7 m^2, 75 kg) is a fifth of their weight in a
// gale's 20 m/s, over two thirds in a hurricane's 35; past SHOVE_FROM of it (a strong gale's, Beaufort
// 9-10: "walking very difficult") their footing gives, and they're pushed along by SHOVE_K m/s for each
// share of their weight past it: in a hurricane's wind about as fast as they walk, faster in its gusts.
// They lean into it (LEAN rad the view rolls for each m/s it pushes them across the way they face)
export const SHOVE_FROM = 0.3, SHOVE_K = 6.25, LEAN = 0.025;
export function windShove( U ) {

	return Math.max( 0, 0.5 * 1.2 * 0.7 * U * U / ( 75 * 9.81 ) - SHOVE_FROM ) * SHOVE_K;

}

// (M15) Walking up and down the ground's slopes, at the pace a walker keeps there: Tobler's hiking function
// (Tobler 1993, from Imhof's measurements of walkers in the Alps), 6 e^( -3.5 | grade + 0.05 | ) km/h, as a share
// of its pace on the flat: best a little downhill (5%, 19% quicker), half up a 20% climb, a sixth up 50%, a
// thirtieth at 45°; and steep ground's slow going down too (a 30% descent at half). Never slower than SCRAMBLE:
// up or down anything on all fours, so there's no hollow you can't climb out of, only ground you go round. The
// grade's the ground's (not a deck's or a pier's) over SLOPE_BASE m the way you're going
export const SCRAMBLE = 0.06, SLOPE_BASE = 0.8;
export const slopePace = ( grade ) => Math.max( SCRAMBLE, Math.exp( - 3.5 * ( Math.abs( grade + 0.05 ) - 0.05 ) ) );


const EYE = 1.62;
const SWIM_EYE = EYE * 0.1; // eyes above the body's float point while swimming
const RADIUS = 0.3;
const STEEL_R = 0.32; // (M22) m kept clear of the wreck's steel: past the view's near plane, and more than the gaps between her frames let through
const HEIGHT = 1.75;
// water depth (mean level over the feet) where you start swimming / find your feet again
const SWIM_DEPTH = 1.35;
const STAND_DEPTH = 1.1;
// (Salt Life) a held breath (s, finning at an easy pace: faster kicking hard, slower keeping still)
// and how long it takes to get it all back at the surface (s)
export const BREATH = 50;
const BREATH_BACK = 10;
// (M12) a breaker past TUMBLE_H (ShoreWaves.js), this far broken (plunging), tumbles a swimmer it breaks
// on: carried toward the beach for up to TUMBLE_S s (at TUMBLE_CARRY m/s at first), rolled over and held
// under (TUMBLE_DOWN m), and out of breath by up to TUMBLE_BREATH s; the more, the bigger it is (in full
// TUMBLE_SPAN m higher). Dived under it, more than TUMBLE_UNDER of its height, it passes over
const TUMBLE_B = 0.85;
const TUMBLE_SPAN = 1.4;
const TUMBLE_S = [ 1.3, 2.4 ];
const TUMBLE_CARRY = [ 1.8, 3.2 ];
const TUMBLE_DOWN = [ 0.7, 1.6 ];
const TUMBLE_BREATH = [ 2, 6 ];
const TUMBLE_UNDER = 0.55;
// (M14) a breaker knocks someone wading off their feet: one this far broken, past KNOCK_H at the still
// depth they stand in (m: the breaker's height, as TUMBLE_H is), less the deeper they stand (KNOCK_H[ 1 ] a
// metre), as the water takes their weight off their feet and more of them meets it (a person's footing in
// moving water: Jonkman & Penning-Rowsell 2008). At the knee only a big surf's do, now and then; at the
// waist a fair day's set wave sometimes, the biggest surf's one in three (test/waves.mjs). Side-on to it, less
// of them meets it (KNOCK_SIDE more it takes), as lifeguards tell waders to stand. Knocked over, they're
// tumbled toward the beach as a swimmer is, more briefly (KNOCK_S, KNOCK_CARRY, KNOCK_DOWN, KNOCK_BREATH),
// and find their feet again
const KNOCK_DEPTH = 0.25;
const KNOCK_H = [ 4.6, 2.7 ];
const KNOCK_SIDE = 0.3;
const KNOCK_S = [ 0.9, 1.8 ];
const KNOCK_CARRY = [ 1.2, 2.6 ];
const KNOCK_DOWN = [ 0.3, 0.9 ];
const KNOCK_BREATH = [ 1, 3 ];
// (the breaker's height that knocks someone standing in still water `depth` deep, facing the way it runs
// by `face` (1 head on or back to it, 0 side-on))
export const knockHeight = ( depth, face = 1 ) => ( KNOCK_H[ 0 ] - KNOCK_H[ 1 ] * depth ) * ( 1 + KNOCK_SIDE * ( 1 - face ) );
const GASP = 3; // s at the surface after a blackout before you can dive again

const _v = new THREE.Vector3();
const _shoreAt = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _fwd = new THREE.Vector3(), _head = new THREE.Vector3(), _s0 = new THREE.Vector3(), _s1 = new THREE.Vector3();
const SWIM_BODY = [ SWIM_EYE ], WALK_BODY = [ 1.55, 0.95, 0.4 ]; // (M22) m over the feet: where a swimmer and a wader meet the wreck's steel
const _right = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler( 0, 0, 0, 'YXZ' );
const _yAxis = new THREE.Vector3( 0, 1, 0 );
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qc = new THREE.Quaternion();
const _wish = new THREE.Vector3();
const _eyeAt = new THREE.Vector3(); // ((M19) eyeAt's)
// walking on the boat
const DECK_RADIUS = 0.24;
const DECK_STEP = 0.36; // highest ledge you step up onto
const HELM_REACH = 0.75; // m from the helm seat to take the wheel

// First-person walker / swimmer / boat captain.
//   walk : capsule on terrain + walkable colliders, wading slows you down
//   swim : floats with the head at the surface; look down + W (or C) to dive, Space to rise. (Salt
//          Life) Under water you hold your breath (breath); out of it you black out and float up.
//          With the speargun out (stalk) you fin slowly along, kicking hard with Shift
//   deck : aboard, walking in the boat's frame (it moves and rocks under you); E at the helm
//          takes the wheel, E near a pier / the beach steps ashore
//   boat : at the helm, driving; V toggles helm (1st person) / chase (3rd person) camera, E stands up
export class Player {

	constructor( { camera, input, terrain, colliders, query, boat, reef = null, audio = null } ) {

		this.camera = camera;
		this.input = input;
		this.terrain = terrain;
		this.colliders = colliders;
		this.query = query;
		this.boat = boat;
		this.ownBoat = boat; // (Salt Life) yours; this.boat is another player's while you ride along (ride)
		this.riding = false;
		// (M10) there's water to bail on your own boat's deck (Game.updateBail): the rail's "Jump overboard"
		// makes way for the bucket
		this.bailable = false;
		// ((M16) and for the lobster traps, working at the hauler: game/TrapWork.js)
		this.trapWork = false;
		// ((M17) and her anchor, at her bow: Game.updateBow)
		this.anchorWork = false;
		this.rideOffer = null; // { name, boat, text }: someone's boat you're next to, aboard it (together/Together.js; text: (M17) her ladder's)
		this.reef = reef;
		this.steel = null; // ((M22) set by App: () => the wreck's steel, near her (world/wreck/WreckSteel.js), or null)
		this.audio = audio;

		this.mode = 'walk';
		this.camMode = 'third';
		const start = WORLD.start || WORLD.spawn;
		this.position = new THREE.Vector3().copy( start.position );
		// standing on whatever is there (the boardwalk planks), not in it
		this.position.y = Math.max( terrain.heightAt( this.position.x, this.position.z ), colliders ? colliders.groundHeightAt( this.position.x, this.position.z, 50 ) : - Infinity );
		this.velocity = new THREE.Vector3();
		this.yaw = start.yaw;
		this.pitch = - 0.05;
		this.grounded = false;
		this.bob = 0;
		this.stepDist = 0;
		this.waterH = 0;
		this.waterMean = null; // water level low-passed over the passing waves (mode decisions)
		this.wade = 0;
		// eye height easing between modes (critically damped offset from the mode's eye height)
		this.camOff = 0;
		this.camOffV = 0;
		this._camY = null;
		this.floating = true; // swimming at the surface (riding the waves) vs. free under water
		this.under = false; // (Salt Life) the head under water
		this.breath = BREATH; // s of breath left
		this.breathMax = BREATH;
		// ((M16) your dive kit (Gear.js, setDive), and the fighting chair you're strapped in: Rigs)
		this.swimMul = 1;
		this.airS = 0;
		this.chair = null;
		this.trollAt = 0;
		this.breathPaused = false; // (the game: while a catch card is up, the world waits)
		this.blackout = 0; // 1 while blacked out and floating up, then the gasp at the surface (s)
		this.blackouts = 0; // how many times (the game notices a new one)
		// (M12) the surf: its current where you swim (a rip's: ShoreWaves.currentAt), how long you've been
		// carried out by one; and a breaker tumbling you (tumble: s left of it, tumbles: how many times)
		this.current = { x: 0, z: 0, rip: 0 };
		this.inRip = 0;
		this.tumble = 0;
		this.tumbles = 0;
		this.knocks = 0; // (M14) how many times a breaker's knocked you off your feet, wading
		this.roll = 0;
		this.lean = 0; // (M13) leaning into a hurricane's wind (rad: the view's roll)
		this.windAt = null; // (M13) the wind's speed at ( x, z ), in its gusts (m/s: App, the weather's)
		this.creekAt = null; // (M17) a creek's current at ( x, z, out ) -> { x, z } (m/s) or null (App: world/shore/Creeks.js)
		this._creek = { x: 0, z: 0, q: 0, u: 0 };
		this.sheltered = false; // (M13) out of the wind (the shelter: App)
		this._tumble = { T: 1, k: 0, dx: 0, dz: 1, spin: 1, carry: TUMBLE_CARRY, down: TUMBLE_DOWN };
		this._breaker = { n: 0, H: 0, b: - 9, dx: 0, dz: 1 };
		this._crest = null;
		this.stalk = false; // set by the game: the speargun is out (a slow, quiet pace under water)
		this.slot = query.allocate( 'player', 1 );
		this.prompt = null;
		this.surface = 'sand';

		// boat cameras
		this.orbitYaw = 0;
		this.orbitPitch = 0.22;
		this.orbitDist = 13;
		this.atHelm = null; // ((M16) which helm you've got: her tower's, on a boat with one)
		this.helmHeld = false; // ((M15) the radio's panel is up at the helm, and has the E key: Radio.js)
		this.helmYaw = 0;
		this.helmPitch = - 0.05;
		this.camPos = new THREE.Vector3();
		this.camInit = false;
		this.wasUnder = false;

		// on deck: position and heading in the boat frame (+Z forward, yaw 0 looks forward)
		this.deckPos = new THREE.Vector3();
		this.deckVel = new THREE.Vector3();
		this.deckYaw = 0;
		this.deckGrounded = true;
		this._ashore = null; // cached step-ashore target
		this._ashoreT = 0;
		// set by the fishing game: while a line is out the helm / step ashore prompts give way
		this.busy = false;
		// (M16) on a ladder (world/boat/sportfisher/LadderClimb: still 'deck' to the rest of the game), how many times you've come
		// off one (the game notices), and how long you're winded from it (s)
		this.climbing = null;
		this.falls = 0;
		this.stunned = 0;

	}

	// view direction in world space (for casting); works in every mode
	getViewDir( out ) {

		return out.set( 0, 0, - 1 ).applyQuaternion( this.camera.quaternion );

	}

	// ------------------------------------------------------------------ helpers

	waterHeight() {

		const q = this.query;
		if ( ! q.cpuValid ) return G.seaLevel.value;
		const h = q.cpu[ this.slot * 4 ];
		return Number.isFinite( h ) ? h : this.waterH || G.seaLevel.value;

	}

	groundAt( x, z, maxY ) {

		let g = this.terrain.heightAt( x, z );
		const c = this.colliders.groundHeightAt( x, z, maxY );
		if ( c > g ) g = c;
		if ( this.reef && this.reef.floorHeightAt ) g = Math.max( g, this.reef.floorHeightAt( x, z ) );
		// ((M15) on a sea cave's roof: its ground's cut to its floor)
		if ( this.rocks ) g = Math.max( g, this.rocks.roofAt( x, z, maxY ) );
		return g;

	}

	// (M22) out of the wreck's steel, as it's drawn: a ball about the head at each height over p (m), from where the first was
	// (from) to where it is now, never through a plate between the two. Her boxes stand in till her steel's here
	offSteel( S, p, from, heights ) {

		const h0 = heights[ 0 ], moved = _s0.set( p.x, p.y + h0, p.z );
		const t = S.hit( from, moved );
		if ( t < 1 ) moved.lerpVectors( from, moved, Math.max( 0, t - 0.05 / Math.max( 0.05, from.distanceTo( moved ) ) ) );
		let hit = S.push( moved, STEEL_R ) || t < 1;
		for ( let k = 1; k < heights.length; k ++ ) {

			_s1.set( moved.x, moved.y + heights[ k ] - h0, moved.z );
			if ( ! S.push( _s1, STEEL_R ) ) continue;
			hit = true;
			moved.set( _s1.x, _s1.y - heights[ k ] + h0, _s1.z );

		}

		if ( ! hit ) return false;
		// (squeezed between two plates, or pushed off one through another: back where you were)
		if ( S.hit( from, moved ) < 1 ) moved.copy( from );
		p.set( moved.x, moved.y - h0, moved.z );
		return true;

	}

	nearBoat() {

		// ((M13) not on her cradle ashore)
		if ( ! this.boat || this.boat.hauled ) return false;
		// ((M16) a boat can have you board from the water at one place: her ladder (Vessel.boardFrom))
		const M = this.boat.model, from = M.boardFrom && M.boardFrom( this.mode );
		const bp = this.boat.toWorld( from ? from.at : M.boardPoint, _v );
		const d = Math.hypot( bp.x - this.position.x, bp.z - this.position.z );
		const dy = Math.abs( bp.y - this.position.y );
		return d < ( from ? from.reach : M.boardReach || 4.2 ) && dy < 3.2;

	}

	// ------------------------------------------------------------------ update

	update( dt ) {

		const inp = this.input;
		this.query.setPoint( this.slot, this.position.x, this.position.z );
		this.waterH = this.waterHeight();
		this.waterMean = this.waterMean === null ? this.waterH : this.waterMean + ( this.waterH - this.waterMean ) * ( 1 - Math.exp( - dt / 4 ) );
		this.prompt = null;
		// ((M12) a tumble ends when you're out of the water, or find your feet)
		if ( this.mode !== 'swim' ) this.tumble = this.roll = this.inRip = 0;

		if ( this.mode === 'boat' ) {

			this.updateBoat( dt );
			return;

		}

		if ( this.mode === 'deck' ) {

			// ((M16) a ladder's its own mode: up it, or off it)
			if ( this.climbing ) {

				if ( ! this.climbing.update( this, dt ) ) this.climbing = null;

			} else this.updateDeck( dt );
			return;

		}

		const look = inp.consumeLook();
		this.yaw -= look.x * 0.0022;
		this.pitch = THREE.MathUtils.clamp( this.pitch - look.y * 0.0022, - 1.5, 1.5 );

		// (not with a line out or a fish in hand: E belongs to the fishing then)
		const offer = this.rideOffer;
		if ( offer && ! this.busy ) {

			this.prompt = { key: 'E', text: offer.text || `Board ${ offer.name }'s boat` };
			if ( inp.hit( 'KeyE' ) ) {

				this.ride( offer.boat );
				return;

			}

		} else if ( this.nearBoat() && ! this.busy ) {

			const M = this.boat.model, from = M.boardFrom && M.boardFrom( this.mode );
			this.prompt = { key: 'E', text: from ? from.text : M.boardText || 'Board boat' };
			if ( inp.hit( 'KeyE' ) ) {

				this.boardBoat();
				return;

			}

		}

		const prevMode = this.mode;
		if ( this.mode === 'walk' ) this.updateWalk( dt );
		else this.updateSwim( dt );
		// (E boards their boat before anything else here: say so)
		if ( offer && ! this.busy ) this.prompt = { key: 'E', text: offer.text || `Board ${ offer.name }'s boat` };

		// camera. Wading out of your depth, finding your feet again or climbing out on a ladder
		// changes the eye height: ease the view there (critically damped) instead of jumping
		const eye = this.position.clone();
		if ( this.mode === 'walk' ) eye.y += EYE + Math.sin( this.bob ) * 0.035 * ( 1 - 0.6 * this.wade );
		else eye.y += SWIM_EYE;
		if ( this._camY === null || this.camera.position.y !== this._camY ) {

			// something else drove the camera since our last frame (free camera, boat): start fresh
			this.camOff = 0;
			this.camOffV = 0;

		} else if ( this.mode !== prevMode ) {

			this.camOff = this._camY - eye.y;

		}

		const w = 6, e = Math.exp( - w * dt ), j = ( this.camOffV + w * this.camOff ) * dt;
		this.camOff = ( this.camOff + j ) * e;
		this.camOffV = ( this.camOffV - w * j ) * e;
		eye.y += this.camOff;
		this.camera.position.copy( eye );
		this._camY = this.camera.position.y;
		this.camera.quaternion.setFromEuler( _e.set( this.pitch, this.yaw, this.roll ) );

	}

	// (M12) the surf where you swim: carried by its current (a rip's seaward through its channel, the
	// feeders along the beach into it), and tumbled by a big breaker as it breaks on you
	surf( dt ) {

		const p = this.position, q = this.query;
		if ( ! q.currentAt ) return;
		const c = q.currentAt( p.x, p.z, undefined, this.current );
		p.x += c.x * dt;
		p.z += c.z * dt;
		// ((M17) and a creek's, running on the tide: App's)
		const k = this.creekAt ? this.creekAt( p.x, p.z, this._creek ) : null;
		if ( k ) {

			p.x += k.x * dt;
			p.z += k.z * dt;

		}

		this.inRip = c.rip > 0.5 && Math.hypot( c.x, c.z ) > 0.2 ? this.inRip + dt : 0;
		const br = q.breakerAt( p.x, p.z, undefined, this._breaker );
		if ( ! br ) return;
		const passed = this._crest !== null && br.n === this._crest + 1;
		this._crest = br.n;
		if ( passed && this.tumble <= 0 && this.blackout === 0 && br.b > TUMBLE_B && br.H > TUMBLE_H && p.y > ( this.waterMean ?? this.waterH ) - TUMBLE_UNDER * br.H ) {

			const k = Math.min( 1, ( br.H - TUMBLE_H ) / TUMBLE_SPAN ), T = this._tumble;
			T.T = this.tumble = THREE.MathUtils.lerp( TUMBLE_S[ 0 ], TUMBLE_S[ 1 ], k );
			T.k = k;
			T.dx = br.dx;
			T.dz = br.dz;
			T.spin = Math.random() < 0.5 ? - 1 : 1;
			T.carry = TUMBLE_CARRY;
			T.down = TUMBLE_DOWN;
			this.tumbles ++;
			this.floating = false;
			this.breath = Math.max( 0, this.breath - THREE.MathUtils.lerp( TUMBLE_BREATH[ 0 ], TUMBLE_BREATH[ 1 ], k ) );
			if ( this.audio ) this.audio.splash( 0.6 + 0.4 * k, p );

		}

	}

	// (M14) the surf where you wade: a breaker past knockHeight knocks you off your feet as it passes, and
	// tumbles you toward the beach until you find them again (true: you're down, swimming for it)
	wadeSurf() {

		const p = this.position, q = this.query;
		if ( ! q.breakerAt ) return false;
		const br = q.breakerAt( p.x, p.z, undefined, this._breaker );
		if ( ! br ) return false;
		const passed = this._crest !== null && br.n === this._crest + 1;
		this._crest = br.n;
		if ( ! passed || br.b <= TUMBLE_B ) return false;
		const face = Math.abs( - Math.sin( this.yaw ) * br.dx - Math.cos( this.yaw ) * br.dz );
		const H0 = knockHeight( this.waterMean - p.y, face );
		if ( br.H <= H0 ) return false;
		const k = Math.min( 1, ( br.H - H0 ) / TUMBLE_SPAN ), T = this._tumble;
		T.T = this.tumble = THREE.MathUtils.lerp( KNOCK_S[ 0 ], KNOCK_S[ 1 ], k );
		T.k = k;
		T.dx = br.dx;
		T.dz = br.dz;
		T.spin = Math.random() < 0.5 ? - 1 : 1;
		T.carry = KNOCK_CARRY;
		T.down = KNOCK_DOWN;
		this.knocks ++;
		this.mode = 'swim';
		this.floating = false;
		this.velocity.set( br.dx * KNOCK_CARRY[ 0 ], 0, br.dz * KNOCK_CARRY[ 0 ] );
		this.breath = Math.max( 0, this.breath - THREE.MathUtils.lerp( KNOCK_BREATH[ 0 ], KNOCK_BREATH[ 1 ], k ) );
		if ( this.audio ) this.audio.splash( 0.5 + 0.4 * k, p );
		return true;

	}

	updateWalk( dt ) {

		const inp = this.input;
		this.breathe( dt, false, false );
		_fwd.set( - Math.sin( this.yaw ), 0, - Math.cos( this.yaw ) );
		_right.set( - _fwd.z, 0, _fwd.x );
		const wish = new THREE.Vector3();
		if ( inp.down( 'KeyW' ) ) wish.add( _fwd );
		if ( inp.down( 'KeyS' ) ) wish.sub( _fwd );
		if ( inp.down( 'KeyD' ) ) wish.add( _right );
		if ( inp.down( 'KeyA' ) ) wish.sub( _right );
		// analog sticks (touch, gamepad) walk as fast as they're pushed
		if ( inp.move ) wish.addScaledVector( _fwd, inp.move.y ).addScaledVector( _right, inp.move.x );
		if ( wish.lengthSq() > 1 ) wish.normalize();

		const depth = this.waterH - this.position.y; // water depth at the feet
		const wade = THREE.MathUtils.clamp( depth / 1.2, 0, 1 );
		this.wade = wade;
		const sprint = inp.down( 'ShiftLeft' ) || inp.down( 'ShiftRight' );
		// ((M15) at the ground's slope the way you're going, standing on it)
		const pace = this.paceAt( wish );
		this.pace = pace;
		const speed = ( sprint ? 6.2 : 3.0 ) * THREE.MathUtils.lerp( 1, 0.42, wade ) * pace;
		const accel = this.grounded ? 14 : 2.5;
		const k = 1 - Math.exp( - accel * dt );
		// ((M13) in a strong gale's wind and up you're pushed along by it, staggered in its gusts, leaning
		// into it; the water about your legs holds you a little)
		const U = this.sheltered ? 0 : this.windAt ? this.windAt( this.position.x, this.position.z ) : G.windSpeed.value;
		const shove = windShove( U ) * ( 1 - 0.5 * wade ), wd = G.windDir.value;
		this.velocity.x += ( wish.x * speed + wd.x * shove - this.velocity.x ) * k;
		this.velocity.z += ( wish.z * speed + wd.y * shove - this.velocity.z ) * k;
		this.lean += ( - ( wd.x * _right.x + wd.y * _right.z ) * shove * LEAN - this.lean ) * ( 1 - Math.exp( - dt * 3 ) );
		this.roll = this.lean;

		if ( this.grounded && inp.hit( 'Space' ) && depth < 0.9 ) {

			this.velocity.y = 4.6;
			this.grounded = false;

		}

		this.velocity.y -= 9.81 * dt;
		// water drag while wading
		if ( depth > 0 ) this.velocity.multiplyScalar( Math.exp( - dt * depth * 0.8 ) );
		// ((M14) and a breaker taking your feet from under you)
		if ( this.grounded && this.waterMean - this.position.y > KNOCK_DEPTH && this.wadeSurf() ) return;

		const p = this.position;
		const old = p.clone();
		p.addScaledVector( this.velocity, dt );
		const steel = this.steel && this.steel();
		if ( steel && G.seaLevel.value - p.y > 0.2 ) this.offSteel( steel, p, _head.copy( old ).setY( old.y + WALK_BODY[ 0 ] ), WALK_BODY );
		this.colliders.resolveCapsule( p, RADIUS, HEIGHT, 0.4, steel ? 'wreck' : null );
		const g = this.groundAt( p.x, p.z, p.y + 0.45 );
		if ( p.y <= g ) {

			p.y = g;
			if ( this.velocity.y < 0 ) this.velocity.y = 0;
			this.grounded = true;

		} else {

			this.grounded = p.y - g < 0.06;

		}

		// head bob + footsteps
		const moved = Math.hypot( p.x - old.x, p.z - old.z );
		if ( this.grounded ) {

			this.bob += moved * 2.4;
			this.stepDist += moved;
			const stride = sprint ? 0.9 : 0.62;
			if ( this.stepDist > stride ) {

				this.stepDist = 0;
				this.surface = this.surfaceType( depth );
				if ( this.audio ) this.audio.footstep( this.surface );

			}

		}

		// out of your depth -> swim. Wading in, the body lifts into the floating position at the
		// surface and the view eases down to it (update()); falling in off the pier plunges under
		// and floats back up.
		if ( this.waterMean - p.y > SWIM_DEPTH ) {

			const wadedIn = this.grounded;
			this.mode = 'swim';
			if ( wadedIn ) p.y = Math.max( p.y, this.waterH - SWIM_EYE + 0.1 );
			this.velocity.y = wadedIn ? 0 : Math.max( this.velocity.y * 0.3, - 2.5 );
			if ( this.audio ) this.audio.splash( wadedIn ? 0.2 : 0.5, p );

		}

	}

	// (M15) your pace on the ground's slope the way you mean to go (wish): slopePace of its grade over
	// SLOPE_BASE m; on a deck, a pier or a rock's top, or standing still, as on the flat
	paceAt( wish ) {

		const p = this.position, w = Math.hypot( wish.x, wish.z );
		if ( w < 1e-3 ) return 1;
		const T = this.terrain, h = T.heightAt( p.x, p.z );
		if ( p.y > h + 0.08 ) return 1;
		const ax = p.x + wish.x / w * SLOPE_BASE, az = p.z + wish.z / w * SLOPE_BASE;
		return slopePace( ( T.heightAt( ax, az ) - h ) / SLOPE_BASE );

	}

	surfaceType( depth ) {

		const p = this.position;
		if ( depth > 0.12 ) return 'water';
		const onWood = this.colliders.groundHeightAt( p.x, p.z, p.y + 0.1 ) > this.terrain.heightAt( p.x, p.z ) + 0.05;
		if ( onWood ) return 'wood';
		// ((M13) the wet sand at the water's edge, where the surge has moved it)
		const h = this.terrain.heightAt( p.x, p.z ) - G.seaLevel.value;
		if ( h < 0.6 ) return 'wetsand';
		if ( h + G.seaLevel.value > 3.6 ) return 'grass';
		return 'sand';

	}

	updateSwim( dt ) {

		const inp = this.input;
		const p = this.position;
		const surfaceY = this.waterH;
		_head.set( p.x, p.y + SWIM_BODY[ 0 ], p.z ); // ((M22) where it was: offSteel)
		// look-relative movement (diving follows the view)
		_fwd.set( 0, 0, - 1 ).applyEuler( _e.set( this.pitch, this.yaw, 0 ) );
		_right.set( - Math.cos( this.yaw ), 0, Math.sin( this.yaw ) ).negate();
		const wish = new THREE.Vector3();
		if ( inp.down( 'KeyW' ) ) wish.add( _fwd );
		if ( inp.down( 'KeyS' ) ) wish.sub( _fwd );
		if ( inp.down( 'KeyD' ) ) wish.add( _right );
		if ( inp.down( 'KeyA' ) ) wish.sub( _right );
		if ( inp.down( 'Space' ) ) wish.y += 1;
		if ( inp.down( 'KeyC' ) || inp.down( 'ControlLeft' ) ) wish.y -= 1;
		if ( inp.move ) wish.addScaledVector( _fwd, inp.move.y ).addScaledVector( _right, inp.move.x );
		if ( wish.lengthSq() > 1 ) wish.normalize();

		const atSurface = this.floating && p.y > surfaceY - 0.45;
		// at the surface W along a level view keeps you on top; looking down dives
		if ( atSurface && wish.y > - 0.25 && ! inp.down( 'KeyC' ) ) wish.y = Math.max( wish.y, 0 );
		// (Salt Life) blacked out: limp, floating up to the surface; then a few breaths before diving
		if ( this.blackout === 1 ) wish.set( 0, 1, 0 );
		else if ( this.blackout > 0 ) wish.y = Math.max( wish.y, 0 );
		// ((M12) tumbled in a breaker: no say in it until it lets you go)
		if ( this.tumble > 0 ) wish.set( 0, 0, 0 );

		const sprint = ( inp.down( 'ShiftLeft' ) || inp.down( 'ShiftRight' ) ) && this.blackout !== 1;
		// (Salt Life) hunting with the speargun: a slow, quiet glide along (fish notice a fast diver
		// sooner: world/Fish.js), still brisk going down or coming up
		const stalking = this.stalk && ! this.floating;
		const level = wish.lengthSq() > 1e-4 ? Math.abs( wish.y ) / wish.length() : 0;
		const speed = this.blackout === 1 ? 0.9 : ( sprint ? 2.5 : stalking ? 0.7 + 0.8 * Math.min( 1, level * 1.5 ) : 1.5 ) * this.swimMul;
		const k = 1 - Math.exp( - dt * 3.0 );
		this.velocity.lerp( wish.multiplyScalar( speed ), k );

		// A swimmer at the surface floats with the head riding the waves; one who dives stays where
		// they swim to (neutral buoyancy, nothing pulls them back up) until they swim up to the
		// surface again.
		const eyeTarget = surfaceY - SWIM_EYE + 0.1; // eyes ~10 cm above the water; waves still wash over
		const diving = this.blackout === 0 && ( inp.down( 'KeyC' ) || ( inp.down( 'KeyW' ) && this.pitch < - 0.35 ) || wish.y < - 0.1 );
		if ( diving ) this.floating = false;
		else if ( p.y > eyeTarget - 0.15 ) this.floating = true;
		if ( this.floating ) {

			p.y += ( eyeTarget - p.y ) * ( 1 - Math.exp( - dt * 5 ) );
			if ( this.velocity.y > 0 ) this.velocity.y *= 0.5;

		}

		p.addScaledVector( this.velocity, dt );
		// (M12) the surf's current carries you; a breaker tumbles you over and under, toward the beach
		this.surf( dt );
		if ( this.tumble > 0 ) {

			const T = this._tumble, f = 1 - this.tumble / T.T, k = T.k;
			const carry = THREE.MathUtils.lerp( T.carry[ 0 ], T.carry[ 1 ], k ) * ( 1 - f );
			p.x += T.dx * carry * dt;
			p.z += T.dz * carry * dt;
			const down = surfaceY - SWIM_EYE - THREE.MathUtils.lerp( T.down[ 0 ], T.down[ 1 ], k ) * Math.sin( Math.PI * Math.min( 1, f * 1.4 ) );
			p.y += ( down - p.y ) * ( 1 - Math.exp( - dt * 6 ) );
			this.roll = T.spin * Math.sin( Math.PI * f ) * ( 0.9 + 1.6 * k ) + Math.sin( f * 17 ) * 0.12 * ( 1 - f );
			this.tumble = Math.max( 0, this.tumble - dt );
			if ( this.tumble === 0 ) {

				this.roll = 0;
				this.floating = true;

			}

		}

		p.y = Math.min( p.y, surfaceY + 0.05 );
		// ((M22) not while you're blacked out: floating up, a deck over you would hold you down for good)
		const steel = this.steel && this.steel();
		if ( steel && this.blackout !== 1 ) this.offSteel( steel, p, _head, SWIM_BODY );
		this.colliders.resolveCapsule( p, RADIUS, 1.0, 0, steel ? 'wreck' : null );
		const g = this.groundAt( p.x, p.z, p.y + 0.3 );
		if ( p.y < g + 0.25 ) p.y = g + 0.25;

		// strokes / bubbles
		this.stepDist += this.velocity.length() * dt;
		if ( this.stepDist > 1.3 ) {

			this.stepDist = 0;
			if ( this.audio ) this.audio.swimStroke();

		}

		const under = this.camera.position.y < surfaceY - 0.05;
		if ( under !== this.wasUnder && this.audio ) {

			if ( under ) this.audio.submerge();
			else this.audio.emerge();

		}

		this.wasUnder = under;
		this.breathe( dt, under, sprint );

		// shallow enough to stand -> walk (update() eases the view up to standing height). The mean
		// level decides, so a passing wave doesn't flip you between swimming and standing.
		// ((M14) not while a breaker's tumbling you: knocked over wading, you're under it until it's passed)
		if ( this.waterMean - g < STAND_DEPTH && this.tumble <= 0 ) {

			this.mode = 'walk';
			p.y = g;
			this.velocity.set( this.velocity.x, 0, this.velocity.z );

		}

		// ladders on the pier: climb out when swimming into them
		if ( this.colliders.boxes ) {

			for ( const b of this.colliders.boxes ) {

				if ( b.tag !== 'ladder' ) continue;
				if ( Math.hypot( b.center.x - p.x, b.center.z - p.z ) < 1.1 ) {

					this.prompt = { key: 'Space', text: 'Climb ladder' };
					if ( inp.down( 'Space' ) || inp.down( 'KeyW' ) ) {

						const top = this.colliders.groundHeightAt( b.center.x, b.center.z, 10 );
						if ( top > p.y ) {

							p.y += dt * 1.6;
							if ( p.y > top - 1.0 ) {

								// step onto the deck
								const deck = WORLD.pier.deckHeight;
								p.set( b.center.x - Math.sign( b.center.x - WORLD.pier.x ) * 1.2, deck, b.center.z );
								this.mode = 'walk';
								this.velocity.set( 0, 0, 0 );

							}

						}

					}

					break;

				}

			}

		}

	}

	// (M16) what your dive kit does: faster through the water, a longer breath, a tank's air
	setDive( { swimMul = 1, breathS = BREATH, airS = 0 } ) {

		const was = this.breathMax;
		this.swimMul = swimMul;
		this.airS = airS;
		this.breathMax = airS > 0 ? airS : breathS;
		if ( this.breathMax !== was ) this.breath = this.breathMax;

	}

	// (Salt Life) the held breath: it runs down with the head under water (faster kicking hard, slower
	// keeping still) and comes back at the surface. Out of it: a blackout (the swimmer floats up), then
	// a few breaths at the surface before the next dive
	breathe( dt, under, sprint ) {

		this.under = under;
		if ( under ) {

			if ( this.breathPaused ) return;
			const rate = sprint ? 1.8 : this.velocity.lengthSq() < 0.09 ? 0.7 : 1;
			// ((M16) on a tank you breathe air at the pressure you're at, one atmosphere more each 10 m)
			const air = this.airS > 0 ? 1 + Math.max( 0, ( this.waterMean ?? this.waterH ?? 0 ) - this.position.y ) / 10 : 1;
			this.breath = Math.max( 0, this.breath - dt * rate * air );
			if ( this.breath === 0 && this.blackout === 0 ) {

				this.blackout = 1;
				this.blackouts ++;
				this.floating = false;

			}

		} else {

			// ((M16) a tank doesn't fill up by itself: game/Tanks.js)
			if ( ! ( this.airS > 0 ) ) this.breath = Math.min( this.breathMax, this.breath + dt * this.breathMax / BREATH_BACK );
			if ( this.blackout === 1 ) this.blackout = 1 + GASP;
			else if ( this.blackout > 1 ) this.blackout = Math.max( 0, this.blackout - dt ) || 0;
			if ( this.blackout > 0 && this.blackout <= 1 ) this.blackout = 0;

		}

	}

	// ------------------------------------------------------------------ boat

	// (Salt Life) aboard someone else's boat (together/Together.js: a stand-in with the boat's shape and
	// their boat's pose): on its deck while they drive; (M16) their helm yours if they're aboard and away from it
	ride( boat ) {

		this.boat = boat;
		this.riding = true;
		this.boardBoat();

	}

	// back to your own boat (after stepping off theirs)
	unride() {

		this.boat = this.ownBoat;
		this.riding = false;

	}

	// step aboard from the pier / beach / water: onto the cockpit sole at the boarding point
	boardBoat() {

		const b = this.boat, from = b.model.boardFrom && b.model.boardFrom( this.mode );
		// ((M16) sat in, not walked about: there's only the seat)
		if ( b.model.seated ) {

			if ( b.model.board( b, this ) ) this.takeHelm();
			return;

		}

		this.mode = 'deck';
		this.deckPos.copy( from ? from.at : b.model.boardPoint );
		this.deckVel.set( 0, 0, 0 );
		// keep looking where you looked (relative to the boat)
		this.deckYaw = this.yaw - ( b.getYaw() + Math.PI );
		this.deckGrounded = true;
		this._ashore = null;
		this._ashoreT = 0;
		this.velocity.set( 0, 0, 0 );
		this._camY = null;
		this.deckToWorld();

	}

	// (M19) where your eyes are, into out (world): what you'd see from, for what the flats' fish and the polarized glasses
	// reckon by. At a helm or a kayak's seat it's the helm's eye wherever the camera is: in third person the camera's
	// behind you, 13 m off and up to 40 (a kayaker spotted fish as from 2.5 m up, not her seat's 0.81: docs/M19.md, the
	// glasses). Walking, wading, swimming and about a deck the camera is your eye
	eyeAt( out ) {

		const b = this.boat;
		if ( this.mode === 'boat' && b && b.model ) return b.toWorld( _eyeAt.copy( this.atHelm?.eye || b.model.helmEye ), out );
		return out.copy( this.camera.position );

	}

	// sit down at the helm and drive (the old "enter boat"). ((M16) helm: which, on a boat of two: Vessel.helmAt)
	takeHelm( helm = this.boat.model.helm ) {

		if ( this.boat.model.seated && this.mode !== 'boat' ) sitDown( this );
		this.atHelm = this.boat.model.helmInUse = helm;
		this.mode = 'boat';
		this.boat.driven = true;
		this.boat.moored = false;
		this.helmYaw = 0;
		this.helmPitch = - 0.05;
		this.orbitYaw = this.boat.getYaw() + Math.PI;
		this.camInit = false;
		if ( this.audio && ! this.boat.model.seated ) this.audio.engineStart();

	}

	// get up from the helm: stand beside the seat, looking forward
	leaveHelm() {

		const b = this.boat;
		b.driven = false;
		b.throttle = 0;
		this.mode = 'deck';
		const helm = this.atHelm || b.model.helm;
		this.deckPos.set( helm.rise[ 0 ], helm.y ?? b.model.lines.deckY, helm.rise[ 1 ] );
		this.deckVel.set( 0, 0, 0 );
		this.deckYaw = this.helmYaw;
		this.pitch = this.helmPitch;
		this.deckGrounded = true;
		this._camY = null;
		if ( this.audio ) this.audio.engineStop();
		this.deckToWorld();

	}

	// enterBoat() kept for callers: straight to the helm
	enterBoat() {

		this.boardBoat();
		this.takeHelm();

	}

	// target: an ashoreTarget() spot; side: +1 / -1 jumps overboard on the starboard / port side
	exitBoat( target = null, side = 0 ) {

		const b = this.boat;
		const wasDriving = b.driven;
		b.driven = false;
		b.throttle = 0;
		// the exit point closest to something walkable (pier deck / sand)
		let best = side ? null : this.ashoreTarget();

		// ((M16) someone else's has no berth of yours: she's theirs to make fast)
		if ( ! this.riding && b.position.distanceTo( b.berth.position ) < 14 && b.speed < 1.5 ) {

			b.moored = true;
			b.mooring.anchor.set( b.position.x, 0, b.position.z );
			b.mooring.heading = b.getYaw();

		}

		if ( target ) best = target;
		if ( best ) {

			this.position.set( best.out.x, best.g, best.out.z );
			this.mode = 'walk';

		} else {

			// ((M16) a boat can say where you go in from where you stand: Vessel.overboard)
			const over = b.model.overboard && b.model.overboard( this.deckPos, side || 1 );
			const w = b.toWorld( over ? over.at : new THREE.Vector3( ( b.model.overSide || 2.2 ) * ( side || 1 ), 0, 0 ), new THREE.Vector3() );
			// (the boat floats at the water line: the walker's water height is stale while aboard)
			this.waterH = this.waterMean = b.position.y;
			this.position.set( w.x, b.position.y - 0.2, w.z );
			this.mode = 'swim';
			if ( this.audio && ! ( over && over.quiet ) ) this.audio.splash( 0.8, this.position );

		}

		this.velocity.set( 0, 0, 0 );
		this.yaw = b.getYaw() + Math.PI;
		this._camY = null;
		if ( this.audio && wasDriving && ! b.model.seated ) this.audio.engineStop();
		if ( b.model.seated ) this.orbitDist = 13; // ((M16) the chase camera, as the other boats have it)
		if ( this.riding ) this.unride();

	}

	// best walkable spot next to the boat (pier deck / sand / shallows), or null. Looks straight out
	// from the rail at each exit point (square to the hull, a few reaches: the boat swings on its
	// mooring) for ground from a little below the rail up to a pier deck a climb above it.
	// ((M16) near: from the rail you're at, feet in her frame. She bobs, and which rail's best with it: what's on offer where
	// you stand mustn't flip to over the side as she does)
	ashoreTarget( near = null ) {

		const b = this.boat;
		const water = this.query.cpuValid ? this.query.cpu[ 0 ] : G.seaLevel.value;
		// the boat's starboard (local +x) direction in the world, level
		const sx = _v2.set( 1, 0, 0 ).applyQuaternion( b.quaternion ).setY( 0 ).normalize();
		const rx = sx.x, rz = sx.z;
		let best = null, bestScore = Infinity;
		for ( const ep of b.model.exitPoints ) {

			if ( near && ( Math.hypot( near.x - ep.x, near.z - ep.z ) >= 1.3 || Math.abs( near.y - ep.y ) >= 1.4 ) ) continue;
			const w = b.toWorld( ep, new THREE.Vector3() );
			const sgn = Math.sign( ep.x ) || 1;
			for ( const reach of [ 0.9, 1.4, 2.0 ] ) {

				const out = new THREE.Vector3( w.x + rx * sgn * reach, w.y, w.z + rz * sgn * reach );
				const g = this.groundAt( out.x, out.z, w.y + 2.5 );
				const up = g - w.y;
				if ( up > 1.7 || up < - 1.2 || g < water - 0.3 ) continue;
				// ((M22) nor where a post, a rail or a barrel has it: stepping onto the pier's edge by its lamp put you in the water)
				if ( this.colliders && this.colliders.resolveCapsule( _shoreAt.set( out.x, g, out.z ), RADIUS, HEIGHT, 0.4 ) && Math.hypot( _shoreAt.x - out.x, _shoreAt.z - out.z ) > 0.02 ) continue;
				const score = Math.abs( up ) + reach * 0.2;
				if ( score < bestScore ) { bestScore = score; best = { out, g, ep }; }

			}

		}

		return best;

	}

	// ------------------------------------------------------------------ deck

	// camera base orientation on the boat: its heading, with roll and pitch half stabilised
	deckBase( out ) {

		const b = this.boat;
		_qa.setFromAxisAngle( _yAxis, b.getYaw() + Math.PI );
		_qb.copy( b.quaternion ).multiply( _qc.setFromAxisAngle( _yAxis, Math.PI ) );
		return out.slerpQuaternions( _qb, _qa, 0.55 );

	}

	// (M16) the look from the deck base (your pitch, and your heading in her frame)
	deckLook() {

		return _qa.setFromEuler( _e.set( this.pitch, this.deckYaw, 0 ) );

	}

	// world position / heading of the player from the deck state (feet)
	deckToWorld() {

		const b = this.boat;
		b.toWorld( this.deckPos, this.position );
		this.yaw = b.getYaw() + Math.PI + this.deckYaw;

	}

	// highest walkable box top under the point (boat frame), not above maxY; the sole otherwise
	deckGroundAt( x, z, maxY ) {

		const M = this.boat.model;
		let g = M.soleY( x, z, maxY );
		for ( const c of M.colliders ) {

			if ( ! c.walkable ) continue;
			if ( Math.abs( x - c.center.x ) > c.half.x || Math.abs( z - c.center.z ) > c.half.z ) continue;
			const top = c.center.y + c.half.y;
			if ( top <= maxY && top > g ) g = top;

		}

		return g;

	}

	updateDeck( dt ) {

		const inp = this.input;
		const b = this.boat;
		// ((M16) a kayak has no deck: a tow or a rescue has got you up out of her seat)
		if ( b.model.seated ) return b.model.setDown( b, this );
		this.breathe( dt, false, false );
		const L = b.model.lines;
		const look = inp.consumeLook();
		this.deckYaw -= look.x * 0.0022;
		this.pitch = THREE.MathUtils.clamp( this.pitch - look.y * 0.0022, - 1.5, 1.5 );

		// movement in the boat frame (camera base looks along +Z at deckYaw 0)
		const sy = Math.sin( this.deckYaw ), cy = Math.cos( this.deckYaw );
		_fwd.set( sy, 0, cy );
		_right.set( - cy, 0, sy );
		_wish.set( 0, 0, 0 );
		if ( inp.down( 'KeyW' ) ) _wish.add( _fwd );
		if ( inp.down( 'KeyS' ) ) _wish.sub( _fwd );
		if ( inp.down( 'KeyD' ) ) _wish.add( _right );
		if ( inp.down( 'KeyA' ) ) _wish.sub( _right );
		if ( inp.move ) _wish.addScaledVector( _fwd, inp.move.y ).addScaledVector( _right, inp.move.x );
		if ( _wish.lengthSq() > 1 ) _wish.normalize();
		// ((M16) winded from a fall, you go slowly a while)
		if ( this.stunned > 0 ) this.stunned -= dt;
		const speed = ( inp.down( 'ShiftLeft' ) ? 2.6 : 1.6 ) * ( this.stunned > 0 ? 0.3 : 1 );
		const k = 1 - Math.exp( - 12 * dt );
		const v = this.deckVel;
		v.x += ( _wish.x * speed - v.x ) * k;
		v.z += ( _wish.z * speed - v.z ) * k;
		if ( this.deckGrounded && inp.hit( 'Space' ) ) {

			v.y = 3.2;
			this.deckGrounded = false;

		}

		v.y -= 9.81 * dt;
		const p = this.deckPos;
		const oldX = p.x, oldY = p.y, oldZ = p.z;
		// ((M16) a step's measured from where your feet were: a frame's fall mustn't take it out of reach, more of it the slower the frame)
		const stepFrom = Math.max( p.y, p.y + v.y * dt ) + DECK_STEP;
		p.addScaledVector( v, dt );

		// walls: push out of the solid boxes you can't step onto (boat frame, axis aligned)
		for ( let iter = 0; iter < 2; iter ++ ) for ( const c of b.model.colliders ) {

			if ( ! c.solid ) continue;
			const top = c.center.y + c.half.y, bot = c.center.y - c.half.y;
			if ( top <= stepFrom || bot >= p.y + HEIGHT ) continue;
			// ((M17) a wall you press close to, sideways: a house side above a narrow side deck, c.r)
			const ex = c.half.x + ( c.r ?? DECK_RADIUS ), ez = c.half.z + ( c.r ?? DECK_RADIUS );
			const dx = p.x - c.center.x, dz = p.z - c.center.z;
			if ( Math.abs( dx ) >= ex || Math.abs( dz ) >= ez ) continue;
			const px = ex - Math.abs( dx ), pz = ez - Math.abs( dz );
			if ( px < pz ) { p.x += Math.sign( dx || ( oldX - c.center.x ) || 1 ) * px; v.x = 0; }
			else { p.z += Math.sign( dz || ( oldZ - c.center.z ) || 1 ) * pz; v.z = 0; }

		}

		// stay inside the hull (the bulwarks, plus a margin fore and aft)
		// ((M16) by the height of the deck you're on: a slow device's frame of falling isn't the level below, and its narrower walls
		// would put you off the edge of where you stand)
		const fell = p.y, stood = p.y = Math.max( fell, oldY );
		b.model.clampToDeck( p, DECK_RADIUS );
		if ( p.y === stood ) p.y = fell;
		// ((M16) strapped in the fighting chair: you turn your head, and that's all)
		if ( this.chair ) {

			p.set( this.chair.eye.x, this.chair.eye.y - EYE, this.chair.eye.z );
			v.set( 0, 0, 0 );

		}

		const g = this.chair ? p.y : this.deckGroundAt( p.x, p.z, stepFrom );
		if ( p.y <= g ) {

			p.y = g;
			if ( v.y < 0 ) v.y = 0;
			this.deckGrounded = true;

		} else this.deckGrounded = p.y - g < 0.04;

		// footsteps on the deck
		const moved = Math.hypot( p.x - oldX, p.z - oldZ );
		if ( this.deckGrounded ) {

			this.bob += moved * 2.4;
			this.stepDist += moved;
			if ( this.stepDist > 0.6 ) {

				this.stepDist = 0;
				if ( this.audio ) this.audio.footstep( b.model.footstep );

			}

		}

		this.deckToWorld();

		// prompts: take the helm, or step ashore
		// ((M16) on a boat of several decks, on the helm's deck, and on one of two helms, the one you're at)
		const nearHelm = ! this.busy && ( ! this.riding || b.helmFree ) && b.model.helmAt( p, HELM_REACH ); // ((M16) a crew's)
		const ladder = ! this.busy && ! nearHelm && b.model.ladderAt( p );
		this._ashoreT -= dt;
		if ( this._ashoreT <= 0 ) {

			this._ashoreT = 0.25;
			this._ashore = b.speed < 2.5 ? this.ashoreTarget( p ) : null;

		}

		if ( nearHelm ) {

			this.prompt = { key: 'E', text: 'Take the helm' };
			if ( inp.hit( 'KeyE' ) ) {

				this.takeHelm( nearHelm );
				return;

			}

		} else if ( ladder ) {

			this.prompt = { key: 'E', text: ladder.top ? ladder.ladder.downText : ladder.ladder.text };
			if ( inp.hit( 'KeyE' ) ) {

				this.climbing = b.model.climb( ladder );
				return;

			}

		} else if ( ! this.busy ) {

			// at the rail: step ashore where there is ground on that side, else jump into the sea
			const ep = this._ashore && this._ashore.ep;
			const atRail = b.model.exitPoints.some( ( e ) => Math.hypot( p.x - e.x, p.z - e.z ) < 1.3 && Math.abs( p.y - e.y ) < 1.4 );
			if ( ep && Math.hypot( p.x - ep.x, p.z - ep.z ) < 1.3 && Math.abs( p.y - ep.y ) < 1.4 ) {

				this.prompt = { key: 'E', text: 'Step ashore' };
				if ( inp.hit( 'KeyE' ) ) {

					this.exitBoat( this._ashore );
					return;

				}

			} else if ( atRail && ! this.bailable && ! this.trapWork && ! this.anchorWork ) {

				const over = b.model.overboard && b.model.overboard( p, Math.sign( p.x ) || 1 );
				this.prompt = { key: 'E', text: over && over.text ? over.text : 'Jump overboard' };
				if ( inp.hit( 'KeyE' ) ) {

					this.exitBoat( null, Math.sign( p.x ) || 1 );
					return;

				}

			}

		}

		// camera: eye above the feet, following the boat's motion
		const eyeL = _v.set( p.x, p.y + ( this.stunned > 0 ? EYE * ( 1 - 0.45 * Math.min( 1, this.stunned ) ) : EYE ) + Math.sin( this.bob ) * 0.02, p.z );
		b.toWorld( eyeL, this.camera.position );
		this._camY = this.camera.position.y;
		this.deckBase( _q );
		this.camera.quaternion.copy( _q ).multiply( _qa.setFromEuler( _e.set( this.pitch, this.deckYaw, 0 ) ) );

	}

	updateBoat( dt ) {

		const inp = this.input;
		const b = this.boat;
		// ((M16) a seat and a paddle, not a helm: kayak/Seat.js)
		if ( b.model.seated ) {

			updateSeat( this, dt );
			return;

		}

		this.breathe( dt, false, false );
		const look = inp.consumeLook();
		const wheel = inp.consumeWheel();

		if ( inp.hit( 'KeyV' ) ) this.camMode = this.camMode === 'first' ? 'third' : 'first';
		// ((M15) with the radio's panel up, E closes that: Radio.js)
		if ( inp.hit( 'KeyE' ) && ! this.helmHeld ) {

			this.leaveHelm();
			return;

		}

		let throttle = 0;
		if ( inp.down( 'KeyW' ) ) throttle = inp.down( 'ShiftLeft' ) ? 1 : 0.7;
		if ( inp.down( 'KeyS' ) ) throttle = - 0.6;
		let steer = 0;
		if ( inp.down( 'KeyA' ) ) steer += 1;
		if ( inp.down( 'KeyD' ) ) steer -= 1;
		// analog: the stick's forward travel is the throttle (astern when pulled back), its side the wheel
		if ( inp.move && ( inp.move.x || inp.move.y ) ) {

			if ( ! throttle ) throttle = inp.move.y > 0 ? inp.move.y : inp.move.y * 0.6;
			if ( ! steer ) steer = - inp.move.x;

		}

		// ((M16) lines out: forward's held at the baits' speed unless you're running: Rigs' trollAt, knots)
		if ( this.trollAt > 0 && throttle > 0 && ! inp.down( 'ShiftLeft' ) ) throttle = Math.min( throttle, THREE.MathUtils.clamp( 0.3 + ( this.trollAt - b.speed * 1.944 ) * 0.2, 0, 1 ) );
		b.setInput( throttle, steer, dt );
		this.prompt = { key: 'E', text: this.helmHeld ? 'Close the radio' : this.riding ? 'Leave helm   ·   V  camera' : 'Leave helm   ·   V  camera   ·   R  radio' };

		// keep the player attached (for audio / queries)
		const helmEye = this.atHelm?.eye || b.model.helmEye;
		b.toWorld( helmEye, this.position );
		this.position.y -= EYE;

		if ( this.camMode === 'first' ) {

			this.helmYaw = THREE.MathUtils.clamp( this.helmYaw - look.x * 0.0022, - 2.2, 2.2 );
			this.helmPitch = THREE.MathUtils.clamp( this.helmPitch - look.y * 0.0022, - 1.2, 1.0 );
			const eye = b.toWorld( helmEye, new THREE.Vector3() );
			this.camera.position.copy( eye );
			// head partially stabilises against roll and pitch (feels natural, less nausea)
			const boatQ = b.quaternion;
			const yawOnly = new THREE.Quaternion().setFromAxisAngle( new THREE.Vector3( 0, 1, 0 ), b.getYaw() + Math.PI );
			const base = new THREE.Quaternion().slerpQuaternions( boatQ.clone().multiply( new THREE.Quaternion().setFromAxisAngle( new THREE.Vector3( 0, 1, 0 ), Math.PI ) ), yawOnly, 0.55 );
			const local = new THREE.Quaternion().setFromEuler( _e.set( this.helmPitch, this.helmYaw, 0 ) );
			this.camera.quaternion.copy( base ).multiply( local );

		} else {

			this.orbitYaw -= look.x * 0.003;
			this.orbitPitch = THREE.MathUtils.clamp( this.orbitPitch + look.y * 0.003, - 0.05, 1.2 );
			this.orbitDist = THREE.MathUtils.clamp( this.orbitDist * ( 1 + wheel * 0.08 ), 6, 40 );
			// gently swing behind the boat when moving
			if ( b.speed > 2 && Math.abs( look.x ) < 0.5 ) {

				const behind = b.getYaw() + Math.PI;
				let d = behind - this.orbitYaw;
				d = Math.atan2( Math.sin( d ), Math.cos( d ) );
				this.orbitYaw += d * ( 1 - Math.exp( - dt * 0.8 ) );

			}

			const target = b.toWorld( new THREE.Vector3( 0, 1.4, 0 ), new THREE.Vector3() );
			const off = new THREE.Vector3(
				Math.sin( this.orbitYaw ) * Math.cos( this.orbitPitch ),
				Math.sin( this.orbitPitch ),
				Math.cos( this.orbitYaw ) * Math.cos( this.orbitPitch )
			).multiplyScalar( this.orbitDist );
			const want = target.clone().add( off );
			want.y = Math.max( want.y, this.waterH + 0.7 );
			if ( ! this.camInit ) {

				this.camPos.copy( want );
				this.camInit = true;

			}

			this.camPos.lerp( want, 1 - Math.exp( - dt * 6 ) );
			this.camera.position.copy( this.camPos );
			this.camera.lookAt( target );

		}

	}

}
