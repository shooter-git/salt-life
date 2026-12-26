import { NEAR, gestureFor, sortOf } from '../game/CatchCheer.js';

// (M22) The other players cheering, laughing, shrugging (stream ROD: docs/m22/rod.md): each figure's next gesture, and when. Which
// one's game/CatchCheer.js'; it's read from the catch message and their pose, as every game's sent them since M16, so an older
// game's player shrugs here too.
//   theyCaught( o, b, others )   their catch message came (b: { s, kg, rec, m })
//   cheers( o, c, dt )           each frame, their pose now
const FOUGHT = 3; // s: a fish on this long before it's missed

// the gestures for a look, men's or women's, from their one small file -> clips named as CatchCheer has them (none if it can't be had)
const _loads = new Map();
export function gesturesFor( look, load ) {

	const sex = /-f\d/.test( look ) ? 'f:' : 'm:';
	if ( ! _loads.has( sex ) ) _loads.set( sex, load( 'models/characters/gestures.glb' ).then( ( g ) => g.animations.filter( ( c ) => c.name.startsWith( sex ) ).map( ( c ) => {

		c.name = c.name.slice( 2 );
		return c;

	} ) ).catch( ( e ) => {

		console.warn( 'the islanders\' gestures didn\'t load', e );
		return [];

	} ) );
	return _loads.get( sex );

}

export function theyCaught( o, b, others ) {

	const sort = sortOf( b ), name = gestureFor( sort, b.kg * 1000, o.cheered );
	o.landed = 1.5;
	if ( ! name ) return;
	// (let go: a wave as it's off the line; else as it swings in)
	o.cheer = { name, in: sort === 'free' ? 9 : 0.35, free: sort === 'free' && ! b.m };
	if ( sort !== 'big' ) return;
	const at = o.avatar.group.position;
	let i = 0;
	for ( const q of others.values() ) if ( q !== o && q.shown && ! q.cheer && q.avatar.group.position.distanceTo( at ) < NEAR ) q.cheer = { name: q.cur && q.cur.rod > 0 ? 'pump' : 'clap', in: 0.9 + 0.35 * ( i ++ % 3 ) };

}

export function cheers( o, c, dt ) {

	const was = o.rodWas, r = c.rod;
	o.rodWas = r;
	o.landed = Math.max( 0, ( o.landed || 0 ) - dt );
	if ( r === 5 ) o.fought = ( o.fought || 0 ) + dt;
	else if ( was === 5 ) {

		// (a fish on, then none, nothing lifted out and no word of a catch: it got away)
		if ( o.fought > FOUGHT && r !== 6 && r !== 0 && ! o.landed && ! o.cheer ) o.cheer = { name: gestureFor( 'lost' ), in: 0.5 };
		o.fought = 0;

	}

	const C = o.cheer;
	if ( ! C ) return;
	C.in -= dt;
	if ( C.free && was === 6 && r !== 6 ) C.in = Math.min( C.in, 0.2 );
	if ( C.in > 0 ) return;
	o.avatar.once( C.name );
	o.cheered = C.name;
	o.cheer = null;

}
