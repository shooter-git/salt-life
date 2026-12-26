import { feet } from './Units.js';

// (M22) What the speargun's sights and its shot tell you, pure (no three.js): how good a shot at a fish this far off is, whether
// the shaft would glance off it, and what a miss was. Game.sights and Game.spearStruck use it, GameHUD draws the sights by it
// (.gm-sight: each a shape of its own, so it's told without its colour).
//   shotAt( g, dist, kg ) -> { grade: 'close' | 'good' | 'long' | 'out', pen }   g: the gun's stats (Gear.js); dist: from your eye, m
//   glances( pen, kg, hold ) -> bool     does the shaft glance off it, going at `pen` of the speed it left the gun at?
//   sightState( aim ) -> 'close' | 'good' | 'long' | 'out' | 'wall' | 'no'
//   sightText( aim, size ) -> what's under its name
//   missText( { what, at }, target, g ) -> why it missed, when you couldn't tell by looking, or null

const SLOW = 1.3; // the shaft's at half its speed after this many times the gun's reach (Speargun.stepShaft's drag)

export const glances = ( pen, kg, hold ) => pen < 0.3 || pen < 0.5 && kg > hold * 0.5;

export function shotAt( g, dist, kg ) {

	// (its tip's an arm and a shaft ahead of your eye as it leaves; its tail fetches up at the end of the line, off the muzzle)
	const run = Math.max( 0, dist - 0.3 - g.shaftM ), end = 0.3 + g.gunCm / 100 + g.lineM + g.shaftM;
	const pen = Math.pow( 0.5, run / ( SLOW * g.spearM ) );
	const grade = dist > end || glances( pen, kg, g.spearHold ) ? 'out' : dist > g.spearM ? 'long' : dist > g.spearM * 0.6 ? 'good' : 'close';
	return { grade, pen, end };

}

export const sightState = ( aim ) => aim.rule !== 'ok' ? 'no' : aim.wall ? 'wall' : aim.grade;

const WALLS = { steel: 'the steel\'s in the way', rock: 'rock in the way', sand: 'the bottom\'s in the way', pile: 'a pile\'s in the way' };

export function sightText( aim, size ) {

	const why = { protected: 'protected', notTarget: 'not a target', small: `${ size } · too small`, byHand: 'by hand only', shark: 'no spearing sharks' }[ aim.rule ];
	if ( why ) return why;
	if ( aim.wall ) return WALLS[ aim.wall ];
	return `${ size } · ${ { close: 'close', good: 'in reach', long: `long shot, ${ feet( aim.dist ) }`, out: `too far, ${ feet( aim.dist ) }` }[ aim.grade ] }`;

}

const STOPPED = { steel: 'The wreck\'s steel stopped it', rock: 'The rock stopped it', sand: 'It went into the bottom', pile: 'The pile stopped it' };

export function missText( { what, far = 0 }, target, g ) {

	if ( ! target ) return null; // (nothing aimed at: the clang, the puff and the line fetching up say it)
	const it = target.named ? target.label.replace( /^The /, 'the ' ) : `the ${ target.label.toLowerCase() }`; // ((M22) named: a legend's)
	if ( STOPPED[ what ] && far < target.dist - 0.4 ) return `${ STOPPED[ what ] } short of ${ it }`;
	if ( target.grade === 'out' || target.grade === 'long' ) return `Fell short: ${ feet( target.dist ) } off, your gun reaches ${ feet( g.spearM ) }`;
	return `Missed: ${ it } moved · it comes to a slow, still diver`;

}
