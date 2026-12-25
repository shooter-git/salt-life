import { BottomLog, drawBottom } from '../world/boat/BottomScan.js';

// (M22) The lobster boat's bottom mode: her sounder showing what the ground under her is and where it changed, for scouting where to set
// a trap (the picture: world/boat/BottomScan.js). She comes with it. U aboard her, or the actions wheel's (a gamepad's and a phone's way
// to it, as the plotter's range is), turns it on and off: on her dash in place of the depth, and on a screen of its own over the view
// but at her wheel, so it can be read from behind her, on deck and on a phone. Riding aboard someone else's with them, the same.
// What the ground is comes from TrapWork.under, what the prompt to set a trap reads: the same place, over her rail, the same frame.
//   const b = new BottomMode( game );  b.update( dt )   b.on   b.offer (the wheel's words, or null)   b.reading (Instruments', or null)

const CSS = /* css */`
.bm-screen { position: absolute; left: var(--tw-edge); bottom: calc(var(--tw-edge) + 64 * var(--tw-u)); width: calc(272 * var(--tw-u)); height: calc(168 * var(--tw-u)); border-radius: var(--tw-r-sm, 6px); overflow: hidden; pointer-events: none; display: none;
	box-shadow: 0 1px 6px rgba(0,0,0,0.5), inset 0 0 0 1px rgba(255,255,255,0.1); background: #04101f; }
.bm-screen.is-on { display: block; }
.bm-screen canvas { width: 100%; height: 100%; display: block; }
.tw-root[data-panel='open'] .bm-screen, html.is-touch .tw-root:has(.bm-screen.is-on) .do-screen { display: none; }
/* (a phone: up in the left corner, clear of the thumbs, where the deep finder's goes, and big enough to read) */
html.is-touch .bm-screen { left: var(--gm-l); bottom: auto; top: calc(var(--tw-edge) + 64px + var(--portal-safe-top, 0px)); width: calc(204 * var(--tw-u)); height: calc(126 * var(--tw-u)); }
@media (orientation: portrait) { html.is-touch .bm-screen { top: auto; bottom: 30vh; } }
html.is-touch .tw-root:has(.gm-panel.is-open, .gm-coach.is-on) .bm-screen { display: none; }
`;

export class BottomMode {

	constructor( game ) {

		this.game = game;
		this.app = game.app;
		this.on = false;
		this.offer = null;
		this.reading = null;
		this.log = new BottomLog();
		this.now = null;
		this._drawn = '';
		this._look = () => this.game.traps.under();

	}

	update() {

		const app = this.app, game = this.game, p = app.player, at = game.traps.rail();
		// (the bottom's logged whether it's shown or not: turned on, it has the ground she's just run over)
		if ( at ) this.log.run( at.x, at.z, this._look );
		else if ( this.log.columns.length ) this.log.clear();
		const aboard = !! at && ( p.mode === 'boat' || p.mode === 'deck' );
		if ( aboard && game.quietKeys() && app.input.hit( 'KeyU' ) ) this.toggle();
		this.offer = aboard ? ( this.on ? 'Depth mode' : 'Bottom mode' ) : null;
		const show = aboard && this.on;
		this.reading = show ? this : null;
		this.now = show ? game.traps.under() : null;
		// (at her wheel with her dash before you it's there: not twice, but for the low tier's dash and a phone's, too small to read)
		const dash = p.mode === 'boat' && p.camMode === 'first' && ! p.riding && app.tier !== 'low' && app.input.lastDevice !== 'touch';
		this._screen( show && ! dash );

	}

	toggle() {

		this.on = ! this.on;
		this.game.toast( this.on ? 'Sounder: the bottom, and what it\'s made of' : 'Sounder: depth', 1800 );

	}

	_screen( show ) {

		if ( ! this.el ) {

			if ( ! show || ! this.game.hud ) return;
			const style = document.createElement( 'style' ), el = this.el = document.createElement( 'div' ), ui = this.app.ui.ui;
			style.textContent = CSS;
			document.head.append( style );
			el.className = 'bm-screen';
			this.canvas = document.createElement( 'canvas' );
			el.append( this.canvas );
			( ui.hud || ui.root ).append( el );

		}

		this.el.classList.toggle( 'is-on', show );
		if ( ! show ) return;
		// (drawn again as a column's laid, or what's under her reads otherwise)
		const is = this.now, w = Math.round( this.el.clientWidth * Math.min( 2, devicePixelRatio || 1 ) ), key = `${ this.log.version }:${ is.id }:${ Math.round( is.depth / 0.3048 ) }:${ w }`;
		if ( key === this._drawn || ! w ) return;
		this._drawn = key;
		const h = Math.round( w * this.el.clientHeight / this.el.clientWidth );
		if ( this.canvas.width !== w || this.canvas.height !== h ) Object.assign( this.canvas, { width: w, height: h } );
		drawBottom( this.canvas.getContext( '2d' ), [ 0, 0, w, h ], this.log, is );

	}

}
