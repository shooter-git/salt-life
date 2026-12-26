// (M22) A legend with two real games (docs/m22/legends.md): Robin lands the Canary, a golden blue tang, on the beach. On Sam's game: she's
// told of by name, what she does for it, and the fish on Robin's line is that one, not an ordinary tang; it's done in Robin's log and not
// in Sam's, whose own hunt's his; it's on the island's board; and Robin's own card and the look at her with it.
//   a dev server, then   node --import ./tools/on-gpu.mjs tools/two-players/legends.mjs [out] [port] [tier]
import fs from 'node:fs';
import { OTHER as other, start } from './lib.mjs';
const [ out = 'qa-output/legends', PORT = '5241', TIER = 'low' ] = process.argv.slice( 2 );
fs.mkdirSync( out, { recursive: true } );
const G = await start( { out, port: PORT, tier: TIER } );
const { say, note, until, frames } = G;
const group = `legends-${ Date.now() }`;
const robin = await G.open( 'Robin', 'kayak', 30, { group } ), sam = await G.open( 'Sam', 'kayak', 30, { group } );
await until( sam.game, `${ other } && ${ other }.cur && ${ other }.avatar.character` );
await until( robin.game, `${ other } && ${ other }.cur` );
// (Robin on the open sand along from the dock, facing the sea; Sam four metres to her side, looking at her)
const at = await robin.game.evaluate( () => { const p = window.__app.player.position; return [ p.x, p.y, p.z ]; } );
const stand = ( w, dx, dz, yaw ) => w.game.evaluate( ( [ x, z, yaw ] ) => {

	const a = window.__app, p = a.player;
	window.__draws.after.push( () => { p.position.set( x, Math.max( p.position.y, 0.2 ), z ); p.velocity.x = p.velocity.z = 0; p.yaw = yaw; p.pitch = 0; } );

}, [ at[ 0 ] + dx, at[ 2 ] + dz, yaw ] );
await stand( robin, 0, 0, 0 );
await stand( sam, 3.4, - 1.2, Math.PI * 0.42 );
await robin.game.evaluate( () => window.__app.game.rod.equip( true ) );
await until( sam.game, `${ other }.cur.rod === 1 && ${ other }.rod && ! window.__app.game.rod.holdBack` ); // (rods are drawn once their program's made)
await robin.page.waitForTimeout( 3000 );
await sam.game.evaluate( ( other ) => {

	const o = window.__app.together.others.values().next().value, W = window.__watch = { did: [], most: 0, turn: 0, gap: 0 };
	let e = null;
	const once = o.avatar.once.bind( o.avatar );
	o.avatar.once = ( n ) => { W.did.push( n ); once( n ); };
	window.__draws.end.push( () => {

		const R = o.rod;
		if ( ! R ) return;
		if ( e !== null ) W.turn = Math.max( W.turn, Math.abs( R.m.elev - e ) );
		e = R.m.elev;
		W.most = Math.max( W.most, R.m.b.z );
		W.now = o.avatar.character.current;
		if ( o.tackle.line.visible ) W.gap = Math.max( W.gap, o.tackle.line.material.uniforms.lineA.value.distanceTo( R.tip ) );

	} );

}, other );

// ---- her own game lands it, as a fight won does
for ( const w of [ robin, sam ] ) await w.game.evaluate( () => {

	const g = window.__app.game, t = window.__toasts = [], was = g.toast;
	g.toast = function ( s, ms ) { t.push( s ); return was.call( this, s, ms ); };

} );
const land = async ( s, kg, legend ) => {

	const n = await sam.game.evaluate( () => window.__watch.did.length );
	await robin.game.evaluate( ( [ s, kg, legend ] ) => {

		const g = window.__app.game, rod = g.rod, at = window.__app.player.position, t0 = performance.now();
		if ( g.landing ) g.endLanding();
		rod.setRig( 'float' );
		rod.setState( 'floating' );
		rod.bobber.set( at.x, rod.waterY, at.z - 9 );
		rod.hook();
		g.rigs.landedAtBoat = () => true;
		g.fight = { species: s, kg, legend, tension: 0.8, surge: 0.2, distance: 9, hookM: 0, rig: 'float', place: 'bay', at: { x: at.x, z: at.z }, lineKg: 5, band: [ 0.3, 0.7 ], stamina: 0.5, sounds: 0, update: () => performance.now() - t0 < 3000 ? 'fighting' : 'caught' };

	}, [ s, kg, legend ] );
	await until( sam.game, `window.__watch.did.length > ${ n }`, 20000 ).catch( () => {} );
	await robin.page.waitForTimeout( 1200 );
	return { did: await sam.game.evaluate( ( n ) => window.__watch.did.slice( n ), n ), look: await sam.game.evaluate( ( other ) => { const o = window.__app.together.others.values().next().value, f = o.fish; return f ? { seen: f.visible, params: JSON.stringify( Object.fromEntries( Object.entries( f.geometry.attributes ).filter( ( [ k ] ) => ! /position|normal|uv|tangent/i.test( k ) ).map( ( [ k, a ] ) => [ k, [ ...a.array.slice( 0, 8 ) ].map( ( v ) => +v.toFixed( 3 ) ) ] ) ) ) } : null; }, other ) };

};
const { LEGENDS } = await import( '../../src/game/Legends.js' );
const L = LEGENDS.tang, plain = await land( 'tang', 0.4, false );
await G.shot( sam, `${ TIER }-plain` );
await robin.page.waitForTimeout( 3000 );
await robin.page.keyboard.press( 'KeyE' );
await robin.page.waitForTimeout( 5000 );
const own = await land( 'tang', L.kg, true );
await G.shot( sam, `${ TIER }-legend` );
await robin.page.waitForTimeout( 3500 );
await G.shot( robin, `${ TIER }-card` );
const told = await sam.game.evaluate( () => window.__toasts ), r = await robin.game.evaluate( () => ( { done: Object.keys( window.__app.game.state.legends.done ), card: window.__app.game.state.lastCatch && window.__app.game.state.lastCatch.legend } ) ), s = await sam.game.evaluate( () => Object.keys( window.__app.game.state.legends.done ) );
note( JSON.stringify( { told, r, s, plain, own } ).slice( 0, 1500 ) );
say( told.some( ( t ) => /Robin landed the Canary/.test( t ) ), `Sam's told of it by name: "${ told.find( ( t ) => /Canary/.test( t ) ) || told.join( ' | ' ) }"` );
say( own.did.length === 1 && /arms|cheer/.test( own.did[ 0 ] ), `what she does for it: ${ own.did.join( ', ' ) || 'nothing' }` );
say( !! own.look && !! plain.look && own.look.params !== plain.look.params, 'the fish on her line, on his game, is that one and not an ordinary tang' );
say( r.done.join() === 'tang' && r.card === true, `done in her own log: ${ r.done.join() || 'none' }` );
say( s.length === 0, `and not in his: ${ s.join() || 'none' }` );
await robin.page.keyboard.press( 'KeyE' );
await robin.page.waitForTimeout( 1200 );
await G.shot( robin, `${ TIER }-with-it` );
const board = await sam.game.evaluate( () => window.__app.together.records.tang || null );
say( !! board && Math.abs( board.kg - L.kg ) < 0.01, `on the island's board on his game: ${ board ? board.kg : 'nothing' } kg` );
await G.end( 'legends' );
