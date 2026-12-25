// (v2.10.0) How many samples a pixel the laptops' frame is drawn with (PostChain: 4, 2 or 1), by how long frames take. They're
// the first thing given up when frames are slow: SMAA still smooths what's left, where fewer pixels (the resolution's governor,
// App.adaptResolution) blur the whole picture. So they keep to 60 frames a second, and the pixels to 30.
//
// Frames are judged a second at a time by their 90th percentile, as the SDK's ResolutionGovernor judges them. A step down that
// didn't make them faster (frames held up by the processor, or by the screen's own pace) is taken back and left for a while,
// longer each time. A step up waits for a good run of smooth frames, longer each time one didn't last, and after a few of those
// isn't tried again: the picture doesn't go to and fro.
//
//   const s = new Smoothing( ( samples ) => ... );  s.frame( ms, now, full )  -> has it nothing (more) to give up?
//   full: every pixel's drawn now (only then does it step up)

const LEVELS = [ 4, 2, 0 ];
const TARGET_MS = 1000 / 60;
const NO_FASTER = 0.93; // a step down that made frames less than 7% faster didn't help
const TRIES = 3; // steps up that didn't last, before it stays down

export class Smoothing {

	constructor( apply, { levels = LEVELS, targetMs = TARGET_MS } = {} ) {

		this.apply = apply;
		this.levels = levels;
		this.targetMs = targetMs;
		this.level = 0; // in `levels`
		this._ms = [];
		this._from = - 1; // when this second began
		this._settle = 0; // judged again from here
		this._slow = 0; // slow seconds running
		this._smooth = 0; // smooth ones
		this._patience = 15; // smooth ones needed for a step up
		this._raised = - Infinity;
		this._failed = 0; // steps up that didn't last
		this._probe = 0; // how slow it was before the step down being judged
		this._heldTill = - Infinity; // it didn't help: not again until then
		this._hold = 15000;

	}

	get samples() {

		return this.levels[ this.level ];

	}

	_to( level, now ) {

		this.level = level;
		this._slow = this._smooth = 0;
		this._settle = now + 500;
		this.apply( this.samples );

	}

	frame( ms, now, full = true ) {

		const spent = this.level === this.levels.length - 1 || now < this._heldTill;
		if ( ms > 250 ) return spent; // (a hidden tab, or a pause)
		if ( now < this._settle ) {

			this._from = - 1;
			return spent;

		}

		if ( this._from < 0 ) {

			this._from = now;
			this._ms.length = 0;

		}

		this._ms.push( ms );
		if ( now - this._from < 1000 || this._ms.length < 12 ) return spent;
		const sorted = this._ms.sort( ( a, b ) => a - b ), p90 = sorted[ Math.floor( sorted.length * 0.9 ) ];
		this._from = - 1;

		if ( this._probe ) {

			const was = this._probe;
			this._probe = 0;
			if ( p90 > was * NO_FASTER ) {

				this._heldTill = now + this._hold;
				this._hold = Math.min( 240000, this._hold * 2 );
				this._to( this.level - 1, now );
				return true;

			}

		}

		if ( p90 > this.targetMs * 1.25 ) {

			this._smooth = 0;
			if ( spent || ++ this._slow < 2 ) return spent;
			if ( now - this._raised < 5000 ) {

				this._failed ++;
				this._patience *= 3;
				this._raised = - Infinity;

			}

			this._probe = p90;
			this._to( this.level + 1, now );
			return false;

		}

		this._slow = 0;
		this._smooth = p90 <= this.targetMs * 1.08 ? this._smooth + 1 : 0;
		if ( this.level > 0 && full && this._failed < TRIES && this._smooth >= this._patience ) {

			this._raised = now;
			this._to( this.level - 1, now );

		}

		return spent;

	}

}
