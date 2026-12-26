// (M22) How a rod moves (stream ROD: docs/m22/rod.md): the cast's stroke, and the blank as a spring that's loaded by it. No three.js:
// the rod in your hands (FishingRod) and another player's (together/TheirRod.js) are both moved by this, so they look the same, and
// test/rod-motion.mjs holds it.
//
// Before M22 a cast was a jump between two poses: nothing for 0.06 s, then the rod thrown forward at its fastest in one frame (its
// tip at 55 to 170 m/s, by the frame rate), let go of at 0.09 s with the blank still bending, deepest 0.03 s after its float had
// gone; one spring, 2.5 swings a second, for every rod there is; and a reel on top bent its rod the wrong way, forward, into the
// stroke. Now the stroke is one motion that speeds up evenly to its stop and follows through; the blank is thrown back by it, the
// lure's weight on its tip, deepest just before the stop; it comes through straight as the float leaves, swings past once by a third
// of that at most, and it's still in a swing or two.
//
//   ACTIONS[ rod ]   each rod's own figures (GearModels' RODS): how fast it swings, how soon it's still, how deep a full cast loads it
//   const m = new RodMotion();  m.fit( rod )
//   m.windup()                  drawn back, from wherever it is
//   m.cast( power )             the stroke, from wherever it is; m.T: s from here to the line leaving
//   m.step( dt, { elev, side, hand, rate }, load )   on by dt; the pose it's held in when there's no stroke; load: { x, z } what
//                               pulls the blank across itself (rod space; its line, its own weight)
//   m.elev, m.side, m.hand      how it's held now;  m.b { x, z }: how far the blank's bent and which way (a share of its length)

// hz: swings a second, its line gone; still: the damping (a share of critical: with a hand on the grip and air on the blank);
// load: the tip's deflection at a full cast's deepest, a share of the rod's length; stroke: s from letting go to the line leaving;
// soft: the curve's exponent hardly bent and bent as far as it goes (a fast tip's high: only the tip bends; under load the bend works
// down into the butt). Fly rods' first swing is measured at 2.65 a second, 2 to 6 for the kind (US 6,092,324); a heavier or longer
// blank's slower, and a boat rod hardly bends to cast at all. The rest is judgement, seen against Løvoll and Borger's measured cast
export const ACTIONS = [
	{ hz: 3.2, still: 0.34, load: 0.25, stroke: 0.125, soft: [ 2.7, 1.7 ] }, // the hand-me-down: old glass, slow, bending well down
	{ hz: 4.0, still: 0.36, load: 0.21, stroke: 0.115, soft: [ 3.3, 1.9 ] }, // graphite: quick and light, its tip doing the work
	{ hz: 2.8, still: 0.38, load: 0.2, stroke: 0.135, soft: [ 3.0, 1.85 ] }, // the surf rod: long and heavy
	{ hz: 3.2, still: 0.44, load: 0.1, stroke: 0.13, soft: [ 2.8, 1.75 ] }, // the stand-up rod: short and stiff
	{ hz: 2.7, still: 0.48, load: 0.075, stroke: 0.14, soft: [ 2.8, 1.8 ] }, // the chair rod: stiffer still, and heavy
	{ hz: 2.7, still: 0.34, load: 0.2, stroke: 0.12, soft: [ 2.6, 1.7 ] }, // the fly rods: 8, 10 and 12 weight
	{ hz: 2.8, still: 0.35, load: 0.2, stroke: 0.12, soft: [ 2.6, 1.7 ] },
	{ hz: 2.9, still: 0.36, load: 0.2, stroke: 0.12, soft: [ 2.6, 1.7 ] },
];
const DEEP = 0.36; // bent this far, the curve's as deep in the blank as it goes
const STEP = 1 / 240; // s: the most the spring's stepped by, whatever the frame's length

// how a rod's held at the ends of its cast (rad over the view): drawn back past upright over the shoulder, and its follow-through,
// pointed along the cast. ((M22) FishingRod's POSES have the same)
export const CAST = { back: 2.0, follow: 0.24, windS: 0.42 };

// the curve's exponent, bent this far (rigs/RodBend.js)
export function curveOf( rod, bend ) {

	const [ a, b ] = ( ACTIONS[ rod ] || ACTIONS[ 1 ] ).soft;
	return a + ( b - a ) * Math.min( 1, Math.abs( bend ) / DEEP );

}

// the stroke: how fast it's turning, u of the way to the line leaving (1): up evenly to 0.7, the stop falling away from there to
// 1.25, and the follow-through dying off after it. (A real rod's stop is no instant: it takes from 0.1 or 0.15 s before the blank's
// straight to 0.05 s after: Løvoll and Borger)
const TOP = 0.7, STOP = 1.25, ON = 0.2, TAIL = 0.9;
function turning( u ) {

	if ( u <= 0 ) return 0;
	if ( u < TOP ) return u / TOP;
	if ( u < STOP ) return ON + ( 1 - ON ) * 0.5 * ( 1 + Math.cos( Math.PI * ( u - TOP ) / ( STOP - TOP ) ) );
	return ON * Math.exp( - ( u - STOP ) / TAIL );

}

// how far it's turned by then, of all it turns
function turned( u ) {

	if ( u <= 0 ) return 0;
	if ( u < TOP ) return u * u / TOP / 2;
	const w = STOP - TOP;
	if ( u < STOP ) {

		const x = u - TOP;
		return TOP / 2 + ( ON + ( 1 - ON ) / 2 ) * x + ( 1 - ON ) / 2 * w / Math.PI * Math.sin( Math.PI * x / w );

	}

	return TOP / 2 + ( 1 + ON ) / 2 * w + ON * TAIL * ( 1 - Math.exp( - ( u - STOP ) / TAIL ) );

}

const ALL = turned( 1e3 );
export const strokeShare = ( u ) => turned( u ) / ALL;
// (a fly rod's stroke, FlyCast's: the same, stopped as it ends: u of the way to its stop)
export const flyShare = ( u ) => Math.min( 1, turned( Math.min( 1, u ) * STOP ) / turned( STOP ) );

// the pull on the blank through the stroke: back while it's speeding up, the lure's weight on its tip; forward as it's stopped, by
// a good deal less, the lure on its way
const FREE = 0.12;
function pull( u ) {

	const e = 1e-3, a = ( turning( u + e ) - turning( u - e ) ) / ( 2 * e ) * TOP;
	return a > 0 ? Math.min( 1, a ) : a * FREE;

}

// a damped spring stepped exactly, its pull steady over the step: the same whatever the step's length
function spring( s, k, to, w, z, h ) {

	const v = `v${ k }`, d = s[ k ] - to, wd = w * Math.sqrt( 1 - z * z ), e = Math.exp( - z * w * h ), c = Math.cos( wd * h ), n = Math.sin( wd * h ), v0 = s[ v ];
	s[ k ] = to + e * ( d * c + ( v0 + z * w * d ) / wd * n );
	s[ v ] = e * ( v0 * c - ( z * w * v0 + w * w * d ) / wd * n );

}

// how far a pull of 1 through a rod's stroke bends it at its deepest: a full cast's pull is made what bends it `load`
const _deep = new Map();
function deepest( A ) {

	const key = `${ A.hz } ${ A.still } ${ A.stroke }`;
	if ( _deep.has( key ) ) return _deep.get( key );
	const s = { x: 0, vx: 0 }, h = 1 / 960;
	let most = 0;
	for ( let t = 0; t < 0.6; t += h ) {

		spring( s, 'x', pull( ( t + h / 2 ) / A.stroke ), A.hz * 2 * Math.PI, A.still, h );
		most = Math.max( most, s.x );

	}

	_deep.set( key, most );
	return most;

}

const ease = ( x ) => ( x = Math.min( 1, Math.max( 0, x ) ), x * x * x * ( 10 - 15 * x + 6 * x * x ) ); // (from rest to rest)

const ease2 = ( x ) => 10.4 * x * ( 1 - x ) * ( 1 - 2 * x ); // (how hard it's pulled along the way, 1 at most)

export class RodMotion {

	constructor( { elev = - 0.9, side = 0.35, hand = [ 0.3, - 0.62, - 0.25 ] } = {} ) {

		this.p = { e: elev, s: side, x: hand[ 0 ], y: hand[ 1 ], z: hand[ 2 ], ve: 0, vs: 0, vx: 0, vy: 0, vz: 0 };
		this.b = { x: 0, z: 0, vx: 0, vz: 0 };
		this.move = null; // the wind-up or the stroke: { t, S, from, v, to, power }
		this.fit( 1 );

	}

	fit( rod, top = false ) {

		this.rod = rod;
		this.A = ACTIONS[ rod ] || ACTIONS[ 1 ];
		this.up = top ? - 1 : 1; // which way the rod's +Z is: up, or under a reel that rides on top

	}

	get elev() {

		return this.p.e;

	}

	get T() {

		return this.A.stroke;

	}

	// (into the wind-up or the stroke from where it is and as fast as it's going)
	_go( kind, S, to, power = 0 ) {

		const p = this.p;
		this.move = { kind, t: 0, S, from: { ...p }, to: { e: to.elev, s: to.side, x: to.hand[ 0 ], y: to.hand[ 1 ], z: to.hand[ 2 ] }, power };
		// (a cast from hardly drawn back is a flick of the wrist: it turns less, and loads the blank by as much less)
		this.move.turn = Math.min( 1, Math.max( 0.45, ( p.e - to.elev ) / ( CAST.back - CAST.follow ) ) );

	}

	windup( to ) {

		this._go( 'windup', CAST.windS, to );

	}

	cast( to, power ) {

		this._go( 'cast', this.A.stroke, to, power );

	}

	// put down, or on to something else: held as it's told from here
	stop() {

		this.move = null;

	}

	// on by dt. to: { elev, side, hand, rate } the pose it's held in when it's not being cast (rate: 1/s, how fast it's taken up;
	// 0: there at once); load { x, z }: what bends the blank (rod space); firm: how much sooner it's still with a line tight on it
	step( dt, to, load, firm = 1 ) {

		const n = Math.max( 1, Math.ceil( dt / STEP - 1e-9 ) ), h = dt / n, A = this.A, b = this.b;
		const w = A.hz * 2 * Math.PI, z = Math.min( 0.9, A.still * firm );
		for ( let i = 0; i < n; i ++ ) {

			const M = this.move;
			let f = 0;
			if ( M ) {

				M.t += h;
				const u = M.t / M.S;
				if ( M.kind === 'cast' ) f = pull( u - h / 2 / M.S ) * A.load * ( 0.35 + 0.65 * M.power ) * M.turn / deepest( A );
				// (drawn back, its tip lags out ahead; then, as it's stopped over the shoulder, the lure swings on back)
				else if ( u < 1 ) f = - 0.2 * A.load * ease2( u - h / 2 / M.S );
				this._along( M, u );
				if ( M.kind === 'cast' ? u > 6 : u > 1 ) this.move = null;

			} else this._hold( to, h );
			// (thrown back: up over a rod pointing out ahead)
			spring( b, 'x', load.x, w, z, h );
			spring( b, 'z', load.z + f * this.up, w, z, h );

		}

		// (and never a broken one: a bad value starts it again at rest)
		if ( ! Number.isFinite( b.x + b.z + b.vx + b.vz ) ) b.x = b.z = b.vx = b.vz = 0;

	}

	// where the wind-up or the stroke has it, u of the way
	_along( M, u ) {

		const p = this.p, cast = M.kind === 'cast', k = cast ? strokeShare( u ) : ease( u ), S = M.S, t = M.t;
		// (as fast as it was going, let go of over the first of it)
		const on = Math.max( 0, 1 - t / S ), c = t * on * on;
		for ( const q of [ 'e', 's', 'x', 'y', 'z' ] ) {

			const was = p[ q ], v = M.from[ `v${ q }` ];
			p[ q ] = M.from[ q ] + ( M.to[ q ] - M.from[ q ] ) * k + v * c;
			p[ `v${ q }` ] = ( p[ q ] - was ) / ( M.S * ( u - ( M.u || 0 ) ) || 1 );

		}

		M.u = u;

	}

	// held: taken up smoothly, from as fast as it's going (a spring that never swings past)
	_hold( to, h ) {

		const p = this.p, k = to.rate, H = to.hand;
		if ( ! k ) {

			p.ve = p.vs = p.vx = p.vy = p.vz = 0;
			[ p.e, p.s, p.x, p.y, p.z ] = [ to.elev, to.side, H[ 0 ], H[ 1 ], H[ 2 ] ];
			return;

		}

		const e = Math.exp( - k * h ), one = ( q, at ) => {

			const v = `v${ q }`, d = p[ q ] - at, a = p[ v ] + k * d;
			p[ q ] = at + ( d + a * h ) * e;
			p[ v ] = ( p[ v ] - k * a * h ) * e;

		};
		one( 'e', to.elev );
		one( 's', to.side );
		one( 'x', H[ 0 ] );
		one( 'y', H[ 1 ] );
		one( 'z', H[ 2 ] );

	}

}
