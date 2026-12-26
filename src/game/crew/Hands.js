import { Vector3 } from '../../engine/index.js';
import { G } from '../../core/Globals.js';
import { WORLD } from '../../world/WorldLayout.js';
import { EDGE, islandTime } from '../Weather.js';
import { ableOf, burnOf, seaHere, strainOf, windOn } from '../Seaworthy.js';
import { fuelOf } from '../Gear.js';
import { tideAt } from '../IslandClock.js';
import { approachOf, comeIn, lieAt } from '../fleet/Berths.js';
import { shutSaid } from '../Season.js';
import { buoyOffset } from '../Traps.js';
import { CrewOrder, LIMIT, ORDERS, handsOf, leftSaid } from './CrewOrders.js';
import { plan, run, seaChart } from './SeaRoute.js';
import { Pilot, SKIPPER, easeOf, shapeOf } from './Pilot.js';
import { OrderPanel } from './OrderPanel.js';

// (M22) The paid hands aboard the boat you're in, and what you've told them to do (docs/m22/orders.md): the lobster boat's deckhand and
// the sportfisher's mate, hired at Marta's (Gear's `deckhand` and `sfMate`; CrewOrders' HANDS). O opens the menu (OrderPanel), or the
// actions wheel, aboard her with one hired. An order that takes her somewhere, he has her helm for (BoatController.helmsman 'hand'): a
// way's worked out a couple of milliseconds a frame (SeaRoute), then steered (Pilot). You take the helm and it's off, at once. A fish on
// comes first: the sportfisher's mate backs her down on it (rigs/Mate.js: helmsman 'mate'), the lobster boat's takes her out of gear;
// and once it's off he carries on. How it goes and why it ends are CrewOrders'; what he's drawn as and where he stands, rigs/Mate.js'.
// It's her owner's to order: someone riding with them sees what he's been told (the pose's Od), and can't tell him.
//   const h = new Hands( game );   h.input( inp ) before the player   h.update( dt ) after the mate
//   h.crew   h.order   h.now()   h.marks()   h.give( id, { mark, metres } ) -> why not, or null   h.off()   h.wire()

const _a = new Vector3();
const PLAN_MS = { low: 1.5, mid: 2, high: 2.5 }; // of each frame, working out a way
const STILL = 1; // m/s: a boat slower than this is lying there
const DOING = Object.keys( ORDERS ), STATES = [ 'finding', 'going', 'held', 'stopping' ];
export const HAND_RPM = 0.66; // her revs at the speeds he drives her (SKIPPER's), for what she burns (test/pilot.mjs: 0.6 to 0.7)

export class Hands {

	constructor( game ) {

		this.game = game;
		this.app = game.app;
		this.order = null;
		this.pilot = null;
		this._job = null;
		this._near = [];
		this._nearT = 0;
		this._stopped = false;
		this._has = false; // (her helm in his hands)
		this.panel = null;

	}

	// her hands: { name, orders, … }, or null
	get crew() {

		const b = this.app.boat;
		return b ? handsOf( b.id, this.game.state.stats ) : null;

	}

	// where you can tell them something from: aboard her, yours, on her deck or at her helm
	get here() {

		const p = this.app.player;
		return !! this.crew && ! p.riding && ( p.mode === 'deck' || p.mode === 'boat' ) && ! this.app.boatCtl.hauled;

	}

	// where her anchor'd go down if you left now, or null: the game shut with her in his hands (App.saveBoat), he'd anchor her where she is,
	// not leave her adrift till you're back
	anchorage() {

		const b = this.app.boatCtl, m = this.game.state.stats.anchorM || 0;
		if ( ! this._has || ! b || b.moored ) return null;
		const at = b.toWorld( b.stemHead, new Vector3() );
		at.y = this.app.terrainData.heightAt( at.x, at.z );
		return G.seaLevel.value - at.y < m ? at : null;

	}

	// the actions wheel's words, or null
	get offer() {

		return this.here && ! ( this.panel && this.panel.open ) ? 'Orders' : null;

	}

	// ---- the game as he finds it (CrewOrders' `now`)
	now() {

		const app = this.app, g = this.game, b = app.boatCtl, p = app.player, st = g.state, s = st.stats, id = app.boat.id, w = g.weatherNow || {};
		const N = this._now || ( this._now = {} ), S = SKIPPER[ id ] || SKIPPER.lobster, [ idle, k ] = burnOf( id, !! s.twin ), T = app.together;
		const fuel = fuelOf( id ), news = app.weather && app.weather.news, x = b.position.x, z = b.position.z, home = b.berth.position, tr = g.traps;
		N.mode = p.riding ? 'gone' : p.mode === 'boat' ? 'helm' : p.mode === 'deck' ? 'deck' : 'gone';
		N.taken = N.handed = T && T._handed ? T._handed.person.name : null;
		N.fish = !! ( g.fight || g.landing || g.makingRoom || ( g.mate && g.mate._fishAt( _a ) ) );
		const crab = g.crab && g.crab.on ? g.crab : null; // ((M22) the crab boat's gear: CrabWork)
		N.crab = !! crab;
		N.rail = !! ( crab ? crab.job : tr.job ); // (one going down off her rail doesn't hold her: only one on the hauler)
		N.hauling = N.rail && ( crab || tr ).job.kind === 'haul';
		N.moored = b.moored;
		N.hauled = !! b.hauled;
		N.fuelL = st.fuelL;
		N.fuelName = fuel ? fuel.name.toLowerCase() : null;
		N.perM = ( idle + k * HAND_RPM * HAND_RPM ) / S.cruise;
		N.engine = g.hull.engine;
		N.flooding = g.hull.bilge > g.hull.figures.floodL * LIMIT.flood;
		N.strain = g.daysOut.strain;
		N.strainOut = strainOf( id, seaHere( w ), windOn( w ) );
		N.wind = b.windAt ? b.windAt( x, z ) : G.windSpeed.value;
		N.lay = S.leave;
		N.warned = !! news && news.stage === 'warning';
		N.metresHome = Math.hypot( x - home.x, z - home.z );
		N.edge = Math.max( 0, EDGE.from - Math.hypot( x, z ) );
		N.marks = st.chart.marks.length;
		N.way = b.speed;
		N.stopped = this._stopped;
		N.plan = this._job ? this._job.result || null : null;
		N.pilot = this.pilot ? this.pilot.state : null;
		N.left = this.pilot ? this.pilot.left : null;
		N.set = crab ? g.state.crab.strings.length : tr.traps.set.length;
		N.shut = crab ? null : shutSaid( g.yearDay ); // (in the crawfish's closed season: what's in it goes back)
		N.buoy = this._buoy( N );
		return N;

	}

	// the nearest of your buoys to her hauler, from her rail there: { m, port, trap }, or null with none in sight of her
	_buoy( N ) {

		const tr = this.game.traps, b = this.app.boatCtl, crab = this.game.crab;
		N.stripped = false;
		if ( crab && crab.on ) {

			const n = crab._nearest();
			return n && n.d < 60 ? { m: n.d, port: false, trap: n.string } : null;

		}

		if ( ! tr.on || ! tr.at ) return null;
		const rail = b.toWorld( tr.at.reach, _a ), rx = rail.x, rz = rail.z, yaw = b.getYaw();
		let best = null;
		for ( const t of tr.traps.set ) {

			const o = buoyOffset( t.x, t.z, tr.depthAt( t.x, t.z ) ), dx = t.x + o.x - rx, dz = t.z + o.z - rz, m = Math.hypot( dx, dz );
			if ( ! t.buoy ) {

				N.stripped = N.stripped || m < 20;
				continue;

			}

			// (past her middle, on her other side: he'd be throwing over her)
			if ( m < 60 && ( ! best || m < best.m ) ) best = { m, port: dx * Math.cos( yaw ) - dz * Math.sin( yaw ) > 1.4, trap: t };

		}

		return best;

	}

	// your marks on the chart, nearest first: [ { id, name, x, z, m, trap } ]
	marks() {

		const b = this.app.boatCtl.position, tr = this.game.traps;
		return this.game.state.chart.marks.map( ( m ) => ( { id: m.id, name: `${ m.trap ? this.game.crab && this.game.crab.at( m.id ) ? 'Crab string' : 'Trap' : 'Mark' } ${ m.id }`, x: m.x, z: m.z, trap: m.trap ? tr.traps.set.find( ( t ) => t.mark === m.id ) || ( this.game.crab && this.game.crab.at( m.id ) ) || null : null, m: Math.hypot( m.x - b.x, m.z - b.z ) } ) ).sort( ( a, c ) => a.m - c.m );

	}

	// ---- told to do something: -> null, or why he won't (the menu has asked already: whyNot)
	give( id, { mark = null, metres = 0 } = {} ) {

		const app = this.app, p = app.player, crew = this.crew, g = this.game;
		if ( ! this.here || ! crew.orders.includes( id ) ) return 'No one aboard to tell';
		if ( this.order && ! this.order.over ) this._end( this.order.end( 'off', 'new', null ) );
		const o = this.order = new CrewOrder( { id, who: crew.name, name: mark ? mark.name : '', metres } );
		o.mark = mark;
		if ( ORDERS[ id ].work ) {

			const buoy = this._buoy( this._now || ( this._now = {} ) );
			if ( ! buoy ) return this._say( o.end( 'failed', 'gone', 'That buoy\'s out of reach' ) );
			o.trap = buoy.trap;
			if ( g.crab && g.crab.on ) g.crab.act( 'hook' );
			else g.traps.hook( buoy.trap );
			return null;

		}

		// ((M22) a string half set is ended there: she's not to go off with it running out)
		if ( g.crab && g.crab.job && g.crab.job.kind === 'set' ) g.crab.act( 'end' );
		// (he has the wheel: you're up from it)
		if ( p.mode === 'boat' ) p.leaveHelm();
		this._find();
		return null;

	}

	// called off
	off() {

		const o = this.order;
		if ( ! o || o.over ) return;
		if ( ORDERS[ o.id ].work ) this.game.traps.unhook();
		this._end( o.off( 'you' ) );

	}

	// ---- a way worked out from where she is: run in update
	_find() {

		const app = this.app, g = this.game, b = app.boatCtl, o = this.order, id = app.boat.id, T = islandTime( app.settings.day, app.settings.timeOfDay ), S = SKIPPER[ id ] || SKIPPER.lobster;
		// (the lowest the tide will be while she's on her way: the whole of the next one)
		let low = Infinity;
		for ( let h = 0; h <= 13; h += 0.5 ) low = Math.min( low, tideAt( T + h ) );
		low = Math.min( low, G.seaLevel.value );
		const berth = b.berth.position, home = comeIn( id );
		const lane = approachOf( id ).out, from = { x: b.position.x, z: b.position.z, yaw: b.getYaw(), lane: b.moored || Math.hypot( b.position.x - berth.x, b.position.z - berth.z ) < 10 ? lane : null };
		let to;
		if ( o.id === 'offshore' ) to = { out: Math.max( 100, o.metres - ( o.gone || 0 ) ) };
		else if ( o.id === 'dock' ) {

			// (blowing too hard to lay her alongside: off the pier, in the open)
			const roads = o.lie === 'roads' || b.windAt && b.windAt( berth.x, berth.z ) > S.lay;
			o.lie = roads ? 'roads' : null;
			to = roads ? { x: berth.x, z: berth.z + 25, room: 30, near: 200 } : { ...home, berth: true, lane };

		} else to = this._byMark( o.mark, from );

		this._to = to;
		this.pilot = null;
		const w = g.weatherNow || {}, solids = { boxes: app.colliders.boxes, cylinders: app.colliders.cylinders, round: this._still() };
		const reefs = [ WORLD.reef, WORLD.northReef ].map( ( r ) => ( { x: r.center.x, z: r.center.z, r: r.radius } ) );
		this._job = plan( { chart: seaChart( app.terrainData, reefs ), boat: shapeOf( id, b.handling, ableOf( id ).draught ), from, to, water: { low, swell: Math.min( 0.6, 0.1 + 0.12 * ( w.windSea || 1 ) ) }, solids } );

	}

	// to a mark: to it, or a trap's, to where its buoy lies a boat's breadth off her starboard side, for the hauler
	_byMark( mark, from ) {

		const t = mark.trap;
		if ( ! t || ! t.buoy ) return { x: mark.x, z: mark.z };
		const o = buoyOffset( t.x, t.z, this.game.traps.depthAt( t.x, t.z ) ), x = t.x + o.x, z = t.z + o.z, a = Math.atan2( x - from.x, z - from.z );
		return { x: x + Math.cos( a ) * 6 + Math.sin( a ) * 3, z: z - Math.sin( a ) * 6 + Math.cos( a ) * 3 };

	}

	// the boats lying about, to keep clear of: [ { x, z, r } ]
	_still() {

		const T = this.app.together, out = [];
		if ( ! T ) return out;
		for ( const o of T.others.values() ) {

			const c = o.cur, f = c && c.boat && ( c.drawn || c.boat );
			if ( f && ( o.boatSpeed || 0 ) < STILL ) out.push( { x: f.pos.x, z: f.pos.z, r: 9 } );

		}

		for ( const a of T.away.values() ) if ( a.r && ! a.r.tow && a.boat ) out.push( { x: a.boat.position.x, z: a.boat.position.z, r: 9 } );
		return out;

	}

	// who's about her as she goes: those in the water, and boats under way or lying to
	_about() {

		const T = this.app.together, L = this._near;
		L.length = 0;
		if ( ! T ) return L;
		const me = this.app.boatCtl.position;
		for ( const o of T.others.values() ) {

			const c = o.cur;
			if ( ! c ) continue;
			if ( c.mode === 'swim' && Math.hypot( c.pos.x - me.x, c.pos.z - me.z ) < 150 ) L.push( { x: c.pos.x, z: c.pos.z, r: 0, swimmer: true } );
			const f = c.boat && ( c.drawn || c.boat );
			if ( ! f || Math.hypot( f.pos.x - me.x, f.pos.z - me.z ) > 250 ) continue;
			// (a boat moving: which way, from her bow; one tied up at the pier's in the way there and back already)
			const v = o.boatSpeed || 0;
			if ( v < STILL && Math.hypot( f.pos.x - WORLD.pier.x, f.pos.z - WORLD.pier.zEnd ) < 80 ) continue;
			_a.set( 0, 0, v ).applyQuaternion( f.quat );
			L.push( { x: f.pos.x, z: f.pos.z, r: 4, vx: _a.x, vz: _a.z } );

		}

		return L;

	}

	// ---- before the player reads the keys (App): the menu's, while it's up, are its own
	input( inp ) {

		const g = this.game;
		if ( ! g.hud ) return;
		if ( ! this.panel ) this.panel = new OrderPanel( this.app.ui.ui, this );
		this.panel.input( inp );

	}

	// ---- per frame, after the mate's (rigs/Mate.js) had his say
	update( dt ) {

		const app = this.app, b = app.boatCtl, o = this.order;
		if ( this.panel ) this.panel.update( dt );
		if ( ! o || ! b || o.over ) return;
		// (another boat now, or he's been let go)
		if ( ! this.crew || app.boat.id !== ( this._id || ( this._id = app.boat.id ) ) ) {

			this._id = null;
			this._end( o.end( 'off', 'boat', null ) );
			return;

		}

		if ( this._job && ! this._job.result ) run( this._job, PLAN_MS[ app.tier ] || 2 );
		const was = o.state, said = o.step( dt, this.now() );
		if ( ORDERS[ o.id ].work ) return this._work( o, said );
		if ( o.state === 'going' && was === 'finding' ) {

			// (off on it)
			this.pilot = new Pilot( app.boat.id );
			const to = this._to;
			this.pilot.go( this._job.result.points, { berth: to.berth ? { ...to, lines: ( x, z, yaw ) => lieAt( app.boat.id, x, z, yaw ) } : null, by: o.mark && o.mark.trap ? 4 : o.id === 'dock' ? 10 : 12 } );
			this._job = null;

		} else if ( o.state === 'finding' && was !== 'finding' ) {

			if ( o.id === 'offshore' ) o.gone = Math.max( 0, o.metres - o.left );
			this._find();

		}

		if ( o.over || o.state === 'held' || o.state === 'finding' ) {

			if ( ! o.over ) this._release( 'held' );
			this._end( said );
			return;

		}

		this._steer( dt, o );
		this._end( said );

	}

	// she's in his hands
	_steer( dt, o ) {

		const app = this.app, b = app.boatCtl, g = this.game, P = this.pilot, id = app.boat.id;
		if ( o.state === 'stopping' && b.moored ) {

			this._stopped = true;
			return;

		}

		if ( ! this._has ) {

			this._has = true;
			const fend = b.moored ? approachOf( id ).fend : null;
			if ( fend ) { // ((M22) pushed off, as her lines are let go)

				b.velocity.x += fend[ 0 ];
				b.velocity.z += fend[ 1 ];

			}

			b.moored = false;
			const M = app.boat;
			if ( M && M.helm && 'helmInUse' in M ) M.helmInUse = M.helm;
			if ( app.audio ) app.audio.engineStart();

		}

		b.helmsman = 'hand';
		b.driven = true;
		if ( o.state === 'stopping' ) {

			// (you, or anyone, in the water by her: her engine's left alone)
			const p = app.player, pilot = P || ( this.pilot = new Pilot( id ) );
			const still = ! p.riding && p.mode === 'swim' && Math.hypot( p.position.x - b.position.x, p.position.z - b.position.z ) < 14;
			this._stopped = pilot.stop( b, dt, { still } ) || ! b.engineOn && o._halted && o._halted.why !== 'gone' && o._halted.why !== 'you';
			b.setInput( pilot.th, pilot.st, dt );
			return;

		}

		if ( ( this._nearT -= dt ) <= 0 ) {

			this._nearT = 0.5;
			this._about();

		}

		const U = b.windAt ? b.windAt( b.position.x, b.position.z ) : G.windSpeed.value, W = this._wind || ( this._wind = { x: 0, z: 0 } ), A = ableOf( id ), lines = g.rigs.linesOut ? g.rigs._trollKnots() * 0.5144 : 0;
		W.x = G.windDir.value.x * U;
		W.z = G.windDir.value.y * U;
		P.step( b, dt, { ease: easeOf( g.daysOut.strain, g.daysOut.sea, A.seas[ 0 ] ), wind: W, near: this._near, most: lines > 0 ? lines : Infinity } );
		b.setInput( P.th, P.st, dt );

	}

	// out of his hands. 'left': as you leaving her helm (her anchor goes down, or at her berth her lines are passed: Game.updateAnchor,
	// makeFast); 'held': out of gear a while, as the mate's after a fish; 'helm': into yours
	_release( how ) {

		const b = this.app.boatCtl;
		this._stopped = false;
		if ( ! this._has ) return;
		this._has = false;
		if ( b.helmsman === 'hand' ) b.helmsman = null;
		else if ( b.helmsman ) return; // (the mate has her, for a fish)
		if ( how === 'helm' || this.app.player.mode === 'boat' ) return;
		b.driven = false;
		b.throttle = 0;
		b.steer = 0;
		if ( how === 'held' ) this.game._wasDriven = false;
		if ( this.app.audio ) this.app.audio.engineStop();

	}

	// (what's been said; and an order that's over, let go of)
	_end( said ) {

		this._say( said );
		const o = this.order;
		if ( ! o || ! o.over ) return;
		this._release( o.why === 'helm' || o.why === 'taken' ? 'helm' : 'left' );
		this.pilot = this._job = null;
		this._id = null;

	}

	_say( said ) {

		for ( const t of said || [] ) this.game.toast( t, 3400 );
		return said && said.length ? said[ 0 ] : null;

	}

	// ---- the buoy: thrown for, drawn in and on to the hauler by TrapWork, his part done with the trap on her rail
	_work( o, said ) {

		// ((M22) a string of the crab boat's: her hands' till it's all in, CrabWork's doing)
		const crab = this.game.crab;
		if ( crab && crab.on ) {

			if ( ! o.over && crab.job && crab.job.string === o.trap ) return;
			return this._end( o.over ? said : o.end( 'done', 'there', null ) );

		}

		const j = this.game.traps.job;
		if ( o.over ) {

			this.game.traps.unhook();
			return this._end( said );

		}

		if ( j && j.hand && j.trap === o.trap ) {

			if ( j.phase === 'rail' ) this._end( o.end( 'done', 'there', j.queue && j.queue.length ? `The trap's on her rail: what's in it is yours to go through` : null ) );
			return;

		}

		this._end( o.end( 'failed', 'lost', null ) ); // (TrapWork's said why)

	}

	// ---- (riding along) what someone else's hand's been told: theirs' pose's Od -> { name, how }
	wire() {

		const o = this.order;
		if ( ! o || o.over ) return null;
		return [ DOING.indexOf( o.id ), Math.max( 0, STATES.indexOf( o.state ) ), Math.round( Math.max( 0, o.left || 0 ) / 10 ) * 10, o.mark ? o.mark.id : 0 ];

	}

}

// the pose's Od, read: { what, how }, or null for anything that isn't one
export function ordersRead( Od ) {

	if ( ! Array.isArray( Od ) || Od.length !== 4 || ! Od.every( ( v ) => Number.isFinite( v ) && v >= 0 ) || ! DOING[ Od[ 0 ] ] || ! STATES[ Od[ 1 ] ] ) return null;
	const [ i, s, left, mark ] = Od, D = ORDERS[ DOING[ i ] ];
	return { what: DOING[ i ] === 'marker' ? `${ D.doing } mark ${ mark | 0 }` : D.doing, how: D.work ? '' : s === 1 ? leftSaid( left ) : s === 2 ? 'waiting' : s === 3 ? 'stopping' : 'working out the way' };

}
