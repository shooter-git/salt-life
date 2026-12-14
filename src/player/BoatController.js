import * as THREE from '../engine/index.js';
import { berthOf } from '../game/fleet/Berths.js';
import { G } from '../core/Globals.js';
import { ableOf } from '../game/Seaworthy.js';

const RHO = 1025; // sea water density
const GRAV = 9.81;

const clamp = THREE.MathUtils.clamp;
// (Salt Life) the anchor rode: how far the bow swings from over the anchor before it comes taut (a
// short scope, so the boat stays on the spot), and its stretch and damping (N/m, N s/m)
export const RODE_SLACK = 4;
const RODE_K = 2500;
const RODE_C = 2500;
const AIR = 1.2; // kg/m^3
// (M16) the most buoyancy samples any boat has: the water query's slots are taken once
export const MAX_HULL_SAMPLES = 32;

// scratch (the integrator runs at 120 Hz: no allocations in the loop)
const _F = new THREE.Vector3();
const _T = new THREE.Vector3();
const _com = new THREE.Vector3();
const _p = new THREE.Vector3();
const _r = new THREE.Vector3();
const _f = new THREE.Vector3();
const _vp = new THREE.Vector3();
const _vl = new THREE.Vector3();
const _a = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _side = new THREE.Vector3();
const _up = new THREE.Vector3();
const _v = new THREE.Vector3();
const _g = new THREE.Vector3();
const _t = new THREE.Vector3();
const _c1 = new THREE.Vector3();
const _c2 = new THREE.Vector3();
const _c3 = new THREE.Vector3();
const _c4 = new THREE.Vector3();
const _c5 = new THREE.Vector3();
const _invQ = new THREE.Quaternion();
const _dq = new THREE.Quaternion();
const _q = {}; // what a boat's propulsion's told (world/boat/Handling.js)
const _cur = { x: 0, z: 0, q: 0, u: 0 }; // ((M17) the water's current where she is: currentAt's)
const CONTACT = { k: 400000, c: 30000, slide: 6000, pileK: 260000, pileC: 8000 }; // N/m and N s/m, on a pile and on the ground
// (v2.7.1) a hull run onto the bottom: the most its rub can be of what presses it there, her V ploughing the sand as well as sliding on
// it (judgement: a planing hull run onto a bar at 40 knots stops in one to two of her lengths, about 1.5 g; the viscous `slide` alone
// gave 10 g and tripped her over). Below that it's the viscous `slide`, so a boat at rest on the sand or beached slowly is as she was
const GROUND_MU = 1.5;
const _gn = new THREE.Vector3();
const _gt = new THREE.Vector3();

// Rigid-body model of an 8.2 m, 3.2 t Downeast lobster boat (semi-displacement hull, full keel).
//
// Hydrostatics come from the hull model's buoyancy samples (waterplane patches, water heights
// queried on the GPU). The samples are laid out as a slightly narrower / shorter "effective"
// waterplane so the boat has a lobster boat's feel rather than the stiffness of the bare canoe
// body: GM ~0.6 m, roll ~3.3 s, pitch ~1.8 s, heave ~1.25 s, all well damped. Added mass and
// inertia (heave, pitch, sway...) scale with how much of the hull is in the water.
//
// Manoeuvring: calm-water resistance curve with the wave-making hump past hull speed; propeller
// thrust from a spooling engine (falls off towards the pitch speed); rudder as a lifting surface
// in the propeller race; hull lift and cross-flow drag along the keel (directional stability, the
// turning circle, speed lost in turns, outward heel); running trim and rise with speed (the bow
// lifts over the hump, then runs at a few degrees); prop walk astern. Grounding, pier piles and
// mooring lines as before.
// (M19) a trolling motor's thrust gone by this speed through the water (m/s: its prop's pitch speed, set so the console's top on
// it is the sources' 4 knots, 498 N falling to 314 there: judgement), and how far the wheel turns it
const TROLL_U = 5.5, TROLL_TURN = 0.9;
const _tw = new THREE.Vector3(), _tf = new THREE.Vector3();
// (M19) a stake's spring (rad/s: how stiffly it holds her, critically damped); and a gyro stabilizer's precession against her
// roll, a damping of `roll` per second on her roll's inertia at rest, none past `fade` m/s through the water: a Seakeeper takes
// 82 to 95% of a boat's roll at rest and less under way (docs/m19/sources-big-game.md). On the real sportfisher in Node,
// knocked over at rest she rolls half as far with it (5.5 degrees, 2.8). Short of a Seakeeper's figure, which is for rolling
// in a sea: her hull rights her slowly from a heel, and a damper slows a roll without changing the heel she settles at.
// Judgement, docs/m19/big.md
const STAKE_W = 2;
const GYRO = { roll: 12, fade: 6 };

export class BoatController {

	constructor( { model, query, terrain, colliders } ) {

		this.model = model;
		this.query = query;
		this.terrain = terrain;
		this.colliders = colliders;

		this.slot = query.allocate( 'boatHull', MAX_HULL_SAMPLES );

		// state (position = model origin at the design waterline)
		const berth = berthOf( model.id );
		this.position = new THREE.Vector3().copy( berth.position );
		this.quaternion = new THREE.Quaternion().setFromAxisAngle( new THREE.Vector3( 0, 1, 0 ), berth.heading );
		this.velocity = new THREE.Vector3();
		this.angular = new THREE.Vector3();

		this.throttle = 0; // lever -1..1 (moves with some inertia)
		this.steer = 0; // wheel -1..1
		this.rpm = 0; // engine 0..1 (spools after the lever)
		this.driven = false;
		this.moored = true;
		this.mooring = { anchor: berth.position.clone(), heading: berth.heading };
		// (Salt Life) where the anchor lies on the bottom while it's down (Game sets it), else null; its
		// rode is made fast at the stem head
		this.anchor = null;
		this.sock = false; // ((M16) her drift sock's out: game/DaysOut.js)
		this.hasWater = false;
		this.wetFraction = 0;
		this.speed = 0;
		this.forwardSpeed = 0;
		this.thrust = 0;
		this.slam = 0;
		this.onSlam = null;
		// (M9) the wind's speed where she is (m/s): the gusts on the sea, from WeatherDriver (null: the day's)
		this.windAt = null;
		// (M17) the water's own current where she is ( x, z, out ) -> { x, z } (m/s) or null: a creek running on the tide
		// (world/shore/Creeks.js, from App). Her hull, her keel, her rudder and her paddle or propeller work on the water
		// going past her, so she's carried with it
		this.currentAt = null;
		// (M10) the hull (game/Hull.js, through Game): whether her engine's running (stalled, or cranking,
		// it gives no thrust and its revs run down), what its revs are held to (it coughs as the water nears
		// it), the share of her thrust a worn hull leaves; and what she's felt since Game last looked: the
		// hardest closing speeds on a pile and onto the ground, the fastest sliding along the bottom (m/s),
		// and whether she's touching it
		this.engineOn = true;
		this.cough = 1;
		this.thrustMul = 1;
		this.contact = { pile: 0, ground: 0, slide: 0, aground: false };
		this.hauled = null; // (M13) on her cradle ashore (Marta's haul-out: { position, heading }), or null
		this.beached = false; // ((M16) drawn up on the sand, where she lies out of the water: kayak/Shore.js)
		this.beaching = false; // ((M19) being pulled up onto it, the moment before she's beached: KayakModel.leave)
		// ((M19) staked: a pole (the kayak's stake-out pole, the console's Power-Poles) holding a point of her where it's driven
		// into the bottom, { x, z } in the world, at: that point in her frame, yaw: her heading held too (two poles), or her
		// left free to swing about it (one); null: none. Set by stream BOATS, held here (stake below)
		this.stake = null;
		// ((M19) on her trolling motor, in place of her engines: { n: its thrust (N), at: its prop in her frame, turn: how far the
		// wheel turns it (rad) }, or null. Her engines' revs run down to nothing while it drives her (stream BOATS: the console's)
		this.trolling = null;
		// ((M19) a gyro stabilizer running, 0..1: her roll damped the more she's slow (stream BIG sets it from her fit and her
		// generator; GYRO below)
		this.gyro = 0;
		// ((M19) someone at her helm who isn't a player: 'mate' (stream BIG's hired mate), or null. While set she's driven by
		// them (driven true, their input through setInput)
		this.helmsman = null;
		this._acc = 0;
		this._age = 0; // s since the latest read-back was issued

		this.bowWorld = new THREE.Vector3();
		this.sternWorld = new THREE.Vector3();

		this.setModel( model );
		if ( model.atHome ) model.atHome( this );

	}

	// (M16) the boat she is (BoatModel, or any world/boat/Vessel): her body and how she handles (world/boat/Handling.js).
	// Where she lies and what she's doing stay as they are; see App.setBoat
	setModel( model ) {

		// ((M19) another boat: the last one's pole and trolling motor aren't hers)
		if ( this.model && this.model !== model ) this.stake = this.trolling = null;
		this.model = model;
		const hydro = model.hydro, H = this.handling = model.handling, E = H.engine;
		this.mass = hydro.suggestedMass;
		this.com = new THREE.Vector3().copy( hydro.centerOfMass );
		// principal inertia in the boat frame (+Z forward, +X port): x = pitch, y = yaw, z = roll. Gear
		// high on deck (hauler, wheelhouse) gives a larger roll radius than the bare hull.
		this.inertia = hydro.inertia.clone();
		this.inertia.z *= H.rollInertia;
		// added mass / inertia when fully wet (fraction of the rigid-body value): surge, sway, heave;
		// pitch, yaw, roll
		this.addedMass = new THREE.Vector3( ...H.addedMass ); // x (sway), y (heave), z (surge)
		this.addedInertia = new THREE.Vector3( ...H.addedInertia ); // x (pitch), y (yaw), z (roll)

		// effective waterplane: lateral / longitudinal lever arms of the buoyancy samples
		const cbz = hydro.centerOfBuoyancy.z;
		const [ sx, sz ] = H.waterplane;
		if ( model.hullSamples.length > MAX_HULL_SAMPLES ) throw new Error( 'BoatController: more samples than MAX_HULL_SAMPLES' );
		this.samples = model.hullSamples.map( ( s ) => ( {
			p: new THREE.Vector3( s.position.x * sx, s.position.y, cbz + ( s.position.z - cbz ) * sz ),
			area: s.area, bottom: s.bottomY ?? s.position.y,
		} ) );
		let pitchK = 0;
		for ( const s of this.samples ) pitchK += s.area * ( s.p.z - cbz ) ** 2;
		this.pitchStiffness = RHO * GRAV * pitchK; // N m / rad (for the running-trim moment)

		// lateral stations along the keel: (z, lateral area m^2) for hull lift and cross-flow drag
		this.stations = H.stations;
		this.lateralY = H.lateralY; // height of the centre of lateral resistance (boat frame)
		// (Salt Life) where the wind pushes: above the keel's centre of lateral resistance (its stations'
		// area-weighted middle), up on the house. Beam-on, wind and water then balance without turning
		// her: she lies across the wind and drifts; at anchor the rode at the bow brings her head to it
		let za = 0, a = 0;
		for ( const [ z, A ] of this.stations ) {

			za += z * A;
			a += A;

		}

		this.windage = new THREE.Vector3( 0, H.windY, za / a );
		this.bank = H.bank; // roll moment per (u * drift velocity): hull bottom lift banking into turns
		this.hullLift = H.hullLift; // lift coefficient of the hull + keel per radian of drift

		this.maxThrust = E ? E.maxThrust : 0; // N, bollard pull at full rpm
		this.pitchSpeed = E ? E.pitchSpeed : 0; // m/s, propeller pitch speed at full rpm (thrust -> 0 there)
		this.reverseFactor = E ? E.reverseFactor : 0; // astern thrust relative to ahead
		this.contactPoints = H.contacts.map( ( p ) => new THREE.Vector3( ...p ) );
		this.outline = H.outline.map( ( p ) => new THREE.Vector3( ...p ) );

		const L = model.lines;
		this.stemHead = new THREE.Vector3( 0, L.sheerY( 1 ), L.sheerZ( 1 ) - 0.15 );

		const n = this.samples.length;
		this.waterH = new Float32Array( n ); // latest read-back
		this.waterV = new Float32Array( n ); // vertical velocity of the water (m/s)
		this.waterOff = new Float32Array( n ); // blends the step when a new read-back arrives
		this.hEff = new Float32Array( n ); // water height used by the integrator (interpolated)
		this.qx = new Float64Array( n ); // query point + slope of the last result ((M15) where: in doubles)
		this.qz = new Float64Array( n );
		this.gx = new Float32Array( n );
		this.gz = new Float32Array( n );
		this.hasWater = false;
		this.apply();

	}

	// world position of a local point
	toWorld( local, out ) {

		return out.copy( local ).applyQuaternion( this.quaternion ).add( this.position );

	}

	forward( out ) {

		return out.set( 0, 0, 1 ).applyQuaternion( this.quaternion );

	}

	// (M19) her trolling motor's thrust at her bow, turned by the wheel (the motor turns, not a rudder), forward or astern as the
	// lever is, falling to nothing at TROLL_U through the water, and nothing out of the water or on the bottom
	_troll( q ) {

		const T = this.trolling, at = this.toWorld( T.at, _tw ), wet = Math.min( 1, Math.max( 0, ( this.sampleWaterAt( at ) - at.y ) / 0.2 + 0.5 ) ) * this.clearOfGround( at );
		const run = this.driven && Math.abs( this.throttle ) > 0.02, ahead = Math.sign( this.throttle ) * q.u;
		const n = run ? T.n * this.throttle * Math.max( 0, 1 - Math.max( 0, ahead ) / TROLL_U ) * wet : 0;
		const a = this.steer * ( T.turn ?? TROLL_TURN );
		q.addForceAt( _tf.copy( q.fwd ).multiplyScalar( Math.cos( a ) * n ).addScaledVector( q.side, Math.sin( a ) * n ), at );
		this.thrust = n;

	}

	setInput( throttle, steer, dt ) {

		// the throttle lever moves with some inertia (the engine then spools after it); the rudder
		// follows the wheel
		this.throttleTarget = throttle;
		this.steerTarget = steer; // ((M16) a paddle answers what's asked of it: Handling's propulsion)
		this.throttle += ( throttle - this.throttle ) * ( 1 - Math.exp( - dt * 2.2 ) );
		this.steer += ( steer - this.steer ) * ( 1 - Math.exp( - dt * 1.2 ) );

	}

	// Queue this frame's water height queries at the hull sample positions. The results arrive
	// q.latency seconds later, so ask where the samples will be by then (at speed the hull moves
	// ~0.5 m in that time).
	queueQueries() {

		const q = this.query;
		const lead = q.latency;
		for ( let i = 0; i < this.samples.length; i ++ ) {

			this.toWorld( this.samples[ i ].p, _v ).addScaledVector( this.velocity, lead );
			q.setPoint( this.slot + i, _v.x, _v.z );

		}

	}

	// New read-backs arrive every 1-3 frames. The vertical velocity of the water under each sample is
	// the local rate of the surface, dh/dt at a fixed point: the height change between consecutive
	// results, minus the part caused by the sample moving across the slope (at speed a wave face would
	// otherwise read as fast-rising water and launch the hull), over the time between the results.
	// Between read-backs the heights are extrapolated with that rate, and the small jump when a new
	// result lands is blended out, so the hull is never kicked by a step in the forcing.
	readQueries() {

		const q = this.query;
		if ( ! q.cpuValid || q.version === this._qVersion ) return;
		const dt = q.resultTime - ( this._qTime ?? q.resultTime );
		this._qVersion = q.version;
		this._qTime = q.resultTime;
		const c = q.cpu, pts = q.resultInputs;
		for ( let i = 0; i < this.samples.length; i ++ ) {

			const k = ( this.slot + i ) * 4;
			// never let a bad GPU sample into the integrator (keep the last good value)
			let h = c[ k ];
			if ( ! Number.isFinite( h ) ) h = this.hasWater ? this.waterH[ i ] : G.seaLevel.value;
			const nx = Number.isFinite( c[ k + 1 ] ) ? c[ k + 1 ] : 0, nz = Number.isFinite( c[ k + 2 ] ) ? c[ k + 2 ] : 0;
			const ny = Math.sqrt( Math.max( 1 - nx * nx - nz * nz, 0.05 ) );
			const gx = - nx / ny, gz = - nz / ny; // surface slope dh/dx, dh/dz
			let w = 0;
			if ( this.hasWater && dt > 1e-4 ) {

				const dx = pts[ k ] - this.qx[ i ], dz = pts[ k + 1 ] - this.qz[ i ];
				w = ( h - this.waterH[ i ] - 0.5 * ( ( gx + this.gx[ i ] ) * dx + ( gz + this.gz[ i ] ) * dz ) ) / dt;

			}

			if ( this.hasWater ) this.waterOff[ i ] = this.hEff[ i ] - h; // where the interpolation was
			else this.waterOff[ i ] = 0;
			this.waterV[ i ] += ( clamp( w, - 3, 3 ) - this.waterV[ i ] ) * 0.5;
			this.waterH[ i ] = h;
			this.hEff[ i ] = h + this.waterOff[ i ];
			this.qx[ i ] = pts[ k ];
			this.qz[ i ] = pts[ k + 1 ];
			this.gx[ i ] = gx;
			this.gz[ i ] = gz;

		}

		this._age = 0;
		this.hasWater = true;

	}

	// (M17) Her time kept with the water's. In company the waves go by the wall clock (Together.syncWaves) while a frame's
	// capped at 0.1 s, so under 10 fps she was worked out over less time than the waves had gone by: on a slow game they
	// passed under her two or three times as fast as they do. Over span s of the water's time, then, in steps of 0.1 s at
	// most, the water under her asked again at each step's own time (WaterQuery.updateSlots)
	catchUp( span ) {

		const n = Math.ceil( span / 0.1 - 1e-9 ), h = span / n, t1 = G.time.value;
		for ( let i = 0; i < n; i ++ ) {

			if ( i > 0 && this.hasWater ) {

				this.queueQueries();
				this.query.updateSlots( this.slot, this.samples.length, t1 - span + i * h );

			}

			this.update( h );

		}

	}

	update( dt ) {

		this.readQueries();
		// ((M13) hauled out, she sits on her cradle; (M16) or she's on the sand)
		if ( this.hauled || this.beached ) {

			this.rpm = 0;
			this.apply();
			return;

		}

		if ( ! this.hasWater ) {

			this.apply();
			return;

		}

		// engine: spools up after the lever (~0.9 s), a little slower down; idles while driven. (M10) Stalled
		// at the helm, its revs run down in a moment
		const run = this.driven && this.engineOn && ! this.trolling;
		const lever = run ? Math.abs( this.throttle ) : 0;
		const target = Math.max( lever, run ? 0.15 : 0 ) * this.cough;
		const tau = target > this.rpm ? 0.9 : this.driven && ! run ? 0.35 : 1.3;
		this.rpm += ( target - this.rpm ) * ( 1 - Math.exp( - Math.min( dt, 0.1 ) / tau ) );

		const h = 1 / 120;
		this._acc += Math.min( dt, 0.1 );
		let steps = 0;
		while ( this._acc >= h && steps < 12 ) {

			this.step( h );
			this._acc -= h;
			steps ++;

		}

		if ( ! this.isFinite() ) this.reset();

		this.model.setThrottle( this.throttle );
		this.model.setSteering( this.steer );
		this.model.setPropellerRPM( this.rpm * ( this.handling.engine ? this.handling.engine.shaftRpm : 0 ) * Math.sign( this.throttle || 1 ) );
		this.apply();

	}

	step( h ) {

		const m = this.mass, H = this.handling;
		const F = _F.set( 0, - m * GRAV, 0 );
		const T = _T.set( 0, 0, 0 ); // torque about COM (world)
		const comW = this.toWorld( this.com, _com );
		const invQ = _invQ.copy( this.quaternion ).invert();

		const addForceAt = ( f, pw ) => {

			F.add( f );
			T.add( _r.copy( pw ).sub( comW ).cross( f ) );

		};

		// water heights at the samples: latest read-back, extrapolated with the water's vertical
		// velocity (up to ~0.12 s), step blended out over ~0.06 s
		this._age = Math.min( this._age + h, 0.12 );
		const blend = Math.exp( - h / 0.06 );

		// ---- buoyancy + vertical damping per hull sample
		// ((M16) wetFull: m of water under a sample that's her fully wet: a kayak draws a good deal less than a lobster boat)
		const wetFull = H.wetDepth || 0.3;
		let wetArea = 0, totalArea = 0, immersion = 0;
		for ( let i = 0; i < this.samples.length; i ++ ) {

			const s = this.samples[ i ];
			this.waterOff[ i ] *= blend;
			const hw = this.waterH[ i ] + this.waterV[ i ] * this._age + this.waterOff[ i ];
			this.hEff[ i ] = hw;
			const pw = this.toWorld( s.p, _p );
			const depth = hw - pw.y;
			totalArea += s.area;
			if ( depth <= 0 ) continue;
			const sub = Math.min( depth, 1.6 );
			const wet = Math.min( 1, depth / wetFull );
			wetArea += s.area * wet;
			immersion += s.area * Math.min( sub / Math.max( - s.p.y, 0.05 ), 1.5 );
			// buoyancy + heave damping against the water's own vertical motion, along world up (in the
			// boat frame a trimmed hull would turn forward speed into an upward push)
			_vp.copy( this.angular ).cross( _r.copy( pw ).sub( comW ) ).add( this.velocity );
			const vy = _vp.y - this.waterV[ i ] * 0.6;
			const wetK = Math.min( 1, sub / ( wetFull * 0.83 ) ) * s.area;
			_f.set( 0, RHO * GRAV * s.area * sub - ( H.heave[ 0 ] * vy + H.heave[ 1 ] * vy * Math.abs( vy ) ) * wetK, 0 );
			addForceAt( _f, pw );

		}

		const wet = this.wetFraction = totalArea > 0 ? wetArea / totalArea : 0;
		// how deep the hull sits relative to its design draft (lift fades as it rises out)
		const imm = totalArea > 0 ? clamp( immersion / totalArea, 0, 1 ) : 0;
		const wetD = Math.min( 1, wet * 1.6 ); // hydrodynamic forces: most of the hull in the water
		const fwd = this.forward( _fwd );
		const side = _side.set( 1, 0, 0 ).applyQuaternion( this.quaternion ); // port
		const up = _up.set( 0, 1, 0 ).applyQuaternion( this.quaternion );
		// ((M17) through the water: her velocity less the water's own, a creek's current)
		const cur = this.currentAt ? this.currentAt( this.position.x, this.position.z, _cur ) : null;
		_vl.copy( this.velocity );
		if ( cur ) {

			_vl.x -= cur.x;
			_vl.z -= cur.z;

		}

		_vl.applyQuaternion( invQ ); // boat frame: x port, z forward
		const u = _vl.z, vs = _vl.x;
		this.speed = this.velocity.length();
		this.forwardSpeed = u;
		const aLoc = _a.copy( this.angular ).applyQuaternion( invQ ); // x pitch, y yaw, z roll rates

		// ---- calm-water resistance (friction + the wave-making hump past hull speed + planing)
		const au = Math.abs( u );
		const R = H.resistance( au ) * wetD;
		_p.set( 0, - 0.2, this.com.z );
		this.toWorld( _p, _p );
		addForceAt( _f.copy( fwd ).multiplyScalar( - R * Math.sign( u ) ), _p );
		// air drag on hull + house (Cd ~0.9, ~6 m^2 frontal area). (Salt Life) On the air moving past her,
		// the wind with her own motion taken off (the apparent wind): on a still day the drag of her
		// motion through the air as before; in a wind she's pushed downwind, more when it's on her beam
		const ws = this.windAt ? this.windAt( this.position.x, this.position.z ) : G.windSpeed.value, wdir = G.windDir.value;
		_g.set( wdir.x * ws - this.velocity.x, 0, wdir.y * ws - this.velocity.z );
		const aw = _g.length();
		if ( aw > 1e-4 ) {

			const c = clamp( _g.dot( fwd ) / aw, - 1, 1 ); // the cosine of the wind's angle to her keel (+: from astern)
			const area = H.windArea[ 0 ] * Math.abs( c ) + H.windArea[ 1 ] * Math.sqrt( 1 - c * c );
			_p.copy( this.windage );
			_p.z -= H.windLead * c;
			addForceAt( _g.multiplyScalar( 0.5 * AIR * H.windCd * area * aw ), this.toWorld( _p, _p ) );

		}

		// ---- lateral hydrodynamics along the keel: hull lift ~ u * v and cross-flow drag ~ v|v| at
		// each station (v includes the yaw rate): directional stability, the turning circle, speed
		// lost to the drift angle in turns and the outward heel (lateral resistance below the COM)
		let induced = 0;
		for ( const [ sz, A ] of this.stations ) {

			const dz = sz - this.com.z;
			// lateral velocity at the station: drift + yaw rate (about +Y) + roll rate (about +Z, the
			// keel swinging sideways below the COM)
			const vk = vs + aLoc.y * dz - aLoc.z * ( this.lateralY - this.com.y );
			const Y = - 0.5 * RHO * A * ( this.hullLift * au * vk + 1.1 * vk * Math.abs( vk ) ) * wetD;
			induced += Y * vk;
			_p.set( 0, this.lateralY, sz );
			this.toWorld( _p, _p );
			addForceAt( _f.copy( side ).multiplyScalar( Y ), _p );

		}

		// the drift angle also banks the hull into the turn (bottom pressure on the outer side),
		// leaving only a slight outward heel
		T.addScaledVector( fwd, this.bank * au * vs * wetD );

		// ---- what drives and turns her (world/boat/Handling.js): for this boat, a propeller and a rudder
		_q.addForceAt = addForceAt;
		_q.fwd = fwd;
		_q.side = side;
		_q.u = u;
		_q.vs = vs;
		_q.aLoc = aLoc;
		_q.comZ = this.com.z;
		_q.wetD = wetD;
		_q.torque = T;
		if ( this.trolling ) this._troll( _q );
		else H.propulsion( this, _q );

		// ---- running trim and rise: the bow lifts over the hump, then the hull runs at a few degrees
		// with some dynamic lift (only while the hull is in the water)
		T.addScaledVector( side, this.pitchStiffness * H.trim( u ) * imm * - 1 );
		F.addScaledVector( up, m * GRAV * H.rise( u ) * imm );

		// ---- small extra angular damping (appendages, bilge), scaled by wetness
		const wd = 0.2 + wetD;
		// the keel's lift resists roll in proportion to speed (a boat underway rolls much less)
		// ((M19) and a gyro's, the more she's slow: GYRO)
		// ((M19) and a gyro's precession against her roll, the more she's slow: GYRO, a damping rate of her roll's inertia)
		const gyro = this.gyro > 0 ? this.gyro * GYRO.roll * Math.max( 0, 1 - au / GYRO.fade ) * this.inertia.z : 0;
		_v.set( - aLoc.x * H.damping[ 0 ], - aLoc.y * H.damping[ 1 ], - aLoc.z * ( H.damping[ 2 ] + H.damping[ 3 ] * au ) ).multiplyScalar( wd );
		_v.z -= aLoc.z * gyro;
		_v.applyQuaternion( this.quaternion );
		T.add( _v );
		// ---- (Salt Life) righting past RIGHT_FROM: a torque turning her up toward upright
		const tilt = Math.asin( Math.min( 1, Math.hypot( up.x, up.z ) ) );
		if ( tilt > H.rightFrom && up.y > 0 ) {

			const k = H.rightK * ( tilt - H.rightFrom ) * wetD / Math.max( Math.hypot( up.x, up.z ), 1e-6 );
			T.x -= up.z * k;
			T.z += up.x * k;

		}

		// ((v2.0.1) H.early { from, k, fade: [ from, to ] }: a small hull's own stiffness, from a few degrees, given way as her rail
		// goes under. Her samples hold her only to a GZ of about 0.03 m)
		const E = H.early;
		if ( E && tilt > E.from && up.y > 0 ) {

			const k = E.k * ( tilt - E.from ) * ( 1 - THREE.MathUtils.smoothstep( tilt, E.fade[ 0 ], E.fade[ 1 ] ) ) * wetD / Math.max( Math.hypot( up.x, up.z ), 1e-6 );
			T.x -= up.z * k;
			T.z += up.x * k;

		}

		// ---- mooring lines when docked and not driven
		if ( this.moored && ! this.driven ) {

			const a = this.mooring.anchor, M = H.mooring;
			const k = M ? M.k : 5500, c = M ? M.c : 4200;
			const dx = a.x - this.position.x, dz = a.z - this.position.z;
			F.x += dx * k - this.velocity.x * c;
			F.z += dz * k - this.velocity.z * c;
			let dy = this.mooring.heading - this.getYaw();
			dy = Math.atan2( Math.sin( dy ), Math.cos( dy ) );
			T.y += dy * ( M ? M.yawK : 60000 ) - this.angular.y * ( M ? M.yawC : 30000 );

		} else if ( this.stake ) {

			// ---- (M19) staked: a stiff spring holding her point `at` over the stake, critically damped for her mass (a pole
			// driven into the sand gives a little and doesn't let go); one pole leaves her free to swing about it, two hold
			// her heading as well
			const S = this.stake, at = this.toWorld( S.at || this.stemHead, _p ), m = this.mass;
			_vp.copy( this.angular ).cross( _r.copy( at ).sub( comW ) ).add( this.velocity );
			addForceAt( _f.set( ( S.x - at.x ) * m * STAKE_W * STAKE_W - _vp.x * m * 2 * STAKE_W, 0, ( S.z - at.z ) * m * STAKE_W * STAKE_W - _vp.z * m * 2 * STAKE_W ), at );
			if ( Number.isFinite( S.yaw ) ) {

				let dy = S.yaw - this.getYaw();
				dy = Math.atan2( Math.sin( dy ), Math.cos( dy ) );
				const I = this.inertia.y;
				T.y += dy * I * STAKE_W * STAKE_W - this.angular.y * I * 2 * STAKE_W;

			}

		} else if ( this.anchor ) {

			// ---- (Salt Life) the anchor rode at the stem head: slack until the bow has swung out to the
			// end of it, then it holds, and the bow comes round to the anchor
			const bow = this.toWorld( this.stemHead, _p );
			const dx = this.anchor.x - bow.x, dz = this.anchor.z - bow.z;
			const d = Math.hypot( dx, dz );
			if ( d > RODE_SLACK ) {

				const nx = dx / d, nz = dz / d;
				_vp.copy( this.angular ).cross( _r.copy( bow ).sub( comW ) ).add( this.velocity );
				const away = - ( _vp.x * nx + _vp.z * nz );
				// (a rope only pulls)
				const pull = Math.max( 0, ( d - RODE_SLACK ) * RODE_K + away * RODE_C );
				addForceAt( _f.set( nx * pull, 0, nz * pull ), bow );

			}

		} else if ( this.sock ) {

			// ---- (M16) the drift sock, streamed from the stem head: a cone's drag on the water going past it, so her head
			// comes round to the wind and she goes down it slower (Cd 1.4, its mouth: Seaworthy's ABLE)
			const bow = this.toWorld( this.stemHead, _p );
			_vp.copy( this.angular ).cross( _r.copy( bow ).sub( comW ) ).add( this.velocity );
			if ( cur ) _vp.set( _vp.x - cur.x, _vp.y, _vp.z - cur.z );
			const v = Math.hypot( _vp.x, _vp.z ), drag = 0.5 * RHO * 1.4 * ableOf( this.model.id ).sockM2 * v;
			addForceAt( _f.set( - _vp.x * drag, 0, - _vp.z * drag ), bow );
			// (its long rode holds her stem up to the wind's push, where a point at her bow would let her lie well off it)
			const up = Math.atan2( - G.windDir.value.x, - G.windDir.value.y ) - this.getYaw(), U = this.windAt ? this.windAt( this.position.x, this.position.z ) : G.windSpeed.value;
			T.y += Math.sin( up ) * 0.5 * AIR * this.handling.windCd * this.handling.windArea[ 1 ] * U * U * this.model.dimensions.length;

		}

		// ---- grounding on terrain + contact with pier piles
		this.contacts( F, T, comW );

		// ---- integrate (semi-implicit Euler) with added mass / inertia in the boat frame
		const fl = _vl.copy( F ).applyQuaternion( invQ );
		fl.x /= m * ( 1 + this.addedMass.x * wetD );
		fl.y /= m * ( 1 + this.addedMass.y * wetD );
		fl.z /= m * ( 1 + this.addedMass.z * wetD );
		this.velocity.addScaledVector( fl.applyQuaternion( this.quaternion ), h );
		const tl = T.applyQuaternion( invQ );
		const I = this.inertia, ai = this.addedInertia;
		tl.set( tl.x / ( I.x * ( 1 + ai.x * wetD ) ), tl.y / ( I.y * ( 1 + ai.y * wetD ) ), tl.z / ( I.z * ( 1 + ai.z * wetD ) ) );
		this.angular.addScaledVector( tl.applyQuaternion( this.quaternion ), h );
		// integrate position of COM, then derive origin
		comW.addScaledVector( this.velocity, h );
		const w = this.angular;
		const angle = w.length() * h;
		if ( angle > 1e-8 ) {

			_dq.setFromAxisAngle( _v.copy( w ).normalize(), angle );
			this.quaternion.premultiply( _dq ).normalize();

		}

		// origin = com - R * comLocal
		this.position.copy( comW ).sub( _v.copy( this.com ).applyQuaternion( this.quaternion ) );

	}

	isFinite() {

		const ok = ( v ) => Number.isFinite( v.x ) && Number.isFinite( v.y ) && Number.isFinite( v.z );
		return ok( this.position ) && ok( this.velocity ) && ok( this.angular ) && Number.isFinite( this.quaternion.w );

	}

	// back to the berth, at rest (safety net if the integration ever blows up; and Marta's tow)
	// (M13) onto her cradle ashore ({ position, heading }: Marta's haul-out), or back in at the dock (null)
	setHauled( cradle ) {

		this.hauled = cradle || null;
		if ( ! cradle ) {

			this.reset();
			return;

		}

		this.position.copy( cradle.position );
		this.quaternion.setFromAxisAngle( new THREE.Vector3( 0, 1, 0 ), cradle.heading );
		this.velocity.set( 0, 0, 0 );
		this.angular.set( 0, 0, 0 );
		this.throttle = this.steer = this.rpm = 0;
		this.moored = false;
		this.anchor = null;
		this.apply();

	}

	// (M16) where she's kept (game/fleet/Berths.js)
	get berth() {

		return berthOf( this.model.id );

	}

	reset() {

		const berth = this.berth;
		this.hauled = null;
		this.position.copy( berth.position );
		this.position.y = G.seaLevel.value; // ((M13) afloat at the dock, whatever the surge's made of the sea)
		this.quaternion.setFromAxisAngle( new THREE.Vector3( 0, 1, 0 ), berth.heading );
		this.velocity.set( 0, 0, 0 );
		this.angular.set( 0, 0, 0 );
		this.throttle = 0;
		this.steer = 0;
		this.rpm = 0;
		this.moored = true;
		this.mooring.anchor.copy( berth.position );
		this.mooring.heading = berth.heading;
		this.anchor = null;
		this.sock = false;
		this.hasWater = false; // (Salt Life: the water where she was is no use here)
		this.beached = false;
		this.beaching = false;
		this.stake = null;
		this.trolling = null;
		this.helmsman = null;
		if ( this.model.atHome ) this.model.atHome( this ); // ((M16) kept on the sand, not at the dock)

	}

	getYaw() {

		const f = this.forward( _g );
		return Math.atan2( f.x, f.z );

	}

	sampleWaterAt( p ) {

		// nearest hull sample's water height (good enough for the prop / rudder)
		let best = G.seaLevel.value, bd = Infinity;
		for ( let i = 0; i < this.samples.length; i ++ ) {

			this.toWorld( this.samples[ i ].p, _t );
			const d = ( _t.x - p.x ) ** 2 + ( _t.z - p.z ) ** 2;
			if ( d < bd ) { bd = d; best = this.hasWater ? this.hEff[ i ] : G.seaLevel.value; }

		}

		return best;

	}

	// (v2.7.1) how clear of the bottom a point is, 0..1: a prop down in the sand has no water to push on. The sea's height runs on
	// under a beach, so the outboards, her stern down on a bank, pushed at full power from in the sand and drove her up it and over
	clearOfGround( p, band = 0.15 ) {

		return clamp( ( p.y - this.terrain.heightAt( p.x, p.z ) ) / band + 0.5, 0, 1 );

	}

	// (M16) set down by a reckoning (Away.awayOf has her ashore), up clear of the ground under her: left in it, its spring would throw
	// her metres into the air
	liftClear() {

		let lift = 0;
		for ( const lp of this.contactPoints ) {

			this.toWorld( lp, _c1 );
			lift = Math.max( lift, this.terrain.heightAt( _c1.x, _c1.z ) - _c1.y );

		}

		this.position.y += lift;

	}

	contacts( F, T, comW ) {

		const pts = this.contactPoints;
		// (M16: a light boat's are her own, or they'd throw her about)
		const pw = _c1, vp = _c2, f = _c3, r = _c4, c = this.contact, K = this.handling.contact || CONTACT;
		const terrain = this.terrain, e = terrain.texel || 1, mu = K.mu ?? GROUND_MU;
		for ( const lp of pts ) {

			this.toWorld( lp, pw );
			const ground = terrain.heightAt( pw.x, pw.z );
			const pen = ground - pw.y;
			if ( pen > 0 ) {

				// ((v2.7.1) the ground pushes square to its slope, not straight up, and the push is damped as she comes off it as well as
				// onto it, never pulling: straight up and undamped off it, a sand bank met at 40 knots threw the console 5 m into the air,
				// turning, and she came down upside down. The flats', a reef's or a beach's face now stops her where it threw her)
				const n = _gn.set( terrain.heightAt( pw.x - e, pw.z ) - terrain.heightAt( pw.x + e, pw.z ), 2 * e, terrain.heightAt( pw.x, pw.z - e ) - terrain.heightAt( pw.x, pw.z + e ) ).normalize();
				vp.copy( this.angular ).cross( r.copy( pw ).sub( comW ) ).add( this.velocity );
				const vn = vp.dot( n ), fn = Math.max( 0, pen * n.y * K.k - vn * K.c );
				// (and her rub along it at most mu of that push: the viscous `slide` alone, the same at a light touch as aground, took
				// 120 kN at each point at 40 knots and tripped her over)
				const vt = _gt.copy( vp ).addScaledVector( n, - vn ), st = vt.length();
				f.copy( n ).multiplyScalar( fn ).addScaledVector( vt, - ( st > 1e-6 ? Math.min( K.slide, mu * fn / st ) : K.slide ) );
				F.add( f );
				T.add( r.copy( pw ).sub( comW ).cross( f ) );
				// (M10) what it does to her: a drop onto it ((v2.7.1) or a run into its face), and sliding along it
				c.aground = true;
				c.ground = Math.max( c.ground, - vn );
				c.slide = Math.max( c.slide, Math.hypot( vp.x, vp.z ) );

			}

		}

		// pier piles: keep the hull outline out of vertical cylinders / solid boxes near the waterline
		if ( this.colliders ) {

			const outline = this.outline;
			const tmp = _c5;
			for ( const lp of outline ) {

				this.toWorld( lp, pw );
				tmp.copy( pw );
				tmp.y -= 0.9;
				if ( this.colliders.resolveCapsule( tmp, 0.25, 1.6, 0 ) ) {

					vp.copy( this.angular ).cross( r.copy( pw ).sub( comW ) ).add( this.velocity );
					const px = tmp.x - pw.x, pz = tmp.z - pw.z;
					f.set( px * K.pileK - vp.x * K.pileC, 0, pz * K.pileK - vp.z * K.pileC );
					F.add( f );
					T.add( r.copy( pw ).sub( comW ).cross( f ) );
					// (M10) how fast she closed with it (against the way it pushes her out)
					const pl = Math.hypot( px, pz );
					if ( pl > 1e-6 ) c.pile = Math.max( c.pile, - ( vp.x * px + vp.z * pz ) / pl );

				}

			}

		}

	}

	apply() {

		const g = this.model.group;
		g.position.copy( this.position );
		g.quaternion.copy( this.quaternion );
		g.updateMatrixWorld( true );
		this.toWorld( _v.set( 0, 0, this.handling.bowZ ), this.bowWorld );
		this.toWorld( _v.set( 0, 0, this.handling.sternZ ), this.sternWorld );

	}

}
