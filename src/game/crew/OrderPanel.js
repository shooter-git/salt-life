import { LEFT, RIGHT, UP, DOWN } from '../../core/Glyphs.js';
import { LIMIT, ORDERS, leftSaid, mostOut, whyNot } from './CrewOrders.js';

// (M22) What you tell a paid hand, and how he's getting on (docs/m22/orders.md): the menu, and a line on the HUD while he's at it.
//   the menu    O aboard her with one hired, or Orders in the actions wheel (a gamepad's and a phone's way to it). Each order with what
//               it'd do, or greyed with why not; how far offshore in half miles, and which of your marks, picked in its row.
//               Keys ↑ ↓ and ← →, Enter does it, O or Esc closes; a gamepad's D-pad, A and B; a phone's buttons. They're its own while
//               it's up (input, before the player's: App), so E doesn't step you off her rail, nor A jump
//   the line    what he's doing, how far it is, and calling it off: under it on a phone, a button
//   const p = new OrderPanel( ui, hands )   p.input( inp )   p.update( dt )   p.open

const CSS = /* css */`
.op-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: var(--tw-1) var(--tw-3); align-items: center; padding: var(--tw-2); border-bottom: 1px solid var(--tw-line); }
.op-row:last-child { border-bottom: 0; }
.op-row.is-sel { background: var(--tw-fill); box-shadow: 0 0 0 1px var(--tw-line); border-radius: var(--tw-r-sm, 6px); }
.op-row small { display: block; color: var(--tw-ink-3); font-size: var(--tw-fs-sm); margin-top: 1px; line-height: 1.35; }
.op-row.is-no b { color: var(--tw-ink-3); }
.op-row b { font-weight: 600; }
.op-row.is-on { background: rgba(var(--tw-aqua-rgb), 0.1); border-radius: var(--tw-r-sm, 6px); }
.op-pick { grid-column: 1 / -1; display: flex; align-items: center; gap: var(--tw-2); }
.op-pick span { flex: 1; text-align: center; font-family: var(--tw-mono); font-size: var(--tw-fs-md); color: var(--tw-sun); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.op-pick button { flex: none; display: grid; place-items: center; width: calc(40 * var(--tw-u)); min-height: calc(30 * var(--tw-u)); padding: 0; font: 700 var(--tw-fs-lg) var(--tw-font); color: var(--tw-ink); background: var(--tw-fill-2); border: 0; border-radius: 999px; cursor: pointer; }
.op-pick button[disabled] { opacity: 0.35; }
/* (All the Spaces' own menu has the corner's 56 px) */
.op-line { position: absolute; left: calc(56px + var(--tw-2)); top: var(--tw-edge); max-width: min(46vw, calc(330 * var(--tw-u))); padding: var(--tw-2) var(--tw-3); border-radius: var(--tw-r-lg); font: 500 var(--tw-fs-md) var(--tw-font); color: var(--tw-ink);
	opacity: 0; visibility: hidden; transition: opacity var(--tw-med) var(--tw-ease), visibility 0s linear 300ms; pointer-events: none; }
.op-line.is-on { opacity: 1; visibility: visible; transition: opacity var(--tw-med) var(--tw-ease); }
.op-line small { display: block; color: var(--tw-ink-3); font-size: var(--tw-fs-sm); }
.op-line b { margin-left: 0.35em; font-family: var(--tw-mono); font-weight: 600; color: var(--tw-aqua); white-space: nowrap; }
.op-line.is-held b { color: var(--tw-sun); }
.op-line button { display: none; }
/* a phone: where a tip goes, under the purse or the corner menu, clear of the screen's edges; a tip, or a fight, has the place first */
html.is-touch .op-line { left: var(--gm-l); top: var(--gm-top); max-width: calc(100vw - 3 * var(--tw-edge) - var(--gm-map) - var(--portal-safe-left, 0px) - var(--portal-safe-right, 0px)); }
html.is-touch .op-line.is-on button { display: block; margin-top: var(--tw-1); pointer-events: auto; }
html.is-touch .tw-root:has(.gm-coach.is-on, .gm-fight.is-on) .op-line { visibility: hidden; }
@media (orientation: landscape) {
	html.is-touch .op-line { top: max(calc(64px + var(--portal-safe-top, 0px)), var(--gm-top)); max-width: min(calc(300 * var(--tw-u)), 40vw); }
	/* (her sounder's and finder's screens, up there too, go below it) */
	html.is-touch .tw-root:has(.op-line.is-on) :is(.bm-screen, .do-screen) { top: calc(max(calc(64px + var(--portal-safe-top, 0px)), var(--gm-top)) + 96 * var(--tw-u)); }
}
@media (max-width: 380px) { .op-pick { gap: var(--tw-1); } .op-pick span { font-size: var(--tw-fs-sm); letter-spacing: -0.03em; } html.is-touch .op-pick button { width: calc(36 * var(--tw-u)); } }
.tw-root:has(.gm-catch.is-on) .op-line, .tw-root:has(.gm-panel.is-open) .op-line { visibility: hidden; }
/* (a phone on its side: what's picked beside its button, not under it, so the four fit) */
@media (max-height: 500px) { .op-row { padding: 2px var(--tw-2); } .op-row small { font-size: var(--tw-fs-xs); } }
@media (max-height: 500px) and (min-width: 740px) {
	.op-row { grid-template-columns: minmax(0, 1fr) auto auto; padding: 2px var(--tw-2); }
	.op-row > .gm-btn { grid-column: 3; grid-row: 1; }
	.op-pick { grid-column: 2; grid-row: 1; gap: var(--tw-1); }
	.op-pick span { min-width: calc(74 * var(--tw-u)); font-size: var(--tw-fs-sm); }
	html.is-touch .op-pick button { width: calc(34 * var(--tw-u)); }
}
`;

const el = ( tag, cls ) => {

	const e = document.createElement( tag );
	e.className = cls;
	return e;

};
// (other players' names, into HTML)
const escape = ( t ) => String( t ).replace( /[&<>"']/g, ( c ) => ( { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } )[ c ] );
const upper = ( t ) => t.charAt( 0 ).toUpperCase() + t.slice( 1 );
// what each is asked for as, under its name
const SAY = {
	retrieve: ( N ) => `Your buoy, ${ leftSaid( N.buoy ? N.buoy.m : 0 ) } off her rail: he hooks it in and puts it on the hauler${ N.shut ? ` · ${ N.shut }` : '' }`,
	dock: ( N ) => `Home and made fast: ${ leftSaid( N.metresHome ) } as the gull goes`,
	offshore: () => 'The short way to deep water, then straight on out',
	marker: () => 'By the water deep enough for her',
};

export class OrderPanel {

	constructor( ui, hands ) {

		this.hands = hands;
		this.game = hands.game;
		const style = document.createElement( 'style' );
		style.textContent = CSS;
		document.head.append( style );
		this.panel = el( 'div', 'gm-panel tw-glass tw-interactive op-panel' );
		ui.root.append( this.panel );
		this.line = el( 'div', 'op-line tw-glass' );
		this.line.innerHTML = '<small></small><span></span> <b></b><button type="button" class="gm-mini tw-interactive">Call it off</button>';
		( ui.hud || ui.root ).append( this.line );
		this.line.lastChild.addEventListener( 'click', () => hands.off() );
		this.open = false;
		this.pick = 0; // the row picked, the miles and the mark in theirs
		this.nm = 1;
		this.markId = null;
		this._shown = '';
		this._t = 0;
		this.panel.addEventListener( 'click', ( e ) => this._click( e ) );
		// (a gamepad's buttons, for the menu's while it's up: Input.trap, the actions wheel's before it)
		const input = hands.app.input, was = input.trap;
		input.trap = ( code ) => ( this.open && this._pad( code ) ) || ( was ? was( code ) : false );

	}

	// ---- its keys, before anyone else reads them
	input( inp ) {

		const g = this.game, hud = g.hud, busy = hud.catchOpen || hud.invOpen || hud.standOpen || hud.noteOpen || ( g.guide && g.guide.open ) || ( g.radio && g.radio.open );
		const take = ( code ) => {

			const hit = inp.hit( code );
			if ( hit ) inp.pressed.delete( code );
			return hit;

		};

		if ( this.open ) {

			if ( ! this.hands.here || busy || take( 'KeyO' ) || take( 'Escape' ) || take( 'KeyE' ) ) return this.close();
			if ( take( 'ArrowUp' ) ) this.move( - 1 );
			if ( take( 'ArrowDown' ) ) this.move( 1 );
			if ( take( 'ArrowLeft' ) ) this.step( - 1 );
			if ( take( 'ArrowRight' ) ) this.step( 1 );
			if ( take( 'Enter' ) || take( 'NumpadEnter' ) ) this.act();
			return;

		}

		if ( ! inp.hit( 'KeyO' ) || busy || g.makingRoom ) return;
		take( 'KeyO' );
		const p = this.hands.app.player, aboard = p.mode === 'deck' || p.mode === 'boat';
		if ( this.hands.here ) this.show();
		// (someone else's: hers to order. Yours, with no one hired: where they're to be had)
		else if ( aboard && p.riding ) g.toast( 'Her owner gives the orders aboard her', 2200 );
		else if ( aboard && ( this.hands.app.boat.id === 'lobster' || this.hands.app.boat.id === 'sportfisher' ) ) g.toast( `No ${ this.hands.app.boat.id === 'lobster' ? 'deckhand' : 'mate' } aboard her · Marta finds you one, by the day`, 2600 );

	}

	_pad( code ) {

		if ( code === 'KeyN' ) this.move( - 1 );
		else if ( code === 'KeyL' ) this.move( 1 );
		else if ( code === 'Space' || code === 'mouse0' ) this.act();
		else if ( code === 'KeyE' || code === 'KeyQ' ) this.close();
		else return false; // (← →: its own by `input`)
		return true;

	}

	show() {

		this.open = true;
		this.pick = Math.max( 0, this.rows().findIndex( ( r ) => ! r.why ) );
		this._shown = '';
		this.draw();
		this.panel.classList.add( 'is-open' );
		try {

			if ( document.pointerLockElement && document.exitPointerLock ) document.exitPointerLock();

		} catch ( e ) { /* ignore */ }

	}

	close() {

		this.open = false;
		this.panel.classList.remove( 'is-open' );

	}

	// ---- what's on it: { id, name, say, why, pick: { text, less, more } }
	rows() {

		const H = this.hands, N = H.now(), crew = H.crew, o = H.order, on = o && ! o.over, out = [];
		if ( on ) out.push( { id: 'off', name: `${ o.what }${ o.how ? ` · ${ o.how }` : '' }`, say: 'What he\'s at now', on: true } );
		const marks = this._marks = H.marks();
		if ( ! marks.some( ( m ) => m.id === this.markId ) ) this.markId = marks.length ? marks[ 0 ].id : null;
		const most = this._most = mostOut( N );
		for ( const id of crew ? crew.orders : [] ) {

			const mark = id === 'marker' ? marks.find( ( m ) => m.id === this.markId ) || null : null, why = whyNot( id, N, mark ), row = { id, name: ORDERS[ id ].name, why, say: SAY[ id ]( N ) };
			if ( id === 'offshore' && ! why ) {

				this.nm = Math.min( most.nm, Math.max( LIMIT.least, this.nm ) );
				row.pick = { text: `${ this.nm.toFixed( 1 ) } NM`, less: this.nm > LIMIT.least, more: this.nm < most.nm };
				if ( this.nm >= most.nm ) row.say = `As far as he'll go: ${ most.why }`;

			}

			if ( mark ) {

				const i = marks.indexOf( mark );
				row.pick = { text: `${ mark.name } · ${ leftSaid( mark.m ) }`, less: i > 0, more: i < marks.length - 1 };

			}

			out.push( row );

		}

		return out;

	}

	move( by ) {

		const n = this.rows().length;
		this.pick = ( this.pick + by + n ) % n;
		this.draw();

	}

	step( by, i = this.pick ) {

		const row = this.rows()[ i ];
		if ( ! row || ! row.pick ) return;
		this.pick = i;
		if ( row.id === 'offshore' ) this.nm = Math.min( this._most.nm, Math.max( LIMIT.least, this.nm + by * LIMIT.step ) );
		else if ( row.id === 'marker' ) {

			const M = this._marks, k = M.findIndex( ( m ) => m.id === this.markId );
			this.markId = M[ Math.min( M.length - 1, Math.max( 0, k + by ) ) ].id;

		}

		this.draw();

	}

	act( i = this.pick ) {

		const row = this.rows()[ i ];
		if ( ! row ) return;
		this.pick = i;
		if ( row.id === 'off' ) {

			this.hands.off();
			this.close();
			return;

		}

		if ( row.why ) return this.draw();
		const mark = row.id === 'marker' ? this._marks.find( ( m ) => m.id === this.markId ) : null;
		this.close();
		this.hands.give( row.id, { mark, metres: row.id === 'offshore' ? this.nm * 1852 : 0 } );

	}

	_click( e ) {

		const b = e.target.closest( 'button' ), row = e.target.closest( '.op-row' ), i = row ? Number( row.dataset.i ) : - 1;
		if ( ! b ) return;
		if ( b.dataset.by ) this.step( Number( b.dataset.by ), i );
		else if ( 'close' in b.dataset ) this.close();
		else if ( i >= 0 ) this.act( i );

	}

	draw() {

		const H = this.hands, crew = H.crew, g = this.game, device = g.app.input.lastDevice, rows = this.rows();
		if ( ! crew ) return;
		const list = rows.map( ( r, i ) => `<div class="op-row${ i === this.pick && device !== 'touch' ? ' is-sel' : '' }${ r.why ? ' is-no' : '' }${ r.on ? ' is-on' : '' }" data-i="${ i }"><span><b>${ escape( r.name ) }</b><small>${ escape( r.why || r.say ) }</small></span>${
			`<button type="button" class="gm-btn${ r.on ? ' is-ghost' : '' }" ${ r.why ? 'disabled' : '' }>${ r.on ? 'Call it off' : 'Go' }</button>` }${
			r.pick ? `<div class="op-pick"><button type="button" data-by="-1" aria-label="Less" ${ r.pick.less ? '' : 'disabled' }>${ r.id === 'marker' ? LEFT : '&minus;' }</button><span>${ escape( r.pick.text ) }</span><button type="button" data-by="1" aria-label="More" ${ r.pick.more ? '' : 'disabled' }>${ r.id === 'marker' ? RIGHT : '+' }</button></div>` : '' }</div>` ).join( '' );
		const keys = { keyboard: `Pick ${ UP } ${ DOWN }, change ${ LEFT } ${ RIGHT }, then Enter`, gamepad: 'D-pad, then A' }[ device ] || '';
		const html = `<div class="gm-head"><h2>Orders</h2><p class="gm-sub">Your ${ crew.name }. Take her helm yourself and it's off</p></div><div class="gm-list">${ list }</div><div class="gm-foot"><span class="gm-sub">${ keys }</span><button type="button" class="gm-btn is-ghost" data-close>${ g.hud.keyed( 'Close', 'O', 'B' ) }</button></div>`;
		if ( html === this._shown ) return;
		// (its scroll kept as it's drawn again)
		const at = this.panel.querySelector( '.gm-list' ), top = at ? at.scrollTop : 0;
		this._shown = html;
		this.panel.innerHTML = html;
		if ( top ) this.panel.querySelector( '.gm-list' ).scrollTop = top;

	}

	// ---- the line on the HUD: yours, or riding along, what her owner's told theirs
	update( dt ) {

		if ( ( this._t -= dt ) > 0 ) return;
		this._t = 0.25;
		if ( this.open ) this.draw();
		const H = this.hands, o = H.order, T = H.app.together, p = H.app.player, L = this.line;
		let who = null, what = '', how = '', held = false, mine = false;
		if ( o && ! o.over ) {

			who = `Your ${ o.who }`;
			what = o.what;
			how = o.how;
			held = o.state === 'held';
			mine = true;

		} else if ( p.riding && T ) {

			const c = T.others.get( p.boat.owner ), od = c && c.cur && c.cur.orders;
			if ( od ) {

				who = `${ c.person.name }'s ${ c.cur.boatId === 'sportfisher' ? 'mate' : 'deckhand' }`;
				what = od.what;
				how = od.how;

			}

		}

		L.classList.toggle( 'is-on', !! who );
		if ( ! who ) return;
		L.classList.toggle( 'is-held', held );
		const k = H.app.input.lastDevice, off = mine && k !== 'touch' ? ` · ${ this.game.hud.keyed( 'orders', 'O', 'Start' ) }` : '';
		const [ small, span, b, button ] = L.children, set = ( e, t ) => {

			if ( e.textContent !== t ) e.textContent = t;

		};
		set( small, who + off );
		set( span, how ? what : upper( what ) );
		set( b, how );
		button.hidden = ! mine;

	}

}
