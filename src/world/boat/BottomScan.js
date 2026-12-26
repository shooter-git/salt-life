import { BOTTOMS } from '../../game/Traps.js';
import { GROUNDS } from '../../game/Crab.js';
import { FT, feet } from '../../game/Units.js';

// (M22) The lobster boat's sounder in its bottom mode: the ground she's run over, what it's made of and how it lies, for finding where to
// set a trap. Pure (no three.js, a 2D canvas's context to draw into), so the rules are tested under Node; game/BottomMode.js runs it.
// What the bottom is isn't worked out here: `look` is TrapWork's own (Traps.bottomAt), the one the prompt to set a trap reads, so the
// two can't disagree.
//   const log = new BottomLog();   log.run( x, z, look )   (look() -> { depth, id })
//   drawBottom( ctx, [ x, y, w, h ], log, now )   (now: { depth, id } under her this moment, or null)
// A column's laid each STEP m she runs, not each ping: so the picture's to scale along her track at any speed, it keeps the edge she
// crossed while she lies stopped, and how far back it is can be read off its foot. It's drawn as a down-imaging unit's: a hard bottom a
// bright thick return with its tail under it, sand thin and smooth, weed a fuzz standing on it, coral jagged; a ribbon along the foot in
// each ground's colour; a line and its name where the ground changed. And it's zoomed to the relief there is (`frame`), not from the
// surface down, so a 2 ft ledge on a flat bottom stands up

export const SCAN = { step: 1.5, columns: 160, gone: 60, least: 3 };

export class BottomLog {

	constructor() {

		this.columns = []; // oldest first: { n: its number, for good; depth: m; id: a BOTTOMS id }
		this.version = 0;
		this._n = 0;
		this._at = null;

	}

	// her place now -> whether a column was laid. (towed, or put somewhere else: a new picture)
	run( x, z, look ) {

		const m = this._at ? Math.hypot( x - this._at.x, z - this._at.z ) : Infinity;
		if ( m < SCAN.step ) return false;
		if ( m > SCAN.gone ) this.columns.length = 0;
		// (at speed on a slow frame, more than a step: as many columns as she's run, so it keeps its scale)
		const is = look(), k = m > SCAN.gone ? 1 : Math.floor( m / SCAN.step );
		if ( ! is ) return false;
		for ( let i = 0; i < k; i ++ ) this.columns.push( { n: this._n ++, depth: is.depth, id: is.id } );
		if ( this.columns.length > SCAN.columns ) this.columns.splice( 0, this.columns.length - SCAN.columns );
		this._at = { x, z };
		this.version ++;
		return true;

	}

	clear() {

		this.columns.length = 0;
		this._at = null;
		this.version ++;

	}

}

// the depths the picture spans, [ top, bottom ] m: what relief there is, and never less than `least` m of it, with room over it for the
// weed and the names, and under it for the return's tail
export function frame( columns ) {

	let lo = Infinity, hi = - Infinity;
	for ( const c of columns ) {

		lo = Math.min( lo, c.depth );
		hi = Math.max( hi, c.depth );

	}

	if ( ! ( hi >= lo ) ) return [ 0, SCAN.least ];
	const span = Math.max( SCAN.least, hi - lo ), mid = ( lo + hi ) / 2;
	return [ Math.max( 0, mid - span * 0.95 ), mid + span * 0.95 ];

}

// where the ground changed: [ { i: the first column of the new one, id, long: how many columns it goes on for } ], the picture's
// first ground among them (i 0)
export function changes( columns ) {

	const out = [];
	columns.forEach( ( c, i ) => {

		const last = out[ out.length - 1 ];
		if ( last && last.id === c.id ) last.long ++;
		else out.push( { i, id: c.id, long: 1 } );

	} );
	return out;

}

// what's said of the ground: its name and how good it is, the prompt's own words (Traps.BOTTOMS)
export const groundSaid = ( id ) => `${ NAMES[ id ].name }: ${ NAMES[ id ].say }`;

// how each looks (px at the dash screen's 334 tall): tone, its colour on the ribbon and its name; hard 0..1, how bright its return; thick;
// rough, how it breaks up its edge; over, what stands on it and how high
export const GROUND = {
	edge: { short: 'REEF EDGE', tone: '#ffd84a', hard: 1, thick: 30, rough: 7 },
	hard: { short: 'HARD', tone: '#ff9d4d', hard: 0.85, thick: 22, rough: 3 },
	shelf: { short: 'SAND, RUBBLE', tone: '#cbb08c', hard: 0.6, thick: 12, rough: 2.5 },
	grass: { short: 'GRASS', tone: '#7ed05e', hard: 0.4, thick: 7, rough: 1, over: 'fuzz', high: 22 },
	sand: { short: 'SAND', tone: '#8fa9bd', hard: 0.35, thick: 4, rough: 0 },
	mud: { short: 'MUD', tone: '#8d7a6c', hard: 0.15, thick: 5, rough: 0 },
	coral: { short: 'LIVE CORAL', tone: '#ff6a6a', hard: 1, thick: 20, rough: 4, over: 'jag', high: 30 },
	// ((M22) and the drop-off's, on the crab boat's (Crab.GROUNDS): mud swallows her ping, bare rock throws it back)
	'crab-shallow': { short: 'SHELF', tone: '#8fa9bd', hard: 0.4, thick: 5, rough: 1 },
	'crab-mud': { short: 'SOFT MUD', tone: '#e2b25a', hard: 0.12, thick: 4, rough: 0 },
	'crab-broken': { short: 'MUD, RUBBLE', tone: '#b9a27c', hard: 0.45, thick: 9, rough: 3 },
	'crab-rock': { short: 'BARE ROCK', tone: '#ff9d5c', hard: 1, thick: 18, rough: 5 },
	'crab-steep': { short: 'ROCK WALL', tone: '#ff6a6a', hard: 1, thick: 24, rough: 9 },
	'crab-deep': { short: 'THE DEEP', tone: '#6d8296', hard: 0.15, thick: 4, rough: 0 },
};
const NAMES = { ...BOTTOMS };
for ( const k in GROUNDS ) NAMES[ `crab-${ k }` ] = GROUNDS[ k ];

// 0..1 for a column's number: its own for good, so what's drawn runs along with the bottom
const hash = ( n, k ) => {

	const s = Math.sin( n * 12.9898 + k * 78.233 ) * 43758.5453;
	return s - Math.floor( s );

};

const FONT = 'system-ui, sans-serif';

export function drawBottom( g, [ x, y, w, h ], log, now = null ) {

	const k = h / 334, C = log.columns, head = 56 * k, foot = 24 * k, top = y + head, low = y + h - foot, col = w / SCAN.columns;
	g.save();
	g.beginPath();
	g.rect( x, y, w, h );
	g.clip();
	const water = g.createLinearGradient( 0, top, 0, low );
	water.addColorStop( 0, '#04101f' );
	water.addColorStop( 1, '#0b0f14' );
	g.fillStyle = water;
	g.fillRect( x, y, w, h );
	const [ d0, d1 ] = frame( C ), yAt = ( d ) => top + ( low - top ) * ( d - d0 ) / ( d1 - d0 ), x0 = x + w - C.length * col;
	for ( let i = 0; i < C.length; i ++ ) {

		const c = C[ i ], G = GROUND[ c.id ], px = x0 + i * col, yb = yAt( c.depth ) + ( hash( c.n, 1 ) - 0.5 ) * 2 * G.rough * k, thick = G.thick * k * ( 0.8 + 0.4 * hash( c.n, 2 ) * ( G.rough ? 1 : 0 ) );
		// its tail, the harder the brighter and the deeper; the return over it, white hot where it's hard
		const tail = thick * 2.4;
		g.fillStyle = '#241509';
		g.fillRect( px, yb, col + 0.6, low - yb );
		g.fillStyle = `rgba(206,112,34,${ 0.25 + 0.5 * G.hard })`;
		g.fillRect( px, yb, col + 0.6, tail );
		g.fillStyle = `rgba(255,${ Math.round( 150 + 80 * G.hard ) },${ Math.round( 70 + 110 * G.hard ) },${ 0.3 + 0.7 * G.hard })`;
		g.fillRect( px, yb, col + 0.6, thick );
		if ( G.over === 'fuzz' ) {

			g.fillStyle = `rgba(126,208,94,${ 0.35 + 0.5 * hash( c.n, 3 ) })`;
			const high = G.high * k * ( 0.35 + 0.65 * hash( c.n, 4 ) );
			g.fillRect( px + col * 0.2, yb - high, col * 0.55, high );

		} else if ( G.over === 'jag' ) {

			const high = G.high * k * ( 0.15 + 0.85 * hash( c.n, 5 ) );
			g.fillStyle = '#ffd9b0';
			g.beginPath();
			g.moveTo( px - col * 0.4, yb + 1 );
			g.lineTo( px + col * 0.5, yb - high );
			g.lineTo( px + col * 1.4, yb + 1 );
			g.fill();

		}

	}

	// the ribbon, and where the ground changed
	const runs = changes( C );
	const clear = [ - Infinity, - Infinity, - Infinity ]; // (where each row of names is free from: a short one's under its neighbour's)
	g.textBaseline = 'middle';
	g.textAlign = 'left';
	for ( const r of runs ) {

		const px = x0 + r.i * col, tone = GROUND[ r.id ].tone;
		g.fillStyle = tone;
		g.fillRect( px, low, r.long * col + 0.6, 8 * k );
		if ( r.i > 0 ) {

			g.fillStyle = 'rgba(232,244,255,0.55)';
			for ( let v = top; v < low; v += 9 * k ) g.fillRect( px - 0.5, v, Math.max( 1, 1.4 * k ), 5 * k );

		}

		// (named over it, where there's room for the name; a sliver of a thing isn't)
		const tall = Math.max( 9, 14 * k );
		g.font = `700 ${ tall }px ${ FONT }`;
		const name = GROUND[ r.id ].short, wide = g.measureText( name ).width, at = Math.min( Math.max( px, x ) + 5 * k, x + w - 4 * k - wide ), row = clear.findIndex( ( c ) => at >= c );
		if ( r.long < 3 || row < 0 ) continue;
		clear[ row ] = at + wide + 8 * k;
		g.fillStyle = tone;
		g.fillText( name, at, top + tall * ( 0.8 + 1.15 * row ) );

	}

	// how deep the picture's top and bottom are, and how far back it goes
	g.font = `600 ${ Math.max( 9, 13 * k ) }px ${ FONT }`;
	g.fillStyle = 'rgba(220,235,245,0.8)';
	g.textAlign = 'right';
	if ( C.length ) {

		g.fillText( feet( d0 ), x + w - 5 * k, top + 66 * k );
		g.fillText( feet( d1 ), x + w - 5 * k, low - 10 * k );
		g.textAlign = 'left';
		g.fillText( `${ feet( Math.round( C.length * SCAN.step / FT / 10 ) * 10 * FT ) } back`, x + 5 * k, y + h - 7 * k );

	}

	g.textAlign = 'right';
	g.fillText( 'BOTTOM', x + w - 5 * k, y + h - 7 * k );

	// what's under her now: its depth, its name and how good it is
	g.fillStyle = '#02070e';
	g.fillRect( x, y, w, head );
	g.textAlign = 'left';
	g.fillStyle = '#e8f4ff';
	g.font = `700 ${ 30 * k }px ${ FONT }`;
	const deep = now ? feet( now.depth ) : '-- ft';
	g.fillText( deep, x + 9 * k, y + head / 2 );
	const wide = Math.max( 92 * k, g.measureText( deep ).width + 22 * k );
	if ( now ) {

		const B = NAMES[ now.id ];
		g.fillStyle = GROUND[ now.id ].tone;
		g.font = `700 ${ 23 * k }px ${ FONT }`;
		g.fillText( B.name[ 0 ].toUpperCase() + B.name.slice( 1 ), x + wide, y + 19 * k );
		g.fillStyle = 'rgba(232,244,255,0.85)';
		g.font = `600 ${ 17 * k }px ${ FONT }`;
		g.fillText( now.say || B.say, x + wide, y + 42 * k );

	}

	g.restore();

}
