// (M22) How many of the screen's pixels the world's drawn with, by how long frames take: the scale of App.adaptResolution, aiming
// at 30 frames a second, in place of the SDK's ResolutionGovernor. That one took a step down that didn't show in the frames as a
// sign that it wasn't the pixels, and put them back. But a screen shows a frame only at its own beat (16.7 ms at 60 a second),
// so frames of 44 ms and of 36 both come at 33 and 50 by turns, and the slowest tenth of either is 50: on a laptop drawing
// 2560 across it stopped at 85%, or at none, at 16 to 20 frames a second. Here:
//   - a second's frames are judged slow by their slowest tenth, as before (so nothing's given up on a machine that kept up before),
//     but whether a step helped by their mean, which the beat doesn't hide;
//   - a step's as big as the frames are slow, and it's judged only once enough of the pixels have gone to tell (JUDGED);
//   - the least is a number of pixels, not a share of them: a big screen at half its size still has more than a small one at 70%.
//
//   const p = new Pixels();  p.fit( full );  p.frame( ms, now );  p.scale
//   full: every pixel there is to draw (the canvas at scale 1)

export const LEAST = 1920 * 1080 * 0.49; // pixels: what 70% of a 1080-line screen comes to, the least there's ever been
const FLOOR = [ 0.5, 0.7 ]; // and as a share, whatever the screen
const TARGET_MS = 1000 / 30;
const SLOW = 1.25, SMOOTH = 1.05; // of the target
const STEP = [ 0.74, 0.92 ]; // the biggest and the smallest step down
const JUDGED = 0.78; // a scale this much down from where it began (40% of the pixels) that's no faster: it's not the pixels
const NO_FASTER = 0.93;

export class Pixels {

	constructor( { targetMs = TARGET_MS } = {} ) {

		this.scale = 1;
		this.min = FLOOR[ 1 ];
		this.targetMs = targetMs;
		this._ms = [];
		this._from = - 1; // when this second began
		this._settle = 0; // judged again from here
		this._began = null; // where a run of steps down began: { scale, mean }
		this._held = 0; // it wasn't the pixels: not under this scale...
		this._heldTill = - Infinity; // ...until then
		this._hold = 10000;
		this._smooth = 0; // smooth seconds running
		this._patience = 3; // those needed for a step up
		this._raised = - Infinity;

	}

	fit( full ) {

		this.min = Math.min( FLOOR[ 1 ], Math.max( FLOOR[ 0 ], Math.sqrt( LEAST / Math.max( 1, full ) ) ) );
		if ( this.scale < this.min ) this.scale = this.min;

	}

	_to( scale, now ) {

		this.scale = Math.round( scale * 1000 ) / 1000;
		this._smooth = 0;
		this._settle = now + 700;
		this._from = - 1;

	}

	frame( ms, now ) {

		if ( ms > 250 ) return; // (a hidden tab, or a pause)
		if ( now < this._settle ) return;
		if ( this._from < 0 ) {

			this._from = now;
			this._ms.length = 0;

		}

		this._ms.push( ms );
		if ( now - this._from < 1000 || this._ms.length < 15 ) return;
		const sorted = this._ms.sort( ( a, b ) => a - b ), p90 = sorted[ Math.floor( sorted.length * 0.9 ) ];
		const mean = sorted.reduce( ( a, b ) => a + b, 0 ) / sorted.length;
		this._from = - 1;

		const floor = now < this._heldTill ? Math.max( this.min, this._held ) : this.min;
		const slow = p90 > this.targetMs * SLOW, B = this._began;
		// far enough down to tell whether it's the pixels: if frames are no faster for it, they're put back, and left for longer each time
		if ( B && ( this.scale <= B.scale * JUDGED || this.scale <= floor ) ) {

			this._began = null;
			if ( mean > B.mean * NO_FASTER ) {

				this._held = B.scale;
				this._heldTill = now + this._hold;
				this._hold = Math.min( 120000, this._hold * 2 );
				this._to( B.scale, now );
				return;

			}

		}

		if ( slow ) {

			this._smooth = 0;
			if ( this.scale <= floor ) return;
			// (a step up just now was too much: the next waits longer)
			if ( now - this._raised < 4000 ) {

				this._patience = Math.min( 120, this._patience * 2 );
				this._raised = - Infinity;

			}

			if ( ! this._began ) this._began = { scale: this.scale, mean };
			this._to( Math.max( floor, this.scale * Math.min( STEP[ 1 ], Math.max( STEP[ 0 ], Math.sqrt( this.targetMs * 0.95 / mean ) ) ) ), now );
			return;

		}

		this._began = null;
		this._smooth = p90 <= this.targetMs * SMOOTH ? this._smooth + 1 : 0;
		// up again, once it's been smooth a while: a long while if a tenth more might be too much for it
		if ( this.scale < 1 && this._smooth >= ( mean * 1.21 < this.targetMs * SMOOTH ? this._patience : Math.max( 15, this._patience ) ) ) {

			this._to( Math.min( 1, this.scale * 1.1 ), now );
			this._raised = now;

		}

	}

}
