import { MathUtils, Mesh, Object3D, Quaternion, Vector3 } from '../../../engine/index.js';
import { GeoKit, box, cylinder, rod } from '../GeoKit.js';
import { Vessel, geometryView, wheelGrips } from '../Vessel.js';
import { propellerAndRudder } from '../Handling.js';
import { propellerGeometry, rudderGeometry, RUDDER } from '../Running.js';
import { wheelGeometry, throttleGeometry, radarArrayGeometry, compassCardGeometry } from '../Wheelhouse.js';
import { LANDS } from '../../../fx/Drips.js';
import { VARIATION } from '../../../game/Chart.js';
import { CrabberLines, CB } from './CrabberLines.js';
import { CrabberMaterials } from './CrabberMaterials.js';
import { V } from '../sportfisher/SportfisherHull.js';
import { buildHull, keelVolume, anchorGeometry, STEEL } from './CrabberHull.js';
import { buildHouse, HELM } from './CrabberHouse.js';
import { buildGear, sheaveGeometry, stowMatrix, HAULER, BLOCK, RACK, TABLE, HOLD, BAIT, LAUNCH, POT, STOW } from './CrabberGear.js';
import { soleAt, keepOnDeck, buildColliders } from './CrabberDecks.js';

// (M22) The crab boat: a 52 ft Florida trap boat rigged for golden crab, the workboat past the lobster boat. docs/m22/crab.md has the
// sources and figures.
//   new CrabberModel( tier )   'low': the phones' version, fewer of everything and what moves out of sight held still
//   work            where her gear is, for whoever works it (game/CrabWork.js): { hauler, block, rack, table, hold, bait, launch, pot, stow( i ) }
//   crewSpots       where her hands stand to each job: { hauler, table, table2, bait, launch, rest0, rest1 }, each { x, y, z, yaw }
//   turnSheave( a ) the hauler's sheave on by a (rad)
//   setAnchorStowed( on )

const DEG = Math.PI / 180;
const sstep = MathUtils.smoothstep;
const WHEEL_TURNS = 1.2, THROTTLE_ANGLE = 0.6, RADAR_RPM = 24, RPM_SHOWN = 5;
export const COMPASS = { period: 3, damping: 0.55 };

// What handles her: about 23 t, one slow screw and a big rudder. Displacement speeds and a little over: 10 knots at a cruising lever, 12
// flat out (what boats of her length and work do; docs/m22/crab.md). She carries her way, turns wide at speed and is steady under your feet
export const CRABBER_HANDLING = {
	windArea: [ 15, 36 ],
	windCd: 0.95,
	windY: 2.0,
	windLead: 4.5,
	rightFrom: 9 * DEG,
	rightK: 420000,
	rollInertia: 1.45,
	addedMass: [ 0.7, 0.8, 0.06 ],
	addedInertia: [ 1.0, 0.5, 0.25 ],
	waterplane: [ 0.66, 0.92 ],
	stations: [ [ - 6.6, 1.5 ], [ - 4.6, 1.9 ], [ - 2.6, 1.8 ], [ - 0.6, 1.6 ], [ 1.4, 1.4 ], [ 3.4, 1.0 ], [ 5.4, 0.5 ] ],
	lateralY: - 0.25,
	hullLift: 0.5,
	bank: 0,
	heave: [ 13000, 8000 ],
	damping: [ 420000, 60000, 80000, 14000 ],
	resistance: ( au ) => 130 * au + 130 * au * au + 30000 * sstep( au, 4.6, 7.6 ),
	trim: ( u ) => 2 * sstep( u, 3.5, 6.5 ) * DEG,
	rise: ( u ) => 0.05 * sstep( u, 4, 7 ),
	contacts: [ [ 0, - 0.5, 6 ], [ 0, - 1.2, 1.5 ], [ 0, CB.keel, - 5.2 ], [ 1.9, - 0.35, 2 ], [ - 1.9, - 0.35, 2 ], [ 2, - 0.25, - 6 ], [ - 2, - 0.25, - 6 ], [ 0, 0.3, 7.2 ] ],
	outline: [ [ 0, 0.3, 7.3 ], [ 1.5, 0.3, 4.6 ], [ - 1.5, 0.3, 4.6 ], [ 2.35, 0.3, 1 ], [ - 2.35, 0.3, 1 ], [ 2.4, 0.3, - 3 ], [ - 2.4, 0.3, - 3 ], [ 2.2, 0.3, - 7.4 ], [ - 2.2, 0.3, - 7.4 ] ],
	bowZ: 7.8,
	sternZ: - 7.5,
	engine: { maxThrust: 50000, pitchSpeed: 12, reverseFactor: 0.5, shaftRpm: 900 },
	propulsion: propellerAndRudder,
	rudder: { area: 0.95, race: 0.6, lift: 2.6 },
};

const _v = new Vector3(), _q = new Quaternion(), _p = new Vector3(), _s = new Vector3();

export class CrabberModel extends Vessel {

	constructor( tier = 'high' ) {

		super( 'crabber' );
		const low = tier === 'low', q = { low }, L = this.lines = new CrabberLines(), m = this.materials = new CrabberMaterials( L );
		this.low = low;
		this.handling = CRABBER_HANDLING;
		this.group.name = 'CrabBoat';
		const kit = new GeoKit(), parts = {};
		buildHull( kit, L, q );
		buildHouse( kit, L, q, parts );
		buildGear( kit, L, q );
		this._running( kit, q );
		// (her stowed anchor last in her fittings, so its triangles can be left undrawn while it's down)
		let stowedN = 0;
		for ( const g of anchorGeometry( L, q ) ) {

			kit.add( 'fittings', g, STEEL );
			stowedN += g.index.count;

		}

		for ( const name of [ 'hull', 'gelcoat', 'fittings', 'glow', 'display', 'glass' ] ) {

			const mesh = new Mesh( kit.merged( name ), m[ name ] );
			mesh.name = 'boat-' + name;
			mesh.castShadow = name !== 'glass' && name !== 'glow' && name !== 'display';
			mesh.receiveShadow = true;
			if ( name === 'glass' ) mesh.renderOrder = 1;
			this.group.add( mesh );
			this.meshes[ name ] = mesh;

		}

		this._stowedFrom = this.meshes.fittings.geometry.index.count - stowedN;
		this._stowed = true;
		const addPart = ( name, geo, mat, position, parent = this.group ) => {

			const mesh = new Mesh( geo, mat );
			mesh.name = 'boat-' + name;
			mesh.castShadow = mesh.receiveShadow = true;
			mesh.position.copy( position );
			parent.add( mesh );
			this.meshes[ name ] = mesh;
			return mesh;

		};
		this.wheelPivot = new Object3D();
		this.wheelPivot.name = 'boat-wheel-pivot';
		this.wheelPivot.position.copy( parts.wheelCenter );
		this.wheelPivot.quaternion.setFromUnitVectors( new Vector3( 0, 0, 1 ), parts.wheelAxis );
		this.wheelPivot.scale.setScalar( 1.25 );
		this.group.add( this.wheelPivot );
		this.wheelMesh = addPart( 'wheel', wheelGeometry(), m.wood, new Vector3(), this.wheelPivot );
		this.sheaveMesh = addPart( 'sheave', sheaveGeometry( q ), m.fittings, V( HAULER.x - 0.06, HAULER.y, HAULER.z ) );
		this.radarMesh = addPart( 'radar', radarArrayGeometry(), m.fittings, parts.radarPivot );
		this.compassMesh = addPart( 'compass', compassCardGeometry(), m.display, parts.compassAt );
		this.compassMesh.castShadow = false;
		this.compassMesh.scale.setScalar( 1.3 );
		this.hangCard( this.compassMesh );
		this._card = null;
		if ( ! low ) {

			this.throttleMesh = addPart( 'throttle', throttleGeometry(), m.fittings, parts.throttlePivot );
			this.propMesh = addPart( 'propeller', propellerGeometry(), m.fittings, V( 0, - 0.96, - 6.05 ) );
			this.propMesh.scale.setScalar( 2 );
			this.rudderMesh = addPart( 'rudder', rudderGeometry(), m.fittings, V( 0, - 0.9, - 6.7 ) );
			this.rudderMesh.scale.set( 2, 2.5, 2 );

		}

		this.searchlight = parts.searchlight;
		this.hornAt = parts.horn;

		this.floatBody( { keelVolume: keelVolume( L ), keelBottom: CB.keel, roofHeight: CB.roofTop, comY: 0.42, gyration: [ 0.35, 0.25, 0.26 ] } );
		L._sectionCache.clear();

		// ---- where you can be
		this.colliders = buildColliders( L );
		this.helm = { x: HELM.x, z: HELM.z, y: CB.sole, eye: HELM.eye, rise: [ HELM.x + 0.55, HELM.z - 0.1 ], stand: [ 0, 0 ] };
		this.helm.grips = wheelGrips( parts.wheelCenter, parts.wheelAxis, 0.25 );
		this.helmEye = HELM.eye;
		this.boardPoint = V( 0, CB.deck, - 1.4 );
		this.exitPoints = this.railPoints( [ - 6.2, - 4.2, - 2, 0.2, 1.4 ] );
		this.bowAnchor = { x: HELM.x - 0.5, z: HELM.z + 0.2, r: 0.75, y: CB.sole, windlass: true }; // (its switch, at the helm)
		this.bunks = [ { x: 0, y: CB.foc, z: 5.3 } ];
		this.lowCopy = [ 'boat-hull', 'boat-gelcoat', 'boat-glass' ];
		this.nearDetail = [ 'fittings', 'wheel', 'throttle', 'compass', 'display', 'sheave', 'radar' ];
		this.nearDist = 38; // (the lobster boat's)

		// ---- her work: the gear's places, and where a hand stands to each job (yaw: rad about up, 0 facing her bow)
		this.work = { hauler: HAULER, block: BLOCK, rack: RACK, table: TABLE, hold: HOLD, bait: BAIT, launch: LAUNCH, pot: POT, stow: stowMatrix, stowed: STOW, deck: CB.deck };
		this.crewSpots = {
			hauler: { x: HAULER.x + 0.78, y: CB.deck, z: HAULER.z + 0.12, yaw: - Math.PI / 2 - 0.25 },
			table: { x: TABLE.x1 + 0.34, y: CB.deck, z: ( TABLE.z0 + TABLE.z1 ) / 2, yaw: - Math.PI / 2 },
			bait: { x: 0.5, y: CB.deck, z: BAIT.z0 + 0.3, yaw: Math.PI / 2 },
			launch: { x: 0.42, y: CB.deck, z: LAUNCH.z + 0.75, yaw: Math.PI - 0.5 },
			table2: { x: - 0.92, y: CB.deck, z: TABLE.z0 - 0.36, yaw: 0 },
			rest0: { x: - 0.75, y: CB.deck, z: 1.12, yaw: - 2.5 },
			rest1: { x: 0.42, y: CB.deck, z: - 0.75, yaw: 2.4 },
		};

		// ---- what the rest of the game asks
		this.propeller = V( 0, - 0.96, - 6.05 );
		this.rudder = V( 0, - 0.9, - 6.7 );
		this.bowSprayPoints = this.waterlinePoints( [ 3, 4.2, 5.4, 6.4 ] );
		this.wake = { quarterX: 2.1, quarterZ: - 4.4, washZ: - 7.9, armSize: 2.4, washSize: 5, washSpread: 0.8 };
		const sl = parts.sideLamp;
		this.lamps = { dome: [ 0, CB.roofUnder - 0.12, 3.0 ], instruments: [ HELM.x, HELM.dashY + 0.35, 4.3 ], port: sl, masthead: parts.masthead.toArray(), anchor: parts.anchorLamp.toArray(), stern: [ 0, L.sheerY( 0 ) - 0.3, L.zAft - 0.05 ], spot: parts.searchlight.toArray() };
		this.floods = [ - 1.1, 1.1 ].map( ( x ) => ( { at: [ x, CB.roofTop + 0.08, CB.roofAft - 0.05 ], dir: [ x * 0.16, - 0.72, - 0.66 ] } ) );
		this.rainTops = [
			{ x0: - CB.houseX - 0.14, x1: CB.houseX + 0.14, z0: CB.roofAft, z1: CB.roofFront, y: CB.roofTop },
			{ x0: - 1.4, x1: 1.4, z0: CB.roofFront, z1: 7.2, y: L.sheerY( L.tAtSheerZ( 6.2 ) ) + 0.12 },
		];
		this.shelter = this.shelterBox( CB.houseX + 0.1, - 0.4, CB.roofUnder, CB.roofAft, CB.roofFront );
		this.transom = { x: 1.5, y: 1.02, z: L.zAft - 0.012, w: 1.05 };

		// ---- state
		this._steer = this._throttle = 0;
		this._propAngle = this._radarAngle = this._sheave = 0;
		this.setSteering( 0 );
		this.setThrottle( 0 );

	}

	// her shaft, and on a phone her screw and rudder, still and simple
	_running( kit, q ) {

		const BRONZE = { color: 0xb88454, rough: 0.35, metal: 0.8 };
		kit.add( 'fittings', rod( V( 0, - 0.9, - 5.4 ), V( 0, - 0.96, - 6.1 ), 0.04, q.low ? 5 : 8 ), BRONZE );
		if ( ! q.low ) return;
		const hub = cylinder( 0.09, 0.09, 0.22, 6 );
		hub.rotateX( Math.PI / 2 );
		kit.add( 'fittings', hub.translate( 0, - 0.96, - 6.05 ), BRONZE );
		for ( let k = 0; k < 4; k ++ ) {

			const b = box( 0.03, 0.36, 0.18 );
			b.translate( 0, 0.24, 0 );
			b.rotateY( 0.5 );
			b.rotateZ( k * Math.PI / 2 );
			kit.add( 'fittings', b.translate( 0, - 0.96, - 6.05 ), BRONZE );

		}

		kit.add( 'fittings', box( 0.06, 0.95, 0.7 ).translate( 0, - 0.9, - 6.85 ), { color: 0x4a2a20, rough: 0.8 } );

	}

	get paintSlot() {

		return { name: 'cbTopsides', uniform: this.materials.topsides };

	}

	setPaint( hex ) {

		this.materials.setTopsides( hex );

	}

	// ---- walking on her
	soleY( x, z, y ) {

		return soleAt( x, z, y );

	}

	clampToDeck( p, r ) {

		keepOnDeck( this.lines, p, r );

	}

	// (someone else's her: no room taken on her deck by your own pots: BoatModel.walkedAs)
	walkedAs() {

		const own = this, view = Object.create( this );
		let from = null, kept = null;
		Object.defineProperty( view, 'colliders', { get() {

			if ( own.colliders !== from ) kept = ( from = own.colliders ).filter( ( c ) => c.tag !== 'trap' );
			return kept;

		} } );
		return view;

	}

	dripPoints() {

		const out = [], hw = CB.houseX + 0.13, hash = ( n ) => ( ( Math.sin( n * 12.9898 ) * 43758.5453 ) % 1 + 1 ) % 1;
		let k = 0;
		for ( let x = - hw + 0.1; x < hw; x += 0.3 ) out.push( x, CB.roofUnder - 0.02, CB.roofAft - 0.01, CB.deck, hash( k ++ ), LANDS.DULL );
		return out;

	}

	// ---- her anchor, and how a copy of her shows it (BoatModel's)
	setAnchorStowed( on ) {

		if ( on === this._stowed ) return;
		this._stowed = on;
		this.meshes.fittings.geometry.setDrawRange( 0, on ? Infinity : this._stowedFrom );

	}

	fitNow() {

		return { anchorDown: ! this._stowed };

	}

	dressCopy( copy, stats, shared ) {

		const was = this.meshes.fittings, mesh = was && copy.getObjectByName( was.name ), down = !! stats.anchorDown;
		if ( mesh ) mesh.geometry = shared( down ? 'fittings, her anchor down' : 'fittings, her own anchor', () => {

			const v = geometryView( was.geometry );
			v.setDrawRange( 0, down ? this._stowedFrom : Infinity );
			return v;

		} );

	}

	// ---- what moves
	setSteering( angle ) {

		const a = this._steer = MathUtils.clamp( angle, - 1, 1 );
		this.wheelMesh.rotation.z = - a * WHEEL_TURNS * Math.PI * 2;
		if ( this.rudderMesh ) this.rudderMesh.rotation.y = - a * RUDDER.maxAngle;

	}

	setThrottle( t ) {

		this._throttle = MathUtils.clamp( t, - 1, 1 );
		if ( this.throttleMesh ) this.throttleMesh.rotation.x = this._throttle * THROTTLE_ANGLE;

	}

	turnSheave( a ) {

		this._sheave = ( this._sheave + a ) % ( Math.PI * 2 );
		this.sheaveMesh.rotation.x = this._sheave;

	}

	get radarBearing() {

		return this._radarAngle;

	}

	get compassHeading() {

		const c = this._card;
		return c ? ( ( c.a - c.her ) % ( Math.PI * 2 ) + Math.PI * 2 ) % ( Math.PI * 2 ) : 0;

	}

	swingCompass( dt, q ) {

		_v.set( 0, 0, 1 ).applyQuaternion( q );
		const her = Math.atan2( _v.x, _v.z ), north = Math.PI - VARIATION, wrap = ( a ) => a - Math.PI * 2 * Math.round( a / ( Math.PI * 2 ) );
		const c = this._card || ( this._card = { a: north, w: 0, her } ), bowl = wrap( her - c.her ) / dt;
		c.her = her;
		const k = Math.PI * 2 / COMPASS.period, n = Math.max( 1, Math.ceil( dt / 0.02 ) ), h = dt / n;
		for ( let i = 0; i < n; i ++ ) {

			c.w += ( - k * k * wrap( c.a - north ) - 2 * COMPASS.damping * k * ( c.w - bowl ) ) * h;
			c.a = wrap( c.a + c.w * h );

		}

		this.compassMesh.rotation.y = c.a - her;
		this._gimbal( dt, q );

	}

	update( dt ) {

		if ( ! ( dt > 0 ) ) return;
		this._propAngle = ( this._propAngle + RPM_SHOWN * Math.tanh( this._rpm / 60 / RPM_SHOWN ) * Math.PI * 2 * dt ) % ( Math.PI * 2 );
		if ( this.propMesh ) this.propMesh.rotation.z = this._propAngle;
		this._radarAngle = ( this._radarAngle + RADAR_RPM / 60 * Math.PI * 2 * dt ) % ( Math.PI * 2 );
		this.radarMesh.rotation.y = - this._radarAngle;
		this.group.updateWorldMatrix( true, false );
		this.group.matrixWorld.decompose( _p, _q, _s );
		this.swingCompass( dt, _q );

	}

}
