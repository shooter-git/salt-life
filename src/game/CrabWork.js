import { LEGENDS, legendCm } from './Legends.js';
import { ELLIPSIS } from '../core/Glyphs.js';
import { Matrix4, Quaternion, Vector2, Vector3 } from '../engine/index.js';
import { G } from '../core/Globals.js';
import { SPRAY } from '../fx/Spray.js';
import { TrapMeshes } from '../world/boat/TrapModel.js';
import { FISH } from './FishTable.js';
import { feet, pounds } from './Units.js';
import { islandTime } from './Weather.js';
import { Deckhand, secondLook } from './rigs/Mate.js';
import { buoyColours, buoyGrown, buoyOffset, soakOf } from './Traps.js';
import { GRAPPLE, GROUNDS, HAUL_SPEED, SORT_S, STRING, aboardPots, baitPot, baitedPots, buyBait, daysSaid, goodness, groundAt, haulS, nextS, ownedPots, potOf, settleStrings, stormTold, stringSaid, whyNot } from './Crab.js';

// (M22) Golden crab, at the rail of the crab boat and out on the sea (the rules: Crab.js; the boat and where her gear is: world/boat/crabber;
// docs/m22/crab.md). As TrapWork is for the lobster boat's traps, and drawn by the same meshes, but a line of pots at a time:
//   SETTING. At her stern, E puts the first pot over and the line runs out behind her; the next is ready once she's gone on STRING.gap m.
//   With nobody at her helm she's left in gear and goes on by herself, slow ahead on the course she's on. The last over, or B, and the
//   buoy's thrown after it, a mark going on your chart.
//   HAULING. Alongside the buoy, starboard side to, E hooks it, and the hauler brings the first pot up: a minute or so, to hold her over the
//   line in or bait the pots on deck. Each comes in on to the rack, is sorted (males of a pound and a quarter into the chilled hold, the
//   rest back), and stacked, and the next is up in a few seconds. A buoy a hurricane's had: the grapnel, dragged across the line at its mark.
//   HER HANDS (stats.hands, 0 to 2) do it by themselves, given the word from her helm (B): one works the hauler and sorts, the other
//   baits and stacks. With one it's slower, with none it's all yours.
// A guest aboard with her owner may do any of it: their press is asked of her owner's game ('crab'), which does it. The catch is hers.

const STAND_M = 1.35; // how near where a job's done from you have to be
const HOOK_M = 12; // m: how far the boathook and a heaved line reach her buoy from under the davit
const OFF_M = 70; // m off the line's end, and the warp's off the hauler
const ABOARD_M = 90, SETTLE_S = 6, ASK_S = 2;
const PULL = { near: 5, by: 0.22, most: 1.3 }; // m off the next pot, m/s² and m/s: how the hauler draws her along the line
const REACH = { low: 450, mid: 550, high: 650 }; // a buoy's drawn to here (TrapWork's)
const T_SET = { slide: 0.8, over: 0.7, sink: 4 }, T_HOOK = 0.9, T_SWING = 1.0, T_STACK = 0.7;
const BAIT_S = [ 0, 5, 2.6 ]; // s for her hands to bait one, by how many she has
const CREW = [ 'helm', 'crab-hauler', 'crab-table', 'crab-table2', 'crab-bait', 'crab-launch', 'crab-rest0', 'crab-rest1' ]; // (as sent)
const PHASES = [ 'hook', 'drag', 'up', 'swing', 'rail', 'sort', 'stack' ];

const _a = new Vector3(), _b = new Vector3(), _c = new Vector3(), _p = new Vector3(), _e = new Vector3(), _s = new Vector3( 1, 1, 1 ), _y = new Vector3( 0, 1, 0 );
const _q = new Quaternion(), _qi = new Quaternion(), _m = new Matrix4(), _n = new Matrix4(), _size = new Vector2();
const clamp01 = ( v ) => Math.min( 1, Math.max( 0, v ) ), ease = ( t ) => t * t * ( 3 - 2 * t ), mix = ( a, b, t ) => a + ( b - a ) * t;
const r1 = ( v ) => Math.round( v * 10 ) / 10, r2 = ( v ) => Math.round( v * 100 ) / 100;
const plural = ( n, one, more = one + 's' ) => `${ n } ${ n === 1 ? one : more }`;

export class CrabWork {

	constructor( game ) {

		this.game = game;
		this.app = game.app;
		this.job = null; // { kind: 'set' | 'haul', string, t, ... }
		this.falling = []; // pots gone over her stern, till they're out of sight: { t, i, baited }
		this.meshes = null;
		this.on = false;
		this.offer = null; // what B does here, for the on-screen controls, or null
		this._boat = null;
		this._aboard = - 1;
		this._near = [];
		this._nearT = this._baitT = this._askT = 0;
		this._settleT = 3;
		this._under = { frame: - 1, x: 0, z: 0, depth: 0, id: 'shallow', q: 0 };
		this._frame = 0;
		this._rail = new Vector3();
		this._told = [];
		this._tally = null; // what the string being hauled has come to: { pots, kept, kg, back }
		this._mirrors = new Map();
		this._said = new Set();

	}

	get crab() {

		return this.game.state.crab;

	}

	// how many paid hands are aboard her with you
	get hands() {

		return this.on && ! this.app.boatCtl.hauled ? this.game.state.stats.hands | 0 : 0;

	}

	boatChanged() {

		this._letGo();
		this.job = null;
		this.falling.length = 0;
		this._boat = null;
		this._aboard = - 1;

	}

	_fit() {

		const b = this.app.boat;
		if ( this._boat === b ) return;
		this._boat = b;
		this.on = !! b && b.id === 'crabber';

	}

	_T() {

		const s = this.app.settings;
		return islandTime( s.day, s.timeOfDay );

	}

	depthAt( x, z ) {

		return G.seaLevel.value - this.app.terrainData.heightAt( x, z );

	}

	// ---- where a pot goes over: her stern, yours or the one you're riding on; null aboard neither. And the ground there (Crab.groundAt),
	// looked up once a frame: the prompt to set one and her sounder's bottom mode read this one answer (as TrapWork's)
	model() {

		const p = this.app.player;
		if ( p.mode !== 'boat' && p.mode !== 'deck' ) return null;
		if ( ! p.riding ) return this.on && this._boat === this.app.boat ? this._boat : null;
		const T = this.app.together, o = T && T.skipper();
		return o && o.cur.boatId === 'crabber' ? p.boat.model : null;

	}

	rail() {

		const M = this.model(), p = this.app.player;
		if ( ! M || ! M.work ) return null;
		this._rail.set( 0, 0, M.lines.zAft - 0.6 );
		return p.riding ? p.boat.toWorld( this._rail, this._rail ) : this._rail.applyMatrix4( this._boat.group.matrixWorld );

	}

	under() {

		const at = this.rail(), U = this._under;
		if ( ! at ) return null;
		if ( U.frame === this._frame && U.x === at.x && U.z === at.z ) return U;
		return Object.assign( U, groundAt( this._depth || ( this._depth = ( x, z ) => this.depthAt( x, z ) ), at.x, at.z ), { frame: this._frame, x: at.x, z: at.z } );

	}

	// the ground there as it's said: 'soft mud, good crab ground · 1,540 ft'
	groundSaid( U = this.under() ) {

		const K = GROUNDS[ U.id ];
		return `${ K.name }, ${ U.id === 'mud' || U.id === 'broken' ? goodness( U.q ) : K.say } · ${ feet( U.depth ) }`;

	}

	// ---- per frame
	update( dt, lDown ) {

		const app = this.app, game = this.game;
		if ( ! app._started || ! app.boat ) return;
		this._frame ++;
		this._fit();
		this._reckon( dt );
		const st = game.state, p = app.player, aboard = this.on ? aboardPots( this.crab, st.upgrades ) : 0;
		if ( aboard !== this._aboard ) this._stowed( aboard );
		this._askT = Math.max( 0, this._askT - dt );
		if ( this.job ) this._work( dt );
		for ( const f of this.falling ) f.t += dt;
		while ( this.falling.length && this.falling[ 0 ].t > T_SET.slide + T_SET.over + T_SET.sink ) this.falling.shift();
		this._card( dt, lDown );
		if ( this.hands && ! this.job ) this._handsBait( dt );
		this.offer = null;
		const M = this.model(), quiet = ! game.rod.equipped && ! game.net.equipped && ! game.fight && ! game.makingRoom;
		if ( M && ( p.mode === 'deck' || p.mode === 'boat' ) ) p.trapWork = p.trapWork || ( p.mode === 'deck' && quiet && !! this._place( M ) );
		if ( M && quiet ) this._offer( M, aboard );
		this._draw( dt, aboard );

	}

	// the pots stacked aft take room on her deck, as colliders; and told the first time they're there
	_stowed( n ) {

		const b = this._boat;
		if ( this.on ) b.colliders = b.colliders.filter( ( c ) => c.tag !== 'trap' ).concat( potColliders( b, n ) );
		if ( n > this._aboard && this._aboard >= 0 && ! this.job ) this.game.toast( `${ plural( n, 'crab pot' ) } aboard, stacked aft · bait them at the chest, set them off her stern past the drop-off`, 5200 );
		this._aboard = n;

	}

	// which of her jobs you're standing at: 'launch' | 'hauler' | 'table' | 'bait', or null
	_place( M ) {

		const p = this.app.player, d = p.deckPos, C = M.crewSpots, W = M.work;
		if ( p.mode !== 'deck' || Math.abs( d.y - W.deck ) > 0.6 ) return null;
		const by = ( x, z, r = STAND_M ) => Math.hypot( d.x - x, d.z - z ) < r;
		return by( 0, W.launch.z + 0.6, 1.7 ) ? 'launch' : by( C.hauler.x, C.hauler.z, 1.1 ) ? 'hauler' : by( C.table.x, C.table.z ) ? 'table' : by( C.bait.x, C.bait.z ) ? 'bait' : null;

	}

	// ---- what's offered: at her stern, the hauler, the table and the bait chest; and from her helm, to her hands
	_offer( M, aboard ) {

		const p = this.app.player, inp = this.app.input, riding = p.riding, theirs = riding ? this._theirs() : null;
		if ( riding && ! theirs ) return;
		const helm = p.mode === 'boat', at = helm ? 'helm' : this._place( M );
		if ( ! at || ( p.prompt && ! helm ) ) return;
		const o = this._can( at, riding ? theirs : this._mine( aboard ) );
		if ( ! o ) return;
		if ( ! helm && o.text ) p.prompt = { key: o.e ? 'E' : ELLIPSIS, text: o.text + ( o.b ? `   ·   B  ${ lower( o.b ) }` : '' ) };
		else if ( helm && ( o.b || o.text ) && ! riding && p.prompt ) p.prompt = { ...p.prompt, text: `${ p.prompt.text } · ${ o.b ? `B ${ lower( o.b ) }` : o.text }` };
		if ( o.b ) this.offer = o.b;
		const k = o.e && ! helm && inp.hit( 'KeyE' ) ? o.e : o.b && this.game.quietKeys() && inp.hit( 'KeyB' ) ? o.bk : null;
		if ( ! k ) return;
		if ( ! riding ) return this.act( k );
		if ( this._askT > 0 ) return;
		this._askT = ASK_S;
		this.app.together.session.send( 'crab', { to: this.app.together.skipper().person.id, k } );

	}

	// how her work stands: for you, from your own save; and for a guest, from her owner's pose (wire)
	_mine( aboard ) {

		const c = this.crab, up = this.game.state.upgrades, j = this.job, near = this._nearest();
		return {
			aboard, baited: baitedPots( c, up ), bait: c.bait | 0, hands: this.hands, near, job: j && { kind: j.kind, phase: j.phase, n: j.kind === 'set' ? j.string.pots.length : j.string.pots.length, ready: this._ready(), togo: this._togo(), crabs: j.pot ? j.pot.crabs.length : 0 },
			moored: this.app.boatCtl.moored || this.app.boatCtl.hauled, speed: this.app.boatCtl.speed,
		};

	}

	_theirs() {

		const o = this.app.together.skipper(), w = o && o.cur.cw;
		if ( ! o || o.cur.boatId !== 'crabber' || ! Array.isArray( w ) || w.length < 11 ) return null;
		const [ aboard, baited, bait, kind, phase, , n, ready, togo, crabs, near ] = w;
		const f = o.cur.drawn || o.cur.boat;
		return { aboard, baited, bait, hands: o.cur.ch | 0, near: near > 0 ? { d: near - 1, said: o.cur.cs || '', slow: false, string: null } : null, job: kind ? { kind: kind === 1 ? 'set' : 'haul', phase: PHASES[ phase ] || null, n, ready: !! ready, togo, crabs } : null, moored: !! o.cur.moored, speed: f && Number.isFinite( o.cur.speed ) ? o.cur.speed : 0 };

	}

	// -> { text, e: what E does or null, b: B's words, bk: what B does }, or null with nothing to say here
	_can( at, S ) {

		const U = this.under(), j = S.job, say = ( text, e = null, b = null, bk = null ) => ( { text, e, b, bk } ), baitB = S.bait > 0 && S.baited < S.aboard;
		if ( j && j.kind === 'set' ) {

			if ( at !== 'launch' && at !== 'helm' ) return null;
			const no = whyNot( { depth: U.depth, id: U.id, speed: S.speed } ), next = `pot ${ j.n + 1 } of ${ Math.min( STRING.most, j.n + S.aboard ) }`;
			if ( at === 'helm' ) return say( no ? `${ no } · or B ends the string` : S.hands ? `Setting: ${ next } ${ j.ready ? 'going' : `in ${ feet( j.togo ) }` } · ${ this.groundSaid( U ) }` : `${ next } from her stern`, null, 'End the string here', 'end' );
			if ( S.hands ) return say( `Your hands are setting the string · ${ next }`, null, 'End it here', 'end' );
			if ( no ) return say( no, null, 'End the string here', 'end' );
			return j.ready ? say( `${ upper( next ) } over the stern${ S.baited ? '' : ', unbaited' }   ·   ${ this.groundSaid( U ) }`, 'next', 'End it here', 'end' ) : say( `${ upper( next ) } in ${ feet( j.togo ) } · she's going slow ahead`, null, 'End it here', 'end' );

		}

		if ( j ) {

			if ( j.phase === 'rail' && ! S.hands && ( at === 'table' || at === 'hauler' ) ) return say( `Sort the pot   ·   ${ j.crabs ? plural( j.crabs, 'crab' ) + ' in it' : 'nothing in it' }`, 'sort' );
			if ( ( at === 'bait' || at === 'launch' ) && baitB && ! S.hands ) return say( `Bait a pot   ·   ${ S.baited } of ${ S.aboard } baited, ${ S.bait } left`, 'bait' );
			if ( at === 'hauler' || at === 'table' ) return say( { hook: 'Hooking the buoy', drag: 'Dragging the grapnel for the line', up: `The hauler's bringing it up · ${ plural( j.n, 'pot' ) } on the line`, swing: 'Swinging it in', rail: 'Your hands are sorting it', sort: 'Sorting it', stack: 'Stacking it' }[ j.phase ] || '' );
			return null;

		}

		// alongside a buoy, or over a line that's lost its one
		const n = S.near;
		if ( n && ( at === 'hauler' || at === 'helm' ) ) {

			const what = n.said, lost = n.string && ! n.string.buoy;
			if ( n.d < ( lost ? GRAPPLE.m : HOOK_M ) ) {

				if ( S.speed > HAUL_SPEED ) return say( `Your ${ lost ? 'line' : 'buoy' } · slow her down to ${ lost ? 'drag for it' : 'hook it' }` );
				if ( at === 'hauler' ) return say( `${ lost ? 'Drag the grapnel for the line' : 'Hook the buoy' }   ·   ${ what }`, 'hook' );
				if ( S.hands ) return say( what, null, lost ? 'Drag for the line' : 'Have the buoy hooked', 'hook' );
				return null;

			}

			if ( n.d < 60 && ( at === 'hauler' || S.hands ) ) return say( `Your buoy's ${ feet( n.d ) } off · bring her alongside it, starboard side to` );

		}

		if ( at === 'bait' || ( at === 'launch' && S.aboard && S.moored ) ) {

			if ( ! S.aboard ) return at === 'bait' ? say( S.bait ? `Bait for ${ plural( S.bait, 'pot' ) } in the chest` : 'The bait chest: empty · Joe sells it' ) : null;
			if ( baitB ) return say( `Bait a pot   ·   ${ S.baited } of ${ S.aboard } baited, ${ S.bait } left`, 'bait' );
			return say( S.baited >= S.aboard ? `${ S.aboard === 1 ? 'The pot\'s' : `All ${ S.aboard } pots are` } baited${ S.moored ? ' · the crab ground\'s past the drop-off' : '' }` : 'No bait aboard · Joe sells it' );

		}

		if ( ! S.aboard || S.moored ) return null;
		const bait = S.baited ? `${ Math.min( S.baited, STRING.most ) } of ${ Math.min( S.aboard, STRING.most ) } baited` : S.bait ? 'none baited' : 'no bait: Joe sells it', no = whyNot( { depth: U.depth, id: U.id, speed: S.speed } );
		const few = baitB && S.baited < STRING.most; // (enough baited for a string: the prompt says no more of it)
		if ( at === 'launch' ) return no ? say( no, null, few ? `Bait a pot (${ S.bait } left)` : null, 'bait' ) : say( `Set a string here   ·   ${ bait }   ·   ${ this.groundSaid( U ) }`, 'start', few ? `Bait a pot (${ S.bait } left)` : null, 'bait' );
		if ( at === 'helm' && S.hands && ! no ) return say( null, null, `Set a string (${ bait })`, 'start' );
		return null;

	}

	// ---- a press of yours, or (by: their name) of a guest's or a hand's -> what's said of it, if it couldn't
	act( k, by = null ) {

		const j = this.job, st = this.game.state, c = this.app.boatCtl, U = this.under();
		if ( k === 'bait' ) {

			if ( ! baitPot( this.crab, st.upgrades ) ) return 'Nothing to bait, or no bait';
			this._sound( 'plop' );
			st.save();
			st.emit();
			return null;

		}

		if ( k === 'start' || k === 'next' ) {

			if ( ! U || c.moored || c.hauled || ! aboardPots( this.crab, st.upgrades ) ) return 'Not here';
			const no = whyNot( { depth: U.depth, id: U.id, speed: c.speed } );
			if ( no ) return no;
			if ( k === 'start' ) return j ? 'Her gear\'s busy' : void this._start( U, by );
			return j && j.kind === 'set' && this._ready() ? void this._drop( U ) : 'Not yet';

		}

		if ( k === 'end' ) return j && j.kind === 'set' ? void this._end() : null;
		if ( k === 'hook' ) {

			const n = this._nearest();
			if ( j || ! n || n.d > ( n.string.buoy ? HOOK_M : GRAPPLE.m ) + 3 || c.speed > HAUL_SPEED ) return 'Out of reach';
			return void this._hook( n.string, by );

		}

		if ( k === 'sort' && j && j.kind === 'haul' && j.phase === 'rail' ) this._phase( j, 'sort', SORT_S[ 0 ] );
		return null;

	}

	// ---- setting a string
	_start( U, by ) {

		const string = { pots: [], T: this._T(), at: Date.now(), seed: Math.floor( Math.random() * 2147483647 ), buoy: true, mark: null, seen: this._T() };
		this.crab.strings.push( string );
		this.job = { kind: 'set', string, t: 0, last: null, by };
		this._drop( U );
		if ( ! this.hands && ! by ) this.game.toast( `The first pot's over · leave her going slow ahead: the next is ready every ${ feet( STRING.gap ) }`, 4600 );
		else if ( by ) this.game.toast( `${ by } has started a string off her stern`, 2600 );

	}

	// one over the stern, on to the ground under it
	_drop( U ) {

		const j = this.job, c = this.crab, st = this.game.state, baited = baitedPots( c, st.upgrades ) > 0, aboard = aboardPots( c, st.upgrades );
		if ( baited ) c.baited = baitedPots( c, st.upgrades ) - 1;
		j.string.pots.push( { x: r1( U.x ), z: r1( U.z ), q: r2( U.q ), depth: Math.round( U.depth ), ...( baited ? {} : { bait: false } ) } );
		j.last = { x: U.x, z: U.z };
		this.falling.push( { t: 0, i: aboard - 1, baited } );
		this._sound( 'netThrow', 0.5 );
		this._aboard = aboard - 1;
		this._stowed( aboard - 1 );
		st.save();
		st.emit();
		if ( j.string.pots.length >= STRING.most || aboard <= 1 ) this._end();

	}

	// the buoy after the last of them, its mark on your chart
	_end() {

		const j = this.job, s = j.string, st = this.game.state, last = s.pots.at( - 1 );
		this._letGo();
		this.job = null;
		if ( ! last ) return void this.crab.strings.splice( this.crab.strings.indexOf( s ), 1 );
		const mark = st.chart.mark( last.x, last.z, this.game.tradeDay, true );
		s.mark = mark ? mark.id : null;
		s.T = s.seen = this._T();
		s.at = Date.now();
		this._sound( 'netThrow', 0.8 );
		st.save();
		st.emit();
		this.game.traps._dirty = true; // (her buoys are in the group's record with the lobster traps': Traps.buoyRecord)
		this._nearT = 0;
		const good = s.pots.reduce( ( n, p ) => n + p.q, 0 ) / s.pots.length, bare = s.pots.filter( ( p ) => p.bait === false ).length;
		this.game.toast( `${ plural( s.pots.length, 'pot' ) } down in ${ feet( last.depth ) }, ${ goodness( good ) }${ bare ? ` · ${ bare === s.pots.length ? 'no bait in them: they\'ll catch next to nothing' : `${ bare } with no bait` }` : '' } · buoyed off, and on your chart · leave them a day at the least, three's better`, 6000 );

	}

	_togo() {

		const j = this.job, at = this.rail();
		return ! j || j.kind !== 'set' || ! j.last || ! at ? 0 : Math.max( 0, STRING.gap - Math.hypot( at.x - j.last.x, at.z - j.last.z ) );

	}

	_ready() {

		return this._togo() <= 0;

	}

	// she's left in gear while a string goes over with nobody at her helm: slow ahead, on the course she was on
	_gear( dt ) {

		const b = this.app.boatCtl, p = this.app.player;
		if ( p.mode === 'boat' && ! p.riding || b.helmsman && b.helmsman !== 'gear' || this.game.state.fuelL <= 0 ) return;
		if ( this.app.together && this.app.together._handed ) return;
		if ( b.helmsman !== 'gear' ) {

			b.helmsman = 'gear';
			b.driven = true;
			b.anchor = null;
			this._course = b.getYaw();

		}

		const err = Math.atan2( Math.sin( this._course - b.getYaw() ), Math.cos( this._course - b.getYaw() ) );
		b.setInput( b.speed < 1.5 ? 0.24 : 0.02, Math.max( - 1, Math.min( 1, err * 2.4 - b.angular.y * 3 ) ), dt );

	}

	_letGo() {

		const b = this.app.boatCtl;
		if ( ! b || b.helmsman !== 'gear' ) return;
		b.helmsman = null;
		if ( this.app.player.mode === 'boat' && ! this.app.player.riding ) return;
		b.driven = false;
		b.throttle = b.steer = 0;
		this.game._wasDriven = false;

	}

	// ---- hauling one
	_nearest() {

		const M = this._boat;
		if ( ! this.on || ! this.crab.strings.length ) return null;
		_a.set( M.work.block.x, 0, M.work.block.z ).applyMatrix4( M.group.matrixWorld );
		let best = null;
		for ( const s of this.crab.strings ) {

			if ( this.job && this.job.string === s ) continue;
			const l = s.pots.at( - 1 ), o = s.buoy ? buoyOffset( l.x, l.z, l.depth ) : ZERO;
			// (with no buoy it's the line you're after, anywhere along it)
			const d = s.buoy ? Math.hypot( l.x + o.x - _a.x, l.z + o.z - _a.z ) : Math.min( ...s.pots.map( ( p ) => Math.hypot( p.x - _a.x, p.z - _a.z ) ) );
			if ( ! best || d < best.d ) best = { string: s, d };

		}

		if ( best ) best.said = this.said( best.string );
		return best;

	}

	said( s ) {

		return stringSaid( s, soakOf( s, this._T() ) );

	}

	// what your chart says of a string's mark, or null with none there
	markSaid( id ) {

		const s = this.crab.strings.find( ( x ) => x.mark === id );
		return s ? `Crab · ${ this.said( s ) }${ s.buoy ? '' : ' · its buoy\'s gone: drag the grapnel for it here' }` : null;

	}

	_hook( s, by ) {

		this.job = { kind: 'haul', string: s, phase: s.buoy ? 'hook' : 'drag', t: 0, total: s.buoy ? T_HOOK : GRAPPLE.s, by, soak: soakOf( s, this._T() ), pot: null };
		this._tally = { pots: 0, kept: 0, kg: 0, back: 0, of: s.pots.length };
		this._sound( 'netThrow', 0.5 );
		if ( by ) this.game.toast( `${ by } hooked your buoy`, 2400 );

	}

	_phase( j, phase, total ) {

		j.phase = phase;
		j.t = 0;
		j.total = total;
		const A = this.app.audio;
		if ( A && A.haulerRun ) A.haulerRun( phase === 'up' );

	}

	_work( dt ) {

		const j = this.job, app = this.app, c = app.boatCtl, st = this.game.state, hands = this.hands;
		j.t += dt;
		if ( j.kind === 'set' ) {

			if ( c.moored || ! this.on ) return this._end();
			this._gear( dt );
			// (her hands put the next over as it's ready)
			if ( ( hands || j.by ) && j.t > 1 && this._ready() ) {

				const U = this.under() || Object.assign( this._under, groundAt( ( x, z ) => this.depthAt( x, z ), ...this._stern() ) );
				if ( ! whyNot( { depth: U.depth, id: U.id, speed: c.speed } ) ) {

					j.t = 0;
					this._drop( U );

				}

			}

			return;

		}

		const s = j.string, last = s.pots.at( - 1 );
		if ( j.phase === 'hook' || j.phase === 'drag' || j.phase === 'up' ) {

			// off with it: going too fast, or drifted right off the line
			_a.set( this._boat.work.block.x, 0, this._boat.work.block.z ).applyMatrix4( this._boat.group.matrixWorld );
			// (with the first one up the rest are off the bottom and hanging under her, so she can't drift off them)
			const off = j.hung ? 0 : Math.min( ...s.pots.map( ( p ) => Math.hypot( p.x - _a.x, p.z - _a.z ) ) );
			if ( c.speed > HAUL_SPEED + 0.8 || off > OFF_M ) {

				this._phase( j, 'stack', 0 );
				this.job = null;
				if ( j.hung ) this._backDown( s, _a.x, _a.z );
				this.game.toast( `The line came off the hauler: ${ off > OFF_M ? 'she\'s drifted off it' : 'she\'s going too fast' } · ${ plural( s.pots.length, 'pot' ) } still down there`, 4200 );
				return;

			}

			// (the hauler brings her along to the pots as it brings them up to her: she's walked down the line, against a bit of wind)
			if ( j.phase === 'up' && last && ! j.hung ) {

				const dx = last.x - _a.x, dz = last.z - _a.z, d = Math.hypot( dx, dz ), v = c.velocity, along = d > 0.1 ? ( v.x * dx + v.z * dz ) / d : 0, want = Math.min( PULL.most, ( d - PULL.near ) * 0.08 );
				if ( want > along ) {

					const a = Math.min( dt * PULL.by, want - along );
					v.x += dx / d * a;
					v.z += dz / d * a;

				}

			}

			if ( j.phase === 'up' && this._boat.turnSheave ) this._boat.turnSheave( dt * ( st.stats.crabMs || 7.5 ) / this._boat.work.hauler.r * 0.35 );

		}

		if ( j.phase === 'rail' ) {

			if ( hands && j.t > 0.5 ) this._phase( j, 'sort', SORT_S[ hands ] );
			return;

		}

		if ( j.t < j.total ) return;
		if ( j.phase === 'hook' || j.phase === 'drag' ) {

			// (dragged for, and got: a new float on it from the rail)
			if ( ! s.buoy ) this.game.toast( 'The grapnel\'s got the line', 2400 );
			s.buoy = true;
			this._phase( j, 'up', haulS( last.depth, st.stats.crabMs ) );

		} else if ( j.phase === 'up' ) this._phase( j, 'swing', T_SWING );
		else if ( j.phase === 'swing' ) this._landed( j );
		else if ( j.phase === 'sort' ) {

			this._sorted( j );
			this._phase( j, 'stack', T_STACK );

		} else if ( j.phase === 'stack' ) {

			this._aboard = - 1;
			if ( s.pots.length ) this._phase( j, 'up', nextS( st.stats.crabMs ) );
			else this._done();

		}

	}

	// what's left of a string that was hanging under her, let go: down where she is now, on whatever's there
	_backDown( s, x, z ) {

		const st = this.game.state, last = s.pots.at( - 1 ), dx = x - last.x, dz = z - last.z, at = ( x, z ) => this.depthAt( x, z );
		for ( const p of s.pots ) {

			const G = groundAt( at, p.x + dx, p.z + dz );
			Object.assign( p, { x: r1( p.x + dx ), z: r1( p.z + dz ), q: r2( G.q ), depth: Math.round( G.depth ) } );

		}

		if ( s.mark !== null ) st.chart.unmark( s.mark );
		const mark = st.chart.mark( s.pots.at( - 1 ).x, s.pots.at( - 1 ).z, this.game.tradeDay, true );
		s.mark = mark ? mark.id : null;
		this.game.traps._dirty = true;
		st.save();
		st.emit();

	}

	_stern() {

		_c.set( 0, 0, this._boat.lines.zAft - 0.6 ).applyMatrix4( this._boat.group.matrixWorld );
		return [ _c.x, _c.z ];

	}

	// on the rack: off the line, and what's in it
	_landed( j ) {

		const s = j.string, i = s.pots.length - 1, p = s.pots[ i ], st = this.game.state;
		j.pot = potOf( s, i, this._T() );
		// ((M22) and the one with a name, if it's down where that lives: Legends.js. Yours, not a guest's at the hauler)
		j.pot.own = ! j.by && this.game.legends ? this.game.legends.potted( p, j.pot.soak ) : null;
		j.at = { x: p.x, z: p.z };
		j.hung = true;
		s.pots.pop();
		if ( ! s.pots.length ) {

			this.crab.strings.splice( this.crab.strings.indexOf( s ), 1 );
			if ( s.mark !== null ) st.chart.unmark( s.mark );
			this.game.traps._dirty = true;

		}

		this._phase( j, 'rail', 0 );
		this._sound( 'netLift' );
		st.save();
		st.emit();

	}

	// sorted: the keepers down into the hold, the rest over the side
	_sorted( j ) {

		const game = this.game, st = game.state, P = j.pot, T = this._tally;
		const info = P.keep ? st.addPot( 'goldenCrab', P.crabs.filter( ( c ) => c.keep ), game.hour, { day: game.tradeDay, place: game.placeAt( j.at.x, j.at.z ) } ) : null;
		const kept = info ? info.n : 0, over = P.keep - kept, females = P.females, shorts = P.back - females;
		T.pots ++;
		T.kept += kept;
		T.kg += info ? info.lotKg : 0;
		T.back += P.back;
		const back = [ females ? plural( females, 'female' ) : '', shorts ? plural( shorts, 'short' ) : '' ].filter( Boolean ).join( ' and ' );
		game.toast( [ `Pot ${ T.pots } of ${ T.of }`, P.crabs.length ? `${ kept } kept, ${ pounds( info ? info.lotKg : 0 ) } lb` : 'empty', back ? `${ back } back` : '', over ? `no room for ${ over }` : '', P.others.length ? `a ${ P.others[ 0 ].toLowerCase() }, let go` : '' ].filter( Boolean ).join( ' · ' ), 3200 );
		if ( P.back || P.others.length ) this._sound( 'plop' );
		if ( P.own ) this._ownSorted( P.own, j );
		if ( ! info ) return;
		game.charted( 'goldenCrab', info.place, _a.set( j.at.x, 0, j.at.z ) );
		if ( this.app.together ) {

			const isle = this.app.together.caught( 'goldenCrab', info.kg, info.cm, 'pot', info.place );
			info.islandRecord = isle.island;
			info.islandHeld = isle.held || null;
			info.placeRecord = isle.place ? info.place : null;

		}

		// (the first you've had, or the best: its card)
		if ( game.hud && kept && ( info.newSpecies || info.record ) && ! j.by ) {

			if ( this.card ) return; // ((M22) a legend's card's up)
			this.card = { info, t: 0 };
			game.hud.showCatch( info, 9000 );

		}

	}

	// (M22) the one with a name, out of the pot and held up by itself (Legends.js)
	_ownSorted( id, j ) {

		const game = this.game, st = game.state, L = LEGENDS[ id ];
		const entry = st.addFish( id, L.kg, game.hour, { method: 'pot', cm: legendCm( id ), day: game.tradeDay, place: game.placeAt( j.at.x, j.at.z ), legend: game.legends.spot( j.at ) } );
		const info = st.lastCatch;
		game.legends.landed( info );
		info.wanted = entry ? game.wantedFor( entry ) : null;
		if ( this.app.together ) {

			const isle = this.app.together.caught( id, info.kg, info.cm, 'pot', info.place, true );
			info.islandRecord = isle.island;
			info.islandHeld = isle.held || null;
			info.placeRecord = isle.place ? info.place : null;

		}

		if ( ! game.hud ) return;
		this.card = { info, t: 0 };
		game.hud.showCatch( info, 9000 );

	}

	_card( dt, lDown ) {

		const k = this.card, game = this.game;
		if ( ! k ) return;
		k.t += dt;
		if ( ! game.cardEnd( k.info, k.t, lDown ) ) return;
		game._cardDismissed = true;
		this.card = null;
		if ( game.hud && game.hud.catchOpen ) game.hud.hideCatch();

	}

	_done() {

		const T = this._tally, soak = this.job.soak;
		this.job = null;
		this._phase( {}, 'stack', 0 );
		this.game.toast( `The string's in: ${ plural( T.pots, 'pot' ) }, ${ daysSaid( soak.days ) } · ${ T.kept } crab${ T.kept === 1 ? '' : 's' } kept, ${ pounds( T.kg ) } lb, worth about $${ Math.round( T.kg * FISH.goldenCrab.price ).toLocaleString() } · ${ this.hands ? 'your hands are baiting them' : 'bait them and they can go again' }`, 6500 );

	}

	// ---- her hands, between jobs: the pots on her deck baited, one after another
	_handsBait( dt ) {

		const c = this.crab, up = this.game.state.upgrades;
		if ( ! c.bait || baitedPots( c, up ) >= aboardPots( c, up ) || this.app.boatCtl.moored ) return void ( this._baitT = 0 );
		const free = this.hands - ( this.app.boatCtl.helmsman === 'hand' ? 1 : 0 );
		if ( free < 1 ) return void ( this._baitT = 0 );
		if ( ( this._baitT += dt ) < BAIT_S[ free ] ) return;
		this._baitT = 0;
		baitPot( c, up );
		this.game.state.save();
		this.game.state.emit();

	}

	// where each of her hands is and what at ( rigs/Mate.js' Deckhand ): [ { where: 'helm' | 'crab-' + one of crewSpots, work: { phase, t, total }
	// for his hands (crew/BuoyHook.handsAt), or null } ]. At her berth they're ashore
	crewOf() {

		const b = this.app.boatCtl, n = this.hands, j = this.job, out = this._crew || ( this._crew = [] );
		out.length = 0;
		if ( ! n || b.moored || b.hauled ) return out;
		const helm = !! b.helmsman && b.helmsman !== 'gear', first = helm ? 1 : 0, put = ( where, phase = null, t = 0, total = 1 ) => out.push( { where: `crab-${ where }`, work: phase ? { phase, t, total } : null } );
		if ( helm ) out.push( { where: 'helm', work: null } );
		for ( let i = first; i < n; i ++ ) {

			const k = i - first, going = this.falling.at( - 1 );
			if ( j && j.kind === 'set' ) k ? put( 'bait' ) : put( 'launch', going && going.t < T_SET.slide ? 'launch' : null, going ? going.t : 0 );
			else if ( j && ( j.phase === 'rail' || j.phase === 'sort' || j.phase === 'stack' ) ) put( k ? 'table2' : 'table', j.phase === 'sort' ? 'sort' : null, j.t + k * 0.7, j.total );
			else if ( j && ! k ) put( 'hauler', j.phase === 'hook' || j.phase === 'drag' ? 'draw' : j.phase, j.t, j.total );
			else if ( j ) this._tally && this._tally.pots ? put( 'table2' ) : put( 'bait' );
			else if ( this._baitT > 0 && i === n - 1 ) put( 'bait', 'bait', this._baitT );
			else put( `rest${ i ? 1 : 0 }` );

		}

		return out;

	}

	// a string by its mark on your chart, as whoever steers for it wants it ( crew/Hands.js ): where its buoy's end lies, or null
	at( id ) {

		const s = this.crab.strings.find( ( x ) => x.mark === id ), l = s && s.pots.at( - 1 );
		return l ? { x: l.x, z: l.z, buoy: s.buoy } : null;

	}

	// a copy of someone else's her: her hands drawn on her deck, as her owner's pose has them (cp: wire's)
	drawHands( boat, cur, dt ) {

		const u = boat.userData, n = Array.isArray( cur.cp ) ? cur.cp.length : 0;
		if ( ! n && ! u.hands ) return;
		u.hands = u.hands || [];
		for ( let i = 0; i < Math.max( n, u.hands.length ); i ++ ) {

			const h = u.hands[ i ] || ( u.hands[ i ] = new Deckhand( this.app, i ? secondLook( this.app ) : undefined ) ), where = i < n ? CREW[ cur.cp[ i ] ] || null : null;
			const phase = cur.cw && cur.cw[ 3 ] === 2 ? PHASES[ cur.cw[ 4 ] ] : null;
			h.t = ( h.t || 0 ) + dt;
			const at = where === 'crab-table' || where === 'crab-table2' ? phase === 'sort' && 'sort' : where === 'crab-hauler' ? ( phase === 'hook' ? 'draw' : phase ) : where === 'crab-bait' && ! phase ? 'bait' : null;
			h.update( where, u.model, boat, dt, at ? { phase: at, t: h.t, total: 1 } : null );

		}

	}

	// ---- Joe's bait
	buyBait() {

		const st = this.game.state, cost = buyBait( this.crab, st.money );
		if ( ! cost ) return false;
		st.money -= cost;
		st.save();
		st.emit();
		return true;

	}

	// ---- the weather on them
	_reckon( dt ) {

		const app = this.app, hud = this.game.hud, n = this._told[ 0 ], g = this.game;
		if ( n && hud && hud.showAwayNote && ! g.awayTold && ! hud.noteOpen && ! hud.standOpen && ! hud.invOpen && ! hud.catchOpen && ! ( g.guide && g.guide.open ) ) {

			this._told.shift();
			hud.showAwayNote( n, 'After the hurricane' );

		}

		this._settleT -= dt;
		if ( this._settleT > 0 || ! this.crab.strings.length ) return;
		// (one the game was shut on half set, or that came with a full chart: marked where its buoy is)
		for ( const s of this.crab.strings ) if ( s.mark === null && ! ( this.job && this.job.string === s ) ) {

			const l = s.pots.at( - 1 ), m = this.game.state.chart.mark( l.x, l.z, this.game.tradeDay, true );
			s.mark = m ? m.id : null;

		}

		this._settleT = SETTLE_S;
		const busy = this.job && this.job.string, gone = settleStrings( this.crab.strings.filter( ( s ) => s !== busy ), this._T(), { pick: app.weatherPick ? app.weatherPick() : null, since: app.settings.weatherSince } );
		if ( ! gone.length ) return;
		this.game.state.save();
		this.game.state.emit();
		this.game.traps._dirty = true;
		this._told.push( stormTold( gone.length ) );

	}

	// (for the group's record of buoys, with the lobster traps': [ [ x, z ], ... ])
	buoysOut() {

		return this.crab.strings.filter( ( s ) => s.buoy && ! ( this.job && this.job.string === s && this.job.kind === 'set' ) ).map( ( s ) => [ r1( s.pots.at( - 1 ).x ), r1( s.pots.at( - 1 ).z ) ] );

	}

	_sound( k, v ) {

		const A = this.app.audio, M = this._boat;
		if ( ! A || ! A[ k ] || ! M ) return;
		if ( A.netReady ) A.netReady();
		if ( k === 'netThrow' ) A.netThrow( v );
		else A[ k ]( _e.set( k === 'plop' ? - 3 : - 2, 0.5, - 1 ).applyMatrix4( M.group.matrixWorld ), v ?? 0.5 );

	}

	// ---- two players. wire: how her gear stands, in her owner's pose: cw [ pots aboard, baited, bait, kind, phase, t, pots on the line, ready, m to
	// go, crabs in it, m to the nearest buoy + 1, total, depth of the pot coming up ], ch her hands, cs that buoy's words
	wire() {

		if ( ! this.on ) return null;
		const st = this.game.state, c = this.crab, j = this.job, aboard = aboardPots( c, st.upgrades ), n = this._nearest(), near = n && n.d < 60 ? n : null;
		if ( ! ownedPots( st.upgrades ) && ! j ) return null;
		const out = { cw: [ aboard, baitedPots( c, st.upgrades ), Math.min( 99, c.bait | 0 ), j ? ( j.kind === 'set' ? 1 : 2 ) : 0, j && j.phase ? PHASES.indexOf( j.phase ) : 0, j ? r2( j.t ) : 0, j ? j.string.pots.length : 0, j && this._ready() ? 1 : 0, j ? r1( this._togo() ) : 0, j && j.pot ? j.pot.crabs.length : 0, near ? r1( near.d + 1 ) : 0, j ? r2( j.total || 0 ) : 0 ] };
		if ( this.hands ) out.ch = this.hands;
		const crew = this.crewOf();
		if ( crew.length ) out.cp = crew.map( ( h ) => CREW.indexOf( h.where ) );
		if ( near ) out.cs = near.said.slice( 0, 60 );
		return out;

	}

	// (her owner's game: a guest's press)
	asked( b, from, o ) {

		const T = this.app.together, p = this.app.player;
		if ( ! T || ! o || ! b || b.to !== T.me.id || ! this.on || p.riding || typeof b.k !== 'string' || ! [ 'bait', 'start', 'next', 'end', 'hook', 'sort' ].includes( b.k ) ) return;
		if ( ! ( o.cur && o.cur.ride === T.me.id ) && ! this.game.traps._deckhand( from ) ) return;
		const said = p.mode === 'deck' || p.mode === 'boat' ? this.act( b.k, o.person.name || 'Your guest' ) : `${ T.me.name || 'Her owner' }'s not aboard her`;
		if ( said ) T.session.send( 'crabIs', { to: from, t: said } );

	}

	told( b ) {

		if ( b && typeof b.t === 'string' ) this.game.toast( b.t.slice( 0, 90 ), 2400 );

	}

	// ---- what's drawn: the pots on her deck and at her rail, hers or someone else's you're by; the buoys
	_build() {

		if ( ! this.meshes && ! this._building ) this._building = import( '../world/boat/crabber/PotModel.js' ).then( ( m ) => {

			this.meshes = new TrapMeshes( { ground: this.app.terrain, scene: this.app.scene, shadows: this.app.tier !== 'low', kind: m.pots( this.app.tier === 'low' ) } );

		} );
		return this.meshes;

	}

	_gather() {

		const app = this.app, cam = app.camera.position, far = REACH[ app.tier ] || REACH.high, list = this._near, T = app.together, me = T && T.me ? T.me.id : null;
		list.length = 0;
		const add = ( x, z, depth, mine, id ) => {

			const d = Math.hypot( x - cam.x, z - cam.z ), o = buoyOffset( x, z, depth );
			if ( d < far ) list.push( { x: x + o.x, z: z + o.z, d, mine, colours: buoyColours( id ), h: null } );

		};
		for ( const s of this.crab.strings ) if ( s.buoy && ! ( this.job && this.job.string === s ) ) add( s.pots.at( - 1 ).x, s.pots.at( - 1 ).z, s.pots.at( - 1 ).depth, true, me );
		for ( const [ id, r ] of Object.entries( this.game.traps.others ) ) if ( id !== me && r.c ) for ( const [ x, z ] of r.c ) add( x, z, this.depthAt( x, z ), false, id );
		list.sort( ( a, b ) => a.d - b.d );

	}

	_draw( dt, aboard ) {

		const app = this.app, boat = this._boat, j = this.job, cam = app.camera.position;
		if ( ( this._nearT -= dt ) <= 0 ) {

			this._nearT = 0.3;
			this._gather();

		}

		const by = this.on && boat.group.parent && boat.group.position.distanceTo( cam ) < ABOARD_M, theirs = this._aboardOthers( dt );
		if ( ! this._near.length && ! ( by && ( aboard || j || this.falling.length ) ) && ! theirs.length && ! this.meshes ) return;
		const M = this._build();
		if ( ! M ) return;
		M.begin();
		const q = app.query, tq = q ? q.resultTime : 0, sea = G.seaLevel.value, time = G.time.value;
		if ( by ) {

			boat.group.updateWorldMatrix( true, false );
			const mine = buoyColours( app.together && app.together.me ? app.together.me.id : null ), up = this.game.state.upgrades, atRack = j && j.kind === 'haul' && [ 'rail', 'sort', 'stack' ].includes( j.phase );
			this._deck( M, boat, boat.group.matrixWorld, { stacked: aboard - ( atRack ? 1 : 0 ), baited: baitedPots( this.crab, up ), job: j && { ...j, crabs: j.pot ? j.pot.crabs : null, depth: j.string.pots.length ? j.string.pots.at( - 1 ).depth : 0 }, falling: this.falling }, mine, sea, time, q, tq );

		}

		for ( const o of theirs ) this._deck( M, o.model, o.W, o, o.colours, sea, time, q, tq );
		const k = app.renderer.getSize( _size ).y / 2 / Math.tan( app.camera.fov * Math.PI / 360 );
		let i = 0;
		for ( const n of this._near ) {

			if ( q && ( i < 5 || n.h === null || ( i + this._frame ) % 5 === 0 ) ) n.h = q.heightAt( n.x, n.z, tq );
			i ++;
			this.game.traps._drawBuoy( M, n.x, n.z, n.x, sea - 40, n.z, n.colours, n.x % 6.28, false, time, q, tq, sea, n.h ?? sea, buoyGrown( Math.hypot( n.x - cam.x, sea - cam.y, n.z - cam.z ), k, n.mine ) );

		}

		M.commit();

	}

	// the others' crab boats you're near, as their poses have their gear
	_aboardOthers( dt ) {

		const T = this.app.together, out = [], cam = this.app.camera.position;
		if ( ! T ) return out;
		for ( const o of T.others.values() ) {

			const c = o.cur, id = o.person.id, b = o.boat, model = b && b.userData.model, f = c && ( c.drawn || c.boat );
			if ( ! c || ! f || c.boatId !== 'crabber' || ! Array.isArray( c.cw ) || c.cw.length < 12 || ! c.cw.every( Number.isFinite ) || ! b || ! b.visible || ! model || ! model.work || f.pos.distanceTo( cam ) > ABOARD_M ) {

				this._mirrors.delete( id );
				continue;

			}

			const [ aboard, baited, , kind, ph, t, , , , crabs, , total ] = c.cw, m = this._mirrors.get( id ) || this._mirrors.set( id, { W: new Matrix4(), t: 0, key: '', falling: [], aboard } ).get( id );
			const key = `${ kind }:${ ph }`;
			m.t = m.key === key && Math.abs( m.t + dt - t ) < 0.5 ? m.t + dt : t;
			m.key = key;
			if ( kind === 1 && aboard < m.aboard ) m.falling.push( { t: 0, i: aboard, baited: baited > 0 } );
			m.aboard = aboard;
			for ( const x of m.falling ) x.t += dt;
			m.falling = m.falling.filter( ( x ) => x.t < T_SET.slide + T_SET.over + T_SET.sink );
			const phase = kind === 2 ? PHASES[ ph ] : null, atRack = phase === 'rail' || phase === 'sort' || phase === 'stack';
			out.push( { model, W: m.W.compose( f.pos, f.quat, _s ), colours: buoyColours( id ), stacked: Math.max( 0, Math.min( 20, aboard - ( atRack ? 1 : 0 ) ) ), baited, falling: m.falling, job: kind === 2 ? { kind: 'haul', phase, t: m.t, total: Math.max( 0.1, total ), depth: 300, crabs: Array.from( { length: Math.min( 12, crabs ) }, ( _, i ) => ( { cm: 13 + ( i * 7 ) % 5 } ) ) } : null } );

		}

		return out;

	}

	// one boat's: stacked pots, those going over, the one on the line, on the rack or on the table
	_deck( M, model, W, S, colours, sea, time, q, tq ) {

		const K = model.work, H = K.pot.H, job = S.job;
		for ( let i = 0; i < S.stacked; i ++ ) M.trap( _m.multiplyMatrices( W, K.stow( i ) ), ( i * 0.37 ) % 1, i >= S.stacked - S.baited );
		for ( const f of S.falling ) {

			const u = ease( clamp01( f.t / T_SET.slide ) ), over = clamp01( ( f.t - T_SET.slide ) / T_SET.over );
			_n.copy( K.stow( Math.max( 0, Math.min( K.stowed.length - 1, f.i ) ) ) ).decompose( _p, _q, _c );
			_a.set( 0, K.deck + 0.16, model.lines.zAft + 0.35 );
			_p.lerp( _a, u );
			_p.y += Math.sin( u * Math.PI ) * 0.3;
			_q.slerp( _qi.setFromAxisAngle( _y, Math.PI / 2 ), u );
			if ( over > 0 ) {

				_p.z -= over * 1.5;
				_p.y -= over * over * ( K.deck + 0.4 );
				_q.multiply( _qi.setFromAxisAngle( _a.set( 0, 0, 1 ), over * 0.9 ) );

			}

			_m.multiplyMatrices( W, _n.compose( _p, _q, _s ) );
			if ( f.t > T_SET.slide + T_SET.over ) {

				// (off her stern and down, where it went in)
				if ( ! f.at ) {

					f.at = _m.clone();
					const A = this.app.audio;
					_e.setFromMatrixPosition( _m ).setY( sea );
					if ( A && A.netSplash ) A.netSplash( _e, 0.9 );
					if ( this.app.spray ) this.app.spray.emit( _e, _b.set( 0, 2.4, 0 ), 22, 0.05, SPRAY.DROPLET, { spread: 1.3, jitter: 0.5 } );

				}

				_m.copy( f.at );
				_m.elements[ 13 ] -= ( f.t - T_SET.slide - T_SET.over ) * 1.6;

			}

			M.trap( _m, ( f.i * 0.37 ) % 1, f.baited );

		}

		if ( ! job || job.kind !== 'haul' ) return;
		const R = K.rack, wear = 0.4, block = _b.set( K.block.x, K.block.y - 0.1, K.block.z ), rackY = R.y + 0.03, rx = ( R.x0 + R.x1 ) / 2 + 0.05, rz = ( R.z0 + R.z1 ) / 2;
		const line = ( from, to ) => M.buoy( _m.compose( _c.copy( from ).applyMatrix4( W ), _q.identity(), _s ), colours, _e.copy( to ).applyMatrix4( W ).sub( _c ), true );
		const pot = ( x, y, z, turn, tip = 0 ) => M.trap( _m.multiplyMatrices( W, _n.compose( _p.set( x, y, z ), _q.setFromAxisAngle( _y, turn ).multiply( _qi.setFromAxisAngle( _a.set( 1, 0, 0 ), tip ) ), _s ) ), wear, false );
		// the line, from the hauler's sheave over the davit's block and down
		const down = _p.set( block.x - 0.1, - 45, block.z ).clone();
		if ( [ 'up', 'hook', 'drag' ].includes( job.phase ) ) {

			line( _a.set( K.hauler.x, K.hauler.y + 0.1, K.hauler.z ).clone(), block );
			const left = job.phase === 'up' ? ( 1 - job.t / Math.max( 0.1, job.total ) ) * ( job.total > 8 ? job.depth : 24 ) : 99;
			if ( left < 45 ) {

				// the pot coming up under the block, streaming
				_c.copy( block ).applyMatrix4( W );
				const h = q ? q.heightAt( _c.x, _c.z, tq ) : sea, y = block.y - H - 0.35 - left;
				line( block, down.set( block.x, y + H, block.z ) );
				pot( block.x, y, block.z, 0.4 + left * 0.05, 0.12 * Math.sin( time * 2 ) );
				const wy = _c.y - H - 0.35 - left;
				if ( wy + H > h && ! job.up && this.app.audio && this.app.audio.netLift ) this.app.audio.netLift( _c.setY( h ) );
				if ( this.job && S.job.string === this.job.string && wy + H > h ) this.job.up = true;
				if ( wy + H > h && wy - h < 2 && this.app.spray ) this.app.spray.emit( _c.set( _c.x, Math.max( h, wy ) + 0.1, _c.z ), _a.set( 0, - 1, 0 ), 2, 0.03, SPRAY.DROPLET, { spread: 0.5, jitter: 0.2 } );

			} else line( block, down );

		} else if ( job.phase === 'swing' ) {

			const u = ease( clamp01( job.t / T_SWING ) ), y = mix( block.y - H - 0.35, rackY, u ) + Math.sin( u * Math.PI ) * 0.12;
			pot( mix( block.x, rx, u ), y, mix( block.z, rz, u ), mix( 0.4, 0, u ) );
			line( block, down.set( mix( block.x, rx, u ), y + H, mix( block.z, rz, u ) ) );

		} else if ( job.phase === 'stack' ) {

			const u = ease( clamp01( job.t / T_STACK ) );
			_n.copy( K.stow( Math.min( K.stowed.length - 1, S.stacked ) ) ).decompose( _p, _q, _c );
			_a.set( rx, rackY, rz ).lerp( _p, u );
			pot( _a.x, _a.y + Math.sin( u * Math.PI ) * 0.7, _a.z, 0 );

		} else pot( rx, rackY, rz, 0 );
		// what's in it, piled in the pot; and as it's sorted, across the table and away
		const list = job.crabs;
		if ( ! list || ( job.phase !== 'rail' && job.phase !== 'sort' ) ) return;
		const most = this.app.tier === 'low' ? 6 : 12, sorted = job.phase === 'sort' ? job.t / Math.max( 0.1, job.total ) : 0, n = Math.min( most, list.length ), T = K.table;
		for ( let i = 0; i < n; i ++ ) {

			const L = list[ i ].cm / 100, u = sorted * ( n + 2 ) - i, a = ( i * 2.4 ) % 6.28;
			if ( u > 3 ) continue; // (down the hatch, or over the side)
			if ( u <= 0 ) _p.set( rx + ( ( i * 0.61 ) % 1 - 0.5 ) * 0.8, rackY + 0.06 + Math.floor( i / 5 ) * 0.09, rz + ( ( i * 0.37 ) % 1 - 0.5 ) * 0.4 );
			else _p.set( mix( rx, ( T.x0 + T.x1 ) / 2 + ( ( i * 0.61 ) % 1 - 0.5 ) * 0.4, clamp01( u ) ), T.y + 0.05 + Math.sin( clamp01( u ) * Math.PI ) * 0.25, mix( rz, T.z0 + 0.3 + ( i % 4 ) * 0.28, clamp01( u ) ) );
			M.lobster( _m.multiplyMatrices( W, _n.compose( _p, _q.setFromAxisAngle( _y, a + Math.sin( time * 3 + i ) * 0.12 ), _c.setScalar( L ) ) ) );

		}

	}

}

const ZERO = { x: 0, z: 0 };
const lower = ( t ) => t.charAt( 0 ).toLowerCase() + t.slice( 1 );
const upper = ( t ) => t.charAt( 0 ).toUpperCase() + t.slice( 1 );

// the boxes the first n pots take on her deck, a stack at a time
export function potColliders( model, n ) {

	const K = model.work, by = new Map();
	for ( let i = 0; i < Math.min( n, K.stowed.length ); i ++ ) {

		const [ x, level, z ] = K.stowed[ i ], k = `${ x }:${ z }`;
		by.set( k, { x, z, top: Math.max( level + 1, by.has( k ) ? by.get( k ).top : 0 ) } );

	}

	return [ ...by.values() ].map( ( s ) => {

		const h = s.top * ( K.pot.H + 0.02 );
		return { tag: 'trap', center: new Vector3( s.x, K.deck + h / 2, s.z ), half: new Vector3( K.pot.L / 2, h / 2, K.pot.W / 2 ), walkable: true, solid: true };

	} );

}
