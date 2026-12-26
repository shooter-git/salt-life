import { Spread, kiteWire, lineCode, readSpread, spreadWire } from './Spread.js';
import { cleanName } from '../game/fleet/Fleet.js';
import { BAITS } from '../game/Bait.js';
import { engineOf } from '../audio/SoundScape.js';
import { ashoreOf, berthOf } from '../game/fleet/Berths.js';
import { Mesh, Vector3, Quaternion, Matrix4, MathUtils } from '../engine/index.js';
import { Avatar, LOOKS, lookOf } from './Avatar.js';
import { figureStandIn } from './Figure.js';
import { RecordsBoard } from './RecordsBoard.js';
import { BoatCopies, airOf, bareOf, isBoat, sizeOf, fitWire, fitStats } from './BoatCopies.js';
import { BoatLamps } from '../world/boat/BoatLamps.js';
import { stackedOn } from '../game/TrapWork.js';
import { SWING, atDock, berthShare, cradleGeometry, inTheYard, laidAt, leaving, onTheSand, sandBerth, spareYard, stemBerth } from './Berths.js';
import { Crew, helmStand, perched } from './Crew.js';
import { SharedBox } from './SharedBox.js';
import { Specks } from './Specks.js';
import { RADAR_RPM, PROP_DISPLAY_RPS } from '../world/BoatModel.js';
import { FISH, fishLengthCm, isTrophy } from '../game/FishTable.js';
import { PLACES } from '../game/Places.js';
import { KINDS, lifeOf } from '../game/LifeList.js';
import { SLAMS, slamTold } from '../game/Trophies.js';
import { VARIATION } from '../game/Chart.js';
import { fitRodMesh, placeNet } from '../game/FishingRod.js';
import { DEFAULT_GEAR, LINES, gearCode, modelOf, readGear } from '../game/rigs/GearModels.js';
import { FlyLine, loopShape, newPoints } from '../game/rigs/FlyLine.js';
import { Deckhand, mateRead } from '../game/rigs/Mate.js';
import { ordersRead } from '../game/crew/Hands.js';
import { FLY, strokeTime } from '../game/FlyCast.js';
import { gunModels, setBands, floatGeometry, placeFloats, FLOAT } from '../game/Speargun.js';
import { isClass, counts, ratio } from '../game/LineClass.js';
import { CastNet } from '../game/CastNet.js';
import { G } from '../core/Globals.js';
import { gearStats, defaultUpgrades, UPGRADES } from '../game/Gear.js';
import { DAY_RATE, REST, clockAt, restTo } from '../game/IslandClock.js';
import { weekOrder, weekNumber, tallyFor, deliver, delivered } from '../game/WeekOrder.js';
import { lb } from '../game/Units.js';
import { WORLD } from '../world/WorldLayout.js';
import { islandTime, weatherHere } from '../game/Weather.js';
import { ableOf, SOCK_DRIFT } from '../game/Seaworthy.js';
import { SWIM_NEAR, anchorLie, besideHer, boatRecord, cleanBoats, driftOf, intoWater, keepBoat, sheerAt, standBack, stoodOf, swingRate, wearRate } from '../game/Away.js';
import { RODE_SLACK } from '../player/BoatController.js';
import { FlatsShare } from './FlatsShare.js';
import { isSlot, ownerOf, slotFor, updateAgain } from './RoomSlots.js';

// (Salt Life) Playing together: whoever else is on the island (portal.session, All the Spaces), drawn
// where they are, doing what they do. Light, drop-in: everyone keeps their own progress and their own
// fish; what's shared is
//  - where each of you is: a pose message about ten times a second while anyone else is here ('p'),
//    shown a little behind (DELAY) and eased between, so it moves smoothly
//  - the time of day: one clock for everyone (the shared value 'clock': { at, hour, day, speed }, see
//    game/IslandClock.js), which the host sets if there's none. On your own you can hold it and rest
//    until later; in company it runs, and a rest needs everyone here to want it ('rest.<id>')
//  - the weather picked: one for everyone (the shared value 'weather': { id, since }: null the day's;
//    since, a hurricane's start), anyone's pick, a new room starting from its host's
//  - (M14) the host's clouds and whale: where the clouds have drifted to (SkyProClouds.driftState) and where
//    the whale is on its loop and what it's doing (WhaleBrain.snapshot), sent by the host every WORLD_S
//    ('world'), followed by everyone else's (followDrift, followHost): each kept their own, and the clouds
//    over the island and the whale breaching by the pier were one player's and not another's
//  - the sea: its waves' time (G.time) from the shared 'waves' (ms since 1970 when it was 0), which the host
//    sets from its own, so the same waves roll under everyone (each kept its own, and a boat, a swimmer or
//    a bobber sat on another's sea as it was there: someone's boat awash, its deck under your waves)
//  - catches: a message to the others ('catch'), who see the fish on your line and you cheering; a
//    toast only for one worth hearing of (an island record or a trophy-sized fish)
//  - the island's records: each species' heaviest fish anyone in the group has landed, who and when,
//    in the group's shared save ('records': kept between visits), chalked on a board at Joe's stand
//    (RecordsBoard) and listed in the cooler; (M17) and each player's life list there, '#' and their id: { who, k: how many kinds,
//    sl: the slams they've had } (LifeList.lifeOf), written when it changes, the others told ('life': the slams just had,
//    for a toast), for the board's line under the weights
//  - the week's order (game/WeekOrder.js): what each of the group has brought toward it, in the
//    group's shared save ('weekOrder'); a sale toward it brings that up to date and tells the others
//    ('week', with the tally)
//  - (M15) anchored boats whose owners are away, in the group's shared save ('boats': its shape in game/Away.js):
//    on everyone's sea from there, each device floating them on its own. Her pose is only ever her owner's; the
//    host keeps her wear and her tow while they're gone ('boats', with the saved list, tells the others)
// Riding along: next to someone's boat while they're aboard, you board theirs (TheirBoat: the boat's
// shape at their boat's pose, for the Player) and walk its deck while they drive; your poses say whose
// boat you're on ('R': the deck position is in its frame), so everyone sees you aboard it.
// (M16) And a crew's jobs on her (Crew.js): with her owner aboard and away from her helm, a rider can take it. Their
// game sends the lever and wheel ('c' in the pose), her owner's game runs her on them.
// Each other player is one of four islanders (Avatar.js: Rocketbox characters, as Joe and Marta),
// walking, running, swimming, at the helm or holding a rod (or under water, a speargun) as they are, with their name over them in
// their colour and a dot on the minimap; they wave when you meet; their boat is the boat it is (M16: 'Y' in the pose, a copy of
// her from BoatCopies, a stand-in while she's built; past the fog a speck, Specks; at the dock a berth of her own, Berths); their rod, line and
// bobber are the rod's (FishingRod.tackle); their cast net is one of yours (CastNet), thrown as they
// threw it ('net': where it was aimed, how well it opened) and drawn and hauled as their poses say.
// Their wakes, spray and sounds aren't drawn.
//   const t = new Together( app );  t.track( dt )  (before the player: where everyone is, the boat
//   you ride);  t.update( dt )  (after the game: the camera is placed)
//   t.syncClock( settings )  (each frame: the time of day from the shared clock)
//   t.syncWaves()  (each frame, after the time's moved on: the waves' time from the shared one)
//   t.alone  t.holdClock( held )  t.rest( 'dawn' )  t.restWishes()  (the clock's menu: game/TimeHUD.js)
//   t.setWeather( id, since )  (a pick, for everyone here)
//   t.week()  (this week's order's tally)  t.deliver( kg )  (a sale toward it)
//   t.setBoats( boats, mine )  (the group's anchored boats, as read at the start)  t.mineBoat( now )  (yours in it)
//   (M17) t.flats  (the flats together: FlatsShare.js, each player's record of the flats' fish in the room's 'flats.<id>', the calls 'flats')

const SEND = 0.1; // s between poses
const SEND_FAR = 0.5; // (M15) and with nobody near enough to see you (for the map and the radar)
const SEE_M = 6000; // m: that near, someone might (the furthest any device's fog lets it, and a margin)
const PERSON_SEE = 800; // m: (M15) a person's a couple of pixels by here: not drawn further off, nor their look loaded
const WORLD_S = 1; // (M14) s between the host's clouds and whale ('world')
const SETTLE_MS = 8000; // (Salt Life) after this long with nobody else in the lists, you're on your own
const DELAY = 0.15; // s behind the newest pose: room to ease between two
const STALE = 6; // s without a pose: not shown
const STALE_ABOARD = 90; // (M16) and the boat you're aboard, in the open sea: a quiet spell isn't her gone. When they leave the room, she is
// (M21) s with everyone else in the session silent: said once. All the Spaces lost a session's connection for good and never
// told the game, until its own fix (its room holding a dropped player's place, its app joining again: docs/M21.md); someone's
// game paused out of sight is silent too, so it's put as a maybe
const QUIET_S = 20;
const TAG_FAR = 70; // m: names fade out toward here
const DRIFT_MS = 3000; // (M15) ms between workings-out of where an away boat adrift has got to
const KEEP_S = 10; // (M15) s between the host's looks at the boats whose owners are away
const KEEP_SAVE = 0.005; // (and what the weather's taken off one before it's written)
const MINE_MS = 5 * 60e3; // (M15) how often your own anchored boat's record is brought up to date
const AWAY_NEAR = 600; // m: an away boat further off than this isn't tilted to the waves
// (the nearest; triangles. see: m, (M15) how far a boat's drawn: a little past where Sky's fog has it whole)
const LIMITS = { low: { avatars: 4, boats: 1, see: 1800 }, mid: { avatars: 8, boats: 2, see: 3300 }, high: { avatars: 15, boats: 6, see: 5500 } };
const WAVE_NEAR = 4; // m: they wave the first time you meet
const MODES = { walk: 'w', swim: 's', deck: 'd', boat: 'h' };
const NAMES = { w: 'walk', s: 'swim', d: 'deck', h: 'helm' };
// the rod: 0 put away, 1 held, 2 drawn back to cast, 3 cast, 4 line out, 5 a fish on, 6 landing it;
// and how it's held then (rad above level: past a right angle, back over the shoulder)
// ((M19) 7: a fly's false casts, with how far through which stroke (fp) and the line in the air (fl), drawn as the loop; shot,
// it's 3 as a cast is. fw: the fly rod's weight, in your hands. An older game draws a held rod for 7)
// ((M21) gr: the rod, reel and line in your hands, sg: those in your holders with your spread out (rigs/GearModels.js'
// gearCode: rod * 100 + reel * 10 + line); a game that doesn't send them is drawn as before: its fly rod by fw, else the
// graphite rod and the smooth reel, clear mono; its spread's rods the stand-up rod and the two-speed)
const ROD = { stowed: 0, idle: 1, windup: 2, flick: 3, flying: 3, floating: 4, retrieving: 4, fighting: 5, landing: 6, falsecast: 7, shoot: 3 };
const ROD_ELEV = [ 0, 0.5, 1.95, 0.18, 0.45, 0.95, 0.9, 1.2 ];
// ((M21) an older game's fly rod, drawn by its weight: GearModels')
const OLD_FLY = { 8: modelOf( { fly: 8 } ), 10: modelOf( { fly: 10 } ), 12: modelOf( { fly: 12 } ) };
// (Salt Life) the cast net: 0 put away, 1 loaded in the hands, 2 winding up, 3 thrown, 4 in the water, 5
// its purse up in front of them, 6 being loaded again (their net, here: game/CastNet.js, thrown as
// they threw it, the 'net' message)
const NET = { held: 1, windup: 2, throw: 3, flying: 3, sinking: 4, lifted: 5, dumping: 5, gather: 6 };
const NET_STATE = [ null, 'held', 'windup', 'throw', 'sinking', 'lifted', 'gather' ];
const NET_PITCH = - 0.38; // their head, looking down at the water ahead
const NET_FAR = 90; // m: a net farther off than this isn't drawn (or simulated)
const LOW_BOAT = [ 'boat-hull', 'boat-gelcoat', 'boat-wood', 'boat-glass' ]; // (low: the boat without its gear)
const EYE = 1.62;

const CSS = /* css */`
.sl-tags { position: absolute; inset: 0; overflow: hidden; pointer-events: none; clip-path: inset(var(--portal-safe-top, 0px) 0 0 0); } /* (no names behind an iPhone's clock) */
.sl-tag { position: absolute; left: 0; top: 0; padding: 2px 8px 2px 6px; border-radius: 10px; white-space: nowrap;
	font: 600 12px var(--tw-font); color: var(--tw-ink, #e8f2f6); background: rgba(12, 18, 26, 0.55);
	text-shadow: 0 1px 2px rgba(0,0,0,0.6); will-change: transform; display: none; }
.sl-tag > i { display: inline-block; width: 8px; height: 8px; margin-right: 5px; border-radius: 50%; vertical-align: 0; }
`;

const r2 = ( v ) => Math.round( v * 100 ) / 100;
const r3 = ( v ) => Math.round( v * 1000 ) / 1000;
const _p = new Vector3(), _q = new Vector3(), _tip = new Vector3(), _hand = new Vector3(), _d = new Vector3(), _e = new Vector3();
const _x = new Vector3(), _y = new Vector3(), _z = new Vector3(), _up = new Vector3( 0, 1, 0 );
const _qa = new Quaternion(), _qb = new Quaternion(), _m = new Matrix4(), _mt = new Matrix4();
const _bp = new Vector3(), _bq = new Quaternion(), _bow = new Vector3(), _at3 = new Vector3();
const _stand = { x: 0, y: 0, z: 0, grips: null }; // ((M21) where a figure at a helm stands: Crew.helmStand)

// another player's boat, to ride in: the boat's shape (yours: the same model) at their boat's pose,
// with what the Player asks of a boat while you're on its deck
class TheirBoat {

	constructor( owner, model ) {

		this.owner = owner; // their id
		this.model = model;
		this.position = new Vector3();
		this.quaternion = new Quaternion();
		this.speed = 0;
		this.flat = 0;
		this.driven = false;
		this.moored = false;
		this.throttle = 0;
		this.steer = 0;
		this.helmFree = false; // (M16: her owner's aboard and away from it, and no one else has it)
		this.mooring = { anchor: new Vector3(), heading: 0 };
		this._has = false;

	}

	toWorld( local, out ) {

		return out.copy( local ).applyQuaternion( this.quaternion ).add( this.position );

	}

	forward( out ) {

		return out.set( 0, 0, 1 ).applyQuaternion( this.quaternion );

	}

	getYaw() {

		const f = this.forward( _fw );
		return Math.atan2( f.x, f.z );

	}

	// (M16) at her helm: the lever and wheel, for her owner's game to run her on (sent with your pose)
	setInput( throttle, steer ) {

		this.throttle = throttle;
		this.steer = steer;

	}

	// to their boat's pose this frame ({ pos, quat })
	follow( frame, dt ) {

		// ((M16) eased: poses come in steps, and a frame's jump isn't her speed)
		// ((guest work) a jump isn't way on her: towed in, picked up where she was, or her drift over a rest; not read as speed)
		if ( this._has && dt > 0 && this.position.distanceTo( frame.pos ) < JUMP_M ) {

			const k = 1 - Math.exp( - dt * 4 );
			this.speed += ( this.position.distanceTo( frame.pos ) / dt - this.speed ) * k;
			// ((guest work) and over the sea, as her own speed reads: her rise and fall on the waves isn't way on her)
			this.flat += ( Math.hypot( frame.pos.x - this.position.x, frame.pos.z - this.position.z ) / dt - this.flat ) * k;

		}

		this.position.copy( frame.pos );
		this.quaternion.copy( frame.quat );
		this._has = true;

	}

}

const _fw = new Vector3(), _stem = new Vector3();
const _overUp = new Vector3(); // ((v2.7.1) the ridden boat's up, to tell she's gone over)
const JUMP_M = 25; // m a ridden boat's moved between two frames past which it's a jump, not her speed
// (guest work) a flashlight, as BoatLamps reads a boat: its lens, and the searchlight's light from it
const TORCH = { lamps: { spot: [ 0, 0, 0 ] }, searchlight: new Vector3() };
const _torchAt = new Vector3( 0.24, 1.3, 0.32 );
const NAME_EVERY = 50, NAME_NEAR = 40; // poses between tellings of her name; m: near enough to read it
const NEAR_ALL = 12; // m: on a phone, how near you are before all of a copy that's here whole is drawn (aboard, or about to board)
const BOARD_REACH = 4.2; // m from where she's boarded (her ladder's own reach from the water: Vessel.boardFrom)
// (M17) coming back aboard someone else's: how long after the room's known you're kept in the water where she was for her to come
// (ms), and for her to be built once she's known to be there; m off her middle you wait
const REJOIN_MS = 4000, REJOIN_BUILT_MS = 180e3, REJOIN_OFF = 3.5;

// (M16) where her rode leaves her (as BoatController's stem head)
const stemOf = ( model ) => {

	const L = model.lines;
	return _stem.set( 0, L.sheerY( 1 ), L.sheerZ( 1 ) - 0.15 );

};

// another player's boat as their pose has it ({ pos, quat, water: the sea's height under her there, or
// null }) on your sea: as high over it as over theirs, so she's never awash here, nor out of it, whatever
// the difference between the two (the waves' time a moment apart, a tier's fewer waves). waves: Waves
export function floatBoat( boat, waves ) {

	if ( boat && typeof boat.water === 'number' && waves ) boat.pos.y += waves.heightAt( boat.pos.x, boat.pos.z ) - boat.water;
	return boat;

}

export class Together {

	constructor( app ) {

		this.app = app;
		this.portal = app.portal;
		this.session = app.portal.session;
		this.me = app.portal.me;
		this.limits = LIMITS[ app.tier ] || LIMITS.low;
		this.spread = new Spread( app, this );
		this.others = new Map(); // id -> Remote
		this._since = Date.now(); // (when the game joined: the first lists may not have everyone)
		this.ready = ! app.cpuGL; // (devices that draw on the CPU: once prepareLate has the shaders)
		this.stale = STALE;
		this._sendT = 0;
		this._clock = null; // the shared clock, as adopted
		this._wishSeen = new Map(); // 'rest.<id>' -> { text, t }: when a wish to rest was first seen here
		this.onJump = null; // ( ) => void: the clock jumped (a rest, or joining others), for the HUD
		this._tags = null;
		this.copies = new BoatCopies( app ); // (M16) the others' boats, by type
		this.crew = new Crew( this );
		this.box = new SharedBox( this ); // ((v2.3.0) one fish box aboard: a guest's catch in hers, kept on her ice)
		this.specks = null; // (M16) and past the fog (made when there's someone out there)
		this._specks = [];
		this._tidyT = 0;
		this._handed = null; // (M16) the rider at your helm
		this._berths = new Set(); // (M16) the spare berths taken ((M17) each { kind, ... }: Berths.js)
		this._berthN = 0;

		const s = this.session;
		this._sync( s.players, true );
		s.onPlayers( ( players ) => this._sync( players, false ) );
		s.on( 'p', ( body, from ) => this._pose( body, from ) );
		// the clock: the session's, or yours from your save if there's none and you host (a new room
		// starts from its first player's)
		const clock = s.get( 'clock' );
		if ( clock ) this._adopt( clock );
		else if ( s.isHost ) this.setClock( app.settings.timeOfDay, app.settings.day, app.settings.timeSpeed );
		s.onChange( 'clock', ( value ) => this._adopt( value ) );
		this._shareWorld();
		if ( s.onAnyChange ) s.onAnyChange( ( key ) => key.startsWith( 'rest.' ) && this._restVote() );
		if ( s.onHostChange ) s.onHostChange( () => {

			if ( s.isHost && ! s.get( 'clock' ) ) this.setClock( app.settings.timeOfDay, app.settings.day, app.settings.timeSpeed || DAY_RATE );

		} );
		s.on( 'catch', ( body, from ) => this._theirCatch( body, from ) );
		s.on( 'life', ( body, from ) => this._theirLife( body, from ) );
		s.on( 'net', ( body, from ) => this._theirThrow( body, from ) );
		s.on( 'rod', ( body, from ) => this._rodAsked( body, from ) );
		s.on( 'rodIs', ( body, from ) => this._rodGiven( body, from ) );
		// ((guest work) her rods and her traps worked by whoever rides with her owner aboard: her tackle and bait sent them,
		// what they ask of her done by her owner's game, and what it says back; anyone's chum slick, for everyone's fish)
		s.on( 'kit', ( body, from ) => this._kitGiven( body, from ) );
		s.on( 'rig', ( body, from ) => this._rigAsked( body, from ) );
		s.on( 'rigIs', ( body, from ) => this._rigSaid( body, from ) );
		s.on( 'slick', ( body ) => this.app.game && this.app.game.rigs.theirSlick( body ) );
		s.on( 'trap', ( body, from ) => this.app.game && this.app.game.traps.asked( body, from, this.others.get( from ) ) );
		s.on( 'trapIs', ( body, from ) => this.app.game && body && body.to === this.me.id && this.app.game.traps.told( body, from ) );
		s.on( 'horn', ( on, from ) => this._theirHorn( on, from ) );
		// ((M16) a distress flare: game/DaysOut.js)
		s.on( 'flare', ( at, from ) => this.app.game && this.app.game.daysOut.theirFlare( at, this.others.get( from )?.person.name ) );
		s.on( 'week', ( tally ) => this._setWeek( tally ) );
		s.on( 'world', ( body ) => this._theirWorld( body ) );
		s.on( 'call', ( body, from ) => this.crew.theirCall( body, from ) );
		s.on( 'box', ( body, from ) => this.box.told( body, from ) );
		s.on( 'boxIn', ( body, from ) => this.box.given( body, from ) );
		this._worldT = 0;
		// ((M14) coming to host: the whale's surfacings your own again)
		if ( s.onHostChange ) s.onHostChange( () => { if ( s.isHost && app.whale ) app.whale.brain.led = false; } );

		// the records: the group's, read now and again when someone breaks one
		this.records = {};
		this.board = new RecordsBoard( { terrain: app.terrainData } );
		app.lightUp( this.board.group );
		// (on a device that draws on its CPU, after the start: its shader is load time)
		if ( this.ready ) app.scene.add( this.board.group );
		this._readRecords();
		// ((M17) your life list, in the group's records when it changes: a kind you'd not had before, a slam)
		this._lifeN = - 1;
		app.game.state.onChange( ( st ) => {

			if ( st.log && Object.keys( st.log ).length !== this._lifeN ) {

				this._lifeN = Object.keys( st.log ).length;
				this.lifeChanged();

			}

		} );
		this.tray = null; // ((M17) Marta's shell tray, the group's)
		this._readTray();
		s.on( 'tray', ( t ) => this._setTray( t ) );

		// the week's order: the group's tally, read now and sent on whenever someone brings fish toward it
		this._week = null;
		this._readWeek();

		// ((M15) the group's anchored boats: read at the start (App.pickUp), and again as someone goes)
		this.boats = {};
		this.away = new Map(); // owner's id -> { r, boat, frame, y, pitch, roll, near }: those drawn here
		this._boatSaved = false; // (your boat's in the group's save)
		this._boatSavedAt = 0;
		this._keepT = 0;
		this._owed = {};
		s.on( 'boats', ( boats ) => this._setBoats( boats ) );
		// ((M17) the flats together: what each of you has done to the flats' fish, and the fish you call: FlatsShare.js)
		this.flats = new FlatsShare( this );

	}

	// ---- anchored boats whose owners are away

	// the group's boats (cleaned), as read at the start; mine: yours is among them
	setBoats( boats, mine ) {

		this.boats = boats;
		this._boatSaved = mine;

	}

	_setBoats( raw ) {

		const boats = cleanBoats( raw );
		// (what the host's seen of the weather and not yet written)
		for ( const [ id, r ] of Object.entries( boats ) ) {

			const was = this.boats[ id ];
			if ( was && was.at === r.at && was.wear > r.wear ) r.wear = was.wear;

		}

		this.boats = boats;

	}

	// (M19) a change to the group's save, tried again when more saves cross than the SDK's update lets through (RoomSlots.updateAgain)
	_update( key, change ) {

		const shared = this.portal.save.shared;
		return updateAgain( ( k, c ) => shared.update( k, c ), key, change );

	}

	_readBoats() {

		return this.portal.save.shared.get( 'boats' ).then( ( b ) => this._setBoats( b ) ).catch( ( e ) => console.warn( 'boats', e ) );

	}

	// a change to the group's boats: all of it, whoever else saved meanwhile (update tries again), and the others told
	_saveBoats( change ) {

		return this._update( 'boats', ( cur ) => change( cleanBoats( cur ) ) ).then( ( saved ) => {

			this._setBoats( saved );
			if ( this.others.size ) this.session.send( 'boats', saved );

		} ).catch( ( e ) => console.warn( 'boats', e ) );

	}

	// Your boat's place in the group's save: there while she's at anchor, so she's on everyone's sea when you go
	// (written at once, and brought up to date every few minutes and as you go: now), gone once she isn't
	mineBoat( now = false ) {

		const app = this.app, b = app.boatCtl, id = this.me.id, t = Date.now(), dock = berthOf( b.model && b.model.id ).position;
		// ((M15) out on the water with no anchor down, she's adrift if you go: as stepping ashore makes her fast, Player.exitBoat)
		const berthed = b.moored || b.hauled || b.beached || ( Math.hypot( b.position.x - dock.x, b.position.z - dock.z ) < 14 && b.speed < 1.5 );
		// ((M16) sat in a kayak with her anchor down, after a rest in her, you're not about to take it up)
		// ((M19) on the sand she's berthed, whatever an anchor says: Game.updateAnchor lets it go)
		if ( ( b.anchor && b.driven && ! ( b.model && b.model.seated ) ) || ( ( ! b.anchor || b.beached ) && berthed ) ) {

			if ( ! this._boatSaved ) return Promise.resolve();
			this._boatSaved = false;
			return this._saveBoats( ( cur ) => {

				delete cur[ id ];
				return cur;

			} );

		}

		if ( ! now && this._boatSaved && t - this._boatSavedAt < MINE_MS && this._boatAnchored === !! b.anchor ) return Promise.resolve();
		this._boatSaved = true;
		this._boatSavedAt = t;
		this._boatAnchored = !! b.anchor;
		const s = app.settings;
		const r = boatRecord( { boat: app.boat.id, fit: this._fitted(), boatName: app.game.state && app.game.state.fleet && app.game.state.fleet[ app.boat.id ] ? app.game.state.fleet[ app.boat.id ].name : '', name: this.me.name, x: b.position.x, z: b.position.z, heading: b.getYaw(), anchor: b.anchor, at: t, T: islandTime( s.day, s.timeOfDay ), drift: ableOf( b.model && b.model.id ).drift * ( b.sock ? SOCK_DRIFT : 1 ) } );
		return this._saveBoats( ( cur ) => {

			cur[ id ] = r;
			return cur;

		} );

	}

	// The host's look at the boats whose owners are away: a hurricane's warning, or a week gone, and Marta tows her
	// in; a storm takes its toll. Her wear's written once there's some of it to write
	_keepBoats( dt ) {

		this._keepT += dt;
		if ( this._keepT < KEEP_S ) return;
		const seconds = Math.min( this._keepT, KEEP_S * 3 );
		this._keepT = 0;
		if ( ! this.session.isHost ) return;
		const app = this.app, s = app.settings, T = islandTime( s.day, s.timeOfDay ), n = app.weather && app.weather.news;
		const warned = !! n && ( n.stage === 'warning' || T >= n.onset ), pick = app.weatherPick(), now = Date.now();
		const due = {};
		for ( const [ id, r ] of Object.entries( this.boats ) ) {

			if ( id === this.me.id || this.others.has( id ) || r.tow ) continue;
			const dock = berthOf( r.b ).position; // ((M16) each boat's own)
			// (adrift: from where she's got to)
			const drift = r.a ? null : this._driftSpot( Object.assign( this.away.get( id ) || this._awayEntry( id ), { r } ) );
			const next = keepBoat( r, { now, warned, rate: wearRate( weatherHere( T, pick, s.weatherSince, drift ? drift.x : r.x, drift ? drift.z : r.z ) ), seconds, dock, drift } );
			if ( next === r ) continue;
			this._owed[ id ] = ( this._owed[ id ] || 0 ) + next.wear - r.wear;
			this.boats[ id ] = next;
			if ( next.tow || this._owed[ id ] >= KEEP_SAVE ) due[ id ] = next;

		}

		const ids = Object.keys( due );
		if ( ! ids.length ) return;
		for ( const id of ids ) delete this._owed[ id ];
		// (her wear and her tow, never her pose: if she's gone or they're back, as she is)
		this._saveBoats( ( cur ) => {

			for ( const id of ids ) if ( cur[ id ] && cur[ id ].at === due[ id ].at ) {

				cur[ id ].wear = Math.max( cur[ id ].wear, due[ id ].wear );
				cur[ id ].tow = cur[ id ].tow || due[ id ].tow;

			}

			return cur;

		} );

	}

	// (M15) is anyone near enough to see you? (those you've not heard from yet, as if they were)
	_inSight() {

		const p = this.app.player.position;
		for ( const o of this.others.values() ) if ( ! o.cur || o.cur.pos.distanceToSquared( p ) < SEE_M * SEE_M ) return true;
		return false;

	}

	// The boats to draw this frame: whoever's away, nearest first, in what's left of the device's boats after those
	// being driven about (and the one you're aboard, always), each floated on your sea
	_awayBoats( dt ) {

		const app = this.app, cam = app.camera.position, list = [];
		const riding = app.player.riding ? app.player.boat.owner : null;
		for ( const [ id, r ] of Object.entries( this.boats ) ) {

			// (her owner back, she's theirs once they've sent where she is)
			const o = this.others.get( id );
			if ( id !== this.me.id && ! r.tow && ! ( o && o.cur && o.cur.boat ) ) list.push( [ Math.hypot( r.x - cam.x, r.z - cam.z ), id, r ] );

		}

		list.sort( ( a, b ) => a[ 0 ] - b[ 0 ] );
		const room = Math.max( 0, this.limits.boats - ( this._liveBoats || 0 ) ), show = new Set();
		for ( const [ d, id, r ] of list ) {

			const a = this.away.get( id ) || this._awayEntry( id );
			a.r = r;
			a.near = d < AWAY_NEAR;
			if ( d < this.limits.see || id === riding ) {

				if ( show.size < room || id === riding ) show.add( id );
				a.seen = true;
				this._floatAway( a, dt );

			} else a.seen = false;

		}

		for ( const [ id, a ] of this.away ) {

			const on = show.has( id ), type = isBoat( a.r && a.r.b ) ? a.r.b : 'lobster';
			// (past what the device draws in full, her stand-in)
			const boat = this._showBoat( a, type, a.frame, on || !! a.seen, on, bareOf( type, a.r && a.r.f ) );
			if ( boat ) {

				this.copies.dress( boat, a.r && a.r.f );
				this.copies.named( boat, a.r && a.r.m, boat.position.distanceToSquared( app.camera.position ) < NAME_NEAR * NAME_NEAR );

			}

			if ( boat && boat.userData.lamps ) boat.userData.lamps.set( { underway: false, spot: false } ); // (her anchor light)
			if ( boat && ! a.rode ) {

				a.rode = app.game.rodeCopy();
				app.scene.add( a.rode );

			}

			if ( a.rode ) {

				a.rode.visible = !! boat && !! a.r.a;
				// (her rode, from her stem head to where her anchor lies)
				if ( a.rode.visible ) {

					a.rode.material.uniforms.lineA.value.copy( stemOf( boat.userData.model ) ).applyQuaternion( a.frame.quat ).add( a.frame.pos );
					app.game.layRode( a.rode, _q.set( a.r.a[ 0 ], app.terrainData.heightAt( a.r.a[ 0 ], a.r.a[ 1 ] ), a.r.a[ 1 ] ) );

				}

			}

			// (gone: towed in, her owner's back, or she's up and away)
			if ( ! list.some( ( e ) => e[ 1 ] === id ) ) this._dropAway( id );

		}

	}

	_awayEntry( id ) {

		const a = { id, r: null, boat: null, rode: null, theirBoat: null, frame: { pos: new Vector3(), quat: new Quaternion(), water: null }, y: null, x: 0, z: 0, heading: 0, pitch: 0, roll: 0, near: false, story: null, storyOf: null, storyAt: 0 };
		this.away.set( id, a );
		return a;

	}

	_dropAway( id ) {

		const a = this.away.get( id ), app = this.app;
		if ( a ) this._dropBoat( a );
		if ( a && a.rode ) {

			app.scene.remove( a.rode );
			a.rode.material.dispose();

		}

		this.away.delete( id );

	}

	// on your own sea and in your own wind: lying to it from her anchor as she does (anchorLie; found lying so, and
	// coming round as it does), heaving, pitching and rolling with the sea (her ends' and sides' heights), a little
	// behind it as a hull is. Nobody's sending her pose; this is each device's own, where she lies
	_floatAway( a, dt ) {

		const app = this.app, w = app.waves, r = a.r, f = a.frame, wind = G.windDir.value, U = G.windSpeed.value;
		const drift = r.a ? null : this._driftSpot( a ), size = sizeOf( r.b );
		// ((M16) her own stem head, from what she's built with; from her size until then)
		const built = isBoat( r.b ) ? this.copies.types.get( r.b ) : this.copies.types.get( 'lobster' );
		const stem = built && built.model ? stemOf( built.model ).z : size.length * 0.49;
		const lie = r.a ? anchorLie( r.a[ 0 ], r.a[ 1 ], wind.x, wind.y, U, RODE_SLACK + stem ) : null;
		const toward = r.a ? lie.heading : drift.heading;
		if ( a.y === null ) a.heading = toward;
		else {

			const gap = toward - a.heading;
			a.heading += Math.atan2( Math.sin( gap ), Math.cos( gap ) ) * ( 1 - Math.exp( - dt * swingRate( U ) ) );

		}

		// (and sheering about it: the bow held by the rode, the stern swinging; (M15) or adrift, where she's got to,
		// eased between the times that's worked out)
		const heading = r.a ? a.heading + sheerAt( G.time.value, U, a.id ) : a.heading, sin = Math.sin( heading ), cos = Math.cos( heading );
		if ( drift ) {

			const k = a.y === null ? 1 : 1 - Math.exp( - dt * 0.5 );
			a.x = a.y === null ? drift.x : a.x + ( drift.x - a.x ) * k;
			a.z = a.y === null ? drift.z : a.z + ( drift.z - a.z ) * k;

		}

		const x = r.a ? r.a[ 0 ] - sin * lie.reach : a.x, z = r.a ? r.a[ 1 ] - cos * lie.reach : a.z;
		let h = w ? w.heightAt( x, z ) : 0, pitch = 0, roll = 0;
		if ( w && a.near ) {

			const L = size.length * 0.43, B = size.beam * 0.48;
			const bow = w.heightAt( x + sin * L, z + cos * L ), stern = w.heightAt( x - sin * L, z - cos * L );
			const port = w.heightAt( x + cos * B, z - sin * B ), star = w.heightAt( x - cos * B, z + sin * B );
			h = ( bow + stern + port + star ) / 4;
			pitch = Math.atan2( stern - bow, 2 * L );
			roll = Math.atan2( port - star, 2 * B );

		}

		const k = a.y === null ? 1 : 1 - Math.exp( - dt * 3 );
		a.y = a.y === null ? h : a.y + ( h - a.y ) * k;
		a.pitch += ( pitch - a.pitch ) * k;
		a.roll += ( roll - a.roll ) * k;
		f.pos.set( x, a.y, z );
		f.quat.setFromAxisAngle( _up, heading ).multiply( _qa.setFromAxisAngle( _x.set( 1, 0, 0 ), a.pitch ) ).multiply( _qb.setFromAxisAngle( _z.set( 0, 0, 1 ), a.roll ) );

	}

	// (M15) where an away boat with no anchor out has got to, by the island's time (driftOf; a few milliseconds, so
	// every few seconds)
	_driftSpot( a ) {

		const app = this.app, s = app.settings, T = islandTime( s.day, s.timeOfDay ), now = performance.now();
		if ( a.story && a.storyOf === a.r && now - a.storyAt < DRIFT_MS ) return a.story;
		a.storyOf = a.r;
		a.storyAt = now;
		const depth = ( x, z ) => Math.max( 0, G.seaLevel.value - app.terrainData.heightAt( x, z ) );
		return a.story = driftOf( a.r, T, { dock: berthOf( a.r.b ).position, pick: app.weatherPick(), since: s.weatherSince, depth } );

	}

	// ---- (M17) coming back aboard someone else's boat (docs/m17/back.md)

	// what's saved of you aboard someone else's, or in the water by hers (App.saveBoat: Away.boatLeft's ride), or null: on her deck
	// where you stood, at her helm (put back beside it: it's hers to give), or swimming within SWIM_NEAR of her. (Not ridden(): that's
	// the boat you're riding, for her dash)
	rideLeft() {

		const p = this.app.player;
		if ( p.riding && ( p.mode === 'deck' || p.mode === 'boat' ) ) {

			const b = p.boat, M = b.model, h = p.mode === 'boat' && p.atHelm, o = this.others.get( b.owner ), r = this.boats[ b.owner ];
			return { o: b.owner, n: ( o && o.person.name ) || ( r && r.n ) || null, b: M.id, x: b.position.x, z: b.position.z, on: h ? [ h.rise[ 0 ], h.y ?? M.lines.deckY, h.rise[ 1 ], 0 ] : stoodOf( p ), helm: !! h };

		}

		if ( p.mode !== 'swim' || p.riding ) return null;
		let best = null, near = SWIM_NEAR;
		const by = ( o, n, b, f ) => {

			const d = Math.hypot( p.position.x - f.pos.x, p.position.z - f.pos.z );
			if ( d < near ) {

				near = d;
				best = { o, n, b, x: f.pos.x, z: f.pos.z, swim: [ p.position.x - f.pos.x, p.position.z - f.pos.z ] };

			}

		};

		for ( const o of this.others.values() ) {

			const c = o.cur;
			if ( c && c.boat && ( c.mode === 'deck' || c.mode === 'helm' ) && ! c.ride ) by( o.person.id, o.person.name, c.boatId, c.drawn || c.boat );

		}

		for ( const [ id, a ] of this.away ) if ( a.r && a.r.a && this._awayFrame( id ) ) by( id, a.r.n || null, a.r.b, a.frame );
		return best;

	}

	// back aboard her ( r: Away.leftOf's ride ): in the water where she was till she's here (her owner aboard her, or her record on
	// everyone's sea, at anchor) and built, then on her deck where you stood, or in the water by her. If she's not out there once
	// the room's known, ashore
	rejoin( r ) {

		const app = this.app, at = besideHer( r.x, r.z, 0, r.swim || [ REJOIN_OFF, 0 ] );
		this._rejoin = { ...r, since: null }; // (counted from the first frame: a slow load's not her gone)
		intoWater( app.player, at, app.terrainData.heightAt( at.x, at.z ), G.seaLevel.value );

	}

	_rejoinStep( p ) {

		const R = this._rejoin, app = this.app;
		if ( R.since === null ) R.since = Date.now();
		if ( p.riding || ( p.mode !== 'swim' && p.mode !== 'walk' ) ) {

			this._rejoin = null;
			return;

		}

		const her = this._boardable( R.o, R.b );
		if ( her && her.boat ) {

			this._rejoin = null;
			if ( R.swim ) {

				const f = her.frame, at = besideHer( f.pos.x, f.pos.z, Math.atan2( _bow.set( 0, 0, 1 ).applyQuaternion( f.quat ).x, _bow.z ), R.swim );
				intoWater( p, at, app.terrainData.heightAt( at.x, at.z ), G.seaLevel.value );
				return;

			}

			p.ride( her.boat );
			if ( R.on && p.mode === 'deck' ) standBack( p, R.on, her.boat.model );
			if ( app.game && app.game.toast ) app.game.toast( `Back aboard ${ her.name }'s boat`, 2600 );
			return;

		}

		// (her owner's here with her, or her record's on the sea: she's coming, as she's built)
		const wait = her ? REJOIN_BUILT_MS : REJOIN_MS;
		if ( ! this.roomKnown || Date.now() - R.since < wait ) return;
		this._rejoin = null;
		const S = WORLD.start || WORLD.spawn, x = S.position.x, z = S.position.z;
		p.mode = 'walk';
		p.position.set( x, Math.max( app.terrainData.heightAt( x, z ), app.colliders ? app.colliders.groundHeightAt( x, z, 50 ) : - Infinity ), z );
		p.velocity.set( 0, 0, 0 );
		p.yaw = S.yaw;
		p._camY = null;
		const name = ( this.others.get( R.o ) && this.others.get( R.o ).person.name ) || ( this.boats[ R.o ] && this.boats[ R.o ].n ) || R.n || 'Their';
		if ( app.game && app.game.toast ) app.game.toast( `${ name === 'Their' ? name : name + '\'s' } boat isn't out there now · you're ashore`, 3600 );

	}

	// someone's boat of this type to board now ( { boat: TheirBoat, frame, name } ), coming ( { boat: null } : her owner's aboard
	// her, ((M19) or here with her at anchor out on the water,) or her record's on the sea at anchor, and she's not built here yet),
	// or null
	_boardable( id, type ) {

		const o = this.others.get( id ), c = o && o.cur;
		if ( o && ! c ) return { boat: null }; // (they're here, their poses not yet)
		// ((M19) or her owner's here and ashore, she's at anchor out on the water: you're put back aboard her, not ashore)
		const out = c && c.boat && c.anchored && ! atDock( c.boat.pos.x, c.boat.pos.z );
		if ( c && c.boat && ( c.mode === 'deck' || c.mode === 'helm' || out ) && ! c.ride && c.boatId === type ) {

			const model = this.copies.aboard( type ) && this._nearModel( o, type );
			if ( ! model ) return { boat: null };
			const frame = c.drawn || c.boat;
			if ( ! o.theirBoat ) o.theirBoat = new TheirBoat( id, perched( this.copies.walked( model, type, c.fit ) ) );
			this._walkOn( o.theirBoat, model, type, c.fit );
			o.theirBoat.follow( frame, 0 );
			return { boat: o.theirBoat, frame, name: o.person.name };

		}

		if ( o ) return null; // (they're here, not aboard her)
		const a = this.away.get( id );
		if ( ! a || ! a.r || ! a.r.a || a.r.b !== type || ( this.boats[ id ] && this.boats[ id ].tow ) ) return null;
		if ( ! a.boat || ! a.boat.visible || ! this._awayFrame( id ) || ! this.copies.aboard( type ) ) return { boat: null };
		const model = a.boat.userData.model;
		if ( ! a.theirBoat ) a.theirBoat = new TheirBoat( id, perched( this.copies.walked( model, type, a.r.f ) ) );
		this._walkOn( a.theirBoat, model, type, a.r.f );
		a.theirBoat.follow( a.frame, 0 );
		return { boat: a.theirBoat, frame: a.frame, name: a.r.n || 'someone' };

	}

	// where an away boat lies this frame, on your sea, or null
	_awayFrame( id ) {

		const a = id && this.away.get( id );
		return a && a.y !== null && ! ( this.boats[ id ] && this.boats[ id ].tow ) ? a.frame : null;

	}

	// ---- the week's order

	// this week's tally (a fresh one when the week has turned since it was read). The same object until
	// it changes (the game watches for that: Game.update); not to be changed
	week() {

		const n = weekNumber( Date.now() ), c = this._weekNow;
		if ( c && c.n === n && c.from === this._week ) return c.tally;
		this._weekNow = { n, from: this._week, tally: tallyFor( this._week, weekOrder( Date.now() ) ) };
		return this._weekNow.tally;

	}

	_readWeek() {

		return this.portal.save.shared.get( 'weekOrder' ).then( ( t ) => this._setWeek( t ) ).catch( ( e ) => console.warn( 'week', e ) );

	}

	// a tally, read or sent: kept if it's newer than the one here (within a week it only grows, so
	// messages that cross don't take it back); force: the one just saved
	_setWeek( t, force = false ) {

		if ( ! t || typeof t !== 'object' ) return;
		const now = weekOrder( Date.now() ), next = tallyFor( t, now ), cur = this.week();
		if ( ! force && ( next.week < cur.week || ( next.week === cur.week && delivered( next ) < delivered( cur ) ) ) ) return;
		this._week = next;

	}

	// `kg` of the week's fish sold toward it: counted here at once, then in the group's save (whoever
	// else saved meanwhile: update tries again), and the others told
	deliver( kg ) {

		const w = weekOrder( Date.now() ), me = { id: this.me.id, name: this.me.name };
		this._setWeek( deliver( this._week, w, me, kg ), true );
		return this._update( 'weekOrder', ( cur ) => deliver( cur, w, me, kg ) ).then( ( saved ) => {

			this._setWeek( saved, true );
			if ( this.others.size ) this.session.send( 'week', saved );

		} ).catch( ( e ) => console.warn( 'week', e ) );

	}

	// ---- catches and records

	_readRecords() {

		return this.portal.save.shared.get( 'records' ).then( ( r ) => this._setRecords( r ) ).catch( ( e ) => console.warn( 'records', e ) );

	}

	_setRecords( r ) {

		if ( ! r || typeof r !== 'object' ) r = {};
		const clean = {};
		for ( const [ k, v ] of Object.entries( r ) ) if ( FISH[ k ] && v && typeof v.kg === 'number' ) clean[ k ] = v;
		// ((M15) and each place's: '@' and its id, which fish it was)
		for ( const [ k, v ] of Object.entries( r ) ) if ( k[ 0 ] === '@' && PLACES[ k.slice( 1 ) ] && v && typeof v.kg === 'number' && FISH[ v.s ] ) clean[ k ] = v;
		// ((M17) and each player's life list: '#' and their id)
		for ( const [ k, v ] of Object.entries( r ) ) if ( k[ 0 ] === '#' && v && Number.isInteger( v.k ) && v.k >= 0 ) clean[ k ] = { who: String( v.who || '' ).slice( 0, 40 ), k: Math.min( v.k, KINDS ), sl: Array.isArray( v.sl ) ? v.sl.filter( ( id ) => SLAMS[ id ] ) : [] };
		// ((M19) and the island's best fish for its line class, '%': the one key, whatever the class, so the save stays small)
		const lc = r[ '%' ];
		if ( lc && FISH[ lc.s ] && isClass( lc.c ) && typeof lc.kg === 'number' && lc.kg > 0 ) clean[ '%' ] = { s: lc.s, c: lc.c, kg: lc.kg, who: String( lc.who || '' ).slice( 0, 40 ), id: lc.id, at: lc.at };
		this.records = clean;
		if ( ! this._lifeRead ) {

			this._lifeRead = true;
			this.lifeChanged();

		}

		this.board.draw( clean );
		if ( this.app.game.hud && this.app.game.hud.inv && ! this.app.game.hud.inv.hidden ) this.app.game.hud.renderInventory();

	}

	// ---- (M17) your life list in the group's records ('#' and your id: { who, k, sl }), once it's changed (a while after, so a
	// catch's new kind and its slam go as one). slams: the ones just had, for the others' toast

	lifeChanged( slams = null ) {

		if ( slams && slams.length ) this._lifeNew = [ ...( this._lifeNew || [] ), ...slams ];
		clearTimeout( this._lifeT );
		this._lifeT = setTimeout( () => this._sendLife(), 400 );

	}

	_sendLife() {

		const g = this.app.game;
		if ( ! g || ! this._lifeRead ) return;
		const L = lifeOf( g.state ), key = '#' + this.me.id, had = this.records[ key ], fresh = this._lifeNew || [];
		const who = ( this.me.name || 'Someone' ).slice( 0, 40 );
		this._lifeNew = null;
		if ( had && had.k === L.k && had.sl.join() === L.sl.join() && had.who === who ) {

			// (a slam had again: the others told, the records as they were)
			if ( fresh.length && this.others.size ) this.session.send( 'life', { sl: fresh } );
			return;

		}

		const mine = { who, k: L.k, sl: L.sl };
		return this._update( 'records', ( cur ) => ( { ...( cur && typeof cur === 'object' ? cur : {} ), [ key ]: mine } ) ).then( ( saved ) => {

			this._setRecords( saved );
			if ( this.others.size ) this.session.send( 'life', fresh.length ? { sl: fresh } : 1 );

		} ).catch( ( e ) => {

			// (the SDK's update tries three times, and _update four more: when more saves than that cross, tried again a while after)
			console.warn( 'records', e );
			this._lifeNew = fresh;
			clearTimeout( this._lifeT );
			this._lifeT = setTimeout( () => this._sendLife(), 5000 );

		} );

	}

	// someone else's has changed: the board's line, read again; a slam told
	_theirLife( b, from ) {

		const o = this.others.get( from ), sl = b && Array.isArray( b.sl ) ? slamTold( b.sl.filter( ( id ) => SLAMS[ id ] ) ) : [];
		if ( o && sl.length && this.app.game ) this.app.game.toast( `${ o.person.name } has had a ${ SLAMS[ sl[ 0 ] ].name.toLowerCase() }: ${ SLAMS[ sl[ 0 ] ].what }`, 4800 );
		this._readRecords();

	}

	// ---- (M17) Marta's shell tray: the group's, laid out from the first whole set anyone gave her, for everyone to see
	// (the group's save, 'tray': { who, id, day, at }), not from your own save's shells.wall

	_readTray() {

		return this.portal.save.shared.get( 'tray' ).then( ( t ) => {

			this._setTray( t );
			this._trayRead = true;

		} ).catch( ( e ) => console.warn( 'tray', e ) );

	}

	_setTray( t ) {

		this.tray = t && typeof t === 'object' && typeof t.who === 'string' && Number.isFinite( t.day ) ? { who: t.who.slice( 0, 40 ), id: typeof t.id === 'string' ? t.id : '', day: t.day | 0, at: Number( t.at ) || 0 } : null;

	}

	// your set in her tray: in the group's save if there's none there yet (the first stays), and the others told
	layTray( day ) {

		const mine = { who: this.me.name || 'Someone', id: this.me.id, day: day | 0, at: Date.now() };
		if ( ! this.tray ) this.tray = mine;
		return this._update( 'tray', ( cur ) => cur && typeof cur === 'object' && typeof cur.who === 'string' ? cur : mine ).then( ( saved ) => {

			this._setTray( saved );
			if ( this.others.size ) this.session.send( 'tray', saved );

		} ).catch( ( e ) => console.warn( 'tray', e ) );

	}

	// your horn, sounded or let go: the others hear it from your boat
	horn( on ) {

		if ( this.others.size ) this.session.send( 'horn', on ? 1 : 0 );

	}

	// theirs: from their boat's horn, as drawn here
	_theirHorn( on, from ) {

		const o = this.others.get( from ), app = this.app;
		if ( ! o ) return;
		if ( o.horn ) app.audio.hornStop( o.horn );
		o.horn = null;
		if ( on && this._hornAt( o ) ) o.horn = app.audio.hornStart( _bp );

	}

	// (in _bp) where their horn is, as their boat is drawn here
	_hornAt( o ) {

		const c = o.cur;
		if ( ! c || ! c.boat ) return false;
		// ((M16) hers as she's built: any boat's, or with none or not yet, over her middle)
		// ((M16) at the helm of the boat they're riding in: hers)
		const on = c.ride && c.mode === 'helm' ? c.ride === this.me.id ? this : this.others.get( c.ride ) : null;
		if ( on === this ) {

			_bp.copy( this.app.boat.hornAt || _bp.set( 0, 2, 0 ) ).applyQuaternion( this.app.boatCtl.quaternion ).add( this.app.boatCtl.position );
			return true;

		}

		const skipper = on && on.cur && on.cur.boat ? on : o, S = skipper.cur;
		const frame = S.drawn || S.boat, M = skipper.boat && skipper.boat.userData.model;
		_bp.copy( M && M.hornAt || _bp.set( 0, airOf( S.boatId, S.fit ) * 0.8, 0 ) ).applyQuaternion( frame.quat ).add( frame.pos );
		return true;

	}

	// a fish landed here: is it the island's heaviest of its kind? (from what's known now; the shared
	// save is then brought up to date, and the others told)
	// (Salt Life) method: 'rod', 'spear', 'net' or 'hand' (a lobster); a speared, netted or hand-taken
	// record says so (m: 's' | 'n' | 'h')
	// (M15) place: where (Places.js): the heaviest fish anyone's had there is the place's record, under '@'
	// and its id in the same shared save (-> place: true when this one is, and placeHeld: the one it beat)
	caught( species, kg, cm, method = 'rod', place = null ) {

		const held = this.records[ species ];
		const island = ! held || kg > held.kg;
		const pk = place && PLACES[ place ] ? '@' + place : null, placeHeld = pk ? this.records[ pk ] || null : null;
		const atPlace = !! pk && ( ! placeHeld || kg > placeHeld.kg );
		const m = { spear: 's', net: 'n', hand: 'h' }[ method ] || null;
		const tell = ( record ) => {

			if ( this.others.size ) this.session.send( 'catch', m ? { s: species, kg: r3( kg ), cm, rec: record, m } : { s: species, kg: r3( kg ), cm, rec: record } );

		};
		if ( ! island && ! atPlace ) {

			tell( false );
			return { island: false, held, place: false, placeHeld };

		}

		const mine = { kg: r3( kg ), cm, who: this.me.name, id: this.me.id, at: Date.now() };
		if ( m ) mine.m = m;
		this._update( 'records', ( cur ) => {

			const next = cur && typeof cur === 'object' ? { ...cur } : {};
			const r = next[ species ];
			if ( island && ( ! r || kg > r.kg ) ) next[ species ] = mine;
			// ((M15) the place's: which fish, too)
			const rp = pk && next[ pk ];
			if ( atPlace && ( ! rp || kg > rp.kg ) ) next[ pk ] = { ...mine, s: species };
			return next;

		} ).then( ( saved ) => {

			this._setRecords( saved );
			const ours = island && saved[ species ] && saved[ species ].id === this.me.id && saved[ species ].at === mine.at;
			tell( !! ours );

		} ).catch( ( e ) => {

			console.warn( 'records', e );
			tell( false );

		} );
		return { island, held, place: atPlace, placeHeld };

	}

	// (M19) a fish landed on a line of an IGFA class (LineClass.js): is it the island's best for its class, the heaviest for the
	// class it was on (the fish's weight to the class's)? Kept in the group's records under '%' (one key: whatever the class), on
	// the board -> whether it is, from what's known now
	caughtClass( species, kg, cls ) {

		if ( ! counts( cls, kg ) ) return false;
		const held = this.records[ '%' ], mine = ratio( cls, kg );
		if ( held && ratio( held.c, held.kg ) >= mine ) return false;
		const rec = { s: species, c: cls, kg: r3( kg ), who: this.me.name, id: this.me.id, at: Date.now() };
		this._update( 'records', ( cur ) => {

			const next = cur && typeof cur === 'object' ? { ...cur } : {};
			const was = next[ '%' ];
			if ( ! was || ! isClass( was.c ) || ratio( was.c, was.kg ) < mine ) next[ '%' ] = rec;
			return next;

		} ).then( ( saved ) => this._setRecords( saved ) ).catch( ( e ) => console.warn( 'records', e ) );
		return true;

	}

	// (Salt Life) your cast net's thrown (CastNet.lastThrow): the others throw theirs as you threw it,
	// from their copy of you
	netThrow( d ) {

		if ( d && this.others.size ) this.session.send( 'net', { x: r2( d.x ), y: r2( d.y ), z: r2( d.z ), q: r3( d.q ), s: r3( d.seed ), l: this.app.game.state.upgrades.castNet | 0 } );

	}

	_theirThrow( b, from ) {

		const o = this.others.get( from );
		if ( ! this.ready || ! o || ! b || ! [ b.x, b.y, b.z, b.q, b.s ].every( Number.isFinite ) ) return;
		this._netOf( o, b.l ).remoteThrow( { x: b.x, y: b.y, z: b.z, q: MathUtils.clamp( b.q, 0.05, 1 ), seed: b.s } );

	}

	// their cast net (one of yours, posed from their figure: _net), of their net's size, in their hands
	_netOf( o, level ) {

		const app = this.app;
		if ( ! o.net ) {

			o.net = new CastNet( { scene: app.scene, viewer: app.camera, ground: app.terrain, audio: app.audio, spray: app.spray } );
			for ( const m of o.net.meshes ) app.lightUp( m );
			o.netLevel = - 1;
			o.netHands = { r: o.net.handR, l: o.net.handL };

		}

		level = MathUtils.clamp( level | 0, 0, 3 );
		if ( o.netLevel !== level ) {

			o.netLevel = level;
			o.net.setGear( gearStats( { ...defaultUpgrades(), castNet: level } ) );

		}

		if ( ! o.net.equipped ) o.net.equip( true );
		return o.net;

	}

	// their net each frame: held, thrown, drawn and hauled as their poses say, from their eyes (their
	// head, as a camera would be there: CastNet.HANDS are in its frame) looking down at the water
	_net( o, c, g, dt ) {

		const app = this.app;
		const on = c.net > 0 && ( c.mode === 'walk' || c.mode === 'deck' ) && g.position.distanceTo( app.camera.position ) < NET_FAR;
		if ( ! on ) {

			if ( o.net && o.net.equipped ) o.net.equip( false );
			return;

		}

		const net = this._netOf( o, c.netLevel );
		if ( c.net === 2 && net.state === 'held' ) net.startWindup();
		else if ( c.net === 1 && net.state === 'windup' ) net.cancelWindup();
		net.follow( NET_STATE[ c.net ], c.netDraw, c.netLen );
		_bq.setFromAxisAngle( _up, c.yaw ).multiply( _qa.setFromAxisAngle( _x.set( 1, 0, 0 ), NET_PITCH ) );
		_mt.compose( _p.set( g.position.x, g.position.y + EYE, g.position.z ), _bq, _q.set( 1, 1, 1 ) );
		const P = net.P;
		net.update( dt, { frame: _mt, groundAt: this._netGround || ( this._netGround = ( x, z, maxY ) => app.player.groundAt( x, z, maxY ) ), waterY: app.query.heightAt( P[ 0 ], P[ 2 ], G.time.value ) } );
		net.takeEvents(); // (their catch is theirs: nothing here reads the net's moments)

	}

	// another player landed one: their cheer, their fish on their line for a moment; a toast only for
	// an island record or a trophy (on a busy island the rest would add up)
	_theirCatch( b, from ) {

		const o = this.others.get( from );
		if ( ! o || ! b || ! FISH[ b.s ] || typeof b.kg !== 'number' ) return;
		if ( b.rec || isTrophy( b.s, b.kg ) ) this.app.game.toast( `${ o.person.name } ${ { s: 'speared', n: 'netted', h: 'caught by hand' }[ b.m ] || 'caught' } a ${ lb( b.kg, 1 ) } ${ FISH[ b.s ].name.toLowerCase() }${ b.rec ? ': a new island record!' : '' }`, 4200 );
		o.avatar.once( 'cheer_01' );
		if ( b.m === 'n' ) {

			// (in their net's purse: no fish on a line)
			if ( b.rec ) this._readRecords();
			return;

		}
		if ( o.fish ) {

			this.app.scene.remove( o.fish );
			o.fish.geometry.dispose();

		}

		o.fish = this.app.game.display.hangingFish( b.s );
		o.fish.scale.setScalar( fishLengthCm( b.s, b.kg ) / 100 );
		o.fish.visible = false;
		this.app.scene.add( o.fish );
		o.fishUntil = performance.now() / 1000 + 8;
		if ( b.rec ) this._readRecords();

	}

	// ---- the clock

	// on your own: a solo session, or nobody else here (yet). You can hold the clock and rest at will
	get alone() {

		return this.session.mode === 'solo' || this.others.size === 0;

	}

	// alone and sure of it: a solo session, or nobody else here once the lists have had time to name
	// everyone (the game's first list may not have whoever was already there: holding or resting the
	// clock then set the room's, held for everyone)
	// (M15) whether any room's clock and weather have reached you yet (on your own there's none to wait for)
	get roomKnown() {

		return this.session.mode === 'solo' || Date.now() - this._since > SETTLE_MS;

	}

	get surelyAlone() {

		return this.session.mode === 'solo' || ( this.others.size === 0 && ( this._settled || Date.now() - this._since > SETTLE_MS ) );

	}

	// the weather picked and the waves' time: the session's, or yours if there's none and you host (and
	// again if you come to host a room that has none)
	_shareWorld() {

		const s = this.session, set = this.app.settings;
		this._waves = null;
		const share = () => {

			if ( ! s.isHost ) return;
			if ( ! s.get( 'weather' ) ) this.setWeather( set.weather, set.weatherSince );
			if ( typeof s.get( 'waves' ) !== 'number' ) this._setWaves();

		};
		const wx = s.get( 'weather' ), waves = s.get( 'waves' );
		if ( wx ) this._adoptWeather( wx );
		if ( typeof waves === 'number' ) this._waves = waves;
		share();
		s.onChange( 'weather', ( value ) => this._adoptWeather( value ) );
		s.onChange( 'waves', ( value ) => { if ( typeof value === 'number' ) this._waves = value; } );
		if ( s.onHostChange ) s.onHostChange( share );

	}

	// the weather picked, for everyone here (id null: the day's; since: a hurricane's start, an
	// island time), and as it's adopted from the session
	setWeather( id, since ) {

		const value = { id: id || null, since: Number.isFinite( since ) ? since : 0 };
		this._adoptWeather( value );
		if ( this.session.mode !== 'solo' ) this.session.set( 'weather', value ).catch( ( e ) => console.warn( 'weather', e ) );

	}

	_adoptWeather( value ) {

		if ( ! value || typeof value !== 'object' ) return;
		const s = this.app.settings;
		s.weather = typeof value.id === 'string' ? value.id : null;
		s.weatherSince = Number.isFinite( value.since ) ? value.since : 0;

	}

	// (M14) the host's clouds and whale, as sent ('world'): { at (ms since 1970), sky, whale }
	_world() {

		const app = this.app, C = app.sky && app.sky.clouds;
		return { at: Date.now(), sky: C && C.driftState ? C.driftState() : null, whale: app.whale ? app.whale.brain.snapshot() : null };

	}

	// (M14) the host's, followed (the host leads: its own are its own), as late as it's come
	_theirWorld( body ) {

		if ( ! body || this.session.isHost ) return;
		const app = this.app, C = app.sky && app.sky.clouds;
		const late = MathUtils.clamp( ( Date.now() - ( Number( body.at ) || Date.now() ) ) / 1000, 0, 1 );
		if ( body.sky && C && C.followDrift ) C.followDrift( body.sky, late );
		if ( body.whale && app.whale ) app.whale.brain.followHost( body.whale, late );

	}

	// the waves' time: the room's, from the host's own (so the host's sea doesn't jump)
	_setWaves() {

		if ( this.session.mode === 'solo' ) return;
		this._waves = Date.now() - G.time.value * 1000;
		this.session.set( 'waves', this._waves ).catch( ( e ) => console.warn( 'waves', e ) );

	}

	syncWaves() {

		if ( this._waves !== null && this.session.mode !== 'solo' ) G.time.value = ( Date.now() - this._waves ) / 1000;

	}

	// everyone's time of day: the hour and day at `at` (ms since 1970), running at `speed` hours a
	// second by day (IslandClock: faster at night)
	setClock( hour, day, speed ) {

		const value = { at: Date.now(), hour: r3( hour ), day: Math.max( 1, Math.floor( day ) || 1 ), speed };
		this._adopt( value );
		this.session.set( 'clock', value ).catch( ( e ) => console.warn( 'clock', e ) );

	}

	_adopt( value ) {

		if ( ! value || typeof value.at !== 'number' || typeof value.hour !== 'number' ) return;
		const s = this.app.settings;
		const was = this._clock ? clockAt( this._clock ) : { hour: s.timeOfDay, day: s.day };
		// (a clock from before days were counted keeps the day you're on)
		this._clock = { at: value.at, hour: value.hour, day: Number.isFinite( value.day ) ? value.day : was.day, speed: Number( value.speed ) || 0 };
		const now = clockAt( this._clock );
		if ( Math.abs( now.day * 24 + now.hour - was.day * 24 - was.hour ) > 0.5 && this.onJump ) this.onJump();

	}

	syncClock( s ) {

		const c = this._clock;
		if ( ! c ) return;
		const t = clockAt( c );
		s.timeSpeed = c.speed;
		s.timeOfDay = t.hour;
		s.day = t.day;

	}

	// hold the clock, or let it run again: only on your own -> done?
	holdClock( held ) {

		if ( ! this.surelyAlone ) return false;
		const s = this.app.settings;
		this.setClock( s.timeOfDay, s.day, held ? 0 : DAY_RATE );
		return true;

	}

	// rest until 'dawn' | 'noon' | 'dusk' | 'night' (null: never mind). On your own, at once; in company,
	// a wish everyone here sees, and the host moves the clock once all of you want the same -> done now?
	rest( to ) {

		const s = this.app.settings;
		if ( this.surelyAlone ) {

			if ( REST[ to ] === undefined ) return false;
			const t = restTo( s.timeOfDay, s.day, to );
			this.setClock( t.hour, t.day, s.timeSpeed );
			return true;

		}

		// ((M19) in one of the room's slots, 'rest.@<n>', with your id in it: RoomSlots.js)
		const s2 = this.session, here = [ this.me.id, ...this.others.keys() ];
		const key = this._restSlot = slotFor( 'rest.', s2.entries ? [ ...s2.entries( 'rest.' ) ] : [], this.me.id, here, () => true, this._restSlot );
		s2.set( key, REST[ to ] !== undefined ? { id: this.me.id, to, c: this._clock ? this._clock.at : 0 } : null )
			.then( () => this._restVote( true ) ).catch( ( e ) => console.warn( 'rest', e ) );
		return false;

	}

	// who here wants to rest until when: wishes made since the clock last changed, for two minutes ->
	// { wishes: Map id -> to, agreed: to | null (all of you, the same), here: [ ids ] }
	restWishes() {

		const c = this._clock ? this._clock.at : 0, now = performance.now();
		const here = [ this.me.id, ...this.others.keys() ];
		const wishes = new Map();
		// ((M19) each one's wish, in a slot with their id in it, or (an older game's) in their own key)
		const byId = new Map();
		if ( this.session.entries ) for ( const [ k, v ] of this.session.entries( 'rest.' ) ) {

			const o = ownerOf( 'rest.', k, v );
			if ( o && v && ( ! byId.has( o ) || isSlot( 'rest.', k ) ) ) byId.set( o, v );

		}

		for ( const id of here ) {

			const key = `rest.${ id }`, w = this.session.entries ? byId.get( id ) || null : this.session.get( key );
			if ( ! w || REST[ w.to ] === undefined || w.c !== c ) continue;
			const text = JSON.stringify( w ), seen = this._wishSeen.get( key );
			if ( ! seen || seen.text !== text ) this._wishSeen.set( key, { text, t: now } );
			else if ( now - seen.t > 120000 ) continue;
			wishes.set( id, w.to );

		}

		const tos = new Set( wishes.values() );
		return { wishes, agreed: here.length > 1 && wishes.size === here.length && tos.size === 1 ? [ ...tos ][ 0 ] : null, here };

	}

	// everyone wants to rest: the clock moves on. Moved by whoever's wish completes it (mine: true), or
	// by the host when it sees that (on the wishes as they change: a host whose game is paused, its tab
	// hidden, still hears them). Two moving it at once move it to the same hour
	_restVote( mine = false ) {

		if ( this.alone || ! ( mine || this.session.isHost ) ) return;
		const { agreed } = this.restWishes();
		if ( ! agreed || ! this._clock ) return;
		// (the clock as it is now: the frames that bring the settings up to date may be paused)
		const now = clockAt( this._clock ), t = restTo( now.hour, now.day, agreed );
		this.setClock( t.hour, t.day, this._clock.speed || DAY_RATE );

	}

	// ---- who's here

	// first: the list the game started with (All the Spaces may not have joined the session yet:
	// whoever was already there arrives with the next list, and is "on the island")
	_sync( players, first ) {

		const here = new Set();
		let came = false;
		for ( const p of players ) {

			if ( p.id === this.me.id ) continue;
			here.add( p.id );
			if ( this.others.has( p.id ) ) continue;
			this.others.set( p.id, this._remote( p ) );
			came = true;
			if ( ! first ) this.app.game.toast( this._settled ? `${ p.name } came to the island` : `${ p.name } is on the island`, 3200 );

		}

		this._settled = this._settled || ! first;
		// the first time anyone else is here: where to choose how they see you (after the arrival's toast)
		if ( came && ! this._hinted && ! LOOKS.includes( this.app.game.state.look ) ) {

			this._hinted = true;
			setTimeout( () => this.app.game.toast( 'Others can see you now. Choose your islander in the cooler', 4500 ), 3600 );

		}
		// someone new: the host says what time it is (a clock set before the session was joined stayed
		// on this device), and a held clock runs again: in company it runs for everyone
		// (the room's clock as it is now: your settings catch up with it only as your frames run, and a hidden
		// tab's don't)
		const s = this.app.settings, now = this._clock ? clockAt( this._clock ) : { hour: s.timeOfDay, day: s.day };
		if ( came && ! first && this.session.isHost ) this.setClock( now.hour, now.day, s.timeSpeed || DAY_RATE );

		for ( const [ id, o ] of this.others ) {

			if ( here.has( id ) ) continue;
			this._drop( o );
			this.others.delete( id );
			this.app.game.toast( `${ o.person.name } left`, 2600 );
			// ((M15) and their boat, if she's at anchor: what they wrote as they went)
			setTimeout( () => this._readBoats(), 3000 );

		}

	}

	_remote( person ) {

		const app = this.app;
		const avatar = new Avatar( person );
		avatar.group.visible = false;
		app.scene.add( avatar.group );
		app.lightPerson( avatar.group );
		const tackle = app.game.rod.tackle();
		app.scene.add( tackle.rod, tackle.bobber, tackle.line, tackle.net );
		// (Salt Life) and their speargun, its shaft and line
		const spear = app.game.gun.tackle();
		app.scene.add( spear.gun, spear.bands, spear.shaft, spear.line, spear.float );
		// (their look comes with their first pose: the stand-in figure until then)
		const o = { person, avatar, tackle, spear, samples: [], last: - Infinity, boat: null, tag: null, shown: false, mapped: false, cur: null, wearing: null };
		return o;

	}

	// dress them as `look` (loaded once per look; the stand-in or their last look until then)
	_wear( o, look ) {

		o.wearing = look;
		o.avatar.look = look;
		this._loadLook( look ).then( ( gltf ) => {

			if ( ! gltf || ! this.others.has( o.person.id ) || o.wearing !== look ) return;
			o.avatar.setLook( gltf, { shadows: this.app.tier === 'high' } );
			this.app.lightPerson( o.avatar.group );

		} );

	}

	// ---- how the others see you

	get myLook() {

		const chosen = this.app.game.state.look;
		return LOOKS.includes( chosen ) ? chosen : lookOf( this.me );

	}

	// (the cooler's chooser) it goes with the next pose
	setLook( look ) {

		if ( LOOKS.includes( look ) ) this.app.game.state.setLook( look );

	}

	_drop( o ) {

		const app = this.app;
		app.scene.remove( o.avatar.group, o.tackle.rod, o.tackle.bobber, o.tackle.line );
		if ( o.torch ) {

			app.scene.remove( o.torch.group );
			o.torch.removeLight( app.localLights );
			o.torch.dispose();
			o.torch = null;

		}

		o.avatar.dispose();
		o.tackle.rod.material.dispose();
		o.tackle.line.material.dispose();
		for ( const m of [ o.spear.gun, o.spear.bands, o.spear.shaft, o.spear.line ] ) {

			app.scene.remove( m );
			m.material.dispose();

		}
		this._dropBoat( o );
		this._unberth( o );
		this._dropBlocks( o );
		if ( o.horn ) app.audio.hornStop( o.horn );
		if ( o.fish ) {

			app.scene.remove( o.fish );
			o.fish.geometry.dispose();

		}

		if ( o.net ) o.net.dispose();
		if ( o.flyLine ) o.flyLine.dispose(); // ((M19) their fly line's loop)
		o.flyLine = null;
		if ( o.tag ) o.tag.remove();
		if ( o.mapped && app.game.minimap ) app.game.minimap.removePlayer( o.person.id );

	}

	// a look's glTF, loaded once (null if it doesn't load: the stand-in figure stays), its textures
	// uploaded and its shaders ready before it's first drawn
	_loadLook( look ) {

		const looks = this._looks || ( this._looks = new Map() );
		if ( looks.has( look ) ) return looks.get( look );
		const app = this.app, r = app.renderer;
		const p = app.loadPersonModel( `models/characters/${ look }.glb` ).then( async ( gltf ) => {

			app.lightUp( gltf.scene );
			gltf.scene.traverse( ( o ) => {

				if ( ! o.isMesh ) return;
				for ( const m of [ o.material ].flat() ) for ( const k of [ 'map', 'normalMap', 'roughnessMap', 'metalnessMap', 'alphaMap' ] ) if ( m[ k ] ) r.initTexture( m[ k ] );

			} );
			await r.compileAsync( gltf.scene, app.camera, app.scene );
			await app.useNewPrograms();
			return gltf;

		} ).catch( ( e ) => {

			console.warn( `${ look }: didn't load; the stand-in stays`, e );
			return null;

		} );
		looks.set( look, p );
		return p;

	}

	// ---- poses

	_pose( b, from ) {

		const o = this.others.get( from );
		if ( ! o || ! b || ! Array.isArray( b.p ) ) return;
		// the islander they chose (or, from a game that doesn't say, the one from their id)
		// (worn once they're near enough to see: update)
		o.look = LOOKS[ b.l ] || lookOf( o.person );
		if ( typeof b.Nm === 'string' ) o.boatName = cleanName( b.Nm );
		const now = performance.now() / 1000;
		o.samples.push( { time: now, body: b } );
		if ( o.samples.length > 12 ) o.samples.shift();
		o.last = now;

	}

	// what this player is doing, for the others
	_mine() {

		const app = this.app, p = app.player, rod = app.game.rod, boat = app.boatCtl;
		const m = MODES[ p.mode ] || 'w';
		const v = p.mode === 'deck' ? Math.hypot( p.deckVel.x, p.deckVel.z ) : Math.hypot( p.velocity.x, p.velocity.z );
		const body = { m, p: [ r2( p.position.x ), r2( p.position.y ), r2( p.position.z ) ], a: r3( p.yaw ), v: r2( v ), l: LOOKS.indexOf( this.myLook ) };
		// ((M16) whose ever she is)
		if ( m === 'h' ) body.a = r3( p.boat.getYaw() + Math.PI );
		// (Salt Life) the speargun: 1 loaded, 2 empty or being loaded, 3 its shaft out, 4 a fish on it
		// landed; which gun (gl); the shaft's tail and direction while it's out (G)
		const gun = app.game.gun;
		if ( gun.equipped ) {

			body.g = gun.state === 'landing' ? 4 : gun.shaftOut ? 3 : gun.state === 'loaded' ? 1 : 2;
			body.gl = app.game.state.upgrades.speargun | 0;
			if ( gun.shaftOut ) {

				const L = gun.gear.shaftM, t = gun.tip, d = gun.dir;
				body.G = [ r2( t.x - d.x * L ), r2( t.y - d.y * L ), r2( t.z - d.z * L ), r3( d.x ), r3( d.y ), r3( d.z ) ];
				// ((M20) a fish out on the blue-water gun's float line: where its float rides, and how many floats: docs/m20/kit.md)
				if ( gun.onFloat && gun.state === 'fighting' ) body.Gf = [ r2( gun.floatAt.x ), r2( gun.floatAt.y ), r2( gun.floatAt.z ), gun.floats | 0 ];

			}

		}

		// (Salt Life) the cast net (NET; its size, nl), and while it's in the water how far its brails are
		// drawn (nd) and how much hand line is out (nh): the throw itself is the 'net' message
		const net = app.game.net;
		if ( net && net.equipped && NET[ net.state ] ) {

			body.n = NET[ net.state ];
			body.nl = app.game.state.upgrades.castNet | 0;
			if ( net.state === 'sinking' ) {

				body.nd = r2( net.draw );
				body.nh = r2( net.handLen );

			}

		}

		const r = rod.equipped || rod.state !== 'stowed' ? ROD[ rod.state ] ?? 1 : 0;
		if ( r ) {

			body.r = r;
			if ( r >= 3 && rod.lineInWater ) body.b = [ r2( rod.bobber.x ), r2( rod.bobber.y ), r2( rod.bobber.z ), r2( app.waves.heightAt( rod.bobber.x, rod.bobber.z ) ) ];
			if ( r === 5 && app.game.fight ) body.k = r2( Math.min( 1, app.game.fight.tension || 0 ) );
			// ((M20) a netted fish alongside or being lifted out: their landing net: docs/m20/kit.md)
			if ( rod.netMesh && rod.netMesh.visible ) body.Ln = 1;
			// ((M19) the fly rod, and its false casts)
			if ( rod.flyRod ) body.fw = rod.flyWt | 0;
			if ( rod.gear ) body.gr = gearCode( rod.gear ); // ((M21) and the rod, reel and line it is)
			if ( r === 7 && app.game.flyCast ) {

				body.fp = r2( app.game.flyCast.phase );
				body.fl = r2( app.game.flyCast.L );

			}

		}

		// (the sea's height where you swim: a swimmer's put as far under another's sea)
		if ( m === 's' ) body.w = r2( app.waves.heightAt( p.position.x, p.position.z ) );
		// your boat, wherever she is (moored too: without it, someone whose own was out saw an empty
		// berth), and the sea's height under her here (on another's sea she floats as high over theirs);
		// riding along in someone else's, whose (R), and where on its deck
		const q = boat.quaternion, bp = boat.position;
		body.B = [ r2( bp.x ), r2( bp.y ), r2( bp.z ), r3( q.x ), r3( q.y ), r3( q.z ), r3( q.w ), r2( app.waves.heightAt( bp.x, bp.z ) ) ];
		body.Y = app.boat.id; // (M16) which boat she is
		// ((guest work) her way through the water, as her own game reads it: worked out from her poses on a slow game, whose frames
		// stop at 0.1 s while the poses keep the wall clock, it read twice what it was)
		if ( boat.speed > 0.05 ) body.bv = r2( boat.speed );
		body.f = this._fitted(); // (and what's fitted on her, her paint)
		if ( app.boat.seated && ! p.riding ) body.kw = app.boat.sent; // (a kayak: her stroke, and whether she's over, with you in the water beside her)
		// (M16) what's out of her: the spread, the kite, her pool of light; her name every so often
		const rigs = app.game.rigs;
		if ( rigs ) {

			const rl = spreadWire( rigs.lines ), kt = kiteWire( rigs.kite );
			if ( rl ) body.rl = rl;
			if ( rl ) body.sg = gearCode( rigs.spreadGear ); // ((M21) the rods and reels in her holders)
			if ( kt ) body.kt = kt;

		}

		const under = app.game.underOn;
		if ( under > 0.01 ) body.U = r2( under );
		this._nameN = ( ( this._nameN || 0 ) + 1 ) % NAME_EVERY;
		const named = this._nameN === 0 && app.game.state && app.game.state.fleet && app.game.state.fleet[ app.boat.id ];
		if ( named && named.name ) body.Nm = named.name;
		if ( p.riding ) body.R = p.boat.owner;
		// (M16) your job aboard (Crew.js), and at someone else's helm, the lever and the wheel
		if ( this.crew.job === 'tower' || ( m === 'h' && p.atHelm?.upper ) ) body.J = 1; // (at the tower's helm: their job's still the helm, Crew's)
		else if ( this.crew.job === 'chair' ) body.J = 2;
		if ( p.riding && m === 'h' ) body.c = [ r2( p.boat.throttle ), r2( p.boat.steer ) ];
		if ( body.B && this.app.searchlight ) body.S = 1; // (your boat's searchlight is on)
		if ( app.localLights && app.localLights.flashlight.on ) body.T = 1; // ((M16) your flashlight's on: the turtles mind it)
		// ((M14) her deck floodlights' lenses, as lit as yours are: fitted, and as dark as it is)
		const flood = app.game.floodsOn;
		if ( flood > 0 ) body.L = r2( flood );
		if ( body.B && ( boat.anchor || boat.moored || boat.stake ) ) body.A = 1; // (it's at anchor or moored: its lamps say so. (M19) Or staked)
		// (the engine's revs: what the others hear. (M16) Whoever's at her helm, you or one of them; riding, not yours)
		const running = boat.driven && ! p.riding;
		if ( running ) body.E = r2( boat.rpm );
		// ((M19) her mate has her helm: game/rigs/Mate.js. (M21) Or he's aboard, in her cockpit: 2)
		const mt = app.game.mate ? app.game.mate.wire() : 0;
		if ( body.B && mt ) body.Mt = mt;
		// ((M22) and what he's been told, for those riding along: crew/Hands.js)
		const od = body.B && ! p.riding && app.game.hands ? app.game.hands.wire() : null;
		if ( od ) body.Od = od;
		// (M10) the starter turning her over (1; 2: it'll catch), heard by whoever's aboard
		const crank = running && this.app.game ? this.app.game.hull.crank : 0;
		if ( crank ) body.K = crank;
		// (M11) her hull as it's heard aboard (App.hullHeard: the bilge, the pump, the keel scraping, her wear,
		// how hard she's working), for whoever rides along: while you're aboard and there's something to hear
		if ( body.B && ! p.riding && ( m === 'd' || m === 'h' ) && this.app.game ) {

			const h = this.app.hullHeard();
			if ( h.flood > 0.005 || h.pump || h.scrape > 0.3 || h.motion > 0.05 ) body.H = [ r2( h.flood ), h.pump ? 1 : 0, r2( h.scrape ), r2( h.wear ), r2( h.motion ) ];

		}
		if ( m === 'd' ) body.D = [ r2( p.deckPos.x ), r2( p.deckPos.y ), r2( p.deckPos.z ) ];
		// ((guest work) her traps stacked on her deck, and the work at her rail: TrapWork.wire)
		if ( body.B && ! p.riding && app.game.traps ) {

			const tw = app.game.traps.wire();
			if ( tw ) Object.assign( body, tw );

		}

		// (M12) what her dash reads that a rider can't work out where they are: her fuel (a share), whether she
		// has Marta's fish finder, and the fish it shows; while you're aboard her
		if ( body.B && ! p.riding && ( m === 'd' || m === 'h' ) && this.app.game ) {

			const g = this.app.game, st = g.state;
			body.F = [ r2( st.fuelL / st.stats.fuelL ), st.stats.finder ? 1 : 0, r2( g._sonar ? g._sonar.fish : 0 ) ];

		}

		return body;

	}

	// ---- per frame

	// before the player: where everyone is now; the boat you're riding in; someone's boat to board
	track( dt ) {

		const app = this.app, p = app.player;
		if ( app._started ) this._awayBoats( dt );
		const now = performance.now() / 1000;
		for ( const o of this.others.values() ) {

			o.cur = now - o.last < ( p.riding && p.boat.owner === o.person.id ? Math.max( this.stale, STALE_ABOARD ) : this.stale ) ? this._at( o, now - DELAY ) : null;
			// (their boat on your sea, and everyone aboard her with it; a swimmer and a bobber too)
			const c = o.cur;
			if ( c && app.waves ) {

				floatBoat( c.boat, app.waves );
				if ( c.mode === 'swim' && c.water !== null ) c.pos.y += app.waves.heightAt( c.pos.x, c.pos.z ) - c.water;
				if ( c.bobber && c.bobberWater !== null ) c.bobber.y += app.waves.heightAt( c.bobber.x, c.bobber.z ) - c.bobberWater;

			}
			// how fast their boat goes (for its sound)
			const bp = o.cur && o.cur.boat && o.cur.boat.pos;
			if ( bp && o._boatAt && dt > 0 ) o.boatSpeed += ( bp.distanceTo( o._boatAt ) / dt - o.boatSpeed ) * ( 1 - Math.exp( - dt * 4 ) );
			if ( bp ) ( o._boatAt || ( o._boatAt = new Vector3() ) ).copy( bp );
			else o._boatAt = null;
			o.boatSpeed = o.boatSpeed || 0;
			if ( c ) this._berth( o, c );

		}

		this._crewHelm( dt );
		// ((guest work) her tackle and bait are only yours to work while you're aboard her: a new boat's sent anew)
		const rigs = app.game && app.game.rigs;
		if ( rigs && rigs.boatKit && ( ! p.riding || p.boat.owner !== rigs.boatKitFrom ) ) rigs.boatKit = null;
		// riding: their boat's pose (gone, or they left: in the water where it was)
		if ( p.riding ) {

			const o = this.others.get( p.boat.owner );
			// ((M15) her owner's pose, or with them away, where she lies on your sea)
			// ((M16) if she's still the boat you got on)
			const same = ! o || ! o.cur || ! o.cur.boat || o.cur.boatId === p.boat.model.id;
			const frame = same ? ( o && o.cur && ( o.cur.drawn || o.cur.boat ) ) || this._awayFrame( p.boat.owner ) : null;
			// ((M16) a kayak gone over has nowhere to ride: in the water with her owner)
			if ( frame && o && o.cur && o.cur.kw && o.cur.kw[ 4 ] && p.mode === 'deck' ) {

				p.exitBoat( null, 1 );
				app.game.toast( `${ o.person.name }'s kayak's gone over`, 2600 );

			} else if ( frame ) {

				p.boat.follow( frame, dt );
				// ((v2.7.1) gone over: her owner's game rights her and brings her in (Game.updateCapsize), you aboard with her)
				const over = _overUp.set( 0, 1, 0 ).applyQuaternion( frame.quat ).y < 0;
				if ( over && ! this._overSaid ) app.game.toast( `${ o ? `${ o.person.name }'s` : 'The' } boat has gone over`, 3200 );
				this._overSaid = over;
				// ((M16) as she's fitted, and all of her if she's only now here whole)
				if ( o && o.cur && o.cur.boat && this.copies.aboard( o.cur.boatId ) ) this._walkOn( p.boat, this._nearModel( o, o.cur.boatId ), o.cur.boatId, o.cur.fit );
				// ((guest work) her stacked traps take room on her deck, as they do on her owner's)
				if ( o && o.cur && o.cur.boatId === 'lobster' && p.boat.base ) p.boat.model = stackedOn( perched( p.boat.base ), o.cur.ts | 0 );
				this._helmFree( p.boat, o );
				if ( p.mode === 'boat' && ! p.boat.helmFree ) {

					p.leaveHelm();
					app.game.toast( o && o.cur && o.cur.mode === 'helm' ? `${ o.person.name } has the helm` : 'She has no skipper aboard', 2600 );

				}

			} else {

				const towed = this.boats[ p.boat.owner ], name = o ? o.person.name : towed ? towed.n : 'their';
				if ( p.mode === 'boat' ) p.leaveHelm();
				if ( p.mode === 'deck' ) p.exitBoat( null, 1 );
				else p.unride();
				app.game.toast( towed && towed.tow ? `Marta's towed ${ name }'s boat in` : `${ name === 'their' ? 'The' : name + '\'s' } boat has gone`, 2600 );

			}

		}

		// ((M17) coming back aboard someone else's, once she's here)
		if ( this._rejoin ) this._rejoinStep( p );

		// next to the boat of someone aboard it: board theirs (at the dock, theirs before yours)
		p.rideOffer = null;
		if ( ! p.riding && ( p.mode === 'walk' || p.mode === 'swim' ) ) {

			let best = Infinity;
			for ( const o of this.others.values() ) {

				const c = o.cur;
				if ( ! c || ! c.boat || ( c.mode !== 'deck' && c.mode !== 'helm' ) || c.ride ) continue;
				// ((M16) once she's built: it's her deck you'd walk)
				const frame = c.drawn || c.boat;
				if ( Math.hypot( frame.pos.x - p.position.x, frame.pos.z - p.position.z ) > sizeOf( c.boatId ).length + 8 ) continue;
				// ((M16) all of her, on a phone: you don't board a deck that isn't drawn)
				if ( ! this.copies.aboard( c.boatId ) ) continue;
				const model = this._nearModel( o, c.boatId );
				if ( ! model ) continue;
				// ((M17) from the water, at her ladder if she has one, as near as you'd be to climb it: Vessel.boardFrom, as she's fitted)
				const M = perched( this.copies.walked( model, c.boatId, c.fit ) ), from = M.boardFrom && M.boardFrom( p.mode );
				_bp.copy( from ? from.at : M.boardPoint ).applyQuaternion( frame.quat ).add( frame.pos );
				const d = Math.hypot( _bp.x - p.position.x, _bp.z - p.position.z );
				if ( d > ( from ? from.reach : BOARD_REACH ) || Math.abs( _bp.y - p.position.y ) > 3.2 || d > best ) continue;
				best = d;
				if ( ! o.theirBoat ) o.theirBoat = new TheirBoat( o.person.id, M );
				this._walkOn( o.theirBoat, model, c.boatId, c.fit );
				o.theirBoat.follow( frame, 0 );
				p.rideOffer = { name: o.person.name, boat: o.theirBoat, text: from ? from.text : null };

			}

			// ((M15) and an anchored boat with nobody home: aboard to fish off her, and nothing more. You ride her as
			// you ride anyone's: no helm, and your catch in your own hold)
			for ( const [ id, a ] of this.away ) {

				if ( ! a.boat || ! a.boat.visible || ! a.r.a ) continue;
				const f = a.frame, model = a.boat.userData.model, M = perched( this.copies.walked( model, a.boat.userData.type, a.r.f ) ), from = M.boardFrom && M.boardFrom( p.mode );
				_bp.copy( from ? from.at : M.boardPoint ).applyQuaternion( f.quat ).add( f.pos );
				const d = Math.hypot( _bp.x - p.position.x, _bp.z - p.position.z );
				if ( d > ( from ? from.reach : BOARD_REACH ) || Math.abs( _bp.y - p.position.y ) > 3.2 || d > best ) continue;
				if ( ! this.copies.aboard( a.boat.userData.type ) ) continue;
				best = d;
				if ( ! a.theirBoat ) a.theirBoat = new TheirBoat( id, M );
				this._walkOn( a.theirBoat, a.boat.userData.model, a.boat.userData.type, a.r.f );
				const boat = a.theirBoat;
				boat.follow( f, 0 );
				p.rideOffer = { name: a.r.n || 'someone', boat, text: from ? from.text : null };

			}

		}

	}

	update( dt ) {

		const app = this.app;
		if ( ! app.game.hud ) return; // (the HUD comes with the game's first frame)
		this._quiet();
		this._sendT += dt;
		if ( this.others.size && this._sendT >= ( this._inSight() ? SEND : SEND_FAR ) ) {

			this._sendT = 0;
			this.session.send( 'p', this._mine() );

		}

		// ((M14) the host's clouds and whale, for everyone else's to follow)
		this._worldT += dt;
		if ( this.others.size && this.session.isHost && this._worldT >= WORLD_S ) {

			this._worldT = 0;
			this.session.send( 'world', this._world() );

		}

		this._keepBoats( dt );
		this.flats.update( dt );
		// ((M17) a set given to Marta before the tray was the group's: into it, once, if there's none there)
		const shells = app.game.state && app.game.state.shells;
		if ( this._trayRead && ! this._trayKept && shells ) {

			this._trayKept = true;
			if ( ! this.tray && shells.wall !== null ) this.layTray( shells.wall );

		}

		this._liveBoats = 0;
		this.crew.update( dt );
		if ( this.others.size ) this._kits( dt );
		this.box.update( dt );
		this._tidy( dt );
		this._speckBoats();
		if ( ! this.others.size ) return;
		const cam = app.camera.position;
		// the nearest few are drawn (the device's budget; the boat you're riding in, always)
		const list = [];
		const riding = app.player.riding ? this.others.get( app.player.boat.owner ) : null;
		for ( const o of this.others.values() ) {

			if ( ! o.mapped && app.game.minimap ) {

				o.mapped = true;
				app.game.minimap.addPlayer( o.person.id, { name: o.person.name, color: o.person.color, pos: () => o.cur ? { x: o.cur.pos.x, z: o.cur.pos.z } : null } );

			}

			if ( o.cur ) list.push( o );

		}

		list.sort( ( a, b ) => a.cur.pos.distanceToSquared( cam ) - b.cur.pos.distanceToSquared( cam ) );
		// (the nearest, as far as they could be seen. (M15) You can be a long way apart out there)
		const see = this.limits.see * this.limits.see, person = PERSON_SEE * PERSON_SEE;
		const show = new Set( list.filter( ( o ) => o === riding || o.cur.pos.distanceToSquared( cam ) < person ).slice( 0, this.limits.avatars ) );
		for ( const o of show ) if ( o.look && o.wearing !== o.look ) this._wear( o, o.look );
		// ((M16) those past the device's few, in sight: a stand-in)
		// ((M16) there's the one cradle in Marta's yard: with yours on it, yours is what's on it here, as your berth's yours at her dock.
		// (M17) Theirs is on the yard's second (_berth); only one past that, with the second taken, isn't drawn on yours)
		const cradle = app.boatCtl.hauled ? app.boatCtl.position : null;
		const seen = list.filter( ( o ) => o.cur.boat && ( o.cur.drawn || o.cur.boat ).pos.distanceToSquared( cam ) < see && ! ( cradle && ! o.spot && o.cur.boat.pos.distanceToSquared( cradle ) < 9 ) );
		const boats = new Set( seen.slice( 0, this.limits.boats ) );
		if ( riding && riding.cur && riding.cur.boat ) boats.add( riding );
		this._liveBoats = boats.size;
		for ( const o of this.others.values() ) {

			this._place( o, show.has( o ) && this.ready, boats.has( o ), seen.includes( o ), dt );
			if ( o.horn && this._hornAt( o ) ) this.app.audio.hornMove( o.horn, _bp ); // (their horn moves with their boat)

		}

		this._names();
		this.spread.update( this.others );

	}

	// ---- (M16) someone riding with you asks for a rod that's gone off in your holder: it's theirs, with the fish on it, while it's on
	_rodAsked( b, from ) {

		const o = this.others.get( from ), rigs = this.app.game.rigs;
		if ( ! o || ! b || b.to !== this.me.id || ! o.cur || o.cur.ride !== this.me.id ) return;
		const L = rigs.lines.find( ( x ) => x.on && lineCode( x.spot ) === b.c );
		if ( ! L || this.app.game.fight ) return;
		rigs.lines.splice( rigs.lines.indexOf( L ), 1 );
		// ((guest work) her rod, on her tackle: t)
		this.session.send( 'rodIs', { to: from, s: L.on.species, k: r2( L.on.kg ), b: L.bait, l: r2( L.len ), p: [ r2( L.p.x ), r2( L.p.y ), r2( L.p.z ) ], w: L.on.place, a: [ r2( L.on.at.x ), r2( L.on.at.z ) ], m: rigs.stats.spoolM, e: L.on.leader, t: rigs.kitOf() } );
		this.app.game.toast( `${ o.person.name } has the rod`, 2600 );

	}

	_rodGiven( b, from ) {

		const app = this.app, p = app.player, g = app.game;
		if ( ! b || b.to !== this.me.id || ! p.riding || p.boat.owner !== from || p.mode !== 'deck' || g.fight || ! FISH[ b.s ] ) return;
		if ( ! Number.isFinite( b.k ) || ! Number.isFinite( b.l ) || ! Array.isArray( b.p ) || ! b.p.every( Number.isFinite ) || ! Array.isArray( b.a ) || ! b.a.every( Number.isFinite ) ) return;
		const kit = g.rigs.constructor.cleanKit( b.t );
		g.rigs.takeLine( { p: new Vector3( b.p[ 0 ], b.p[ 1 ], b.p[ 2 ] ), len: b.l, bait: BAITS[ b.b ] ? b.b : null, on: { species: b.s, kg: b.k, place: b.w, at: { x: b.a[ 0 ], z: b.a[ 1 ] }, leader: typeof b.e === 'string' ? b.e : undefined } }, Number.isFinite( b.m ) ? b.m : g.rigs.stats.spoolM, kit ? kit.t : null );
		const name = this.others.get( from )?.person.name || 'Her owner';
		app.game.toast( `${ name }'s rod · ${ name }'s reel, drag and line${ kit && kit.t.standUp ? ', a stand-up rig' : '' }`, 2600 );

	}

	// ---- (guest work) riding with her owner aboard: her rods and her traps

	// whose boat you're aboard, with them aboard her too and here (their game runs her gear), or null
	skipper() {

		const p = this.app.player;
		if ( ! p.riding || p.mode !== 'deck' ) return null;
		const o = this.others.get( p.boat.owner ), c = o && o.cur;
		return c && c.boat && ( c.mode === 'deck' || c.mode === 'helm' ) && ! c.ride && c.boatId === p.boat.model.id ? o : null;

	}

	// (guest work) their flashlight, as they hold it at their right hand, ahead of them and a little down: its lens glaring
	// when it points at you, its beam in the night air and its light on what it meets. A boat's searchlight's lamp and light
	// (BoatLamps: the same shaders, nothing new to build), half its size, with a hand torch's throw (LocalLights' own)
	_torch( o, on ) {

		if ( ! on ) {

			if ( o.torch && o.torch.spot ) o.torch.set( { spot: false } );
			return;

		}

		if ( ! o.torch ) {

			const lamp = o.torch = new BoatLamps( TORCH ), fl = this.app.localLights.flashlight;
			const light = lamp.addLight( this.app.localLights );
			Object.assign( light, { intensity: fl.intensity, range: fl.range, cosInner: fl.cosInner, cosOuter: fl.cosOuter, kind: 'flashlight' } );
			light.color.copy( fl.color );
			lamp.group.scale.setScalar( 0.5 );
			this.app.scene.add( lamp.group );

		}

		// (at their right hand, a little ahead: their figure's frame, its +z ahead of them)
		const g = o.avatar.group;
		o.torch.group.position.copy( _torchAt ).applyMatrix4( g.matrixWorld );
		o.torch.group.quaternion.copy( g.quaternion );
		o.torch.set( { spot: true } );

	}

	// at her helm, riding along: her searchlight as her owner's poses have it ({ on }), or null if she has none
	theirSearchlight() {

		const p = this.app.player, o = p.riding ? this.others.get( p.boat.owner ) : null;
		const M = o && o.boat ? o.boat.userData.model : p.riding ? p.boat.model : null;
		return M && M.searchlight && o && o.cur ? { on: !! o.cur.spot } : null;

	}

	// asked of her owner's game ({ k, ... }: 'line', 'in', 'take', 'give', 'chum', 'spot')
	askRig( body ) {

		const p = this.app.player;
		if ( ! p.riding ) return;
		this.session.send( 'rig', Object.assign( { to: p.boat.owner }, body ) );

	}

	// one of her bait off your hook, back to her owner
	giveBack( b ) {

		if ( BAITS[ b ] ) this.askRig( { k: 'give', b } );

	}

	// your chum slick, for everyone's fish ({ x, z, seed })
	slick( S ) {

		if ( this.others.size ) this.session.send( 'slick', { x: r2( S.x ), z: r2( S.z ), s: r2( S.seed ), at: Date.now() } );

	}

	// her tackle and bait, sent to whoever's riding with you: on boarding, and again as they change (every second's look)
	_kits( dt ) {

		this._kitT = ( this._kitT || 0 ) + dt;
		if ( this._kitT < 1 ) return;
		this._kitT = 0;
		const p = this.app.player, aboard = ( p.mode === 'deck' || p.mode === 'boat' ) && ! p.riding;
		let kit = null, wire = null;
		for ( const o of this.others.values() ) {

			if ( ! aboard || ! o.cur || o.cur.ride !== this.me.id ) {

				o.kitSent = null;
				continue;

			}

			if ( ! kit ) {

				kit = this.app.game.rigs.kitOf();
				wire = JSON.stringify( kit );

			}

			if ( o.kitSent === wire ) continue;
			o.kitSent = wire;
			this.session.send( 'kit', { to: o.person.id, k: kit } );

		}

	}

	_kitGiven( b, from ) {

		const p = this.app.player, rigs = this.app.game && this.app.game.rigs;
		if ( ! rigs || ! b || b.to !== this.me.id || ! p.riding || p.boat.owner !== from ) return;
		rigs.boatKit = rigs.constructor.cleanKit( b.k );
		rigs.boatKitFrom = from;
		if ( rigs.boatRig() ) rigs.fitBoatBait();

	}

	// what someone riding with you asks of her (her rods, her searchlight); they're told how it went ('rigIs')
	_rigAsked( b, from ) {

		const o = this.others.get( from ), app = this.app, g = app.game, p = app.player;
		if ( ! o || ! g || ! b || b.to !== this.me.id || ! o.cur || o.cur.ride !== this.me.id ) return;
		const say = ( t, more ) => this.session.send( 'rigIs', Object.assign( { to: from, k: b.k, t: t || null }, more ) );
		const name = o.person.name, r = g.rigs;
		// (a bait given back's yours again whatever: it was yours)
		if ( b.k === 'give' ) {

			if ( BAITS[ b.b ] ) g.state.returnBait( b.b );
			return;

		}

		if ( ! ( ( p.mode === 'deck' || p.mode === 'boat' ) && ! p.riding ) || app.boatCtl.moored ) {

			say( `${ this.me.name || 'She' }'s not aboard her`, { ok: false, b: b.b } );
			return;

		}

		if ( b.k === 'line' ) {

			const out = r.letOut( b.b, name, b.l ); // ((v2.7.1) b.l: the leader they've tied on, from a game that says)
			say( out.said, { ok: out.ok } );

		} else if ( b.k === 'in' ) {

			r.bringIn( name );
			say( 'Bringing the lines in' );

		} else if ( b.k === 'take' ) {

			const ok = BAITS[ b.b ] ? r.lend( b.b ) : false;
			say( ok ? null : `${ this.me.name || 'She' }'s out of ${ BAITS[ b.b ] ? BAITS[ b.b ].short : 'that' }`, { ok, b: b.b } );

		} else if ( b.k === 'chum' ) {

			const ok = r.chumFor( b.x, b.z, name );
			say( ok ? 'Chum over the side · the slick\'s drifting off · cast down it' : 'No chum aboard', { ok } );

		} else if ( b.k === 'spot' && app.boat.searchlight && o.cur.mode === 'helm' ) {

			app.searchlight = ! app.searchlight;
			g.toast( `${ name } switched the searchlight ${ app.searchlight ? 'on' : 'off' }`, 2000 );
			say( app.searchlight ? 'Searchlight on' : 'Searchlight off' );

		}

	}

	_rigSaid( b, from ) {

		const g = this.app.game, p = this.app.player;
		if ( ! g || ! b || b.to !== this.me.id || ! p.riding || p.boat.owner !== from ) return;
		if ( b.k === 'take' ) g.rigs.given( b.b, !! b.ok, b.t );
		else if ( b.t ) g.toast( b.t, 2600 );

	}

	// ---- (M16) each boat as the boat she is

	// what's drawn of a boat (holder: an other's, or an away boat's entry): full, a copy of her once she's built, with a
	// stand-in until then; or just the stand-in; on false, nothing -> the copy, or null
	_showBoat( h, id, frame, on, full, bare = false ) {

		const C = this.copies, app = this.app;
		let boat = h.boat;
		if ( boat && ( boat.userData.type !== id || boat.userData.gen !== C.gen( id ) ) ) {

			C.drop( boat );
			boat = h.boat = null;

		}

		if ( on && full && ! boat ) boat = h.boat = C.make( id );
		if ( boat ) {

			const show = on && full;
			boat.visible = show;
			if ( show ) {

				h.boatIdle = 0;
				boat.position.copy( frame.pos );
				boat.quaternion.copy( frame.quat );
				C.near( boat, frame.pos.distanceToSquared( app.camera.position ) < NEAR_ALL * NEAR_ALL );

			} else boat.userData.lamps.set( { spot: false } ); // (its searchlight's light too)

		}

		const stand = on && ! ( boat && full );
		// ((M17) as she's fitted: no tower or T-top if she hasn't one)
		if ( h.stand && ( h.standId !== id || h.standBare !== bare ) ) {

			app.scene.remove( h.stand );
			h.stand = null;

		}

		if ( stand && ! h.stand ) {

			h.stand = C.standIn( id, bare );
			h.standId = id;
			h.standBare = bare;
			app.scene.add( h.stand );

		}

		if ( h.stand ) {

			h.stand.visible = stand;
			if ( stand ) {

				h.stand.position.copy( frame.pos );
				h.stand.quaternion.copy( frame.quat );

			}

		}

		return boat && on && full ? boat : null;

	}

	// what's on your boat and her paint, as the others are told it
	_fitted() {

		const app = this.app, st = app.game && app.game.state;
		if ( ! st ) return undefined;
		const rec = st.fleet && st.fleet[ app.boat.id ];
		// ((M17) and how she is just now that a copy shows: the console's ladder down)
		return fitWire( app.boat.id, st.stats, rec && rec.paint, app.boat.fitNow ? app.boat.fitNow() : null );

	}

	// the boat they'd be on is hers as she's fitted there
	_walkOn( boat, model, id, f ) {

		const w = this.copies.walked( model, id, f );
		if ( boat.base === w ) return;
		boat.base = w;
		boat.model = perched( w );

	}

	_dropBoat( h ) {

		if ( h.boat ) this.copies.drop( h.boat );
		if ( h.stand ) this.app.scene.remove( h.stand );
		h.boat = h.stand = null;

	}

	// a boat you might board, if she's in the device's few: what she's built with, if she is (asked for if she's not)
	_nearModel( o, id ) {

		return o.boat && o.boat.userData.type === id ? o.boat.userData.model : this.copies.model( id );

	}

	// a copy nobody's seen for a minute is let go, and a type with no copies a minute after
	_tidy( dt ) {

		this._tidyT += dt;
		if ( this._tidyT < 1 ) return;
		const t = this._tidyT;
		this._tidyT = 0;
		const p = this.app.player;
		if ( p.riding ) this.copies.want( p.boat.model.id );
		for ( const h of [ ...this.others.values(), ...this.away.values() ] ) if ( h.boat && ! h.boat.visible ) {

			h.boatIdle = ( h.boatIdle || 0 ) + t;
			if ( h.boatIdle > 60 ) {

				this.copies.drop( h.boat );
				h.boat = null;

			}

		}

		this.copies.tidy( t );

	}

	// Everyone's boat is at the same place at the dock on their own screen: on yours theirs lies at a spare berth for as
	// long as she's about it, let go as she leaves (Berths.js). In c.drawn: where she's drawn
	// (M17) As many as the stem holds; a visitor's kayak on the sand where yours lies, beside it; one on her cradle in Marta's
	// yard while yours is on it, on the yard's second; and leaving the stem, round the head, not through it
	_berth( o, c ) {

		const b = c.boat;
		if ( ! b ) return;
		const app = this.app, p = b.pos;
		if ( o.spot && o.spotId !== c.boatId ) this._unberth( o ); // (a spot's for the boat she was)
		if ( ! o.spot ) this._takeBerth( o, c );
		c.drawn = b;
		const S = o.spot;
		if ( ! S ) return;
		const d = c._drawn || ( c._drawn = { pos: new Vector3(), quat: new Quaternion(), water: null } ), size = sizeOf( c.boatId );
		if ( S.kind === 'yard' ) {

			// (on her blocks till she's put back in: then she's where her pose has her)
			if ( ! inTheYard( c.boatId, p.x, p.z ) ) return this._unberth( o );
			d.pos.set( p.x + S.x - o.berthFrom.x, p.y + S.rise, p.z + S.z - o.berthFrom.z );
			d.quat.setFromAxisAngle( _up, o.berthTurn ).multiply( b.quat );
			c.drawn = d;
			return;

		}

		const k = berthShare( Math.hypot( p.x - o.berthFrom.x, p.z - o.berthFrom.z ) );
		if ( k <= 0 ) return this._unberth( o );
		if ( S.kind === 'stem' ) {

			laidAt( _at3, p, o.berthFrom, S, o.berthTurn, 1, SWING );
			leaving( d.pos, _at3, p, S, size, k );

		} else laidAt( d.pos, p, o.berthFrom, S, o.berthTurn, k );

		// (on the sea where she's drawn, or on the sand)
		const T = app.terrainData, sea = G.seaLevel.value;
		d.pos.y = p.y;
		if ( S.kind === 'sand' && T && T.heightAt( p.x, p.z ) > sea ) d.pos.y += T.heightAt( d.pos.x, d.pos.z ) - T.heightAt( p.x, p.z );
		else if ( app.waves ) d.pos.y += app.waves.heightAt( d.pos.x, d.pos.z ) - app.waves.heightAt( p.x, p.z );
		d.quat.setFromAxisAngle( _up, o.berthTurn * k ).multiply( b.quat );
		c.drawn = d;

	}

	// a place of her own on your screen, if she's where yours would be: at the pier head, on the sand where your kayak lies, or on
	// her cradle in the yard with yours on it
	_takeBerth( o, c ) {

		const app = this.app, T = app.terrainData, p = c.boat.pos, id = c.boatId;
		if ( ! T ) return;
		const dock = atDock( p.x, p.z ), sand = ! dock && onTheSand( id, p.x, p.z, this._sandRest || ( this._sandRest = ashoreOf( 'kayak', T ).position ) );
		const yard = ! dock && ! sand && inTheYard( id, p.x, p.z ) && this._yardMine( id );
		if ( ! dock && ! sand && ! yard ) return;
		const held = this._berths || ( this._berths = new Set() ), taken = [ ...held ];
		// ((M19) a third of her kind in the yard where yours is: the yard's third cradle)
		const S = dock ? stemBerth( taken, sizeOf( id ), ( x, z ) => T.heightAt( x, z ) ) : sand ? sandBerth( taken, T ) : spareYard( id, T, taken.filter( ( t ) => t.kind === 'yard' && t.id === id ).length );
		if ( ! S ) return;
		S.id = id;
		held.add( S );
		o.spot = S;
		o.spotId = id;
		o.berth = this._berthN = ( this._berthN || 0 ) + 1; // (for the checks: she has one)
		o.berthFrom = { x: p.x, z: p.z };
		_bow.set( 0, 0, 1 ).applyQuaternion( c.boat.quat );
		o.berthTurn = ( S.heading || 0 ) - Math.atan2( _bow.x, _bow.z );

	}

	_unberth( o ) {

		if ( o.spot && this._berths ) this._berths.delete( o.spot );
		o.spot = null;
		o.berth = 0;

	}

	// is one of yours on her cradle in the yard? (the one you're in, hauled out, or one you own lying there)
	_yardMine( id ) {

		const st = this.app.game && this.app.game.state;
		if ( ! st || ! st.fleet || ! st.fleet[ id ] ) return false;
		return st.boat === id ? !! st.hauled : !! st.fleet[ id ].hauled;

	}

	// (M17) a boat of theirs on her cradle in the yard, where the village has no blocks for her (the lobster boat's own cradle
	// has): blocks and stands of her own under her copy, in the props' program
	_blocks( o, c, on ) {

		const S = o.spot, p = c && c.boat && c.boat.pos;
		const yard = on && !! p && ( ( S && S.kind === 'yard' ) || ( c.boatId !== 'lobster' && inTheYard( c.boatId, p.x, p.z ) ) );
		if ( ! yard ) {

			if ( o.blocks ) o.blocks.visible = false;
			return;

		}

		const app = this.app, f = c.drawn || c.boat, key = `${ c.boatId }:${ S && S.kind === 'yard' ? 'spare' : 'hers' }`;
		if ( ! o.blocks || o.blocksKey !== key ) {

			this._dropBlocks( o );
			const T = app.terrainData, size = sizeOf( c.boatId ), q = f.quat, at = f.pos.clone();
			const ground = ( x, z ) => {

				_bp.set( x, 0, z ).applyQuaternion( q ).add( at );
				return T.heightAt( _bp.x, _bp.z );

			};

			// (her keel where her owner's game has her, on blocks a third of a metre over the highest ground under her: yardPose)
			let under = - Infinity;
			for ( let k = - size.length / 2; k <= size.length / 2; k += 0.5 ) under = Math.max( under, ground( 0, k ) );
			const g = cradleGeometry( c.boatId, { ...size, draft: MathUtils.clamp( at.y - under - 0.35, 0.1, 2 ) }, at.y, ground );
			o.blocks = new Mesh( g, this.copies.propMaterial() );
			o.blocks.name = 'yardBlocks';
			o.blocksKey = key;
			app.scene.add( o.blocks );

		}

		o.blocks.visible = true;
		o.blocks.position.copy( f.pos );
		o.blocks.quaternion.copy( f.quat );

	}

	_dropBlocks( o ) {

		if ( ! o.blocks ) return;
		this.app.scene.remove( o.blocks );
		o.blocks.geometry.dispose();
		o.blocks = null;

	}

	// Someone riding with you at your helm, with you aboard and away from it: she runs on their lever and wheel. You come
	// to it, or go ashore, and it's yours again (Player.takeHelm; exitBoat's stopped her)
	_crewHelm( dt ) {

		const p = this.app.player, b = this.app.boatCtl, me = this.me.id;
		let hand = null;
		if ( p.mode === 'deck' && ! p.riding ) for ( const o of this.others.values() ) {

			const c = o.cur;
			if ( c && c.ride === me && c.mode === 'helm' && c.helm && ( ! hand || o.person.id < hand.person.id ) ) hand = o;

		}

		if ( hand ) {

			if ( this._handed !== hand ) {

				b.driven = true;
				b.moored = false;
				this.app.game.toast( `${ hand.person.name } has your helm`, 2600 );

			}

			b.setInput( hand.cur.helm[ 0 ], hand.cur.helm[ 1 ], dt );

		} else if ( this._handed && p.mode === 'deck' && ! p.riding ) {

			b.driven = false;
			b.throttle = 0;

		}

		this._handed = hand;

	}

	// is her helm yours to take? Her owner aboard and away from it, and nobody before you at it
	_helmFree( boat, o ) {

		boat.helmFree = false;
		const c = o && o.cur;
		if ( ! c || c.mode !== 'deck' || c.ride ) return;
		for ( const other of this.others.values() ) {

			const k = other.cur;
			if ( k && k.ride === boat.owner && k.mode === 'helm' && other.person.id < this.me.id ) return;

		}

		boat.helmFree = true;

	}

	// (M16) the boats out past the fog, for Specks: everyone's, and those of the group whose owners are away
	_speckBoats() {

		const list = this._specks;
		list.length = 0;
		// ((M17) f: what's fitted on her, so a sportfisher without her tower shows as one: Specks, airOf)
		const add = ( holder, pos, quat, id, f ) => {

			_bow.set( 0, 0, 1 ).applyQuaternion( quat );
			list.push( { x: pos.x, y: pos.y, z: pos.z, id, f, yaw: Math.atan2( _bow.x, _bow.z ), holder } );

		};

		for ( const o of this.others.values() ) if ( o.cur && o.cur.boat ) add( o, o.cur.boat.pos, o.cur.boat.quat, o.cur.boatId, o.cur.fit );
		for ( const [ id, r ] of Object.entries( this.boats ) ) {

			if ( id === this.me.id || r.tow || this.others.get( id )?.cur?.boat ) continue;
			const a = this.away.get( id );
			if ( a && a.y !== null ) add( a, a.frame.pos, a.frame.quat, r.b, r.f );
			else if ( a && r.a ) add( a, _p.set( r.a[ 0 ], G.seaLevel.value, r.a[ 1 ] ), _qa.identity(), r.b, r.f );
			else if ( a ) {

				const s = this._driftSpot( a );
				add( a, _p.set( s.x, G.seaLevel.value, s.z ), _qa.setFromAxisAngle( _up, s.heading ), r.b, r.f );

			}

		}

		if ( ! list.length && ! this.specks ) return;
		if ( ! this.specks ) this.specks = new Specks( this.app );
		this.specks.update( list );

	}

	// (Salt Life) their speargun (their gun, from its level: gunModels): in their right hand as they swim,
	// along their facing, or toward the shaft out on its line; its bands drawn or slack; the shaft in the
	// gun or out, and the line to it
	_spear( o, c, g ) {

		const S = o.spear, app = this.app;
		const on = c.gun > 0 && c.mode === 'swim' && ! app.game.gun.holdBack;
		S.gun.visible = S.bands.visible = S.shaft.visible = on;
		S.line.visible = false;
		S.float.visible = false;
		if ( ! on ) return;
		if ( o.gunLevel !== c.gunLevel ) {

			o.gunLevel = c.gunLevel;
			o.gunModels = gunModels( gearStats( { ...defaultUpgrades(), speargun: c.gunLevel } ) );

		}

		const m = o.gunModels;
		if ( S.gun.geometry !== m.gun ) {

			S.gun.geometry = m.gun;
			S.shaft.geometry = m.shaft;
			S.shaft.material.uniforms.shaftHinge.value = m.hinge;

		}

		o.spearM = m.shaftM;
		o.avatar.hand( _hand );
		_d.set( 0, 0, 1 ).applyQuaternion( g.quaternion );
		const out = c.gun >= 3 && c.shaft;
		if ( out ) {

			_q.copy( c.shaft.tail ).sub( _hand );
			if ( _q.lengthSq() > 0.25 ) _d.copy( _q );

		}

		_d.normalize();
		_y.copy( _d );
		_z.copy( _up ).addScaledVector( _y, - _y.y );
		if ( _z.lengthSq() < 1e-6 ) _z.set( 0, 0, 1 );
		_z.normalize();
		_x.crossVectors( _y, _z ).normalize();
		_m.makeBasis( _x, _y, _z ).setPosition( _hand );
		S.gun.matrix.copy( _m );
		S.bands.matrix.copy( _m );
		setBands( S.bands.material.uniforms, m.lay, m.bands, c.gun === 1 ? [ 1, 1, 1, 1 ] : [ 0, 0, 0, 0 ] ); // ((M19) up to four)
		S.gun.material.uniforms.gunWraps.value = out ? 0 : 1;
		// ((M20) its flopper open with a fish on it: landed, or out on its float)
		S.shaft.material.uniforms.shaftFlopper.value = c.gun === 4 || ( out && c.float ) ? 1 : 0;
		if ( out ) {

			_y.copy( c.shaft.dir );
			_z.copy( _up ).addScaledVector( _y, - _y.y );
			if ( _z.lengthSq() < 1e-6 ) _z.set( 1, 0, 0 );
			_z.normalize();
			_x.crossVectors( _y, _z ).normalize();
			S.shaft.matrix.makeBasis( _x, _y, _z ).setPosition( c.shaft.tail );
			// the line from their muzzle's hook to the shaft's tail
			_tip.set( 0, m.lay.L - 0.03, m.lay.bottom ).applyMatrix4( S.gun.matrix );
			const L = S.line.material.uniforms;
			L.lineA.value.copy( _tip );
			L.lineB.value.copy( c.shaft.tail );
			L.lineCtl.value.copy( _tip ).lerp( c.shaft.tail, 0.5 ).y -= _tip.distanceTo( c.shaft.tail ) * 0.05;
			S.line.visible = true;
			// ((M20) a fish out on the blue-water gun's float line: its float, or floats, where their owner's ride, the line bowed
			// up to them, as their own game draws them)
			if ( c.float ) {

				if ( o.floats !== c.float.n ) {

					o.floats = c.float.n;
					S.float.geometry = floatGeometry( c.float.n );

				}

				placeFloats( S.float, c.float.at, _tip, performance.now() / 1000 );
				L.lineCtl.value.copy( c.float.at ).multiplyScalar( 2 ).sub( _p.copy( _tip ).add( c.shaft.tail ).multiplyScalar( 0.5 ) );
				S.float.visible = true;

			}

		} else S.shaft.matrix.copy( _m ).multiply( _mt.makeTranslation( 0, 0, m.lay.shaftZ ) );
		for ( const mesh of [ S.gun, S.bands, S.shaft ] ) mesh.matrixWorldNeedsUpdate = true;

	}

	// the pose at time t, eased between the two samples around it
	_at( o, t ) {

		const S = o.samples;
		if ( ! S.length ) return null;
		let i = S.length - 1;
		while ( i > 0 && S[ i ].time > t ) i --;
		const sa = S[ i ], sb = S[ Math.min( i + 1, S.length - 1 ) ];
		const f = sb === sa ? 0 : MathUtils.clamp( ( t - sa.time ) / ( sb.time - sa.time ), 0, 1 );
		const a = sa.body, b = sb.body, near = f < 0.5 ? a : b;
		const cur = o.state || ( o.state = {
			pos: new Vector3(), yaw: 0, mode: 'walk', speed: 0, rod: 0, tension: 0, ride: null,
			bobber: null, boat: null, deck: null, gun: 0, gunLevel: 0, shaft: null,
			_bobber: new Vector3(), _deck: new Vector3(), _boat: { pos: new Vector3(), quat: new Quaternion(), water: null },
			hull: null, _hull: { flood: 0, pump: false, scrape: 0, wear: 0, motion: 0 },
			dash: null, _dash: { fuel: 0, finder: false, fish: 0 },
			_shaft: { tail: new Vector3(), dir: new Vector3() },
		} );
		// a vector between two [ x, y, z ] (either may be missing: the other then)
		const lerp3 = ( out, A, B ) => {

			A = Array.isArray( A ) ? A : null;
			B = Array.isArray( B ) ? B : null;
			if ( ! A && ! B ) return null;
			A = A || B; B = B || A;
			return out.set( A[ 0 ] + ( B[ 0 ] - A[ 0 ] ) * f, A[ 1 ] + ( B[ 1 ] - A[ 1 ] ) * f, A[ 2 ] + ( B[ 2 ] - A[ 2 ] ) * f );

		};

		lerp3( cur.pos, a.p, b.p );
		// (a number in each, eased; else null)
		const lerp1 = ( A, B ) => typeof A === 'number' && typeof B === 'number' ? A + ( B - A ) * f : null;
		// (the sea's height where they swim, theirs: a swimmer's put as far under yours)
		cur.water = lerp1( a.w, b.w );
		cur.yaw = a.a + Math.atan2( Math.sin( b.a - a.a ), Math.cos( b.a - a.a ) ) * f;
		cur.mode = NAMES[ near.m ] || 'walk';
		cur.speed = ( a.v || 0 ) + ( ( b.v || 0 ) - ( a.v || 0 ) ) * f;
		cur.rod = near.r || 0;
		// ((M19) their fly rod, and a false cast: how far through which stroke, and the line in the air)
		cur.fw = Number.isFinite( near.fw ) && near.fw > 0 ? near.fw : 0;
		// ((M21) the rod, reel and line in their hands, and in their holders: null from a game that doesn't say)
		if ( near.gr !== cur.gr ) cur.gear = readGear( cur.gr = near.gr );
		if ( near.sg !== cur.sg ) cur.spreadGear = readGear( cur.sg = near.sg );
		cur.fp = Number.isFinite( near.fp ) ? MathUtils.clamp( near.fp, - 1, 1 ) : null;
		cur.fl = Number.isFinite( near.fl ) ? MathUtils.clamp( near.fl, 0, 30 ) : null;
		cur.ride = typeof near.R === 'string' ? near.R : null;
		// ((M16) which boat she is (a game that doesn't say: the lobster boat), their job aboard, the lever and wheel at another's helm)
		cur.boatId = isBoat( near.Y ) ? near.Y : 'lobster';
		cur.fit = Number.isInteger( near.f ) ? near.f : null;
		cur.kw = Array.isArray( near.kw ) && near.kw.length === 5 && near.kw.every( Number.isFinite ) ? near.kw : null;
		cur.spread = readSpread( near.rl );
		cur.kite = Array.isArray( near.kt ) && near.kt.length === 3 && near.kt.every( Number.isFinite ) ? near.kt : null;
		cur.under = MathUtils.clamp( Number( near.U ) || 0, 0, 1 );
		cur.twin = cur.fit !== null && !! fitStats( cur.boatId, cur.fit ).twin; // (her two outboards, for the sound)
		cur.job = near.J === 1 ? 'tower' : near.J === 2 ? 'chair' : null;
		cur.helm = Array.isArray( near.c ) && near.c.length === 2 && near.c.every( Number.isFinite ) ? [ MathUtils.clamp( near.c[ 0 ], - 1, 1 ), MathUtils.clamp( near.c[ 1 ], - 1, 1 ) ] : null;
		cur.spot = near.S === 1;
		cur.torch = near.T === 1;
		// ((guest work) her traps on her deck, the work at her rail, and whose it is)
		cur.ts = Number.isInteger( near.ts ) ? MathUtils.clamp( near.ts, 0, 8 ) : 0;
		// ((v2.8.0) how many of those are baited, and how many traps' worth of bait she has: a game from before it, none)
		cur.tv = Number.isInteger( near.tv ) ? MathUtils.clamp( near.tv, 0, cur.ts ) : 0;
		cur.tk = Number.isInteger( near.tk ) ? MathUtils.clamp( near.tk, 0, 99 ) : 0;
		cur.bv = Number.isFinite( near.bv ) ? Math.max( 0, near.bv ) : near.Y ? 0 : null; // (a game from before it: null)
		cur.tj = Array.isArray( near.tj ) ? near.tj : null;
		cur.tb = typeof near.tb === 'string' ? near.tb : null;
		cur.anchored = near.A === 1;
		cur.flood = MathUtils.clamp( Number( near.L ) || 0, 0, 1 ); // ((M14) her floodlights' lenses)
		cur.rpm = ( Number( a.E ) || 0 ) + ( ( Number( b.E ) || 0 ) - ( Number( a.E ) || 0 ) ) * f;
		cur.crank = near.K === 1 || near.K === 2 ? near.K : 0;
		cur.orders = near.Od ? ordersRead( near.Od ) : null;
		cur.mate = mateRead( near.Mt ); // ((M19) her mate at her helm. (M21) 'helm', 'cockpit' or null: aboard in her cockpit too)
		// (M11) her hull as the skipper hears it (none sent: nothing to hear)
		const H = Array.isArray( near.H ) && near.H.length === 5 && near.H.every( Number.isFinite ) ? near.H : null;
		cur.hull = H ? Object.assign( cur._hull, { flood: MathUtils.clamp( H[ 0 ], 0, 3 ), pump: H[ 1 ] === 1, scrape: Math.max( 0, H[ 2 ] ), wear: MathUtils.clamp( H[ 3 ], 0, 1 ), motion: MathUtils.clamp( H[ 4 ], 0, 1 ) } ) : null;
		// (M12) her dash's readings a rider can't work out (none sent: not aboard)
		const F = Array.isArray( near.F ) && near.F.length === 3 && near.F.every( Number.isFinite ) ? near.F : null;
		cur.dash = F ? Object.assign( cur._dash, { fuel: MathUtils.clamp( F[ 0 ], 0, 1 ), finder: F[ 1 ] === 1, fish: MathUtils.clamp( F[ 2 ], 0, 1 ) } ) : null;
		cur.tension = b.k || 0;
		cur.netting = near.Ln === 1; // ((M20) their landing net out)
		cur.bobber = lerp3( cur._bobber, a.b, b.b );
		// (and where their bobber floats, theirs)
		cur.bobberWater = cur.bobber && Array.isArray( a.b ) && Array.isArray( b.b ) ? lerp1( a.b[ 3 ], b.b[ 3 ] ) : null;
		cur.gun = near.g || 0;
		// ((M20) to the blue-water gun: it was held to the railgun's, so they saw a railgun)
		cur.gunLevel = MathUtils.clamp( near.gl | 0, 0, UPGRADES.speargun.levels.length - 1 );
		const Fa = Array.isArray( a.Gf ) && a.Gf.length === 4 && a.Gf.every( Number.isFinite ) ? a.Gf : null, Fb = Array.isArray( b.Gf ) && b.Gf.length === 4 && b.Gf.every( Number.isFinite ) ? b.Gf : null;
		cur.float = null;
		if ( Fa || Fb ) {

			const A = Fa || Fb, B = Fb || Fa;
			cur.float = cur._float || ( cur._float = { at: new Vector3(), n: 1 } );
			cur.float.at.set( A[ 0 ] + ( B[ 0 ] - A[ 0 ] ) * f, A[ 1 ] + ( B[ 1 ] - A[ 1 ] ) * f, A[ 2 ] + ( B[ 2 ] - A[ 2 ] ) * f );
			cur.float.n = MathUtils.clamp( B[ 3 ] | 0, 1, 4 );
			// (riding your sea there, as theirs rides theirs)
			const q = this.app.query;
			if ( q ) cur.float.at.y = q.heightAt( cur.float.at.x, cur.float.at.z, G.time.value ) + FLOAT.r * 0.3;

		}
		cur.net = MathUtils.clamp( near.n | 0, 0, NET_STATE.length - 1 );
		cur.netLevel = MathUtils.clamp( near.nl | 0, 0, 3 );
		cur.netDraw = Number.isFinite( b.nd ) ? b.nd : Number.isFinite( a.nd ) ? a.nd : 0;
		cur.netLen = Number.isFinite( b.nh ) ? b.nh : Number.isFinite( a.nh ) ? a.nh : NaN;
		const Ga = Array.isArray( a.G ) && a.G.length === 6 ? a.G : null, Gb = Array.isArray( b.G ) && b.G.length === 6 ? b.G : null;
		cur.shaft = null;
		if ( Ga || Gb ) {

			const A = Ga || Gb, B = Gb || Ga, S = cur._shaft;
			S.tail.set( A[ 0 ] + ( B[ 0 ] - A[ 0 ] ) * f, A[ 1 ] + ( B[ 1 ] - A[ 1 ] ) * f, A[ 2 ] + ( B[ 2 ] - A[ 2 ] ) * f );
			S.dir.set( A[ 3 ] + ( B[ 3 ] - A[ 3 ] ) * f, A[ 4 ] + ( B[ 4 ] - A[ 4 ] ) * f, A[ 5 ] + ( B[ 5 ] - A[ 5 ] ) * f );
			if ( S.dir.lengthSq() > 1e-6 && S.tail.lengthSq() < 1e8 ) {

				S.dir.normalize();
				cur.shaft = S;

			}

		}
		cur.deck = lerp3( cur._deck, a.D, b.D );
		const Ba = Array.isArray( a.B ) ? a.B : null, Bb = Array.isArray( b.B ) ? b.B : null;
		cur.boat = null;
		if ( Ba || Bb ) {

			const A = Ba || Bb, B = Bb || Ba;
			cur.boat = cur._boat;
			lerp3( cur.boat.pos, A, B );
			_qa.set( A[ 3 ], A[ 4 ], A[ 5 ], A[ 6 ] ).normalize();
			_qb.set( B[ 3 ], B[ 4 ], B[ 5 ], B[ 6 ] ).normalize();
			cur.boat.quat.slerpQuaternions( _qa, _qb, f );
			cur.boat.water = lerp1( A[ 7 ], B[ 7 ] );

		}

		return cur;

	}

	// their figure, boat and tackle where the pose puts them
	_place( o, visible, boatShown, boatSeen, dt ) {

		const app = this.app, c = o.cur, g = o.avatar.group;
		g.visible = visible;
		o.shown = visible;

		// their boat, the boat she is
		const has = !! c && !! c.boat, drawn = has ? c.drawn || c.boat : null;
		const boat = this._showBoat( o, has ? c.boatId : o.boat ? o.boat.userData.type : 'lobster', drawn, has && ( boatShown || boatSeen ), boatShown, has && bareOf( c.boatId, c.fit ) );
		this._blocks( o, c, has && ( boatShown || boatSeen ) );
		if ( boat ) {

			this.copies.dress( boat, c.fit );
			this.copies.named( boat, o.boatName, boat.position.distanceToSquared( app.camera.position ) < NAME_NEAR * NAME_NEAR );
			if ( boat.userData.model.copyUnderLights ) boat.userData.model.copyUnderLights( boat, c.under );
			boat.userData.lamps.set( { underway: c.mode === 'helm' || ! c.anchored, spot: c.spot } );
			boat.userData.floodOn.value = c.flood;
			this._spin( boat, c.rpm, dt );
			this._mate( boat, c.mate, dt, c.mate === 'rail' && this.app.game.traps ? this.app.game.traps.workOf( o.person.id ) : null );

		}

		// ((M16) in a kayak, her stroke: her paddle, and the seat for whoever's sat at it. Whoever's in her or not: she can be over,
		// with them in the water. Her stroke's put back: she may be the boat you're in)
		let seat = null;
		const K = boat && c.kw && boat.userData.model.poseCopy ? boat.userData.model : null;
		if ( K ) {

			const was = K.stroke.wire;
			seat = K.poseCopy( boat, c.kw );
			K.stroke.wire = was;
			if ( c.mode !== 'helm' || c.ride ) seat = null;

		}

		// the boat they're aboard, and what she's built with: their own, or riding along, yours, or her owner's as drawn here
		const on = !! c && ( c.mode === 'helm' || c.mode === 'deck' );
		let deck = on && boat ? drawn : null, M = on && boat ? this.copies.walked( boat.userData.model, c.boatId, c.fit ) : null;
		if ( on && c.ride ) {

			if ( c.ride === this.me.id ) {

				deck = this._myFrame || ( this._myFrame = { pos: app.boatCtl.position, quat: app.boatCtl.quaternion } );
				M = app.boat;

			} else {

				const ow = this.others.get( c.ride ), ob = ow && ow.cur && ow.cur.boat;
				// ((M15) aboard a boat whose owner's away: where she lies here, if she's drawn)
				const aw = ! ob && this.away.get( c.ride ), b = ob ? ow.boat : aw && aw.boat;
				const shown = !! b && b.visible;
				deck = shown ? ( ob ? ow.cur.drawn || ob : aw.frame ) : null;
				M = shown ? this.copies.walked( b.userData.model, b.userData.type, ob ? ow.cur.fit : aw.r.f ) : null;

			}

		}

		// (aboard a boat that isn't drawn here, past your device's few: not shown, rather than standing on the sea)
		if ( on && ! deck ) {

			visible = false;
			g.visible = o.shown = false;

		}

		const aboardMine = !! ( c && c.ride === this.me.id );
		if ( aboardMine && ! o.aboardMine ) app.game.toast( `${ o.person.name } came aboard`, 2600 );
		o.aboardMine = aboardMine;
		const T = o.tackle;
		if ( ! visible || ! c ) {

			this._torch( o, false );

			T.rod.visible = T.line.visible = T.bobber.visible = T.net.visible = false;
			if ( o.flyLine ) o.flyLine.hide();
			o.spear.gun.visible = o.spear.bands.visible = o.spear.shaft.visible = o.spear.line.visible = false;
			if ( o.net && o.net.equipped ) o.net.equip( false );
			return;

		}

		// the figure: aboard, it stands where they stand on her deck or at her helm (M16: hers, and sitting where she's sat in, or in her chair)
		const chair = c.mode === 'deck' && c.job === 'chair' && M && M.stations && M.stations.chair;
		let sit = !! M && !! M.seated, wheel = null;
		if ( seat ) {

			g.position.copy( M.seat ).applyQuaternion( deck.quat ).add( deck.pos );
			g.quaternion.copy( deck.quat );

		} else if ( deck && c.mode === 'helm' ) {

			// (on the sole under her helm: its camera's eye is lower than a figure standing there. (M21) Crew.helmStand)
			const at = helmStand( M, c.job === 'tower', _stand );
			_bp.set( at.x, at.y, at.z ).applyQuaternion( deck.quat ).add( deck.pos );
			g.position.copy( _bp );
			_bq.setFromAxisAngle( _up, c.yaw + Math.PI );
			g.quaternion.copy( _bq );
			// ((M21) and their hands on its wheel's rim, where it has one (Vessel.wheelGrips), on her as she's drawn here
			const grips = at.grips;
			if ( grips ) {

				wheel = o.wheel || ( o.wheel = { r: new Vector3(), l: new Vector3() } );
				wheel.r.copy( grips[ 0 ] ).applyQuaternion( deck.quat ).add( deck.pos );
				wheel.l.copy( grips[ 1 ] ).applyQuaternion( deck.quat ).add( deck.pos );

			}

		} else if ( chair ) {

			sit = true;
			_bp.set( chair.x, chair.y, chair.z ).applyQuaternion( deck.quat ).add( deck.pos );
			g.position.copy( _bp );
			_bow.set( 0, 0, 1 ).applyQuaternion( deck.quat );
			g.quaternion.setFromAxisAngle( _up, Math.atan2( _bow.x, _bow.z ) + ( chair.facing || 0 ) );

		} else {

			if ( deck && c.mode === 'deck' && c.deck ) g.position.copy( c.deck ).applyQuaternion( deck.quat ).add( deck.pos );
			else g.position.copy( c.pos );
			g.quaternion.setFromAxisAngle( _up, c.yaw + Math.PI );

		}

		// (Salt Life) their cast net first: their arms reach for where its hands are
		this._net( o, c, g, dt );
		o.avatar.pose( { mode: c.mode, speed: c.speed, rod: c.rod > 0, gun: c.gun > 0, sit: sit && ! seat, seat, reach: o.net && o.net.equipped ? o.netHands : null, wheel }, dt );
		// meeting someone: a wave, the first time
		if ( ! o.waved && g.position.distanceTo( app.player.position ) < WAVE_NEAR && c.mode !== 'swim' && app.player.mode !== 'swim' ) {

			o.waved = true;
			o.avatar.once( 'wave_01' );

		}
		g.updateMatrixWorld( true );
		this._torch( o, c.torch );

		// the rod in their right hand: held as they hold it (ROD_ELEV), toward their bobber when the
		// line is out; the line to the bobber
		const rodOn = c.rod > 0 && ! app.game.rod.holdBack;
		T.rod.visible = rodOn;
		if ( ! rodOn && o.flyLine ) o.flyLine.hide();
		if ( rodOn ) {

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
				elev = c.fp < 0 ? E.follow + ( E.back - E.follow ) * s : E.back + ( E.fwd - E.back ) * s + ( E.follow - E.fwd ) * Math.min( 1, Math.max( 0, ( t - FLY.stroke ) / ( Tt - FLY.stroke ) ) );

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
			_tip.copy( _p ).addScaledVector( _y, fit.L );
			// ((M19) and the loop in the air, as theirs unrolls)
			if ( casting ) {

				const u = Math.abs( c.fp ), back = c.fp < 0, t = u * strokeTime( c.fl );
				o.flyPts = o.flyPts || newPoints();
				o.flyLine = o.flyLine || new FlyLine( app.scene );
				loopShape( o.flyPts, _tip, _e.copy( _d ).multiplyScalar( back ? - 1 : 1 ), c.fl, ( FLY.speed / 2 ) * Math.max( 0, t - FLY.stroke ), FLY.loop.good, back ? FLY.rise.back : FLY.rise.fwd );
				o.flyLine.show( o.flyPts );

			} else if ( o.flyLine ) o.flyLine.hide();
			// a fish on bends the blank toward the line
			const U = T.rod.material.uniforms;
			if ( c.rod === 5 && c.bobber ) {

				_d.copy( c.bobber ).sub( _tip ).normalize();
				_q.set( _d.dot( _x ), 0, _d.dot( _z ) );
				if ( _q.lengthSq() > 1e-6 ) _q.normalize();
				U.rodBend.value.set( _q.x, 0, _q.z, 0.06 + 0.3 * c.tension );

			} else U.rodBend.value.set( 0, 0, 0, 0 );

			// ((M21) their reel: its crank turning as their line comes in (a fish brought in, a line reeled back), the rotor or the
			// spool with it, a spinning reel's bail open as they cast)
			const out = c.bobber && c.rod >= 4 ? _tip.distanceTo( c.bobber ) : null, was = T.rod.userData.out;
			const rate = out !== null && was !== null && was !== undefined && dt > 0 ? Math.max( 0, ( was - out ) / dt - 0.3 ) : 0;
			T.rod.userData.out = out;
			const turn = Math.min( 1.6, rate / 0.8 ) * Math.PI * 2 * dt, spin = fit.kind === 'spin', ud = T.rod.userData;
			ud.crank = ( ud.crank || 0 ) + turn;
			ud.spun = ( ud.spun || 0 ) + Math.min( turn * fit.ratio, 3.1 * Math.PI * 2 * dt ) * ( spin || fit.kind === 'fly' ? 1 : - 1 );
			U.reelAnim.value.set( spin ? ud.spun : 0, spin && ( c.rod === 2 || c.rod === 3 ) ? 1 : 0, ud.crank, spin ? 0 : ud.spun );

		}

		const lineOn = rodOn && c.rod >= 3 && c.bobber;
		T.line.visible = !! lineOn;
		T.bobber.visible = !! lineOn && c.rod !== 6;
		if ( lineOn ) {

			const L = T.line.material.uniforms;
			L.lineA.value.copy( _tip );
			L.lineB.value.copy( c.bobber );
			const out = _tip.distanceTo( c.bobber ), taut = c.rod === 5 ? Math.min( 1, c.tension * 1.5 ) : 0;
			L.lineCtl.value.copy( _tip ).lerp( c.bobber, 0.5 ).y -= out * 0.07 * ( 1 - taut ) + 0.02;
			T.bobber.position.copy( c.bobber );

		}

		// ((M20) their landing net, under their netted fish as it comes alongside and as it's lifted out, its handle toward them)
		T.net.visible = !! lineOn && c.netting;
		if ( T.net.visible ) placeNet( T.net, c.bobber, g.position, c.rod === 6 ? c.bobber.y : c.bobberWater ?? c.bobber.y );

		// (Salt Life) their speargun, held out ahead of them as they swim (toward its shaft when that's out)
		this._spear( o, c, g );

		// the fish they've just landed, on the end of their line (or their shaft), turned to you
		if ( o.fish ) {

			const onShaft = c.gun === 4 && c.shaft;
			const show = ( ( lineOn && c.rod === 6 ) || onShaft ) && performance.now() / 1000 < o.fishUntil;
			o.fish.visible = !! show;
			if ( show ) {

				const cam = app.camera.position;
				const at = onShaft ? _p.copy( c.shaft.tail ).addScaledVector( c.shaft.dir, o.spearM - 0.25 ) : c.bobber;
				o.fish.position.copy( at );
				o.fish.rotation.set( 0, Math.atan2( cam.x - at.x, cam.z - at.z ), 0 );

			}

			T.bobber.visible = T.bobber.visible && ! show;
			if ( performance.now() / 1000 > o.fishUntil + 2 ) {

				app.scene.remove( o.fish );
				o.fish.geometry.dispose();
				o.fish = null;

			}

		}

	}

	// (M16) you're in another boat (App.setBoat) -> true if copies still use the one you were in: not to be disposed of
	boatChanged( old ) {

		return this.copies.boatChanged( old );

	}

	// a fish being fought from a boat someone else has the helm of: she's backed down on it, and takes line back
	backDown( fight, dt ) {

		const v = this.crew.backing();
		if ( v > 0 && fight.distance > fight.landAt * 1.5 ) fight.distance -= v * dt;

	}

	// their boat's radar turning, and her propeller at her engine's revs (rpm: 0..1, as sent), as yours do
	// (BoatModel.update)
	// (M19) her mate at her helm on her copy, as she's backing down on someone's fish. ((M21) Or in her cockpit, aboard: by her
	// pose's Mt (where: mateRead), drawn as on her owner's game, the islander in his polo shirt (rigs/Mate.js' Deckhand), made the
	// first time he's aboard her copy)
	_mate( boat, where, dt, work = null ) {

		const u = boat.userData;
		if ( ! where && ! u.mate ) return;
		u.mate = u.mate || new Deckhand( this.app );
		u.mate.update( where, u.model, boat, dt, work );

	}

	_spin( boat, rpm, dt ) {

		const u = boat.userData;
		if ( u.radar ) u.radar.rotation.y = ( u.radar.rotation.y - RADAR_RPM / 60 * Math.PI * 2 * dt ) % ( Math.PI * 2 );
		if ( u.prop ) u.prop.rotation.z = ( u.prop.rotation.z + PROP_DISPLAY_RPS * Math.tanh( rpm * 40 / PROP_DISPLAY_RPS ) * Math.PI * 2 * dt ) % ( Math.PI * 2 );
		if ( u.compass ) {

			const f = _bow.set( 0, 0, 1 ).applyQuaternion( boat.quaternion );
			u.compass.rotation.y = Math.PI - VARIATION - Math.atan2( f.x, f.z );

		}

	}

	// names over their heads (DOM), fading with distance
	_names() {

		const app = this.app;
		if ( ! this._tags ) {

			const root = app.ui && app.ui.ui ? app.ui.ui.root : document.body;
			const style = document.createElement( 'style' );
			style.textContent = CSS;
			document.head.append( style );
			this._tags = document.createElement( 'div' );
			this._tags.className = 'sl-tags';
			root.prepend( this._tags );

		}

		const cam = app.camera, canvas = app.renderer.domElement;
		const w = canvas.clientWidth, h = canvas.clientHeight;
		for ( const o of this.others.values() ) {

			if ( ! o.tag ) {

				o.tag = document.createElement( 'div' );
				o.tag.className = 'sl-tag';
				const dot = document.createElement( 'i' );
				dot.style.background = o.person.color;
				o.tagName = document.createTextNode( o.person.name );
				o.tag.append( dot, o.tagName );
				this._tags.append( o.tag );

			}

			// ((M16) and their job aboard)
			if ( o.tagJob !== o.job ) {

				o.tagJob = o.job;
				o.tagName.nodeValue = o.job ? `${ o.person.name } · ${ o.job }` : o.person.name;

			}

			let show = o.shown;
			if ( show ) {

				const g = o.avatar.group;
				_p.copy( g.position );
				_p.y += o.cur.mode === 'swim' ? 0.7 : 2.05;
				const d = _p.distanceTo( cam.position );
				_p.project( cam );
				show = d < TAG_FAR && _p.z < 1 && Math.abs( _p.x ) < 1.1 && Math.abs( _p.y ) < 1.1;
				if ( show ) {

					const x = ( _p.x * 0.5 + 0.5 ) * w, y = ( 0.5 - _p.y * 0.5 ) * h;
					o.tag.style.transform = `translate(${ x.toFixed( 1 ) }px, ${ y.toFixed( 1 ) }px) translate(-50%, -100%)`;
					o.tag.style.opacity = String( MathUtils.clamp( ( TAG_FAR - d ) / 20, 0, 1 ) );

				}

			}

			if ( o._tagShown !== show ) {

				o._tagShown = show;
				o.tag.style.display = show ? 'block' : 'none';

			}

		}

	}

	// the boat to hear (App, for the sound: null = your own): the one you're riding in; or on foot or in
	// the water, the nearest someone is driving (its engine and the water past it, fading with
	// distance in the sound's own panning). (M10) An engine at the helm with its revs run down has stalled
	// (an older copy of the game idles at 0.15); crank: the starter turning her over (Hull.crank); (M11)
	// hull: her hull as her skipper hears it (App.hullHeard), or null
	// (M12) the boat you're riding in, as it's drawn here (its group), and what its skipper's pose says
	// (o.cur: rpm, crank, mode, dash), and how fast it goes; null when you're not
	// (M14) where the others' boats are, afloat (for the radar: out, filled again), and yours if you're riding
	// in someone else's
	boatsAbout( out = [] ) {

		out.length = 0;
		// ((M15) drawn or not: a radar sees further than your eyes)
		for ( const o of this.others.values() ) if ( o.cur && o.cur.boat && ! o.berth ) out.push( o.cur.boat.pos );
		for ( const a of this.away.values() ) if ( a.r && ! a.r.tow ) out.push( a.boat && a.boat.visible ? a.boat.position : a.r.a ? a.r : this._driftSpot( a ) );
		const p = this.app.player;
		if ( p.riding && this.app.boat && this.app.boat.group.visible ) out.push( this.app.boatCtl.position );
		return out;

	}

	// (M17) someone else's boat stopped within r of (x, z), as she's drawn here (Pearl's berth: FishCamp), or an away boat's; or null
	stoppedNear( x, z, r ) {

		for ( const o of this.others.values() ) {

			const c = o.cur, f = c && c.boat && ( c.drawn || c.boat );
			if ( ! f || Math.hypot( f.pos.x - x, f.pos.z - z ) > r ) continue;
			if ( c.mode !== 'helm' || ( c.bv ?? o.boatSpeed ) < 1.5 ) return f.pos;

		}

		for ( const a of this.away.values() ) {

			const at = a.boat && a.boat.visible ? a.boat.position : a.r && a.r.a ? _p.set( a.r.a[ 0 ], 0, a.r.a[ 1 ] ) : null;
			if ( at && ! ( a.r && a.r.tow ) && Math.hypot( at.x - x, at.z - z ) < r ) return at;

		}

		return null;

	}

	ridden() {

		const p = this.app.player;
		if ( ! p.riding ) return null;
		const o = this.others.get( p.boat.owner );
		return o && o.cur ? { group: o.boat || null, cur: o.cur, speed: o.boatSpeed || 0 } : null;

	}

	// (M19) another player's kayak within earshot of her push (15 m), when the boat you hear isn't hers: you're in your own boat or
	// riding, or another boat's nearer (theirs: boatSound's). -> { d, speed, x, y, z } or null ((M20) where she is, for her panner)
	kayakHeard( theirs = null ) {

		const p = this.app.player, cam = this.app.camera.position;
		let best = null, bd = 15;
		for ( const o of this.others.values() ) {

			const c = o.cur;
			if ( ! c || ! c.boat || c.boatId !== 'kayak' || c.mode !== 'helm' || ( p.riding && p.boat.owner === o.person.id ) ) continue;
			const at = ( c.drawn || c.boat ).pos;
			if ( theirs && theirs.position === at ) continue; // (she's the boat you hear already)
			const d = at.distanceTo( cam );
			if ( d < bd ) {

				bd = d;
				best = { d, speed: o.boatSpeed || 0, x: at.x, y: at.y + 0.3, z: at.z };

			}

		}

		return best;

	}

	// (M21) everyone else still in the session and none of them heard from for QUIET_S: once, till one's heard again
	_quiet() {

		let newest = - Infinity, first = null;
		for ( const o of this.others.values() ) {

			if ( o.last > newest ) newest = o.last;
			first = first || o;

		}

		const silent = !! first && Number.isFinite( newest ) && performance.now() / 1000 - newest > QUIET_S;
		if ( silent && ! this._quietSaid && this.app.game && this.app.game.toast ) {

			const who = this.others.size > 1 ? 'the others' : first.person.name;
			this.app.game.toast( `Not hearing from ${ who } for a while · if they're still playing, reload to rejoin them`, 6000 );

		}

		this._quietSaid = silent;

	}

	boatSound() {

		const p = this.app.player;
		if ( p.riding ) {

			const o = this.others.get( p.boat.owner ), c = o && o.cur;
			return { active: !! ( c && c.rpm > 0.05 ), rpm: c ? c.rpm : 0, crank: c ? c.crank : 0, speed: p.boat.speed, position: p.boat.position, hull: c ? c.hull : null, id: c ? engineOf( c.boatId, c.twin ) : 'lobster' };

		}

		if ( p.mode === 'boat' || p.mode === 'deck' || this.app.boatCtl.driven ) return null;
		let best = null, bd = 120;
		const cam = this.app.camera.position;
		for ( const o of this.others.values() ) {

			const c = o.cur;
			if ( ! c || ! c.boat || ( c.mode !== 'helm' && ! ( c.rpm > 0 ) ) ) continue;
			const d = ( c.drawn || c.boat ).pos.distanceTo( cam );
			if ( d < bd ) {

				bd = d;
				best = o;

			}

		}

		return best ? { active: best.cur.rpm > 0.05, rpm: best.cur.rpm, crank: best.cur.crank, speed: best.boatSpeed, position: ( best.cur.drawn || best.cur.boat ).pos, hull: best.cur.hull, id: engineOf( best.cur.boatId, best.cur.twin ) } : null;

	}

	// for the load's shaders (prepareLate): the stand-in figures' program and the records board's,
	// in the island's light, and first used (App.useNewPrograms) before the board is drawn
	async compile( renderer, camera, scene ) {

		const stand = figureStandIn();
		this.app.lightUp( stand );
		await renderer.compileAsync( stand, camera, scene );
		await renderer.compileAsync( this.board.group, camera, scene );
		await this.app.useNewPrograms();
		if ( ! this.board.group.parent ) scene.add( this.board.group );
		stand.geometry.dispose();
		stand.material.dispose();
		this.ready = true;

	}

}
