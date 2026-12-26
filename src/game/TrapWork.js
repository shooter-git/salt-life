import { ELLIPSIS } from '../core/Glyphs.js';
import { Matrix4, Quaternion, Vector2, Vector3 } from '../engine/index.js';
import { G } from '../core/Globals.js';
import { FISH, CARAPACE } from './FishTable.js';
import { feet } from './Units.js';
import { islandTime } from './Weather.js';
import { lobsterBack, shutSaid } from './Season.js';
import { WORLD } from '../world/WorldLayout.js';
import { SEABED } from '../world/terrain/SeabedModel.js';
import { SPRAY } from '../fx/Spray.js';
import { BuoyHooks, THROW, drawS, throwS } from './crew/BuoyHook.js';
import { LIMIT } from './crew/CrewOrders.js';
import { MAX, TrapMeshes, TRAP, STOW, stowMatrix, stowWear, trapColliders } from '../world/boat/TrapModel.js';
import { BAIT, BOTTOMS, HAUL_SPEED, haulS, WARP_M, aboardTraps, backTold, baitOne, baitSaid, baitedAboard, bottomAt, buoyColours, buoyGrown, buoyOffset, buoyRecord, buyBait, cleanBuoys, haulOf, nightsSaid, ownedTraps, settle, soakOf, soakSaid, trapsTold, whyNot } from './Traps.js';

// (M16) Lobster traps, at the rail of the boat that has the hauler and davit, and out on the sea (the rules: Traps.js; what's
// drawn: world/boat/TrapModel.js). Standing by the hauler with one aboard, E sets it over the side where the bottom suits, its warp
// paying out and the buoy thrown after it, a mark going on your chart. Back alongside its buoy, starboard side to, E gaffs the
// buoy, the hauler brings the warp in over the davit's block, the trap breaks the surface and swings in on to the rail, and
// each thing in it comes out at a press: every lobster on the gauge. Nothing here's built until there's a trap to draw.
// (guest work) Riding with her owner aboard, you're her deckhand: at her hauler you set her traps off her stack and haul hers, as
// she's driven alongside, and what's in them comes out into your own hold. Her traps are her owner's (their save, their chart,
// their buoys), so their game does the work at the rail ('trap', from you: set, haul, took one out, stack it; 'trapIs' back:
// how it went, and what came up in it), and everyone sees it done: her stack on her deck and the work at her rail, out of her
// owner's poses ('ts', 'tj'), drawn on her copy on every game. Anyone else's buoys are still theirs, not yours to touch.
//   const w = new TrapWork( game );  w.update( dt, lDown );  w.boatChanged();  w.buyBait()
// (M17) Each set with a trap's worth of bait if you have it (Marta's, (M19) Joe's now: Traps.BAIT), used up in its soak, and said as it comes up.
// (v2.8.0) Not of itself now: the bait's loaded into a trap on her deck, B at her hauler (or into one hauled, at the rail, before it's
// stacked), and the baited ones go over first. Her buoys big round floats (TrapModel.buoyGeometry), every one drawn riding the waves
//   w.asked( body, from, them )  w.told( body, from )  (Together's messages)   w.wire() -> what her owner's poses carry

// (v2.8.0) how many of those on her deck are baited, said
const baitedSaid = ( n, aboard ) => n <= 0 ? 'none baited' : n >= aboard ? ( aboard === 1 ? 'baited' : 'all baited' ) : `${ n } of ${ aboard } baited`;
// (M22) what the prompt to set one says besides the ground: the ones aboard and baited (which it is that goes over's said first), and
// the bait there is for the rest, B's to load, or where it's sold
const aboardSaid = ( n, aboard ) => n <= 0 ? `${ aboard } aboard` : n >= aboard ? ( aboard === 1 ? 'the last aboard' : `${ aboard } aboard, all baited` ) : `${ n } of ${ aboard } baited`;
const STAND_M = 2.1; // how near the hauler you work it (m, on her deck)
const GAFF_M = 5.5; // how far off the rail a buoy's reached, with a long gaff (m)
const FOUND_M = 35; // you're told of your buoy this near (m)
const LEFT_M = 90; // and again once you've been this far off
// how far buoys, and traps on the bottom, are drawn (m) ((M22) the buoys further, 240, 360 and 460 m before: grown with the distance
// (Traps.buoyGrown), they're made out there now)
const REACH = { low: [ 450, 45 ], mid: [ 550, 60 ], high: [ 650, 70 ] };
const ABOARD_M = 90; // and those on her deck
const BOB_N = 8; // the nearest this many ride the waves each frame ((v2.8.0) the rest too, each looked up every FAR_EVERY frames)
const FAR_EVERY = 4;
// (M19) a trap's set only with a crawfish trap permit, a Bahamian's (Gear's trapPermit): what you're told without one
const NO_PERMIT = 'A trap needs a crawfish trap permit · $50 at Marta\'s';
const hailKey = ( t ) => `${ t.x },${ t.z }`; // which trap you've been told of
const SETTLE_S = 15; // how often the weather's reckoned

const _m = new Matrix4(), _n = new Matrix4(), _p = new Vector3(), _q = new Quaternion(), _s = new Vector3( 1, 1, 1 ), _a = new Vector3(), _b = new Vector3(), _c = new Vector3(), _y = new Vector3( 0, 1, 0 ), _qi = new Quaternion(), _e = new Vector3(), _size = new Vector2();
// a trap's wire, the same on the bottom, on the hauler and for everyone: from where it was set
const wearAt = ( x, z ) => Math.abs( x * 12.9898 + z * 78.233 ) % 1;
const ease = ( t ) => t * t * ( 3 - 2 * t );
const clamp01 = ( t ) => Math.min( 1, Math.max( 0, t ) );
const mix = ( a, b, t ) => a + ( b - a ) * t;
const r1 = ( v ) => Math.round( v * 10 ) / 10, r2 = ( v ) => Math.round( v * 100 ) / 100, r3 = ( v ) => Math.round( v * 1000 ) / 1000;
// (guest work) a haul's steps, as the poses carry them (0: a set)
// ((M22) and a hired hand's before them, a buoy hooked and drawn in: crew/BuoyHook.js. An older game draws nothing for those)
const PHASES = [ 'gaff', 'up', 'swing', 'rail', 'stack', 'throw', 'draw' ];
const GONE_S = 2.5; // s a deckhand's been off her deck before her owner's game lets go of what they were doing
const ASK_S = 3; // s a press waits on her owner's game before it can be pressed again

// where the work's done on the boat with the hauler and davit, her frame (L: her lines)
export function stationsOf( L ) {

	const at = ( z ) => L.tAtSheerZ( z );
	const xg = - ( L.sheerX( at( - 0.78 ) ) - 0.035 ), xr = - ( L.sheerX( at( - 1.66 ) ) - 0.035 ), yr = L.sheerY( at( - 1.66 ) ) + 0.045;
	return {
		block: new Vector3( xg - 0.43, 1.85, - 0.72 ), // under the davit's block
		stand: new Vector3( xg + 0.55, 0, - 1.15 ), // where you work
		reach: new Vector3( xg - 0.3, 0, - 0.72 ), // over the rail, by the block
		over: new Vector3( xr - 1, 0, - 1.66 ), // where one goes over the side
		rail: new Vector3( xr + 0.22, yr, - 1.66 ), // a trap on the rail
		gaffed: new Vector3( xg + 0.04, L.sheerY( at( - 0.86 ) ) + 0.2, - 0.86 ), // the buoy, gaffed ((v2.8.0) a ball now, sat on her rail)
	};

}

const _stations = new WeakMap();
const stationsFor = ( L ) => {

	let s = _stations.get( L );
	if ( ! s ) _stations.set( L, s = stationsOf( L ) );
	return s;

};

// (M22) where a hired hand works the hauler from, facing the sea over her rail: as rigs/Mate.js' mateSpot
export const railSpot = ( L ) => {

	const S = stationsFor( L ).stand;
	return { x: S.x, y: L.deckY, z: S.z, yaw: - Math.PI / 2 };

};

// (guest work) her deck as a deckhand walks it with n of her traps stacked on it: their room taken, as on her owner's (model: the
// view Together walks, BoatModel.walkedAs)
const _stacked = new WeakMap();
export function stackedOn( model, n ) {

	if ( ! n || ! model || ! model.lines ) return model;
	let byN = _stacked.get( model );
	if ( ! byN ) _stacked.set( model, byN = new Map() );
	let v = byN.get( n );
	if ( ! v ) {

		const extra = trapColliders( model.lines, n );
		let from = null, kept = null;
		v = Object.create( model );
		Object.defineProperty( v, 'colliders', { get() {

			if ( model.colliders !== from ) {

				from = model.colliders;
				kept = from.filter( ( c ) => c.tag !== 'trap' ).concat( extra );

			}

			return kept;

		} } );
		byN.set( n, v );

	}

	return v;

}

// the 8 m seagrass mask the bottoms keep once the island's own is let go (App.freeMasks): { data, res, texel, origin }
export function grassMask( T ) {

	const k = Math.max( 1, Math.round( 8 / T.texel ) ), res = Math.floor( T.res / k ), data = new Uint8Array( res * res );
	for ( let j = 0; j < res; j ++ ) for ( let i = 0; i < res; i ++ ) {

		let a = 0;
		for ( let b = 0; b < k; b ++ ) for ( let c = 0; c < k; c ++ ) a += T.seagrass[ ( j * k + b ) * T.res + i * k + c ];
		data[ j * res + i ] = Math.round( a / ( k * k ) );

	}

	return { data, res, texel: T.texel * k, origin: T.origin };

}

export class TrapWork {

	constructor( game ) {

		this.game = game;
		this.app = game.app;
		this.job = null; // { kind: 'set' | 'haul', phase, t, trap, ... }: what's going on at the rail
		this.meshes = null;
		this.others = {}; // the others' buoys, as the group's save has them (Traps.cleanBuoys)
		this._near = []; // what's near enough to draw: { x, z, bx, bz, bottom, colours, mine, trap, name }
		this._nearT = 0;
		this._settleT = 2;
		this._said = new Set();
		this._told = []; // (M22) Marta's notes on them, waiting to be read: { said, sub, then }
		this._looked = false;
		this._hailed = new Set();
		this._dirty = false;
		this._shareT = 0;
		this._read = false;
		this._boat = null;
		this._aboard = - 1;
		// (guest work) a deckhand's: what came up in her trap, yours to take out at her rail ({ from, trap, q, place, card, cardT }),
		// and a press waiting on her owner's game; everyone's: the others' stacks and the work at their rails, as drawn here
		this.helping = null;
		this._askT = 0;
		this._mirrors = new Map(); // owner's id -> the work at her rail, eased between their poses
		this._theirs = []; // { o, W, A, L, stacked, job }: drawn this frame
		this._frames = new Map(); // owner's id -> her frame, as a matrix
		this.baitOffer = null; // (v2.8.0) what B does at her hauler this frame, for the on-screen controls (Actions.offers), or null
		this._tick = 0;
		this._frame = 0; // (M22) which frame it is, and what's under her rail in it (under)
		this._rail = new Vector3();
		this._under = { frame: - 1, x: 0, z: 0, depth: 0, id: 'sand' };

	}

	get traps() {

		return this.game.state.traps;

	}

	// the boat you're in has changed (App.setBoat), or it's the first look at her
	boatChanged() {

		this.job = null;
		if ( this.app.audio && this.app.audio.haulerRun ) this.app.audio.haulerRun( false );
		this._boat = null;
		this._aboard = - 1;

	}

	_fit() {

		const b = this.app.boat;
		if ( this._boat === b ) return;
		this._boat = b;
		this.on = b && b.id === 'lobster';
		if ( ! this.on ) return;
		this.at = stationsOf( b.lines );

	}

	// ---- per frame, on the game's update (before the prompts). lDown: the click's edge
	update( dt, lDown ) {

		const app = this.app, game = this.game;
		if ( ! app._started || ! app.boat ) return;
		this._frame ++;
		this._fit();
		this._shared( dt );
		this._reckon( dt );
		const aboard = this.on ? aboardTraps( this.traps, game.state.upgrades ) : 0;
		if ( aboard !== this._aboard ) this._stowed( aboard );
		if ( this.job ) this._work( dt, lDown );
		this._askT = Math.max( 0, this._askT - dt );
		const crew = this._crewOn();
		this._helpCard( dt, lDown, crew );
		// (the rail's "Jump overboard" makes way, by the hauler: hers too, riding as her deckhand)
		const pl = app.player, A = this.at, CA = crew && stationsFor( crew.L );
		pl.trapWork = !! ( pl.mode === 'deck' && ! game.rod.equipped && ! game.net.equipped && ( ( this.on && ! pl.riding && ( this.job || ( ( aboard || this.traps.set.length ) && Math.hypot( pl.deckPos.x - A.stand.x, pl.deckPos.z - A.stand.z ) <= STAND_M ) ) )
			|| ( CA && ( this.helping || Math.hypot( pl.deckPos.x - CA.stand.x, pl.deckPos.z - CA.stand.z ) <= STAND_M ) ) ) );
		this.baitOffer = null;
		if ( ! app.player.prompt && ! game.makingRoom ) this._offer( aboard, crew );
		else if ( app.player.prompt && ! game.makingRoom ) this._offerBaitBeside( aboard, crew );
		this._gatherTheirs( dt );
		this._draw( dt, aboard );

	}

	// (guest work) riding as her deckhand: her owner aboard and here, and she's the boat with the hauler -> { o, L }, or null
	_crewOn() {

		const T = this.app.together, o = T && T.skipper();
		if ( ! o || o.cur.boatId !== 'lobster' ) {

			if ( this.helping ) this.helping = null;
			return null;

		}

		const L = this.app.player.boat.model.lines;
		return L ? { o, L } : null;

	}

	// how many stand on her deck has changed: the room they take, as colliders; and told the first time they're there
	_stowed( n ) {

		const b = this._boat;
		if ( this.on ) b.colliders = b.colliders.filter( ( c ) => c.tag !== 'trap' ).concat( trapColliders( b.lines, n ) );
		if ( n > this._aboard && this._aboard >= 0 && ! this.job ) this.game.toast( `${ n } trap${ n === 1 ? '' : 's' } aboard, on her stern · by the hauler, starboard side, ${ this.game.keyName( 'E' ) } sets one over${ this.traps.bait | 0 ? `, ${ this.game.keyName( 'B' ) } baits one first` : baitedAboard( this.traps, this.game.state.upgrades ) ? '' : ' · Joe sells bait for them' }`, 5200 );
		this._aboard = n;

	}

	// (M22) the closed season, on the end of a prompt that's to do with a trap ('' in the open one)
	_shut() {

		const said = shutSaid( this.game.yearDay );
		return said ? `   ·   ${ said }` : '';

	}

	_T() {

		const s = this.app.settings;
		return islandTime( s.day, s.timeOfDay );

	}

	// (M22) how one that's down is, said: how long it's soaked, and its bait
	_soaked( trap ) {

		return soakSaid( trap, soakOf( trap, this._T() ) );

	}

	// (M22) what your chart says of a trap's mark (GameHUD's Chart): the same, and its buoy if it's gone; null with no trap of yours there
	markSaid( id ) {

		const t = this.traps.set.find( ( x ) => x.mark === id );
		return t ? `${ this._soaked( t ) }${ t.buoy ? '' : ' · its buoy\'s gone: dive on it' }` : null;

	}

	depthAt( x, z ) {

		return G.seaLevel.value - this.app.terrainData.heightAt( x, z );

	}

	// the bottom at ( x, z ): a BOTTOMS id
	bottom( x, z ) {

		const game = this.game, T = this.app.terrainData, depth = this.depthAt( x, z ), reef = WORLD.reef;
		const half = T.res * T.texel / 2, onMap = Math.abs( x ) < half && Math.abs( z ) < half, B = SEABED.bank;
		const g = T.seagrass ? T.seagrass[ Math.floor( ( z - T.origin ) / T.texel ) * T.res + Math.floor( ( x - T.origin ) / T.texel ) ] : T.grass ? T.grass.data[ Math.floor( ( z - T.origin ) / T.grass.texel ) * T.grass.res + Math.floor( ( x - T.origin ) / T.grass.texel ) ] : 0;
		const h = game.habitatAtPoint( x, z, depth );
		return bottomAt( {
			reefDist: Math.hypot( x - reef.center.x, z - reef.center.z ) - reef.radius,
			windReef: game.windReefAt( x, z ),
			patch: depth < 34 && Math.hypot( x - B.x, z - B.z ) < B.a + 1500 ? 0.8 * Math.min( 1, ( 34 - depth ) / 10 ) : 0,
			sand: onMap ? game.sandAt( x, z ) : 0,
			grass: onMap ? ( g || 0 ) / 255 : 0,
			creek: h.creek,
			onMap,
		} );

	}

	// (M22) where a trap goes over: off the rail by the hauler of the lobster boat you're aboard, yours or (guest work) her owner's; null
	// aboard neither. And what's under there, { x, z, depth, id }, looked up once a frame: the prompt to set one and her sounder's bottom
	// mode (BottomMode.js) read this one answer
	rail() {

		const p = this.app.player;
		if ( p.mode !== 'boat' && p.mode !== 'deck' ) return null;
		if ( p.riding ) {

			const crew = this._crewOn();
			return crew ? p.boat.toWorld( stationsFor( crew.L ).over, this._rail ) : null;

		}

		return this.on && this._boat === this.app.boat ? this._rail.copy( this.at.over ).applyMatrix4( this._boat.group.matrixWorld ) : null;

	}

	under() {

		const at = this.rail(), U = this._under;
		if ( ! at ) return null;
		if ( U.frame === this._frame && U.x === at.x && U.z === at.z ) return U;
		return Object.assign( U, { frame: this._frame, x: at.x, z: at.z, depth: this.depthAt( at.x, at.z ), id: this.bottom( at.x, at.z ) } );

	}

	// ---- what the rail offers
	_offer( aboard, crew ) {

		const app = this.app, p = app.player, game = this.game, inp = app.input;
		if ( p.mode === 'swim' ) return this._offerDiver( p, inp );
		this._hail( p, crew );
		if ( crew && p.mode === 'deck' && ! game.rod.equipped && ! game.net.equipped && ! game.fight ) return this._offerCrew( p, inp, crew );
		if ( p.mode !== 'deck' || p.riding || ! this.on || game.rod.equipped || game.net.equipped || game.fight ) return;
		const a = this.at, j = this.job;
		if ( j ) {

			// ((guest work) your deckhand's at it)
			if ( j.by ) {

				if ( Math.hypot( p.deckPos.x - a.stand.x, p.deckPos.z - a.stand.z ) <= STAND_M * 1.5 ) p.prompt = { key: ELLIPSIS, text: `${ j.byName } has the hauler` };

			} else if ( j.hand && j.phase !== 'rail' && j.phase !== 'stack' ) {

				if ( Math.hypot( p.deckPos.x - a.stand.x, p.deckPos.z - a.stand.z ) <= STAND_M ) p.prompt = { key: ELLIPSIS, text: j.phase === 'up' || j.phase === 'swing' ? 'Your deckhand has the hauler' : 'Your deckhand\'s getting the buoy in' };

			} else if ( j.kind === 'set' ) p.prompt = { key: ELLIPSIS, text: `Going down, ${ j.bag ? 'baited' : 'no bait in it' }` };
			else if ( j.kind === 'haul' && j.phase === 'rail' ) this._offerRail( j, p, inp );
			else if ( j.kind === 'haul' && j.phase === 'up' ) p.prompt = { key: ELLIPSIS, text: 'The hauler\'s bringing it up' };
			return;

		}

		if ( Math.hypot( p.deckPos.x - a.stand.x, p.deckPos.z - a.stand.z ) > STAND_M ) return;
		const boat = this._boat.group.matrixWorld, c = app.boatCtl;
		// a buoy in reach of the rail
		_a.copy( a.reach ).applyMatrix4( boat );
		let best = null, near = Infinity;
		for ( const t of this.traps.set ) {

			if ( ! t.buoy ) continue;
			const o = buoyOffset( t.x, t.z, this.depthAt( t.x, t.z ) ), d = Math.hypot( t.x + o.x - _a.x, t.z + o.z - _a.z );
			if ( d < near ) {

				near = d;
				best = t;

			}

		}

		if ( best && near < GAFF_M ) {

			if ( c.speed > HAUL_SPEED ) p.prompt = { key: ELLIPSIS, text: 'Your buoy · slow her down to gaff it' };
			else {

				p.prompt = { key: 'E', text: `Gaff the buoy   ·   ${ this._soaked( best ) }${ this._shut() }` };
				if ( inp.hit( 'KeyE' ) ) this._startHaul( best );

			}

			return;

		}

		if ( ! aboard ) {

			if ( best && near < 40 ) p.prompt = { key: ELLIPSIS, text: `Your buoy's ${ feet( near ) } off · bring her alongside it, starboard side to` };
			return;

		}

		// ((v2.8.0) bait into one on her deck: here, at the dock or out, whether or not one can be set)
		const st = game.state, baited = baitedAboard( this.traps, st.upgrades ), canBait = ( this.traps.bait | 0 ) > 0 && baited < aboard;
		// ((M22) how many traps' worth is left, and with none for one that wants it, where it's sold)
		const baitKey = canBait ? `   ·   B  bait a trap (${ this.traps.bait | 0 } left)` : '', none = canBait || baited ? '' : '   ·   no bait: Joe sells it';
		if ( canBait ) {

			this.baitOffer = `Bait a trap (${ this.traps.bait | 0 } left)`;
			if ( this._baitHit( inp ) ) return this._bait();

		}

		const { x, z, depth, id } = this.under(), dock = WORLD.boatDock.position;
		// ((M19) a trap's set only with a crawfish trap permit: a Bahamian's, $50 at Marta's)
		const why = ! game.state.stats.trapPermit ? NO_PERMIT : c.moored || c.hauled ? 'Not at the dock: take her out' + none : whyNot( { depth, bottom: id, speed: c.speed, dock: Math.hypot( x - dock.x, z - dock.z ) } );
		if ( why ) {

			p.prompt = { key: ELLIPSIS, text: why + baitKey };
			return;

		}

		// (the bottom's seen in clear shallow water, and past that on the fish finder, (M22) or her sounder's bottom mode)
		const known = depth < 12 || game.state.stats.finder || game.bottom?.on, B = BOTTOMS[ id ];
		p.prompt = { key: 'E', text: `${ baited ? 'Set a baited trap' : 'Set a trap unbaited' }   ·   ${ known ? `${ feet( depth ) }, ${ B.name }: ${ B.say }` : 'can\'t see the bottom: her sounder\'s bottom mode shows it' }   ·   ${ aboardSaid( baited, aboard ) }${ baitKey }${ none }${ this._shut() }` };
		if ( inp.hit( 'KeyE' ) ) this._startSet( x, z, depth, id, aboard );

	}

	// (v2.8.0) At her hauler with another prompt up (at the dock it's her rail's "Step ashore", E's): B still baits one, said after it.
	// Yours on her deck, or (guest work) hers, as _offer and _offerCrew offer it
	_offerBaitBeside( aboard, crew ) {

		const app = this.app, p = app.player, game = this.game, inp = app.input, pr = p.prompt;
		if ( p.mode !== 'deck' || game.rod.equipped || game.net.equipped || game.fight || pr.key !== 'E' ) return;
		if ( crew ) {

			const c = crew.o.cur, A = stationsFor( crew.L ), stacked = c.ts | 0;
			if ( this.helping || this._askT > 0 || c.tj || ! ( c.tk > 0 ) || ( c.tv | 0 ) >= stacked || Math.hypot( p.deckPos.x - A.stand.x, p.deckPos.z - A.stand.z ) > STAND_M ) return;
			this.baitOffer = `Bait a trap (${ c.tk } left)`;
			p.prompt = { ...pr, text: pr.text + `   ·   B  bait one (${ c.tk } left)` };
			if ( this._baitHit( inp ) ) this._ask( crew.o, { k: 'bait' } );
			return;

		}

		const a = this.at;
		if ( ! this.on || p.riding || this.job || ! aboard || ! ( ( this.traps.bait | 0 ) > 0 ) || baitedAboard( this.traps, game.state.upgrades ) >= aboard ) return;
		if ( Math.hypot( p.deckPos.x - a.stand.x, p.deckPos.z - a.stand.z ) > STAND_M ) return;
		this.baitOffer = `Bait a trap (${ this.traps.bait | 0 } left)`;
		p.prompt = { ...pr, text: pr.text + `   ·   B  bait a trap (${ this.traps.bait | 0 } left)` };
		if ( this._baitHit( inp ) ) this._bait();

	}

	// (v2.8.0) B, or a gamepad's D-pad left or right (as with the rod out: Game.cycleBait), at her hauler
	_baitHit( inp ) {

		return inp.hit( 'KeyB' ) || ( ! ( this.game.hud && this.game.hud.invOpen ) && ( inp.hit( 'ArrowLeft' ) || inp.hit( 'ArrowRight' ) ) );

	}

	// (v2.8.0) bait loaded into one on her deck, or into the one on her rail (j: that haul) -> what's said of it, or null if there
	// was none to bait or no bait. by: your deckhand's id, if it's theirs
	_bait( j = null, by = null ) {

		const game = this.game, st = game.state;
		if ( j ? j.baited : false ) return null;
		if ( ! baitOne( this.traps, st.upgrades ) ) return null;
		if ( j ) j.baited = j.bag = true;
		st.save();
		st.emit();
		const n = baitedAboard( this.traps, st.upgrades ), aboard = aboardTraps( this.traps, st.upgrades ), left = this.traps.bait | 0;
		const said = j ? `Baited · ${ left ? `bait for ${ left } more` : 'that\'s the last of the bait' }` : `Baited · ${ baitedSaid( n, aboard ) } · ${ left ? `bait for ${ left } more` : 'that\'s the last of the bait' }`;
		if ( ! by ) game.toast( said, 2200 );
		return said;

	}

	// (under water, at a trap of yours whose buoy's gone: another tied on)
	_offerDiver( p, inp ) {

		const c = this.app.camera.position;
		for ( const t of this.traps.set ) {

			if ( t.buoy || Math.hypot( t.x - c.x, t.z - c.z ) > 2.4 || Math.abs( this.app.terrainData.heightAt( t.x, t.z ) - c.y ) > 2.5 ) continue;
			p.prompt = { key: 'E', text: 'Tie a new buoy on your trap' };
			if ( inp.hit( 'KeyE' ) ) {

				t.buoy = true;
				this._dirty = true;
				this.game.state.save();
				this.game.toast( 'A new buoy on it', 2000 );

			}

			return;

		}

	}

	// telling you of a buoy as you come up to it, yours or someone else's, once each time
	_hail( p, crew ) {

		if ( p.mode !== 'boat' && p.mode !== 'deck' ) return;
		// ((guest work) riding, the boat you're on)
		const b = p.riding ? p.boat.position : this.app.boatCtl.position, skipper = crew ? crew.o.person.id : null;
		for ( const n of this._near ) {

			// (by where the trap is: its buoy's place shifts with the tide, (M22) and told of it again each time, it hid all else that was said)
			const d = Math.hypot( n.bx - b.x, n.bz - b.z ), key = hailKey( n );
			if ( d > LEFT_M ) this._hailed.delete( key );
			if ( d > FOUND_M || this._hailed.has( key ) ) continue;
			this._hailed.add( key );
			// ((M22) its buoy gone in a hurricane: over it, by its mark)
			if ( n.mine && ! n.hasBuoy ) this.game.toast( `Your trap's down here, ${ feet( this.depthAt( n.x, n.z ) ) }, its buoy gone · dive on it and tie on another`, 4200 );
			else if ( n.mine ) this.game.toast( `Your buoy · ${ this._soaked( n.trap ) }${ this.on ? ' · come alongside it, starboard side to' : ' · only the lobster boat can haul it' }`, 3600 );
			else if ( n.id === skipper ) this.game.toast( `${ n.name || 'Her owner' }'s buoy · alongside it, starboard side to, and you gaff it at her hauler`, 3600 );
			else this.game.toast( `${ n.name ? `${ n.name }'s` : 'Someone\'s' } buoy · their gear, not yours to touch`, 3000 );

		}

	}

	// ---- (guest work) her deckhand, riding along: at her hauler, what her owner's game is asked to do

	_offerCrew( p, inp, crew ) {

		const { o, L } = crew, c = o.cur, A = stationsFor( L ), boat = p.boat, name = o.person.name, T = this.app.together, way = c.bv ?? boat.flat;
		if ( this.helping ) return this._offerHelp( this.helping, p, inp, A, boat, o );
		if ( Math.hypot( p.deckPos.x - A.stand.x, p.deckPos.z - A.stand.z ) > STAND_M ) return;
		if ( c.tj ) {

			p.prompt = { key: ELLIPSIS, text: c.tb === T.me.id ? 'The hauler\'s bringing it up' : c.tb ? 'The hauler\'s busy' : `${ name }${ c.mate === 'rail' ? '\'s deckhand' : '' } has the hauler` };
			return;

		}

		if ( this._askT > 0 ) {

			p.prompt = { key: ELLIPSIS, text: `At ${ name }'s hauler${ ELLIPSIS }` };
			return;

		}

		// a buoy of hers in reach of the rail
		boat.toWorld( A.reach, _a );
		let best = null, near = Infinity;
		const theirs = this.others[ o.person.id ];
		if ( theirs ) for ( const [ x, z ] of theirs.b ) {

			const w = buoyOffset( x, z, this.depthAt( x, z ) ), d = Math.hypot( x + w.x - _a.x, z + w.z - _a.z );
			if ( d < near ) {

				near = d;
				best = [ x, z ];

			}

		}

		if ( best && near < GAFF_M ) {

			if ( way > HAUL_SPEED ) p.prompt = { key: ELLIPSIS, text: `${ name }'s buoy · she's to slow down for you to gaff it` };
			else {

				p.prompt = { key: 'E', text: `Gaff ${ name }'s buoy${ this._shut() }` };
				if ( inp.hit( 'KeyE' ) ) this._ask( o, { k: 'haul', x: best[ 0 ], z: best[ 1 ] } );

			}

			return;

		}

		const stacked = c.ts | 0;
		if ( ! stacked ) {

			p.prompt = { key: ELLIPSIS, text: best && near < 40 ? `${ name }'s buoy's ${ feet( near ) } off · she wants to be alongside it, starboard side to` : `None of ${ name }'s traps aboard to set` };
			return;

		}

		// ((v2.8.0) her bait, into one of hers on her deck: her owner's game says if there is any: the pose's tk, tv)
		const baited = Math.min( stacked, c.tv | 0 ), baitKey = c.tk > 0 && baited < stacked ? `   ·   B  bait one (${ c.tk } left)` : '';
		if ( baitKey ) {

			this.baitOffer = `Bait a trap (${ c.tk } left)`;
			if ( this._baitHit( inp ) ) return this._ask( o, { k: 'bait' } );

		}

		const { x, z, depth, id } = this.under(), dock = WORLD.boatDock.position;
		const why = whyNot( { depth, bottom: id, speed: way, dock: Math.hypot( x - dock.x, z - dock.z ) } );
		if ( why ) {

			p.prompt = { key: ELLIPSIS, text: why.replace( 'Slow her down', 'She\'s to slow down' ).replace( 'take her clear', 'she\'s to be clear' ) + baitKey };
			return;

		}

		// (the bottom's seen in clear shallow water, and past that on her fish finder)
		const known = depth < 12 || ( c.dash && c.dash.finder ) || this.game.bottom?.on, B = BOTTOMS[ id ];
		p.prompt = { key: 'E', text: `Set one of ${ name }'s traps${ baited ? ', baited' : ', unbaited' }   ·   ${ known ? `${ feet( depth ) }, ${ B.name }: ${ B.say }` : 'can\'t see the bottom' }   ·   ${ stacked } aboard${ baited ? `, ${ baited === stacked ? 'baited' : `${ baited } baited` }` : ', none baited' }${ baitKey }${ this._shut() }` };
		if ( inp.hit( 'KeyE' ) ) this._ask( o, { k: 'set' } );

	}

	_ask( o, body ) {

		const T = this.app.together;
		this._askT = ASK_S;
		T.session.send( 'trap', Object.assign( { to: o.person.id }, body ) );

	}

	// what came up in her trap, on her rail: out at a press each, into your hold, and then her trap's stacked ((v2.8.0) baited first, if
	// she has bait: o, her owner)
	_offerHelp( H, p, inp, A, boat, o = null ) {

		if ( H.card || this.game._cardDismissed ) return; // (this frame's E was the card's)
		const next = H.q[ 0 ];
		if ( next ) {

			const lob = H.q.filter( ( x ) => x.lobster ).length;
			p.prompt = { key: 'E', text: next.legend ? 'Take out the big one, with both hands' : next.lobster ? `Gauge the lobster   ·   ${ lob } in the trap${ this._shut() }` : `Take out the ${ next.label.toLowerCase() }` };
			if ( inp.hit( 'KeyE' ) ) {

				const x = H.q.shift();
				this._takeOut( H, x, boat.toWorld( A.rail, _p ) );
				this.app.together.session.send( 'trap', { to: H.from, k: 'took' } );

			}

			return;

		}

		const canBait = ! H.baited && o && o.cur && o.cur.tk > 0 && this._askT <= 0;
		p.prompt = { key: 'E', text: `Stack ${ H.name }'s trap aboard${ H.baited ? ' · baited' : canBait ? '   ·   B  bait it first' : '' }` };
		if ( canBait ) {

			this.baitOffer = 'Bait it';
			if ( this._baitHit( inp ) ) return this._ask( o, { k: 'bait' } );

		}

		if ( inp.hit( 'KeyE' ) ) {

			this.app.together.session.send( 'trap', { to: H.from, k: 'stack' } );
			this.helping = null;

		}

	}

	// a catch card from her trap, up till it's done with
	_helpCard( dt, lDown, crew ) {

		const H = this.helping, game = this.game;
		if ( ! H ) return;
		if ( ! crew || crew.o.person.id !== H.from || this.app.player.mode !== 'deck' ) {

			this.helping = null;
			return;

		}

		if ( ! H.card ) return;
		H.cardT += dt;
		if ( game.cardEnd( H.card, H.cardT, lDown ) ) {

			game._cardDismissed = true;
			H.card = null;
			if ( game.hud && game.hud.catchOpen ) game.hud.hideCatch();

		}

	}

	// ---- (guest work) her owner's game: what your deckhand asks ('trap': { k: 'set' | 'haul' | 'took' | 'stack', x, z })

	// whoever's riding with you on your deck, at work there (their remote), or null
	_deckhand( id ) {

		const T = this.app.together, o = T && T.others.get( id );
		return o && o.cur && o.cur.ride === T.me.id && o.cur.mode === 'deck' ? o : null;

	}

	_tell( id, body ) {

		const T = this.app.together;
		if ( T ) T.session.send( 'trapIs', Object.assign( { to: id }, body ) );

	}

	asked( b, from, o ) {

		const T = this.app.together, app = this.app, p = app.player, c = app.boatCtl, game = this.game;
		if ( ! T || ! b || b.to !== T.me.id || ! this._deckhand( from ) ) return;
		const name = o.person.name, j = this.job;
		// at the rail with what's in it, and stacking it: theirs to say
		if ( b.k === 'took' || b.k === 'stack' ) {

			if ( ! j || j.by !== from || j.kind !== 'haul' || j.phase !== 'rail' ) return;
			if ( b.k === 'took' ) {

				if ( j.queue ) j.queue.shift();
				return;

			}

			j.phase = 'stack';
			j.t = 0;
			j.queue = [];
			j.stow = aboardTraps( this.traps, game.state.upgrades ) - 1;
			return;

		}

		const no = ( t ) => this._tell( from, { k: b.k, ok: false, t } );
		// ((v2.8.0) her bait into the one on her rail they're working, or into one of hers on her deck)
		if ( b.k === 'bait' && j && j.by === from && j.kind === 'haul' && j.phase === 'rail' ) {

			const said = this._bait( j, from );
			return said ? this._tell( from, { k: 'bait', ok: true, rail: 1, t: said } ) : no( j.baited ? null : 'No trap bait aboard her' );

		}

		if ( ! this.on || p.riding || ( p.mode !== 'deck' && p.mode !== 'boat' ) ) return no( `${ T.me.name || 'Her owner' }'s not aboard her` );
		if ( j ) return no( j.by === from ? null : `${ j.by ? j.byName : T.me.name || 'Her owner' } has the hauler` );
		if ( b.k === 'bait' ) {

			const said = this._bait( null, from );
			if ( ! said ) return no( ( this.traps.bait | 0 ) ? 'Every trap aboard her\'s baited' : 'No trap bait aboard her' );
			game.toast( `${ name } baited one of your traps · ${ baitedSaid( baitedAboard( this.traps, game.state.upgrades ), aboardTraps( this.traps, game.state.upgrades ) ) }`, 2400 );
			return this._tell( from, { k: 'bait', ok: true, t: said } );

		}

		if ( c.moored || c.hauled ) return no( 'Not at the dock: she\'s to go out' );
		this._fit();
		const W = this._boat.group.matrixWorld;
		this._boat.group.updateWorldMatrix( true, false );
		if ( b.k === 'set' ) {

			const aboard = aboardTraps( this.traps, game.state.upgrades );
			if ( ! aboard ) return no( 'None of her traps aboard' );
			_b.copy( this.at.over ).applyMatrix4( W );
			const depth = this.depthAt( _b.x, _b.z ), id = this.bottom( _b.x, _b.z ), dock = WORLD.boatDock.position;
			const why = ! game.state.stats.trapPermit ? NO_PERMIT : whyNot( { depth, bottom: id, speed: c.speed, dock: Math.hypot( _b.x - dock.x, _b.z - dock.z ) } );
			if ( why ) return no( why );
			const said = this._startSet( _b.x, _b.z, depth, id, aboard, from, name );
			this._tell( from, { k: 'set', ok: true, t: said } );
			return;

		}

		if ( b.k === 'haul' && Number.isFinite( b.x ) && Number.isFinite( b.z ) ) {

			// (the one they're gaffing: yours whose buoy's at its place, in reach of her rail)
			const t = this.traps.set.find( ( x ) => x.buoy && Math.abs( x.x - b.x ) < 1 && Math.abs( x.z - b.z ) < 1 );
			if ( ! t ) return no( 'That buoy\'s gone' );
			_a.copy( this.at.reach ).applyMatrix4( W );
			const w = buoyOffset( t.x, t.z, this.depthAt( t.x, t.z ) );
			if ( Math.hypot( t.x + w.x - _a.x, t.z + w.z - _a.z ) > GAFF_M + 2 ) return no( 'Out of reach of her rail' );
			if ( c.speed > HAUL_SPEED ) return no( 'She\'s going too fast to gaff it' );
			this._startHaul( t, from, name );
			game.toast( `${ name } gaffed your buoy`, 2400 );
			this._tell( from, { k: 'haul', ok: true, t: `Gaffed · ${ this._soaked( t ) } · the hauler's bringing it up` } );

		}

	}

	// (v2.8.0) how many of the `stacked` on her deck are baited (atRail: one's on her rail, baited or not: not in the stack)
	_baitedStacked( stacked, atRail ) {

		const j = this.job;
		return Math.max( 0, Math.min( stacked, baitedAboard( this.traps, this.game.state.upgrades ) - ( atRail && j && j.baited ? 1 : 0 ) ) );

	}

	// what your poses carry of her, for everyone else's game to draw: how many stacked on her deck (ts), (v2.8.0) how many of
	// those baited (tv) and the bait she has (tk), the work at her rail
	// (tj: [ 0 a set or 1 + its step, t, x, z, the bottom, yaw, where it's stowed, the haul's time up or what's in it, and the
	// lobsters on her rail's lengths ]), and your deckhand's, if it's theirs (tb)
	wire() {

		if ( ! this.on ) return null;
		const j = this.job, out = {}, aboard = aboardTraps( this.traps, this.game.state.upgrades );
		const atRail = j && j.kind === 'haul' && ( j.phase === 'rail' || j.phase === 'stack' ), stacked = aboard - ( atRail ? 1 : 0 );
		if ( stacked > 0 ) out.ts = stacked;
		// ((v2.8.0) how many of those are baited, and the bait she has for more: her deckhand's to load)
		const baited = this._baitedStacked( stacked, atRail );
		if ( baited > 0 ) out.tv = baited;
		if ( this.traps.bait | 0 ) out.tk = Math.min( 99, this.traps.bait | 0 );
		if ( j ) {

			const lob = j.kind === 'haul' && j.phase === 'rail' && j.queue ? j.queue.filter( ( x ) => x.lobster ).slice( 0, 3 ).map( ( x ) => r1( x.cm ) ) : [];
			out.tj = [ j.kind === 'set' ? 0 : 1 + PHASES.indexOf( j.phase ), r2( j.t ), r1( j.trap.x ), r1( j.trap.z ), r2( j.bottom ), r3( j.yaw ), j.stow | 0, r2( j.total || 0 ), ...lob ];
			if ( j.by ) out.tb = j.by;

		}

		return out;

	}

	// her owner's game has answered ('trapIs': { k, ok, t, ... })
	told( b, from ) {

		const game = this.game;
		this._askT = 0;
		if ( b.t ) game.toast( String( b.t ), 3000 );
		if ( b.k === 'bait' && b.ok && b.rail && this.helping && this.helping.from === from ) this.helping.baited = true; // ((v2.8.0) the one on her rail)
		if ( b.k !== 'rail' || ! Array.isArray( b.q ) ) {

			if ( b.k === 'lost' && this.helping && this.helping.from === from ) this.helping = null;
			return;

		}

		// what's in it, as it came up
		const q = [];
		for ( const x of b.q.slice( 0, 24 ) ) {

			if ( ! x || typeof x !== 'object' ) continue;
			if ( x.lobster && Number.isFinite( x.cm ) && Number.isFinite( x.kg ) ) q.push( { lobster: true, cm: x.cm, kg: x.kg, berried: !! x.berried } );
			else if ( ! x.lobster && typeof x.label === 'string' ) q.push( { species: FISH[ x.species ] ? x.species : null, label: x.label.slice( 0, 40 ), kg: Number.isFinite( x.kg ) ? x.kg : 0 } );

		}

		const o = this.app.together.others.get( from );
		const trap = { x: Number( b.x ) || 0, z: Number( b.z ) || 0 };
		this.helping = { from, name: o ? o.person.name : 'her owner', trap, q, place: game.placeAt( trap.x, trap.z ), card: null, cardT: 0 };

	}

	// ---- setting one ((guest work) by: your deckhand's id, who: their name, if it's theirs)
	_startSet( x, z, depth, id, aboard, by = null, who = null ) {

		const game = this.game, st = game.state, c = this.traps;
		const mark = st.chart.mark( x, z, game.tradeDay, true );
		// ((M17) baited, if there's bait: one trap's worth of what's aboard, her owner's. (v2.8.0) If one aboard's been baited: they go first)
		const n = baitedAboard( c, st.upgrades ), baited = n > 0;
		c.baited = Math.max( 0, n - 1 );
		const trap = { x: Math.round( x * 10 ) / 10, z: Math.round( z * 10 ) / 10, T: this._T(), at: Date.now(), seed: Math.floor( Math.random() * 2147483647 ), buoy: true, mark: mark ? mark.id : null, seen: this._T(), q: BOTTOMS[ id ].q, size: BOTTOMS[ id ].sizeCm, ...( baited ? {} : { bait: false } ) };
		c.set.push( trap );
		this._hailed.add( hailKey( trap ) ); // ((M22) you know that one: told of its buoy, whether it's baited went by unread)
		st.save();
		st.emit();
		this._dirty = true;
		this._aboard = aboard - 1;
		this._stowed( aboard - 1 );
		this.job = { kind: 'set', t: 0, trap, stow: aboard - 1, bottom: this.app.terrainData.heightAt( x, z ), splashed: false, thrown: false, yaw: trap.seed % 6.28, by, byName: who, bag: baited };
		const a = this.app.audio;
		if ( a && a.netReady ) a.netReady();
		// ((M22) whether it's baited said first, either way)
		const said = baited ? 'baited' : 'no bait in it: it\'ll fish about a third as well', no = mark ? mark.id : c.set.length;
		if ( who ) {

			game.toast( `${ who } set one of your traps, ${ baited ? 'baited' : 'no bait in it' } · trap ${ no } on your chart`, 3600 );
			return `Trap ${ no } set, ${ said } · ${ this.traps.set.length } out, on her chart`;

		}

		// ((M19) Joe's now. (v2.8.0) And if there's bait aboard, it wanted loading first)
		const next = baited ? 'leave it overnight: the first night brings most of it' : c.bait | 0 ? `${ game.keyName( 'B' ) } baits the next one first` : 'Joe sells bait';
		game.toast( `Trap ${ no } set, ${ said } · ${ this.traps.set.length } out, on your chart · ${ next }`, baited ? 3600 : 5000 );

	}

	// ---- hauling one
	_startHaul( trap, by = null, who = null ) {

		const a = this.app.audio;
		if ( a && a.netReady ) a.netReady();
		const d = this.depthAt( trap.x, trap.z ), o = buoyOffset( trap.x, trap.z, d );
		// ((v2.8.0) bag: what's left of its bait in it as it comes up, drawn)
		const bag = trap.bait !== false && soakOf( trap, this._T() ).nights < BAIT.nights;
		this.job = { kind: 'haul', phase: 'gaff', t: 0, trap, o, bottom: this.app.terrainData.heightAt( trap.x, trap.z ), yaw: trap.seed % 6.28, y: 0, surfaced: false, queue: null, card: null, by, byName: who, gone: 0, bag };
		if ( a && a.netThrow ) a.netThrow( 0.4 );

	}

	// (M22) a hired hand's told to get one in (crew/Hands.js): thrown for and drawn alongside, then hauled as you'd haul it, at the lever
	// himself. What's in it is yours to go through, at her rail
	hook( trap ) {

		if ( this.job ) return;
		this._startHaul( trap );
		Object.assign( this.job, { hand: true, phase: 'throw', total: 0 } );

	}

	// the work at someone else's rail, as their poses have it (their hand's: Together._mate), or null
	workOf( id ) {

		return this._mirrors.get( id ) || null;

	}

	// called off: before it's on the hauler, the hook's got back and the buoy's let go of; after, it comes up
	unhook() {

		const j = this.job;
		if ( j && j.hand && ( j.phase === 'throw' || j.phase === 'draw' ) ) this.job = null;

	}

	// how far off her rail its buoy is
	_buoyOff( j ) {

		this._boat.group.updateWorldMatrix( true, false );
		_a.copy( this.at.reach ).applyMatrix4( this._boat.group.matrixWorld );
		return Math.hypot( j.trap.x + j.o.x - _a.x, j.trap.z + j.o.z - _a.z );

	}

	_work( dt, lDown ) {

		const j = this.job, app = this.app, p = app.player, game = this.game, c = app.boatCtl, A = app.audio;
		j.t += dt;
		if ( j.kind === 'set' ) {

			// off the stack, on to the rail, over the side; the buoy after it; down to the bottom
			const toRail = 0.7, over = 0.5, sea = G.seaLevel.value;
			if ( j.t > toRail + over && ! j.splashed ) {

				j.splashed = true;
				if ( A && A.netSplash ) A.netSplash( _p.set( j.trap.x, sea, j.trap.z ), 0.8 );
				if ( app.spray ) app.spray.emit( _p.set( j.trap.x, sea + 0.1, j.trap.z ), _a.set( 0, 2.2, 0 ), 18, 0.05, SPRAY.DROPLET, { spread: 1.2, jitter: 0.5 } );

			}

			if ( j.t > toRail + over + ( sea - j.bottom ) / 1.0 ) this.job = null;
			return;

		}

		// let go of it: off the deck, or she's going off with it ((guest work) your deckhand's: off her deck a moment)
		const hand = j.by ? this._deckhand( j.by ) : null;
		j.gone = j.by && ! hand ? ( j.gone || 0 ) + dt : 0;
		if ( j.phase !== 'rail' && j.phase !== 'stack' && ( ( j.by ? j.gone > GONE_S : ! j.hand && p.mode !== 'deck' ) || c.speed > HAUL_SPEED ) ) {

			this.job = null;
			if ( j.phase === 'throw' || j.phase === 'draw' ) return game.toast( 'She\'s going too fast: he\'s let go of the buoy', 2600 );
			if ( A && A.haulerRun ) A.haulerRun( false );
			game.toast( 'The warp came off the hauler · the trap\'s gone back down', 3000 );
			if ( j.by ) this._tell( j.by, { k: 'lost', t: 'The warp came off the hauler · her trap\'s gone back down' } );
			return;

		}

		// (and at the rail, gone: what's left in it goes back over the side, and the trap's stacked)
		if ( j.by && j.phase === 'rail' && j.gone > GONE_S ) {

			j.phase = 'stack';
			j.t = 0;
			j.queue = [];
			j.stow = aboardTraps( this.traps, game.state.upgrades ) - 1;
			return;

		}

		if ( j.phase === 'throw' ) {

			if ( j.t >= throwS ) {

				j.phase = 'draw';
				j.t = 0;
				j.total = drawS( j.off = this._buoyOff( j ) );

			}

		} else if ( j.phase === 'draw' ) {

			if ( this._buoyOff( j ) > LIMIT.reach + THROW.slip ) {

				this.job = null;
				game.toast( 'The hook\'s pulled out: she\'s drifted off it', 2800 );

			} else if ( j.t >= j.total ) {

				j.phase = 'gaff';
				j.t = 0;
				if ( A && A.netThrow ) A.netThrow( 0.4 );

			}

		} else if ( j.phase === 'gaff' ) {

			if ( j.t > 0.7 ) {

				j.phase = 'up';
				j.t = 0;
				if ( A && A.haulerRun ) A.haulerRun( true );
				this._boat.group.updateWorldMatrix( true, false );
				// ((M19) at her hauler's speed: the bigger head and pump, Gear's hauler)
				j.total = haulS( _a.copy( this.at.block ).applyMatrix4( this._boat.group.matrixWorld ).y - TRAP.H - 0.3 - j.bottom, this.game.state.stats.haulerMs );

			}

		} else if ( j.phase === 'up' ) {

			if ( j.t >= j.total ) {

				j.phase = 'swing';
				j.t = 0;
				if ( A && A.haulerRun ) A.haulerRun( false );

			}

		} else if ( j.phase === 'swing' ) {

			if ( j.t >= 1.0 ) {

				j.phase = 'rail';
				j.t = 0;
				this._landed( j );

			}

		} else if ( j.phase === 'rail' ) {

			if ( j.card && ! j.by ) {

				j.cardT += dt;
				const end = game.cardEnd( j.card, j.cardT, lDown );
				if ( end ) {

					game._cardDismissed = true;
					j.card = null;
					if ( game.hud && game.hud.catchOpen ) game.hud.hideCatch();

				}

			}

			// ((M22) her hand stacks it, emptied: at once if you're not at her rail, a while on if you are, to bait it first)
			const near = p.mode === 'deck' && Math.hypot( p.deckPos.x - this.at.stand.x, p.deckPos.z - this.at.stand.z ) < STAND_M;
			if ( j.hand && ! j.card && ! ( j.queue && j.queue.length ) && ( j.idle = ( j.idle || 0 ) + dt * ( near ? 0.2 : 1 ) ) > 2.5 ) {

				j.phase = 'stack';
				j.t = 0;
				j.stow = aboardTraps( this.traps, game.state.upgrades ) - 1;

			}

		} else if ( j.t >= 0.7 ) {

			// stacked
			this.job = null;
			this._aboard = - 1;

		}

	}

	// on the rail: off the sea and off your chart, and what's in it
	_landed( j ) {

		const t = j.trap, game = this.game, st = game.state, list = this.traps.set, d = Math.max( 0, this.depthAt( t.x, t.z ) );
		let q = t.q, size = t.size;
		if ( ! Number.isFinite( q ) ) {

			const B = BOTTOMS[ this.bottom( t.x, t.z ) ];
			q = B.q;
			size = B.sizeCm;

		}

		const r = haulOf( t, q, size, d, this._T() );
		j.soak = r.soak;
		j.bag = false; // ((v2.8.0) what's left of the old bait shaken out over the side: B baits it again before it's stacked)
		j.place = game.placeAt( t.x, t.z );
		// ((M22) and the one with a name, if it's set where that lives: Legends.js. In your own hands only, not a deckhand's)
		const own = ! j.by && game.legends ? game.legends.trapped( t, q ) : null;
		j.queue = [ ...( own ? [ own ] : [] ), ...r.lobsters.map( ( l ) => ( { ...l, lobster: true } ) ), ...r.others ];
		j.total = j.queue.length;
		const k = list.indexOf( t );
		if ( k >= 0 ) list.splice( k, 1 );
		if ( t.mark !== null ) st.chart.unmark( t.mark );
		this._dirty = true;
		st.save();
		st.emit();
		const bait = baitSaid( t, r.soak );
		const empty = ! j.queue.length && ( r.soak.nights < 1 ? 'Empty · they forage by night, leave it overnight at least' : `Empty${ bait ? ` · ${ bait }` : '' }` );
		// ((guest work) your deckhand's: theirs to take out, into their own hold)
		if ( j.by ) {

			this._tell( j.by, { k: 'rail', q: j.queue, x: t.x, z: t.z, t: empty || `${ nightsSaid( r.soak.nights ) } · ${ j.queue.filter( ( x ) => x.lobster ).length } lobster${ j.queue.filter( ( x ) => x.lobster ).length === 1 ? '' : 's' } in it${ bait ? ` · ${ bait }` : '' }` } );
			return;

		}

		if ( empty ) game.toast( empty, 3000 );
		else if ( bait ) game.toast( `${ nightsSaid( r.soak.nights ) } · ${ bait }`, 2600 ); // ((M17) why it's few)

	}

	_offerRail( j, p, inp ) {

		const game = this.game;
		if ( j.card ) return;
		const next = j.queue && j.queue[ 0 ];
		if ( next ) {

			const lob = j.queue.filter( ( x ) => x.lobster ).length;
			p.prompt = { key: 'E', text: next.legend ? 'Take out the big one, with both hands' : next.lobster ? `Gauge the lobster   ·   ${ lob } in the trap${ this._shut() }` : `Take out the ${ next.label.toLowerCase() }` };
			if ( inp.hit( 'KeyE' ) ) this._takeOut( j, j.queue.shift() );
			return;

		}

		// ((v2.8.0) and baited again before it's stacked, if there's bait)
		const canBait = ! j.baited && ( this.traps.bait | 0 ) > 0;
		p.prompt = { key: 'E', text: `Stack it aboard${ j.baited ? ' · baited' : canBait ? '   ·   B  bait it first' : '' }` };
		if ( canBait ) {

			this.baitOffer = 'Bait it';
			if ( this._baitHit( inp ) ) {

				this._bait( j );
				return;

			}

		}

		if ( inp.hit( 'KeyE' ) ) {

			j.phase = 'stack';
			j.t = 0;
			j.stow = aboardTraps( this.traps, game.state.upgrades ) - 1;

		}

	}

	// one out of the trap: a lobster on the gauge (the same rules as a diver's, Game.gaugeLobster), the rest as they are
	// ((guest work) j: your haul, or what came up in hers; sea: where her rail is, if it's hers)
	_takeOut( j, x, sea = null ) {

		const game = this.game, st = game.state, A = this.app.audio;
		if ( ! sea ) sea = _p.copy( this.at.rail ).applyMatrix4( this._boat.group.matrixWorld );
		if ( x.lobster || x.species ) {

			const species = x.lobster ? 'lobster' : x.species;
			const release = x.lobster && ! x.legend ? lobsterBack( x.cm, x.berried, game.yearDay, FISH.lobster.minCm ) : null; // ((M22) every one in the closed season)
			const entry = st.addFish( species, x.kg, game.hour, { method: 'trap', cm: x.cm ?? null, day: game.tradeDay, release, place: j.place, legend: x.legend ? { x: j.trap.x, z: j.trap.z } : null } );
			const info = st.lastCatch;
			if ( info.legend ) game.legends.landed( info );
			game.charted( species, info.place, _a.set( j.trap.x, 0, j.trap.z ) );
			info.wanted = entry ? game.wantedFor( entry ) : null;
			if ( this.app.together ) {

				const isle = this.app.together.caught( species, info.kg, info.cm, 'trap', info.place, info.legend );
				info.islandRecord = isle.island;
				info.islandHeld = isle.held || null;
				info.placeRecord = isle.place ? info.place : null;

			}

			if ( game.hud && ( info.legend || info.kept || info.newSpecies || info.record || game.state.roomFor( info ) ) ) {

				j.card = info;
				j.cardT = 0;
				game.hud.showCatch( info, 9000 );

			} else {

				const name = FISH[ species ].name, size = x.lobster ? `${ ( info.cm * CARAPACE / 2.54 ).toFixed( 2 ) } in carapace` : '';
				const why = { closed: 'closed season, over the side', short: 'short, over the side', berried: 'carrying eggs, over the side she goes' }[ info.why ] || ( info.bag && info.bag.full ? 'your bag\'s full today, over the side' : info.aboard ? '250 lb of them aboard, the most she may carry: over the side' : ! info.kept ? 'no room, over the side' : `$${ info.value }` );
				game.toast( [ name, size, why ].filter( Boolean ).join( ' · ' ), 3200 );

			}

			if ( ! info.kept && A && A.fishSplash ) A.fishSplash( sea, 0.3 );

		} else {

			game.toast( `${ x.label } · back over the side`, 2200 );
			if ( A && A.plop ) A.plop( sea );

		}

	}

	// ---- (M17) Marta's ((M19) Joe's): a bag of bait, for Traps.BAIT.per traps
	buyBait() {

		const st = this.game.state, cost = buyBait( this.traps, st.money );
		if ( ! cost ) return false;
		st.money -= cost;
		st.save();
		st.emit();
		return true;

	}

	// ---- the weather on them, and a word as a hurricane comes
	_reckon( dt ) {

		const app = this.app, game = this.game, s = app.settings;
		const news = app.weather && app.weather.news;
		if ( news && this.traps.set.length && news.stage === 'warning' && ! this._said.has( news.onset ) ) {

			this._said.add( news.onset );
			// ((M22) none's lost or moved now: a buoy can go, and what's in it)
			const one = this.traps.set.length === 1;
			game.toast( `You've ${ this.traps.set.length } trap${ one ? '' : 's' } out · ${ one ? 'it\'ll stay where it\'s' : 'they\'ll stay where they\'re' } set, but a hurricane can take ${ one ? 'its buoy' : 'buoys' } and what's in ${ one ? 'it' : 'them' }, the shallowest first`, 5600 );

		}

		this._note();
		this._settleT -= dt;
		if ( this._settleT > 0 ) return;
		if ( ! this._looked ) this._firstLook();
		if ( ! this.traps.set.length ) return;
		this._settleT = SETTLE_S;
		// (not the one coming up: it's in the boat's hands)
		const hauling = this.job && this.job.trap, kept = hauling && this.traps.set.includes( hauling );
		if ( kept ) this.traps.set.splice( this.traps.set.indexOf( hauling ), 1 );
		const events = settle( this.traps, this._T(), { depth: ( x, z ) => this.depthAt( x, z ), pick: app.weatherPick ? app.weatherPick() : null, since: s.weatherSince } );
		if ( kept ) this.traps.set.push( hauling );
		if ( ! events.length ) return;
		for ( const e of events ) if ( e.fate === 'buoy' ) this._remark( e.trap );
		game.state.save();
		game.state.emit();
		this._dirty = true;
		this._told.push( { said: trapsTold( events ), sub: 'After the hurricane' } );

	}

	// (M22) once, as you're here: the traps an older game's hurricanes had, back on your deck (Traps.cleanTraps), told of; and each
	// one out marked on your chart where it is (an older game's storms dragged some off their marks, and a full chart had no room)
	_firstLook() {

		this._looked = true;
		const st = this.game.state, t = this.traps, back = t.back | 0;
		for ( const trap of t.set ) this._remark( trap );
		if ( ! back ) return;
		this._told.push( { said: backTold( back ), sub: 'Your lobster traps', then: () => {

			t.back = 0;
			st.save();

		} } );

	}

	// (M22) its mark on your chart, where it lies: it's what a trap with no buoy's found by
	_remark( trap ) {

		const c = this.game.state.chart, m = c.marks.find( ( x ) => x.trap && x.id === trap.mark );
		if ( m && Math.hypot( m.x - trap.x, m.z - trap.z ) < 3 ) return;
		if ( m ) c.unmark( m.id );
		const is = c.mark( trap.x, trap.z, m ? m.day : null, true );
		if ( is ) trap.mark = is.id;

	}

	// (M22) Marta's notes on them, one at a time, and never over another of hers (her boat's, as you're back: Game.tellAway) or a panel
	_note() {

		const game = this.game, hud = game.hud, n = this._told[ 0 ];
		if ( ! n || ! hud || ! hud.showAwayNote || game.awayTold || hud.noteOpen || hud.standOpen || hud.invOpen || hud.catchOpen || ( game.guide && game.guide.open ) ) return;
		this._told.shift();
		hud.showAwayNote( n.said, n.sub );
		if ( n.then ) n.then();

	}

	// ---- the buoys everyone sees: the group's save, written when yours change and told to whoever's here
	_shared( dt ) {

		const T = this.app.together;
		if ( ! T || ! T.portal || ! T.portal.save || ! T.portal.save.shared ) return;
		if ( ! this._read ) {

			this._read = true;
			T.session.on( 'buoys', ( raw ) => {

				this.others = cleanBuoys( raw );

			} );
			T.portal.save.shared.get( 'buoys' ).then( ( raw ) => {

				this.others = cleanBuoys( raw );
				// (still out there, whoever's come since: the record's life starts again from now)
				if ( this.traps.set.length || this.game.state.crab.strings.length ) this._dirty = true;

			} ).catch( ( e ) => console.warn( 'buoys', e ) );

		}

		this._shareT -= dt;
		if ( ! this._dirty || this._shareT > 0 ) return;
		this._dirty = false;
		this._shareT = 2;
		const me = T.me, rec = buoyRecord( { name: me.name, traps: this.traps, at: Date.now(), crab: this.game.crab ? this.game.crab.buoysOut() : [] } );
		T.portal.save.shared.update( 'buoys', ( cur ) => {

			const c = cleanBuoys( cur );
			if ( rec.b.length || rec.c ) c[ me.id ] = rec;
			else delete c[ me.id ];
			return c;

		} ).then( ( saved ) => {

			this.others = cleanBuoys( saved );
			if ( T.others.size ) T.session.send( 'buoys', saved );

		} ).catch( ( e ) => console.warn( 'buoys', e ) );

	}

	// ---- what's drawn
	_gather() {

		const app = this.app, cam = app.camera.position, [ far ] = REACH[ app.tier ] || REACH.high, list = this._near, T = app.terrainData, now = this._T();
		list.length = 0;
		const add = ( x, z, mine, trap, id, name, hasBuoy ) => {

			const d = Math.hypot( x - cam.x, z - cam.z );
			if ( d > far ) return;
			const depth = this.depthAt( x, z ), o = buoyOffset( x, z, depth );
			// ((v2.8.0) bag: yours, its bait not yet gone; h: its buoy's height on the waves, looked up as it's drawn)
			const bag = !! trap && trap.bait !== false && soakOf( trap, now ).nights < BAIT.nights;
			list.push( { x, z, d, bx: x + o.x, bz: z + o.z, bottom: T.heightAt( x, z ), colours: buoyColours( id ), id, mine, trap, name, hasBuoy, yaw: ( x * 7.3 + z * 3.1 ) % 6.28, bag, h: null } );

		};

		const myId = app.together && app.together.me ? app.together.me.id : null;
		for ( const t of this.traps.set ) add( t.x, t.z, true, t, myId, null, t.buoy );
		for ( const [ id, r ] of Object.entries( this.others ) ) {

			if ( id === myId ) continue;
			for ( const [ x, z ] of r.b ) add( x, z, false, null, id, r.n, true );

		}

		list.sort( ( a, b ) => a.d - b.d );
		// ((M22) with more about than are drawn, yours before the others' furthest)
		if ( list.length > MAX.buoy ) {

			let room = MAX.buoy - list.filter( ( n ) => n.mine ).length;
			this._near = list.filter( ( n ) => n.mine || room -- > 0 );

		}

	}

	_build() {

		if ( this.meshes ) return true;
		const app = this.app;
		this.meshes = new TrapMeshes( { ground: app.terrain, scene: app.scene, shadows: app.tier !== 'low' } );
		return true;

	}

	_draw( dt, aboard ) {

		const app = this.app, boat = this._boat, j = this.job;
		this._nearT -= dt;
		if ( this._nearT <= 0 ) {

			this._nearT = 0.25;
			this._gather();

		}

		const atRail = j && j.kind === 'haul' && ( j.phase === 'rail' || j.phase === 'stack' );
		const stacked = aboard - ( atRail ? 1 : 0 );
		const cam = app.camera.position, by = this.on && boat.group.parent && boat.group.position.distanceTo( cam ) < ABOARD_M;
		if ( ! this.meshes && ! this._near.length && ! ( this.on && aboard ) && ! j && ! this._theirs.length ) return;
		this._build();
		const M = this.meshes, sea = G.seaLevel.value, [ , farTrap ] = REACH[ app.tier ] || REACH.high;
		M.begin();
		if ( by ) boat.group.updateWorldMatrix( true, false );
		const W = boat.group.matrixWorld;
		// on her deck ((v2.8.0) the baited ones on top, as they're set first)
		const baited = by ? this._baitedStacked( stacked, atRail ) : 0;
		if ( by ) for ( let i = 0; i < stacked; i ++ ) M.trap( _m.multiplyMatrices( W, stowMatrix( boat.lines, i, _n ) ), stowWear( i ), i >= stacked - baited );
		// ((guest work) and on the others')
		for ( const e of this._theirs ) for ( let i = 0; i < e.stacked; i ++ ) M.trap( _m.multiplyMatrices( e.W, stowMatrix( e.L, i, _n ) ), stowWear( i ), i >= e.stacked - e.baited );
		// on the sea
		let bobbing = 0;
		const time = G.time.value, q = app.query, tq = q ? q.resultTime : 0;
		this._tick = ( this._tick + 1 ) % FAR_EVERY;
		const k = app.renderer.getSize( _size ).y / 2 / Math.tan( app.camera.fov * Math.PI / 360 );
		for ( const n of this._near ) {

			const t = n.trap, theirs = t ? null : this._theirJob( n );
			if ( j && t && j.trap === t && ( j.kind === 'set' || j.phase !== 'gaff' ) ) continue;
			if ( theirs && ( theirs.kind === 'set' || theirs.phase !== 'gaff' ) ) continue;
			const onDeck = ( j && t && j.trap === t && j.kind === 'haul' && j.phase === 'gaff' ) || !! theirs;
			if ( n.d < farTrap ) M.trap( _m.compose( _p.set( n.x, n.bottom + 0.02, n.z ), _q.setFromAxisAngle( _y, n.yaw ), _s ), wearAt( n.x, n.z ), n.bag );
			if ( ! n.hasBuoy || onDeck ) continue;
			// ((v2.8.0) past the nearest BOB_N, on the waves as they were a few frames ago: in a chop the sine they bobbed on left
			// them under the crests drawn round them)
			const rides = bobbing < BOB_N;
			if ( ! rides && q && bobbing < MAX.buoy && ( n.h === null || ( bobbing + this._tick ) % FAR_EVERY === 0 ) ) n.h = q.heightAt( n.bx, n.bz, tq );
			bobbing ++;
			this._drawBuoy( M, n.bx, n.bz, n.x, n.bottom + TRAP.H, n.z, n.colours, n.yaw, rides, time, q, tq, sea, rides ? null : n.h, buoyGrown( Math.hypot( n.bx - cam.x, sea - cam.y, n.bz - cam.z ), k, n.mine ) );

		}

		if ( this.hooks ) this.hooks.begin();
		if ( j ) this._drawJob( M, W, j, sea, time, q, tq );
		for ( const e of this._theirs ) if ( e.job ) this._drawJob( M, e.W, e.job, sea, time, q, tq, e.A, e.L, e.colours, e.o.person.id, e.o.boat.userData.model );
		if ( this.hooks ) this.hooks.end();
		M.commit();

	}

	// (guest work) the work at someone's rail that's this trap of theirs, if any (n: one of _near)
	_theirJob( n ) {

		for ( const e of this._theirs ) {

			const m = e.job;
			if ( m && e.o.person.id === n.id && Math.abs( m.trap.x - n.x ) < 0.3 && Math.abs( m.trap.z - n.z ) < 0.3 ) return m;

		}

		return null;

	}

	// (guest work) the others' boats with the hauler, near enough, as their poses have them: her stack, and the work at her rail
	_gatherTheirs( dt ) {

		const T = this.app.together, list = this._theirs, cam = this.app.camera.position, A = this.app.audio;
		list.length = 0;
		if ( ! T ) return;
		for ( const o of T.others.values() ) {

			const c = o.cur, id = o.person.id, b = o.boat, L = b && b.userData.model && b.userData.model.lines, f = c && ( c.drawn || c.boat );
			if ( ! c || ! f || c.boatId !== 'lobster' || ! b || ! b.visible || ! L || ( ! c.ts && ! c.tj ) || f.pos.distanceTo( cam ) > ABOARD_M ) {

				this._mirrors.delete( id );
				continue;

			}

			// (where her copy's put this frame, from her owner's pose: her copy's own matrix is last frame's till Together's placed her)
			const W = ( this._frames.get( id ) || this._frames.set( id, new Matrix4() ).get( id ) ).compose( f.pos, f.quat, _s );
			const job = c.tj ? this._mirror( id, c.tj, dt ) : null;
			if ( ! job ) this._mirrors.delete( id );
			const stacked = Math.min( c.ts | 0, STOW.length );
			list.push( { o, W, A: stationsFor( L ), L, stacked, baited: Math.min( stacked, c.tv | 0 ), job, colours: buoyColours( id ) } );
			// (its splash as it goes over the side, heard and seen here too)
			if ( job && job.kind === 'set' && ! job.splashed && job.t > 1.2 ) {

				job.splashed = true;
				const sea = G.seaLevel.value;
				if ( A && A.netSplash ) A.netSplash( _p.set( job.trap.x, sea, job.trap.z ), 0.8 );
				if ( this.app.spray ) this.app.spray.emit( _p.set( job.trap.x, sea + 0.1, job.trap.z ), _a.set( 0, 2.2, 0 ), 18, 0.05, SPRAY.DROPLET, { spread: 1.2, jitter: 0.5 } );

			}

		}

	}

	// the work at someone's rail as their poses have it (tj: wire's), run on here between them
	_mirror( id, tj, dt ) {

		if ( ! Array.isArray( tj ) || tj.length < 8 || tj.length > 11 || ! tj.every( Number.isFinite ) ) return null;
		const [ kp, t, x, z, bottom, yaw, stow, total ] = tj, kind = kp === 0 ? 'set' : 'haul', phase = kind === 'haul' ? PHASES[ kp - 1 ] : null;
		if ( kind === 'haul' && ! phase ) return null;
		const key = `${ kind }:${ x }:${ z }`;
		let m = this._mirrors.get( id );
		if ( ! m || m.key !== key ) {

			m = { key, kind, phase, t, trap: { x, z }, o: buoyOffset( x, z, this.depthAt( x, z ) ), surfaced: false, splashed: false };
			this._mirrors.set( id, m );

		}

		if ( m.phase !== phase ) {

			m.phase = phase;
			m.t = t;

		} else {

			m.t += dt;
			if ( Math.abs( m.t - t ) > 0.4 ) m.t = t;

		}

		Object.assign( m, { bottom, yaw, stow: Math.max( 0, Math.min( STOW.length - 1, stow | 0 ) ), total } );
		m.queue = phase === 'rail' ? tj.slice( 8 ).map( ( cm ) => ( { lobster: true, cm } ) ) : null;
		return m;

	}

	// (h: its height on the waves, if it's been looked up; (M22) grown: how much bigger than it is, far off: Traps.buoyGrown)
	_drawBuoy( M, x, z, tx, ty, tz, colours, yaw, rides, time, q, tq, sea, h = null, grown = 1 ) {

		if ( h === null ) h = rides && q ? q.heightAt( x, z, tq ) : sea + Math.sin( time * 0.9 + x ) * 0.12;
		const lean = 0.09;
		_q.setFromAxisAngle( _a.set( Math.cos( time * 0.7 + x ), 0, Math.sin( time * 0.53 + z ) ).normalize(), lean * Math.sin( time * 1.1 + z ) );
		_q.multiply( _qi.setFromAxisAngle( _y, yaw ) );
		_p.set( x, h, z );
		_m.compose( _p, _q, _c.setScalar( grown ) );
		_e.set( tx - x, ty - h, tz - z ).applyQuaternion( _qi.copy( _q ).invert() ).divideScalar( grown );
		M.buoy( _m, colours, _e );

	}

	// ((guest work) yours, or the work at someone else's rail: a, L, colours: her stations, her lines, her buoys' colours)
	_drawJob( M, W, j, sea, time, q, tq, a = this.at, L = this._boat.lines, colours = null, key = '', model = null ) {

		const myC = colours || buoyColours( this.app.together && this.app.together.me ? this.app.together.me.id : null ), wear = wearAt( j.trap.x, j.trap.z );
		const bag = !! j.bag; // ((v2.8.0) its bait in it: yours, as it goes over or comes up; someone else's not said)
		if ( j.kind === 'set' ) {

			const toRail = 0.7, over = 0.5, t = j.t, sinkAt = toRail + over;
			if ( t < toRail ) {

				// off the stack, on to the rail
				const u = ease( t / toRail );
				stowMatrix( L, j.stow, _n );
				_n.decompose( _p, _q, _c );
				_p.lerp( a.rail, u );
				_p.y += Math.sin( u * Math.PI ) * 0.35;
				_q.slerp( _qi.setFromAxisAngle( _y, Math.PI / 2 ), u );
				M.trap( _m.multiplyMatrices( W, _n.compose( _p, _q, _s ) ), wear, bag );

			} else if ( t < sinkAt ) {

				// over the side
				const u = ( t - toRail ) / over;
				_p.copy( a.rail ).lerp( a.over, ease( u ) );
				_p.y = a.rail.y - u * u * ( a.rail.y - sea );
				_q.setFromAxisAngle( _y, Math.PI / 2 );
				M.trap( _m.multiplyMatrices( W, _n.compose( _p, _q, _s ) ), wear, bag );

			} else {

				const y = Math.max( j.bottom + 0.02, sea - TRAP.H - ( t - sinkAt ) * 1.0 );
				M.trap( _m.compose( _p.set( j.trap.x, y, j.trap.z ), _q.setFromAxisAngle( _y, j.yaw ), _s ), wear, bag );
				// the warp to it, and the buoy after it
				const d = Math.max( 0.5, sea - j.bottom ), o = buoyOffset( j.trap.x, j.trap.z, d ), bx = j.trap.x + o.x, bz = j.trap.z + o.z, u = clamp01( ( t - sinkAt - 0.1 ) / 0.8 );
				if ( u < 1 ) {

					_c.copy( a.rail ).applyMatrix4( W );
					_p.set( mix( _c.x, bx, u ), mix( _c.y, sea, u ) + Math.sin( u * Math.PI ) * 0.8, mix( _c.z, bz, u ) );
					_e.set( j.trap.x - _p.x, y + TRAP.H - _p.y, j.trap.z - _p.z );
					M.buoy( _m.compose( _p, _q.identity(), _s ), myC, _e );

				} else this._drawBuoy( M, bx, bz, j.trap.x, y + TRAP.H, j.trap.z, myC, j.yaw, true, time, q, tq, sea );

			}

			return;

		}

		// ((M22) hooked and drawn in by her hand)
		if ( j.phase === 'throw' || j.phase === 'draw' ) {

			const B = colours ? null : this._boat, mats = B ? B.materials : model && model.materials;
			this.hooks = this.hooks || new BuoyHooks( this.game );
			this.hooks.draw( key, W, j, {
				spot: railSpot( L ), reach: a.reach, material: mats ? mats.fittings : this._boat ? this.app.boat.materials.fittings : M.material, wave: ( x, z ) => q ? q.heightAt( x, z, tq ) : sea,
				trapAt: () => M.trap( _m.compose( _p.set( j.trap.x, j.bottom + 0.02, j.trap.z ), _q.setFromAxisAngle( _y, j.yaw ), _s ), wear, bag ),
				buoy: ( x, z ) => this._drawBuoy( M, x, z, j.trap.x, j.bottom + TRAP.H, j.trap.z, myC, j.yaw, true, time, q, tq, sea ),
			} );
			return;

		}

		// the buoy, gaffed in over the rail, and lying there
		const bo = _c.copy( a.gaffed ).applyMatrix4( W ), gaffX = bo.x, gaffY = bo.y, gaffZ = bo.z;
		if ( j.phase === 'gaff' ) {

			const u = ease( clamp01( j.t / 0.7 ) ), sx = j.from ? j.from.x : j.trap.x + j.o.x, sz = j.from ? j.from.z : j.trap.z + j.o.z;
			M.buoy( _m.compose( _p.set( mix( sx, gaffX, u ), mix( sea, gaffY, u ) + Math.sin( u * Math.PI ) * 0.5, mix( sz, gaffZ, u ) ), _q.identity(), _s ), myC, _e.set( j.trap.x - _p.x, j.bottom + TRAP.H - _p.y, j.trap.z - _p.z ) );
			M.trap( _m.compose( _p.set( j.trap.x, j.bottom + 0.02, j.trap.z ), _q.setFromAxisAngle( _y, j.yaw ), _s ), wear, bag );
			return;

		}

		if ( j.phase === 'up' || j.phase === 'swing' ) M.buoy( _m.compose( _p.set( gaffX, gaffY, gaffZ ), _q.setFromAxisAngle( _a.set( 1, 0, 0 ), 1.2 ), _s ), myC );
		if ( j.phase === 'up' ) {

			// up under the block, drawn in toward her as it comes, its bridle hanging it nose-up
			const block = _b.copy( a.block ).applyMatrix4( W ), u = clamp01( j.t / j.total ), hangY = block.y - TRAP.H - 0.3;
			const y = mix( j.bottom + 0.02, hangY, u ), side = ease( clamp01( u * 1.6 ) ), wave = q ? q.heightAt( j.trap.x, j.trap.z, tq ) : sea;
			const tip = clamp01( ( u - 0.02 ) * 12 ) * 0.5, swing = Math.sin( time * 2.1 ) * 0.1 * clamp01( ( y - wave ) * 2 );
			_p.set( mix( j.trap.x, block.x, side ), y, mix( j.trap.z, block.z, side ) );
			_q.setFromAxisAngle( _y, j.yaw + ( 1 - side ) * 0.6 ).multiply( _qi.setFromAxisAngle( _a.set( 1, 0, swing ).normalize(), tip ) );
			M.trap( _m.compose( _p, _q, _s ), wear, bag );
			if ( ! j.surfaced && y + TRAP.H > wave ) {

				j.surfaced = true;
				const A = this.app.audio;
				if ( A && A.netLift ) A.netLift( _c.set( _p.x, wave, _p.z ) );
				if ( A && A.netSplash ) A.netSplash( _c.set( _p.x, wave, _p.z ), 0.5 );

			}

			// water pouring out of it
			if ( j.surfaced && y > wave && y - wave < 2.5 && this.app.spray ) this.app.spray.emit( _c.set( _p.x, y + 0.15, _p.z ), _a.set( 0, - 1, 0 ), 2, 0.03, SPRAY.DROPLET, { spread: TRAP.W * 0.6, jitter: 0.2 } );
			// the warp, up to the block
			_e.set( _p.x - block.x, y + TRAP.H - block.y, _p.z - block.z );
			M.buoy( _m.compose( _c.copy( block ), _q.identity(), _s ), myC, _e, true );
			return;

		}

		if ( j.phase === 'swing' ) {

			// in on the davit, on to the rail
			const u = ease( clamp01( j.t ) );
			_a.copy( a.block ).setY( a.block.y - TRAP.H - 0.3 );
			_p.lerpVectors( _a, a.rail, u );
			_p.y += Math.sin( u * Math.PI ) * 0.12;
			_q.setFromAxisAngle( _y, Math.PI / 2 * u );
			M.trap( _m.multiplyMatrices( W, _n.compose( _p, _q, _s ) ), wear, bag );
			M.buoy( _m.compose( _c.copy( a.block ).applyMatrix4( W ), _qi.identity(), _s ), myC, _e.copy( _p ).applyMatrix4( W ).sub( _c ).add( _b.set( 0, TRAP.H, 0 ) ), true );
			return;

		}

		// on the rail, with what's in it; or back on to the stack
		if ( j.phase === 'rail' ) {

			_q.setFromAxisAngle( _y, Math.PI / 2 );
			M.trap( _m.multiplyMatrices( W, _n.compose( _p.copy( a.rail ), _q, _s ) ), wear, bag );
			if ( j.queue ) {

				let i = 0;
				for ( const x of j.queue ) {

					if ( ! x.lobster ) continue;
					// (side by side on the wire floor, on its legs)
					const L = x.cm / 100, zs = 0.21 * ( i - 0.5 * ( Math.min( 3, j.total ) - 1 ) );
					_p.set( a.rail.x + ( i % 2 ? 0.17 : - 0.12 ), a.rail.y + 0.07, a.rail.z + zs );
					_q.setFromAxisAngle( _y, Math.PI / 2 + ( i % 2 ? 0.5 : - 0.3 ) );
					M.lobster( _m.multiplyMatrices( W, _n.compose( _p, _q, _c.set( L, L, L ) ) ) );
					if ( ++ i >= 3 ) break;

				}

			}

		} else {

			const u = ease( clamp01( j.t / 0.7 ) );
			stowMatrix( L, Math.max( 0, j.stow ), _n );
			_n.decompose( _p, _q, _c );
			_p.lerpVectors( a.rail, _p, u );
			_p.y += Math.sin( u * Math.PI ) * 0.35;
			_qi.setFromAxisAngle( _y, Math.PI / 2 ).slerp( _q, u );
			M.trap( _m.multiplyMatrices( W, _n.compose( _p, _qi, _s ) ), wear, bag );

		}

	}

}
