import { tideAt, tideTurns } from './IslandClock.js';
import { feet } from './Units.js';

// (M22) What holds her while nobody's at her helm, and what's said when nothing does (docs/m22/harbour.md). Her anchor goes
// down by itself as you leave her helm (Game.updateAnchor), so a boat with none aboard, or in water too deep for it, or with
// her lines out, was left adrift with hardly a word, or none: a sportfisher left 150 m to windward of the wreck at night was
// on the reef by dawn, and in v2.7.0 upside down. Pure (no three.js), for the tests under Node.
//   lowAhead( T ) -> m               the lowest the tide gets in the day ahead of T
//   shoalest( x, z, reach, heightAt ) -> m      the highest ground within reach of a point
//   swingReach( model lengths ) , swingClear( ... ) -> m of water spare under her, at the worst of it, where she swings
//   driftAhead( { x, z, toX, toZ, speed, draught, depthAt } ) -> { metres, seconds } | null: where she'd touch, downwind
//   minutesSaid( s )   looseSaid( why, ahead )   adriftSaid( level, ahead )
//   new AnchorWatch().update( dt, s ) -> what's to be said now, or null

// how far she's looked ahead for, drifting (s of it): first told at `far`, again at `near`; and how often it's looked at (s)
export const AHEAD = { far: 300, near: 100, look: 2, step: 4 };
// m off you, in the water, that she's drifted when it's said, once each
export const OFF_M = [ 60, 200 ];
// how much of the sea's height she drops by in its troughs, and what's kept under her besides (m): she's told of ground nearer
const TROUGH = 0.5, SPARE = 0.3;
// (a boat further off than this is Marta's to tell you about, not hers: m)
const NEAR_YOU = 600;

export function lowAhead( T, hours = 25 ) {

	let low = Math.min( tideAt( T ), tideAt( T + hours ) );
	for ( const t of tideTurns( T, T + hours ) ) if ( ! t.high ) low = Math.min( low, t.height );
	return low;

}

export function shoalest( x, z, reach, heightAt ) {

	let top = heightAt( x, z );
	for ( let r = Math.min( 2, reach ); ; r = Math.min( reach, r + 2 ) ) {

		const n = Math.max( 8, Math.ceil( 2 * Math.PI * r / 2.5 ) );
		for ( let i = 0; i < n; i ++ ) top = Math.max( top, heightAt( x + r * Math.cos( i / n * 2 * Math.PI ), z + r * Math.sin( i / n * 2 * Math.PI ) ) );
		if ( r >= reach ) return top;

	}

}

// the water left under her keel at the worst of where she could swing at anchor (m, < 0: she'd touch): the shoalest ground in
// reach of her anchor, at the lowest the tide gets in the next day, in the troughs of the sea that's running
export const swingClear = ( { x, z, reach, heightAt, low, draught, sea = 0 } ) => low - shoalest( x, z, reach, heightAt ) - draught - sea * TROUGH - SPARE;

// where she'd touch going the way she's going ( toX, toZ: a unit vector; speed: m/s )
export function driftAhead( { x, z, toX, toZ, speed, draught, depthAt, seconds = AHEAD.far } ) {

	if ( ! ( speed > 0.02 ) ) return null;
	const most = speed * seconds;
	for ( let d = 0; d <= most; d += AHEAD.step ) if ( depthAt( x + toX * d, z + toZ * d ) < draught + SPARE ) return { metres: d, seconds: d / speed };
	return null;

}

export const minutesSaid = ( s ) => ( s < 45 ? 'any moment' : s < 90 ? 'in a minute or so' : `in about ${ Math.round( s / 60 ) } minutes` );

// why nothing's holding her, as you leave her:
//   none: no anchor aboard   deep: past what it holds in   sock: only her drift sock's out   lines: her lines are out
//   up: you got it up yourself   shoal: not water enough to anchor in
const WHY = {
	none: 'No anchor aboard her', deep: 'Too deep for her anchor', sock: 'Only her drift sock\'s out', lines: 'Her lines are out, so her anchor isn\'t',
	up: 'Her anchor\'s up', shoal: 'Too shallow for her anchor',
};
export const looseSaid = ( why, ahead ) => `${ WHY[ why ] || WHY.up } · she'll drift ${ ahead ? `onto the shallows ${ minutesSaid( ahead.seconds ) }` : why === 'sock' ? 'slowly off with the wind' : 'off with the wind' }`;

export const adriftSaid = ( level, ahead ) => ( level > 2 ? 'She\'s aground · take her helm and work her off'
	: level > 1 ? `She'll be aground ${ minutesSaid( ahead.seconds ) } · take her helm`
		: `She's adrift and going onto the shallows ${ minutesSaid( ahead.seconds ) }` );

// Looked at each frame, saying each thing once until it's put right.
//   s.loose    she's out on the water, nobody at her helm, and nothing holds her
//   s.why      looseSaid's
//   s.off      you're not aboard her     s.metres: how far off you she is
//   s.aground  she's touching            s.ahead(): driftAhead's, asked every AHEAD.look seconds
//   s.left     you've just left her helm s.afloat: she's to be told of at all (not a kayak you're standing beside)
export class AnchorWatch {

	constructor() {

		this.reset();

	}

	reset() {

		this.level = 0; // (how near aground she's been said to be)
		this.gone = 0; // (how many of OFF_M have been said)
		this.told = false; // (leaving her helm with nothing to hold her: said once an outing)
		this._t = 0;
		this._off = null;

	}

	update( dt, s ) {

		const went = s.off && this._off === false; // (over her side, or ashore off her)
		if ( ! s.due ) this._off = !! s.off; // (while her anchor's on its way down, wait and see)
		if ( ! s.loose || s.due ) {

			if ( s.home ) this.told = false;
			if ( ! s.due ) this.level = this.gone = this._t = 0;
			return null;

		}

		if ( went || ( s.left && ! this.told ) ) {

			// (run onto the sand to step ashore: she's where you put her)
			if ( s.aground ) {

				this.level = 3;
				return null;

			}

			const ahead = s.ahead();
			this.told = true;
			this._t = AHEAD.look;
			this.level = ahead ? ( ahead.seconds <= AHEAD.near ? 2 : 1 ) : 0;
			return { text: looseSaid( s.why, ahead ), ms: 4600 };

		}

		if ( s.off && s.metres > NEAR_YOU ) return null;
		if ( ( this._t -= dt ) > 0 ) return null;
		this._t = AHEAD.look;
		const ahead = s.aground ? null : s.ahead(), level = s.aground ? 3 : ahead ? ( ahead.seconds <= AHEAD.near ? 2 : 1 ) : 0;
		if ( level > this.level ) {

			this.level = level;
			return { text: adriftSaid( level, ahead ), ms: 4600 };

		}

		if ( ! level ) this.level = 0;
		if ( s.off && this.gone < OFF_M.length && s.metres > OFF_M[ this.gone ] ) {

			this.gone ++;
			return { text: `She's drifting off without you · ${ feet( Math.round( s.metres / 10 ) * 10 ) } away`, ms: 3600 };

		}

		return null;

	}

}
