import { FISH, fishLengthCm, isTrophy } from './FishTable.js';

// (M22) What an islander does as a fish comes in, or doesn't (stream ROD: docs/m22/rod.md). The rules, no three.js: which gesture for
// which catch, the same on every screen (it's worked out from the catch message and the pose there have always been: nothing new's
// sent), and never the same twice running. The clips are Rocketbox's (tools/characters/gestures.sh), and the cheer and the wave the
// islanders had. Drawn by together/Cheers.js (another player) and CatchMoment.js (you).
//   an ordinary fish        a fist shaken, or a longer pump of it
//   a trophy, or a record   both arms up, or the full cheer; and whoever's near claps (or, a rod in their hand, shakes a fist)
//   a tiny one              a laugh
//   a protected one         a wave, as it's let go
//   one that got away       a shrug
export const GESTURES = [ 'pump', 'pump2', 'arms', 'clap', 'laugh', 'shrug' ]; // (the ones in gestures.glb, for a man and a woman)
const FOR = { fish: [ 'pump', 'pump2' ], big: [ 'arms', 'cheer_01' ], tiny: [ 'laugh', 'pump' ], free: [ 'wave_01' ], lost: [ 'shrug' ] };
export const NEAR = 14; // m: near enough to clap a big one

// what sort of catch it is. (Tiny: under a hand's length, or as small as its kind comes and no longer than a forearm)
export function sortOf( { s, kg, rec = false } ) {

	const F = FISH[ s ];
	if ( ! F ) return null;
	if ( rec || isTrophy( s, kg ) ) return F.protected && ! rec ? 'free' : 'big';
	if ( F.protected ) return 'free';
	if ( F.pot ) return 'fish'; // ((M22) a crab's cm is its shell's width: a good one's no tiny fish)
	const cm = fishLengthCm( s, kg ), [ a, b ] = F.kg;
	return cm < 18 || ( cm < 45 && ( kg - a ) / Math.max( b - a, 1e-6 ) < 0.08 ) ? 'tiny' : 'fish';

}

// the gesture for a sort of catch (n: any number all the screens have, the fish's weight in grams), never `last` again if there's
// another it could be
export function gestureFor( sort, n = 0, last = null ) {

	const L = FOR[ sort ];
	if ( ! L ) return null;
	const i = Math.abs( Math.round( n ) ) % L.length;
	return L[ i ] === last ? L[ ( i + 1 ) % L.length ] : L[ i ];

}

// how you'd hold a fish up: in one hand by its jaw, across both, or (a giant's) not at all
export function holdOf( s, kg ) {

	const cm = FISH[ s ] ? fishLengthCm( s, kg ) : 0;
	return ! cm || cm > 125 || kg > 16 ? null : cm < 46 && kg < 2.5 ? 'one' : 'two';

}
