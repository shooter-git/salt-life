import { Group, Mesh, Vector3 } from '../engine/index.js';
import { prepare, mergePrepared, rod, cylinder, mat4 } from '../world/boat/GeoKit.js';
import { PAT } from './GameMaterials.js';
import { shutFor } from './Orders.js';
import { islandTime, weatherAt } from './Weather.js';
import { secondsBetween } from './IslandClock.js';
import { VILLAGERS, VILLAGER_IDS, everyone, asideOf, step } from './Villagers.js';
import { tipsWork, waters } from './Advice.js';
import { ASKS, hello, say, trapsSaid } from './Talk.js';
import { BAIT } from './Traps.js';
import { G } from '../core/Globals.js';

// (M22) The villagers, drawn and spoken to (docs/m22/seasons.md). Where each is comes from the clock (Villagers.whereIs), so this only
// puts them on the ground there, plays what they're doing, and keeps one you're talking to where they are until you've done: their walk
// falls behind the clock by as long as that took, and they step out a little to make it up (_back).
// Each is a Rocketbox avatar of their own (tools/characters/villagers.sh), loaded the first time you're near once Joe's and Marta's are
// in (App.loadPerson: lit as the players are, its programs, the players' own, readied before it's drawn), one at a time, and drawn
// within FOLK.far. They're in at night, and in a storm as the traders are (Orders.shutFor, the hurricane's boards).
// To the game each is a trader of a kind (`kind: 'villager'`: Game.updateVendors, GameHUD.renderTrader), so the panel opens, closes and
// takes its keys as Joe's does. In it: a line, and what you can ask. The three everyone's asked are Advice.js', put by Talk.js.
//   const f = new Folk( game )      f.update( dt )      f.near( p ) -> the one you can talk to, or null
//   f.addAsk( who, { id, ask, say( game, who ) -> the line (null: not today), act: { label, run( game, who ) } })
//     (one more thing to ask one of them, below the three, and something to do about it once they've said it: a button under the line.
//      `say` is asked each time the panel's drawn, so one that's null isn't offered. Ezra's traps are one: _own)
export const FOLK = {
	far: { low: 45, mid: 220, high: 260 }, near: 70, // m: drawn within, loaded within (low: nearer than the traders' 60: there are more of them)
	moving: 90, // m: their clip played within
	talk: 7, // m: this near, what they'd say is worked out, a little each frame
	makeUp: 0.45, // m/s: what they add to their pace, to make up for the time you kept them
	turn: 5, // how fast they turn (1/s)
	stride: 1.214, // m: a grown-up's stride in the walk's one time round (convert.py's: what it took out of the pelvis)
};
const CLIPS = { stand: 'idle_neutral_01', walk: 'walk_neutral_01', talk: 'gestic_talk_relaxed_01', greet: 'wave_01', sit: 'sit_chair_idle_relaxed_01', fish: 'umbrella_idle_01' };
const WORK = { ezra: 'work_mid', cleve: 'work_table', inez: 'work_table' };
const SEAT_Y = - 0.02; // m: the chair's clip on a bench's seat
const BUDGET = 2.5; // ms a frame of working out what they'd say

export class Folk {

	constructor( game ) {

		this.game = game;
		this.app = game.app;
		this.at = {}; // (Villagers.everyone's)
		this.group = new Group();
		this.group.name = 'Villagers';
		this.app.scene.add( this.group );
		this._loading = null;
		this._clock = null; // (the hour and day last seen, for how far behind one falls)
		this._waters = null;
		this.people = VILLAGER_IDS.map( ( id ) => {

			const V = VILLAGERS[ id ], root = new Group();
			root.name = `Villager:${ id }`;
			root.visible = false;
			this.group.add( root );
			return { id, kind: 'villager', name: `${ V.name } · ${ V.what }`, V, radius: V.radius, root, position: root.position, character: null, failed: false, open: false, talking: false,
				hours: null, greeting: '', yaw: 0, back: 0, asks: [], line: null, said: null, focus: 0, _work: null, _result: null, _key: '', _near: false, _y: null, _still: 0 };

		} );
		this.byId = Object.fromEntries( this.people.map( ( p ) => [ p.id, p ] ) );
		this._back = {};
		this._own();

	}

	// what they know besides the fishing of the day
	_own() {

		this.addAsk( 'ezra', { id: 'traps', ask: 'And the crawfish?', say: ( game ) => trapsSaid( this._T(), BAIT.nights ) } );

	}

	addAsk( who, ask ) {

		const p = this.byId[ who ];
		if ( ! p ) return;
		p.asks = [ ...p.asks.filter( ( a ) => a.id !== ask.id ), ask ];

	}

	_T() {

		const s = this.app.settings;
		return islandTime( s.day, s.timeOfDay );

	}

	update( dt ) {

		const app = this.app, game = this.game, s = app.settings, me = app.player, cam = app.camera.position;
		const wx = game.weatherNow, away = shutFor( wx && wx.id ) || !! ( wx && wx.boarded );
		// how far behind the clock each has fallen: whoever's being talked to, by as far as they'd have walked
		const c = this._clock, gone = c ? secondsBetween( c.hour, c.day, s.timeOfDay, s.day ) : 0;
		this._clock = { hour: s.timeOfDay, day: s.day };
		const moved = gone > 0 && gone < 5 ? gone : 0; // (a rest's jump isn't a walk)
		for ( const p of this.people ) {

			const w = this.at[ p.id ];
			if ( p.talking && w && w.walking ) p.back += moved * p.V.pace;
			else if ( p.back > 0 && ( ! p.talking || ! w.walking ) ) p.back = gone > 5 || gone < 0 ? 0 : Math.max( 0, p.back - dt * FOLK.makeUp );
			this._back[ p.id ] = p.back;

		}

		everyone( s.timeOfDay, s.day, this._back, this.at );
		const walkingBy = me.mode === 'walk' ? me.position : null, far = FOLK.far[ app.tier ] ?? FOLK.far.high;
		for ( const p of this.people ) {

			const w = this.at[ p.id ], root = p.root;
			p.open = w.doing !== 'in' && ! away;
			const d = Math.hypot( w.x - cam.x, w.z - cam.z );
			if ( p.open && d < Math.min( far, FOLK.near ) && ! p.character ) this._load( p );
			root.visible = p.open && !! p.character && d < far;
			if ( ! p.open || d > far * 1.2 ) {

				root.position.set( w.x, p._y ?? 0, w.z );
				p._y = null;
				p._near = false;
				continue;

			}

			// (and to the side for you, as for each other: only here, where you are)
			if ( walkingBy && w.walking && ! p.talking ) step( w, 1.4 * asideOf( Math.hypot( w.x - walkingBy.x, w.z - walkingBy.z ) ) );
			this._place( p, w, dt, walkingBy );
			if ( p.character && d < FOLK.moving ) this._move( p, w, dt );
			if ( walkingBy && d < FOLK.talk ) this._think( p, BUDGET );

		}

	}

	// on the ground there, eased up and down its steps, and turned the way they're going, or to you
	_place( p, w, dt, you ) {

		const P = p.root.position, ease = 1 - Math.exp( - dt * 10 );
		const land = Math.max( this.app.terrainData.heightAt( w.x, w.z ), G.seaLevel.value ), y = this.app.player.groundAt( w.x, w.z, land + 2.9 ) + ( w.doing === 'sit' ? SEAT_Y : 0 );
		const jumped = p._y === null || Math.hypot( w.x - P.x, w.z - P.z ) > 3;
		p.speed = jumped || dt <= 0 ? 0 : Math.hypot( w.x - P.x, w.z - P.z ) / dt;
		p._y = jumped ? y : p._y + ( y - p._y ) * ease;
		P.set( w.x, p._y, w.z );
		let yaw = w.yaw;
		if ( you && ( p.talking || ( ! w.walking && w.doing === 'stand' ) ) && w.doing !== 'sit' && Math.hypot( you.x - w.x, you.z - w.z ) < p.radius + ( p.talking ? 2 : 0.6 ) ) yaw = Math.atan2( you.x - w.x, you.z - w.z );
		const off = Math.atan2( Math.sin( yaw - p.yaw ), Math.cos( yaw - p.yaw ) );
		p.yaw = jumped ? yaw : p.yaw + off * ( 1 - Math.exp( - dt * FOLK.turn ) );
		p.root.rotation.y = p.yaw;

	}

	// what they're doing, as their clip: walking if they're moving (at the pace they are), talking to you, a wave as you come up
	_move( p, w, dt ) {

		const c = p.character, me = this.app.player;
		// (a frame that comes late reads as a stop: still for a few before they're standing)
		p._still = p.speed > 0.15 ? 0 : p._still + dt;
		const going = p._still < 0.15, sat = w.doing === 'sit' && ! w.walking;
		let want = going ? CLIPS.walk : sat ? CLIPS.sit : p.talking ? CLIPS.talk : w.doing === 'work' && ! w.walking ? WORK[ p.id ] : w.doing === 'fish' && ! w.walking ? CLIPS.fish : CLIPS.stand;
		if ( ! c.clips.has( want ) ) want = CLIPS.stand;
		const near = me.mode === 'walk' && Math.hypot( me.position.x - w.x, me.position.z - w.z ) < p.radius + 2.5;
		if ( near && ! p._near && ! going && want === CLIPS.stand && ! p.talking ) c.play( CLIPS.greet, { fade: 0.35, loop: false } );
		p._near = near;
		if ( c.current !== want && ! ( c.current === CLIPS.greet && ! going && ! p.talking ) ) c.play( want, { fade: 0.35, loop: want === CLIPS.walk || want === CLIPS.stand ? true : 'pingpong' } );
		const stride = FOLK.stride * p.V.scale / Math.max( 0.1, c.clipDuration( CLIPS.walk ) );
		c.mixer.timeScale = c.current === CLIPS.walk ? Math.max( 0.5, Math.min( 1.8, p.speed / stride ) ) : 1;
		c.update( dt );
		if ( p.prop ) p.prop.visible = w.doing === 'fish' && ! w.walking;

	}

	_load( p ) {

		const app = this.app;
		if ( this._loading || p.failed || ! app._started || ! app._peopleIn || typeof app.loadPerson !== 'function' ) return;
		this._loading = app.loadPerson( p.V.model, [ CLIPS.stand, CLIPS.walk, CLIPS.talk, CLIPS.greet, CLIPS.sit, CLIPS.fish, WORK[ p.id ] ].filter( Boolean ) ).then( ( c ) => {

			c.group.traverse( ( o ) => {

				if ( o.isMesh ) o.castShadow = app.tier === 'high'; // (as the players' looks)

			} );
			c.onClipEnd = () => c.play( p.talking ? CLIPS.talk : CLIPS.stand, { fade: 0.5 } );
			c.play( CLIPS.stand, { fade: 0, from: Math.random() * 2 } );
			c.update( 0 );
			p.root.add( c.group );
			p.character = c;
			if ( p.id === 'toby' ) this._line( p );

		} ).catch( ( e ) => {

			p.failed = true; // (they're not seen, and can't be spoken to; nothing else minds)
			console.warn( `${ p.V.name } didn't load`, e );

		} ).finally( () => this._loading = null );

	}

	// Toby's hand line: a spool in his hands and the line over the side, in the traders' own material
	_line( p ) {

		const v = this.game.stand && this.game.stand.vendor;
		if ( ! v || ! v.material ) return;
		const a = new Vector3( 0, 0.86, 0.36 ), b = new Vector3( 0.1, - 2.6, 1.25 );
		const g = mergePrepared( [ prepare( rod( a, b, 0.004, 4 ), { color: 0xd8dcd8, rough: 0.4 } ), prepare( cylinder( 0.035, 0.035, 0.11, 10 ), { color: 0xb08a4a, rough: 0.8, pattern: PAT.cloth, matrix: mat4( 0, 0.87, 0.34, 0, 0, Math.PI / 2 ) } ) ] );
		p.prop = new Mesh( g, v.material );
		p.prop.visible = false;
		p.root.add( p.prop );

	}

	// ---- talking
	near( pos ) {

		let best = null, d = Infinity;
		for ( const p of this.people ) {

			if ( ! p.open || ! p.root.visible ) continue;
			const e = Math.hypot( pos.x - p.root.position.x, pos.z - p.root.position.z );
			if ( e < p.radius && e < d && Math.abs( pos.y - p.root.position.y ) < 2.2 ) {

				best = p;
				d = e;

			}

		}

		return best;

	}

	// (while their panel's open: a step or two further off before it closes)
	stillBy( p, pos ) {

		return p.open && Math.hypot( pos.x - p.root.position.x, pos.z - p.root.position.z ) < p.radius + 0.8;

	}

	// what the advice is worked out from: the clock, the day's weather (or the one that's been picked), the water at each place, and what
	// you've got
	env() {

		const app = this.app, game = this.game, s = app.settings, st = game.state, pick = app.weatherPick ? app.weatherPick() : null, T = app.terrainData;
		if ( ! this._waters ) this._waters = waters( {
			depthAt: ( x, z ) => Math.max( 0, - T.heightAt( x, z ) ), habitatAtPoint: ( x, z, d ) => game.habitatAtPoint( x, z, d ),
			sideAt: ( x, z ) => game.windwardAt( x, z ), bigAt: ( x, z ) => game.windReefAt( x, z ), farAt: ( x, z ) => game.edgeOf( x, z ),
		} );
		return { T: this._T(), weather: ( t ) => weatherAt( t, pick, s.weatherSince ), habitat: this._waters, boats: Object.keys( st.fleet ), state: st, drop: !! st.stats.electricReel, leader: [ 'mono', 'fluoro' ][ Math.min( 1, st.upgrades.leader | 0 ) ] };

	}

	// (a new half hour, a new boat, a bait bought: worked out again)
	_keyOf() {

		const st = this.game.state, s = this.app.settings;
		return [ s.day, Math.floor( s.timeOfDay * 2 ), s.weather, Object.keys( st.fleet ).join(), Object.keys( st.bait ).filter( ( k ) => st.bait[ k ] > 0 ).join(), st.upgrades.lures, st.upgrades.leader, st.stats.electricReel ].join( '|' );

	}

	// `ms` more of working out what one would say (Infinity: all of it)
	_think( p, ms ) {

		const key = this._keyOf();
		if ( key !== p._key ) {

			p._key = key;
			p._result = null;
			p._work = tipsWork( p.id, this.env() );

		}

		const t0 = performance.now();
		while ( p._work ) {

			const { value, done } = p._work.next();
			if ( done ) {

				p._result = value;
				p._work = null;

			}

			if ( performance.now() - t0 > ms ) break;

		}

		return p._result;

	}

	// what's offered to ask: the three, then their own
	asksOf( p ) {

		return [ ...ASKS.map( ( a ) => ( { ...a, say: () => say( p.id, a.id, { result: this._think( p, Infinity ), T: this._T(), locale: this.app.portal && this.app.portal.locale } ) } ) ), ...p.asks.filter( ( a ) => a.say( this.game, p.id ) !== null ) ];

	}

	ask( p, id ) {

		const a = this.asksOf( p ).find( ( x ) => x.id === id );
		if ( ! a ) return;
		p.line = a.say( this.game, p.id );
		p.said = id;
		if ( this.game.hud ) this.game.hud.renderTrader();

	}

	// their panel (GameHUD.renderTrader)
	render( hud, p ) {

		if ( ! p.talking ) {

			p.line = null;
			p.said = null;
			p.focus = 0;

		}

		p.talking = true;
		const asks = this.asksOf( p ), line = p.line || hello( p.id, this._T() ), act = p.said && asks.find( ( a ) => a.id === p.said )?.act;
		const keys = { gamepad: '<kbd>\u2190</kbd> <kbd>\u2192</kbd> to choose, <kbd>A</kbd> to ask', keyboard: '<kbd>1</kbd> to <kbd>' + asks.length + '</kbd> to ask' }[ hud.device ] || '';
		hud.drawStand( p, `
			<div class="gm-head"><h2>${ p.name }</h2></div>
			<div class="gm-list"><p class="gm-say" aria-live="polite">${ line }</p>${ act ? `<button class="gm-btn gm-say-act" data-act>${ hud.keyed( act.label, 'R', 'X' ) }</button>` : '' }
			<div class="gm-asks">${ asks.map( ( a, i ) => `<button class="gm-btn is-ghost${ a.id === p.said ? ' is-asked' : '' }" data-ask="${ a.id }">${ hud.device === 'keyboard' ? `<kbd>${ i + 1 }</kbd> ` : '' }${ a.ask }</button>` ).join( '' ) }</div></div>
			<div class="gm-foot"><span class="gm-sub">${ keys }</span><button class="gm-btn is-ghost" data-close>${ hud.keyed( 'Leave', 'E', 'B' ) }</button></div>` );
		const S = hud.stand;
		S.querySelector( '[data-close]' ).onclick = () => hud.closeStand();
		for ( const b of S.querySelectorAll( '[data-ask]' ) ) b.onclick = () => this.ask( p, b.dataset.ask );
		const A = S.querySelector( '[data-act]' );
		if ( A ) A.onclick = () => this.act( p );

	}

	// what's to do about what they've just said, done (its button, R or X)
	act( p ) {

		const a = p.said && this.asksOf( p ).find( ( x ) => x.id === p.said )?.act;
		if ( ! a ) return;
		a.run( this.game, p.id );
		if ( this.game.hud && this.game.hud.standOpen ) this.game.hud.renderTrader();

	}

	// the keys while it's open: 1 to 4, or the arrows (the d-pad) and Space (A), or Enter on the one that's lit
	keys( inp, p ) {

		const hud = this.game.hud, asks = this.asksOf( p );
		for ( const code of inp.enabled ? inp.presses : [] ) {

			const n = /^(Digit|Numpad)([1-9])$/.exec( code ), d = code === 'ArrowLeft' || code === 'ArrowUp' ? - 1 : code === 'ArrowRight' || code === 'ArrowDown' ? 1 : 0;
			if ( code === 'KeyR' ) this.act( p );
			else if ( n && asks[ n[ 2 ] - 1 ] ) this.ask( p, asks[ n[ 2 ] - 1 ].id );
			else if ( d ) {

				// (from none lit: the first)
				p.focus = p.lit ? ( p.focus + d + asks.length ) % asks.length : d > 0 ? 0 : asks.length - 1;
				p.lit = true;

			} else if ( code === 'Space' && p.lit ) this.ask( p, asks[ p.focus ].id );
			else continue;
			const b = p.lit && hud.stand.querySelectorAll( '[data-ask]' )[ p.focus ];
			if ( b ) b.focus( { preventScroll: true } );

		}

	}

	// (Game.updateVendors: who's being talked to, null for none)
	talkingTo( v ) {

		for ( const p of this.people ) {

			if ( p.talking && p !== v ) p.lit = false;
			p.talking = p === v;

		}

	}

}
