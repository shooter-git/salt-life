import { FISH } from './FishTable.js';
import { hookWeight } from './Bites.js';
import { rigWeight, KNOTS } from './rigs/Presentation.js';
import { soakOf } from './Traps.js';
import { islandTime } from './Weather.js';
import { placeName, farName } from './Places.js';
import { lb, inches, feet } from './Units.js';
import { G } from '../core/Globals.js';
import {
	LEGENDS, LEGEND_IDS, SETS, LOST, MOST, SLOW, nameIn, about, wants, inWater, byWay, onBait, meets, lose, hear, learn, heard, openOnes, nextTale, cluesOf, owedBy, payer, resting,
	taleOf, clueOf, factsOf, fightOf, legendCm, said, setOf, baitless,
} from './Legends.js';

// (M22) The game's side of the legends (Legends.js has what each is, docs/m22/legends.md how it goes): what's put in the water and what
// comes to the hook, the talk with those who tell you of them, the circles on the chart, the pages in the log, and the paying. Nothing's
// drawn that isn't there already: a swimming one is one of the fish that live there (Fish.asLegend), and the one on the line, the
// card's and the log's is the same (world/fish/LegendLooks.js).
//   const h = new LegendHunt( game )      h.update( dt )      each frame
//   h.bite( bite ) / h.strike( lines, knots )   a bite due under a float, on a lead or a fly, on a kite; and on a line towed: is it one?
//   h.own( kind )                         how it fights       h.lost( kind, how )     h.landed( info )
//   h.talks( who ) -> [ { id, ask, say, act } ]   h.decorate( vendor, el )   h.logHtml( item, leftItem )   h.circles()
const LOOK = 0.5; // s between looks at what's about
const SIGN = 14, SIGN_SWIM = 7; // s in its water before what's to be found there is; swimming
const SWIRL = [ 24, 46 ]; // s between its swirls at the top, with it about and you in its water
const SWIRLS = new Set( [ 'float', 'troll', 'kite', 'fly', 'net' ] ); // (one that's had near the top)
const POT_S = 60; // and a crab pot's day down, three at the most: each of a string's five
const NIGHT_S = 260; // s of fishing a night of a baited trap's worth, set where it lives
const RIDING = 90; // s of fishing it right that a strike on someone else's lines is worth
const FROM = 95; // m: this near its circle's edge, one that swims there is put in the water
const FISHER = { buyer: 'joe', shop: 'marta', camp: 'pearl' };

// what each says as they pay: {N} its name
const PAID = {
	toby: [ '{N}! You actually GOT him! Everyone who fishes off here put money in the jar for that. I counted it. Twice!', 'I KNEW it was real. {N}! Auntie! AUNTIE! Here, there\'s a jar, it\'s yours.' ],
	inez: [ 'Well, look at you. {N}. There\'s been a jar under this table for whoever managed that, love. It\'s yours.', '{N}! I\'d started to think I\'d made that one up. Here, and don\'t argue.' ],
	ezra: [ '{N}. Hm. There was a purse on that fish before you were born. I\'ve kept it dry.', 'So that\'s {N} done with. I\'ll miss it. Here. Fair\'s fair.' ],
	cleve: [ '{N}. Right. I bet against that. Here.', 'You got {N}. Good. That\'s yours. Don\'t spend it on fuel.' ],
	joe: [ '{N}! I put up a prize for that years ago because I never thought I\'d have to pay it.', 'I\'m writing {N} on the slate and leaving it there. A deal\'s a deal: here you are.' ],
	marta: [ '{N}? There\'s been an envelope behind the till with that name on it since I took over the shop. Take it.', 'I\'ve the picture up already. {N}. This has been waiting for somebody.' ],
	pearl: [ '{N}, after all this time. I keep it in the tea tin. Hold out your hand.', 'You met {N}. I\'m glad it was you. Here.' ],
};
const SHOW = { toby: 'I caught {N}!', inez: 'About {N}\u2026', ezra: 'About {N}\u2026', cleve: '{N}.', joe: 'About {N}\u2026', marta: 'About {N}\u2026', pearl: 'About {N}\u2026' };
const NEW_ASK = { toby: 'Seen any monsters?', inez: 'Anything strange about?', ezra: 'What was the one that got away?', cleve: 'What\'s the biggest you\'ve lost?', joe: 'Heard of anything special?', marta: 'What do people talk about in here?', pearl: 'Seen anything out of the ordinary?' };
// ({N}: as a sentence starts, or inside one)
const put = ( t, id ) => t.replace( /\{N\}/g, ( m, i ) => ( ! id ? 'it' : i === 0 || /[.!?] $/.test( t.slice( 0, i ) ) ? LEGENDS[ id ].name : nameIn( id ) ) );
const hashOf = ( s ) => [ ...s ].reduce( ( a, c ) => ( a * 31 + c.charCodeAt( 0 ) ) >>> 0, 7 );

export class LegendHunt {

	constructor( game ) {

		this.game = game;
		this.app = game.app;
		this.hosts = new Map(); // kind -> the index of the fish that's it, while it's about
		this.right = 0; // s a line's been in with everything right since its last bite, for this.for
		this.for = null;
		this._t = 0;
		this._in = null; // the circle you're in, of those you've heard of
		this._inT = 0;
		this._swirlT = 8;
		this._on = null; // the fight with one that's on
		this._net = null; // one that's under your net
		for ( const p of game.folk ? game.folk.people : [] ) for ( const k of [ 'pay', 'clue', 'new' ] ) game.folk.addAsk( p.id, this._ask( p.id, k, () => p.line ) );

	}

	get H() {

		return this.game.state.legends;

	}

	get locale() {

		return this.app.portal ? this.app.portal.locale : undefined;

	}

	T() {

		const s = this.app.settings;
		return islandTime( s.day, s.timeOfDay );

	}

	// the day by the island's clock (the log's others go by Joe's trading day)
	get day() {

		return Math.max( 1, Math.floor( this.app.settings.day ) || 1 );

	}

	env() {

		return { T: this.T(), weather: this.game.weatherNow };

	}

	about( id ) {

		return about( this.H, id, this.env() );

	}

	// as the sights have it
	nameOf( id ) {

		return heard( this.H, id ) ? LEGENDS[ id ].name : `Huge ${ FISH[ id ].name.toLowerCase() }`;

	}

	own( id ) {

		return fightOf( id );

	}

	// ---- each frame
	update( dt ) {

		const game = this.game;
		// a fight that ended some other way than its own (the line cancelled, the boat gone over): it threw the hook
		if ( this._on && game.fight !== this._on ) {

			const id = this._on.species;
			this._on = null;
			if ( ! this.H.done[ id ] ) this.lost( id, 'threw' );

		}

		if ( game.fight && game.fight.legend ) this._on = game.fight;
		// and one on a rod in its holder that nobody got to
		const held = game.rigs.lines && game.rigs.lines.find( ( L ) => L.on && L.on.legend );
		if ( held ) this._held = held.on.species;
		else if ( this._held ) {

			const id = this._held;
			this._held = null;
			if ( ! this._on || this._on.species !== id ) this.lost( id, 'threw' );

		}

		this._line( dt );
		if ( ( this._t -= dt ) > 0 ) return;
		this._t = LOOK;
		this._hostAll();
		this._where( LOOK );

	}

	// the line in the water: is it where one is, on its bait, its way, at its hour? The time it's been so since the last bite
	_line( dt ) {

		const game = this.game, b = game.bite, rod = game.rod;
		if ( ( this._lineT = ( this._lineT || 0 ) - dt ) <= 0 ) {

			this._lineT = 0.6;
			let id = null;
			if ( b && b.phase === 'wait' && rod.state === 'floating' ) {

				const at = game.rigs.hookAt || rod.bobber, h = game.habitat();
				id = this.here( at.x, at.z, h, game.hookBait );

			} else if ( ! b && ! game.fight && game.rigs.lines && game.rigs.lines.length && ! game.rigs.rodOn ) id = this._towed();
			if ( id !== this.for ) {

				this.for = id;
				this.right = 0;

			}

		}

		if ( ! this.for ) return;
		this.right += dt * ( SLOW[ this._way ] || 1 );
		// (fished for long enough, just as it should be: the next bite's not far off)
		const on = this.H.on[ this.for ];
		if ( on && on.by && ( on.right || 0 ) + this.right >= MOST ) {

			if ( b && b.phase === 'wait' && b.t > 6 ) b.t = 6;
			if ( game.rigs._trollT > 8 ) game.rigs._trollT = 8;

		}

	}

	// the one that could take what's at ( x, z ), or null. h: the water with the hook on it (Game.habitat), bait: what's on
	here( x, z, h, bait ) {

		const hook = h.hook || { way: 'float', kind: 'float', depth: 6 }, env = this.env();
		for ( const id of LEGEND_IDS ) {

			if ( ! inWater( id, x, z ) || ! byWay( id, hook.kind || hook.way ) || ! onBait( id, bait ) || ! about( this.H, id, env ) ) continue;
			// (and its kind would take it: the depth, the speed it's towed at)
			if ( hookWeight( id, h.hook, this.game.hour, h.moon ) * rigWeight( h.hook, id ) > 0.04 ) return this._way = hook.kind || hook.way, id;

		}

		return null;

	}

	_towed() {

		const R = this.game.rigs, knots = this.app.boatCtl.speed * KNOTS;
		for ( const L of R.lines ) if ( L.bait && ! L.in && ! L.on ) {

			const id = this.here( L.p.x, L.p.z, R._trollWater( L, knots ), L.bait );
			if ( id ) return this._towLine = L, id;

		}

		return null;

	}

	// a bite's due under your rod: is it one? -> the bite made its, or not
	bite( b ) {

		const id = this.for;
		if ( ! id || ! this._meets( id ) ) return false;
		b.species = id;
		b.kg = LEGENDS[ id ].kg;
		b.legend = true;
		return true;

	}

	// and on a line towed: { id, L (the line) } or null
	strike( live ) {

		const id = this.for;
		return id && live.includes( this._towLine ) && this._meets( id ) ? { id, L: this._towLine } : null;

	}

	// a fish off a rod of hers, riding along (the strike was rolled in her owner's game): is it one of your own? -> its kind, or null
	riding( L ) {

		const at = L.on.at || L.p, env = this.env();
		for ( const id of LEGEND_IDS ) if ( inWater( id, at.x, at.z ) && byWay( id, 'troll' ) && onBait( id, L.bait ) && about( this.H, id, env ) ) return meets( this.H, id, RIDING ) ? id : null;
		return null;

	}

	_meets( id ) {

		const dt = this.right;
		this.right = 0;
		const m = meets( this.H, id, dt );
		this.game.state.save();
		return m;

	}

	// ---- in the water: one of the fish that live there is it, while it's about and you're near enough to see it
	_hostAll() {

		const F = this.app.fish, cam = this.app.camera, st = this.H;
		if ( ! F || ! F.asLegend ) return;
		const env = this.env(), c = cam.position;
		for ( const id of LEGEND_IDS ) {

			const L = LEGENDS[ id ], i = this.hosts.get( id );
			// (one on the shaft, in the net or in your hand is let be till it's settled)
			if ( i !== undefined && F.held[ i ] === 1 ) continue;
			const near = Math.hypot( c.x - L.at.x, c.z - L.at.z ) < L.at.r + FROM;
			const on = near && about( st, id, env );
			if ( i !== undefined ) {

				if ( ! F.legend[ i ] || F.held[ i ] === 2 || ! on && F.unseenBy( i, cam ) ) {

					F.noLegend( i );
					this.hosts.delete( id );

				}

				continue;

			}

			if ( ! on ) continue;
			const k = this._hostFor( id, F, cam );
			if ( k < 0 ) continue;
			F.asLegend( k, id, legendCm( id ) / 100, L.shy || 1.2 );
			this.hosts.set( id, k );

		}

	}

	// which fish: of the schools of its kind whose place is in its water, one that's out of sight, the nearest its middle
	_hostFor( id, F, cam ) {

		const A = LEGENDS[ id ].at;
		let best = - 1, bd = Infinity;
		for ( const g of F.groups ) {

			if ( g.sp.fish !== id || g.sp.far ) continue;
			const d = Math.hypot( g.home.x - A.x, g.home.z - A.z );
			if ( d > A.r || d >= bd ) continue;
			for ( let k = 0; k < g.count; k ++ ) {

				const i = g.offset + k;
				if ( F.held[ i ] || F.legend[ i ] || ! F.unseenBy( i, cam ) ) continue;
				best = i;
				bd = d;
				break;

			}

		}

		return best;

	}

	// the legend fish i is, or null
	at( i ) {

		for ( const [ id, k ] of this.hosts ) if ( k === i && this.app.fish.legend[ i ] ) return id;
		return null;

	}

	// it's out of the water: the fish it was goes back to being one of its kind
	gone( i ) {

		const id = this.at( i );
		if ( ! id ) return;
		this.app.fish.noLegend( i );
		this.hosts.delete( id );

	}

	// ---- where you are: in the water of one you've heard of
	_where( dt ) {

		const game = this.game, p = this.app.player, { x, z } = game.chartSpot, H = this.H;
		if ( p.mode === 'walk' && G.seaLevel.value < this.app.terrainData.heightAt( x, z ) - 1.5 && ! ( game.rod.equipped || game.net.equipped ) ) return;
		let id = null, best = Infinity;
		for ( const k of openOnes( H ) ) {

			// (from the pier or the beach, a cast from it counts)
			const d = Math.hypot( x - LEGENDS[ k ].at.x, z - LEGENDS[ k ].at.z ) - LEGENDS[ k ].at.r;
			if ( d < ( p.mode === 'walk' ? 14 : 0 ) && d < best ) {

				best = d;
				id = k;

			}

		}

		if ( id !== this._in ) {

			this._in = id;
			this._inT = 0;
			if ( id && this._saidIn !== id && ! this._quiet() && ( p.mode !== 'walk' || game.rod.equipped || game.net.equipped ) ) {

				this._saidIn = id;
				game.toast( `${ LEGENDS[ id ].name }'s water${ this._now( id ) }`, 4200 );

			}

			return;

		}

		if ( ! id ) return;
		this._inT += dt;
		// what's to be found there
		const on = H.on[ id ], sign = LEGENDS[ id ].clue.sign;
		if ( sign && on.clue === undefined && this._inT > ( p.mode === 'swim' ? SIGN_SWIM : SIGN ) && ! this._quiet() ) {

			this.learn( id, true );
			return;

		}

		// about, and near the top: it shows itself now and then
		if ( ! LEGENDS[ id ].ways.some( ( w ) => SWIRLS.has( w ) ) || ! this.about( id ) || this._on || game.submerged ) return;
		if ( ( this._swirlT -= dt ) > 0 ) return;
		this._swirlT = SWIRL[ 0 ] + Math.random() * ( SWIRL[ 1 ] - SWIRL[ 0 ] );
		this._swirl( id, x, z );

	}

	// a swirl, and what it's worth hearing of it
	_swirl( id, x, z ) {

		const F = this.app.fish, L = legendCm( id ) / 100, i = this.hosts.get( id ), A = LEGENDS[ id ].at;
		let sx, sz;
		if ( i !== undefined ) [ sx, sz ] = [ F.pos[ i * 3 ], F.pos[ i * 3 + 2 ] ];
		else {

			const a = Math.random() * Math.PI * 2, r = 9 + Math.random() * 13;
			[ sx, sz ] = [ x + Math.cos( a ) * r, z + Math.sin( a ) * r ];
			if ( Math.hypot( sx - A.x, sz - A.z ) > A.r || this.app.terrainData.heightAt( sx, sz ) > G.seaLevel.value - 0.4 ) return;

		}

		if ( F && F.spray && F.splash ) F.splash( sx, sz, 0.3, 0.1, Math.min( 1.6, L ), Math.min( 1, 0.35 + L * 0.35 ) );
		const au = this.app.audio, y = G.seaLevel.value;
		if ( au && au.fishSplash ) au.fishSplash( { x: sx, y, z: sz }, Math.min( 1, 0.25 + L * 0.3 ) );
		const on = this.H.on[ id ];
		if ( on && ! on.seen ) {

			on.seen = true;
			this.game.state.save();
			if ( ! this._quiet() ) this.game.toast( 'Something big turned over at the top, just there', 3600 );

		}

	}

	_quiet() {

		const h = this.game.hud;
		return !! ( h && ( h.invOpen || h.standOpen || h.catchOpen ) ) || !! this.game.fight;

	}

	// what stands in the way of it now, if you'd know ('' for nothing, or nothing known)
	_now( id ) {

		if ( this.H.on[ id ].clue === undefined ) return LEGENDS[ id ].clue.sign ? ' · look about you' : '';
		if ( resting( this.H, id, this.T() ) ) return ' · you had it on, and it\'s gone off to sulk: try tomorrow';
		const w = wants( id, this.env() );
		return w ? ` · not now: ${ said( id, w, this.locale ) }` : ' · and it\'s about';

	}

	// ---- told, learned, lost, had
	hear( id, who ) {

		if ( ! hear( this.H, id, who, this.day ) ) return;
		this._saidIn = null;
		this.game.state.save();
		this.game.state.emit();
		this.game.toast( `${ LEGENDS[ id ].name } · on your chart, and in your log`, 3200 );

	}

	learn( id, found = false ) {

		if ( ! learn( this.H, id, this.day ) ) return;
		this.game.state.save();
		this.game.state.emit();
		if ( found ) this.game.toast( `${ clueOf( id, this.locale ) } · it's in your log`, 10000 );
		else this.game.toast( `${ LEGENDS[ id ].name } · in your log`, 2600 );

	}

	lost( id, how ) {

		if ( this._on && this._on.species === id ) this._on = null;
		if ( this.H.done[ id ] ) return;
		lose( this.H, id, how, this.T(), this.day );
		this.game.state.save();
		const name = heard( this.H, id ) ? LEGENDS[ id ].name : `That was no ordinary ${ FISH[ id ].name.toLowerCase() }`;
		setTimeout( () => this.game.toast( how === 'missed' ? `${ name }: it's still about` : `${ name }: ${ LOST[ how ] } · it'll be back`, 4200 ), 2300 );

	}

	// what the fight's end is, as it's put
	ended( f, st ) {

		this._on = null;
		if ( st === 'caught' ) return;
		this.lost( f.species, { snapped: 'snapped', spooled: 'spooled', cut: 'cut', shook: 'shook' }[ st ] || 'threw' );

	}

	// where one was had, for GameState.addFish's legend
	spot( p ) {

		return { x: p.x, z: p.z, day: this.day };

	}

	// had (info: GameState.lastCatch, it's in the book already): what the card says of it
	landed( info ) {

		this._on = null;
		const id = info.species, L = LEGENDS[ id ];
		info.legendOf = payer( this.H, id );
		info.note = L.line;

	}

	// (a net's: which of what came up is one, taken out of the haul and logged by itself; the one that burst it)
	// caught: Game.resolveHaul's list -> the legend's { i, cm, kg, species } or null
	netted( caught ) {

		const F = this.app.fish, k = caught.findIndex( ( f ) => this.at( f.i ) );
		if ( k < 0 ) {

			if ( this._net && F && F.held && ! this.H.done[ this._net.id ] ) this.lost( this._net.id, this._net.big ? 'net' : 'slipped' );
			this._net = null;
			return null;

		}

		this._net = null;
		return caught.splice( k, 1 )[ 0 ];

	}

	// one under the net as it comes down (Game.updateNet, while it's sinking)
	underNet() {

		const F = this.app.fish;
		if ( ! F || ! F.net || this._net ) return;
		for ( const [ id, i ] of this.hosts ) if ( F.inNet[ i ] ) this._net = { id, big: F.size[ i ] > F.net.holdM };

	}

	// (a trap hauled where one lives: is it in it? -> it, for the trap's queue, or null
	trapped( trap, q ) {

		const T = this.T(), soak = soakOf( trap, T );
		for ( const id of LEGEND_IDS ) {

			const L = LEGENDS[ id ];
			if ( ! L.ways.includes( 'trap' ) || ! inWater( id, trap.x, trap.z ) || trap.bait === false || ! ( q >= 0.7 ) || soak.nights < 0.9 || ! this.about( id ) ) continue;
			if ( ! meets( this.H, id, soak.nights * NIGHT_S ) ) continue;
			return { lobster: id === 'lobster', species: id, label: L.name, cm: legendCm( id ), kg: L.kg, berried: false, legend: true };

		}

		return null;

	}

	// (a crab pot, off the line where one lives: CrabWork) -> the crab, for the table, or null. pot: { x, z, q, bait }; soak: Crab.soakOf's
	potted( pot, soak ) {

		for ( const id of LEGEND_IDS ) {

			if ( ! LEGENDS[ id ].ways.includes( 'pot' ) || ! inWater( id, pot.x, pot.z ) || pot.bait === false || ! ( pot.q >= 0.25 ) || soak.days < 0.9 || ! this.about( id ) ) continue;
			if ( meets( this.H, id, Math.min( 3, soak.days ) * POT_S ) ) return id;

		}

		return null;

	}

	// ---- the talk
	// what `who` has to say of them: paid for one you've had, more of one you've heard of, a new one
	talks( who, line = () => null ) {

		return [ 'pay', 'clue', 'new' ].map( ( k ) => this._ask( who, k, line ) ).filter( ( a ) => a.say() !== null );

	}

	_ask( who, kind, line ) {

		const hunt = this, H = () => hunt.H;
		const find = { pay: () => owedBy( H(), who )[ 0 ] || null, clue: () => cluesOf( H(), who )[ 0 ] || null, new: () => nextTale( H(), who, hunt.game.state, hunt.T() ) }[ kind ];
		const text = { pay: ( id ) => hunt._paying( who, id ), clue: ( id ) => clueOf( id, hunt.locale ), new: ( id ) => taleOf( id, hunt.locale ) }[ kind ];
		return {
			id: 'legend-' + kind,
			get ask() {

				const id = find();
				return kind === 'new' ? NEW_ASK[ who ] : kind === 'clue' ? `What about ${ id ? nameIn( id ) : 'it' }?` : put( SHOW[ who ], id );

			},
			say() {

				const id = find();
				return id ? text( id ) : null;

			},
			// (what's to do about it, for as long as it's what they've just said)
			get act() {

				const now = line(), id = now && LEGEND_IDS.find( ( k ) => now === text( k ) );
				if ( ! id ) return undefined;
				if ( kind === 'pay' ) return H().done[ id ] && ! H().done[ id ].paid ? { label: `Take the $${ LEGENDS[ id ].pays }`, run: () => hunt.pay( id ) } : undefined;
				if ( kind === 'clue' ) return heard( H(), id ) && H().on[ id ].clue === undefined ? { label: 'Note it in your log', run: () => hunt.learn( id ) } : undefined;
				return ! heard( H(), id ) && find() === id ? { label: 'Mark it on your chart', run: () => hunt.hear( id, who ) } : undefined;

			},
		};

	}

	_paying( who, id ) {

		const d = this.H.done[ id ], list = PAID[ who ], w = put( list[ hashOf( id ) % list.length ], id );
		return d ? w : null;

	}

	pay( id ) {

		const r = this.game.state.payLegend( id );
		if ( ! r ) return;
		const sets = r.sets.map( ( s ) => `${ SETS[ s ].name }: $${ SETS[ s ].pays } more` );
		this.game.toast( [ `${ LEGENDS[ id ].name } · $${ LEGENDS[ id ].pays }`, ...sets ].join( ' · ' ), 3200 + 1200 * sets.length );
		if ( this.app.audio && this.app.audio.coin ) this.app.audio.coin();

	}

	// a trader's panel (GameHUD.drawStand): the same talk, over what they sell. Not when they've gone home
	decorate( v, el ) {

		const who = FISHER[ v && v.kind ], at = el && el.querySelector( '.gm-list' );
		if ( ! who || ! v.open || ! at || el.querySelector( '[data-shoptab="boats"].is-on' ) ) return;
		if ( this._who !== who ) {

			this._who = who;
			this._line_ = null;

		}

		const list = this.talks( who, () => this._line_ ), act = list.map( ( a ) => a.act ).find( Boolean );
		if ( ! list.length && ! this._line_ ) return;
		const box = document.createElement( 'div' );
		box.className = 'gm-wanted gm-legend-talk';
		box.innerHTML = `<span class="gm-wanted-h">The talk</span>${ this._line_ ? `<p class="gm-say" aria-live="polite">${ this._line_ }</p>` : '' }${ act ? `<button class="gm-btn gm-say-act" data-legend-act>${ act.label }</button>` : '' }
			<div class="gm-asks">${ list.map( ( a, i ) => `<button class="gm-btn is-ghost" data-legend-ask="${ i }">${ a.ask }</button>` ).join( '' ) }</div>`;
		at.prepend( box );
		const again = () => this.game.hud && this.game.hud.standOpen && this.game.hud.renderTrader();
		for ( const b of box.querySelectorAll( '[data-legend-ask]' ) ) b.onclick = () => {

			this._line_ = list[ b.dataset.legendAsk ].say();
			again();

		};
		const A = box.querySelector( '[data-legend-act]' );
		if ( A ) A.onclick = () => {

			act.run();
			again();

		};

	}

	// the panel shut: what they said's said
	hush() {

		this._line_ = null;

	}

	// ---- the log's pages, and the chart's circles
	logHtml( item ) {

		const H = this.H, st = this.game.state, out = [], open = openOnes( H ), had = LEGEND_IDS.filter( ( k ) => H.done[ k ] ), W = ( who ) => who.charAt( 0 ).toUpperCase() + who.slice( 1 );
		for ( const id of open ) {

			const L = LEGENDS[ id ], on = H.on[ id ], facts = on.clue !== undefined ? factsOf( id, this.locale ) : [], now = on.clue !== undefined ? wants( id, this.env() ) : null;
			const lines = [ `<em>${ L.line }</em>`, `<b>Where</b> ${ L.at.say } · the ring on your chart (${ W( on.by ) } told you)` ];
			for ( const f of facts ) lines.push( `<b>${ f.label }</b> ${ f.text }` );
			if ( ! facts.length ) lines.push( L.clue.sign ? 'What it wants, you\'ll have to find there: go and look about in the ring' : `What it wants, ${ W( L.clue.who ) } would know` );
			else if ( resting( H, id, this.T() ) ) lines.push( 'Gone off for the day, after last time' );
			else if ( now === null ) lines.push( '<b>It\'s about now</b>' );
			if ( facts.length && baitless( id, st ) ) lines.push( 'You\'ve none of what it takes' );
			if ( on.lost ) lines.push( `Lost ${ on.lost.n > 1 ? `${ on.lost.n } times, last ` : '' }${ on.lost.day !== null ? `on day ${ on.lost.day }` : '' }: ${ LOST[ on.lost.how ] }` );
			out.push( item( `${ L.name }<small>${ FISH[ id ].name }</small>`, lines.join( '<br>' ) ) );

		}

		for ( const id of had ) {

			const L = LEGENDS[ id ], d = H.done[ id ];
			out.push( item( `${ L.name }<small>${ FISH[ id ].name }</small>`, `${ lb( d.kg ) } · ${ inches( d.cm ) } · ${ [ d.day !== null ? `day ${ d.day }` : '', d.place ? farName( d.place, st.found ) : '' ].filter( Boolean ).join( ', ' ) }${ d.kept ? '' : ', let go' } · ${ d.paid ? `$${ L.pays } from ${ W( payer( H, id ) ) }` : `<b>tell ${ W( payer( H, id ) ) }: $${ L.pays }</b>` }`,
				`<button class="gm-mini" data-legend="${ id }">See it</button>` ) );

		}

		const left = LEGEND_IDS.length - open.length - had.length, sets = Object.keys( SETS ).filter( ( s ) => had.some( ( k ) => setOf( s ).includes( k ) ) )
			.map( ( s ) => `${ SETS[ s ].short } ${ setOf( s ).filter( ( k ) => H.done[ k ] ).length } of ${ setOf( s ).length }${ H.sets[ s ] ? '' : ` ($${ SETS[ s ].pays } for them all)` }` );
		const more = left ? `<div class="gm-item is-left"><span class="gm-item-main"><span class="gm-item-meta">${ left } you've not heard of${ open.length || had.length ? '' : '. Ask people what they\'ve seen: there\'s one of every kind that\'s known by name' }${ sets.length ? `<br>${ sets.join( ' · ' ) }` : '' }</span></span></div>` : sets.length ? `<p class="gm-sub">${ sets.join( ' · ' ) }</p>` : '';
		return `<div class="gm-wanted gm-legends"><span class="gm-wanted-h">Legends · ${ had.length } of ${ LEGEND_IDS.length }</span>${ out.join( '' ) }${ more }</div>`;

	}

	// the card again, from the log
	card( id ) {

		const d = this.H.done[ id ], L = LEGENDS[ id ];
		if ( ! d ) return null;
		return { species: id, legend: true, legendView: true, trophyView: true, kg: d.kg, cm: d.cm, value: 0, released: ! d.kept, kept: d.kept, why: null, method: d.method, day: d.day, place: d.place, note: L.line, legendOf: payer( this.H, id ), tagged: 0 };

	}

	// and what's said on it ((the catch card's note, GameHUD.showCatch)
	cardNote( info ) {

		const id = info.species, L = LEGENDS[ id ], d = this.H.done[ id ], who = info.legendOf.charAt( 0 ).toUpperCase() + info.legendOf.slice( 1 );
		const where = [ info.place ? placeName( info.place ) : '', d && d.day !== null ? `day ${ d.day }` : '' ].filter( Boolean ).join( ', ' );
		const kept = FISH[ id ].protected ? ' Let go alive, as it must be.' : info.kept || info.legendView ? '' : info.why === 'legend' ? ' Let go: nobody\'d cut that one up for bait.' : this.game.state.roomFor( info ) ? '' : ' It goes back.';
		return `<b>${ L.name }</b>${ where ? `, ${ where }` : '' }. ${ L.line }${ kept } ${ d && d.paid ? `${ who } paid you $${ L.pays } for it.` : `${ who } will want to hear: there's <b>$${ L.pays }</b> in it.` }`;

	}

	// the circles of those you've heard of: { id, name, x, z, r }
	circles() {

		return openOnes( this.H ).map( ( id ) => ( { id, name: LEGENDS[ id ].name, ...LEGENDS[ id ].at } ) );

	}

	chartRows( item, leg ) {

		return this.circles().map( ( c ) => item( c.name, `${ FISH[ c.id ].name } · ${ leg( c.x, c.z ) } · a ring ${ feet( c.r * 2 ) } across, ${ c.say }` ) ).join( '' );

	}

}
