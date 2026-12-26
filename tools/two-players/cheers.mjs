// (M22) Two real games, one watching the other fish (docs/m22/rod.md): Robin casts, has a fish on, and lands an ordinary one, a trophy,
// a tiny one and a protected one, and loses one, on the beach; on Sam's game: her rod drawn back and thrown, her line leaving its bent tip,
// and what she does for each.
//   a dev server, then   node --import ./tools/on-gpu.mjs tools/two-players/cheers.mjs [out] [port] [tier]
import fs from 'node:fs';
import { OTHER as other, start } from './lib.mjs';
const [ out = 'qa-output/cheers', PORT = '5241', TIER = 'low' ] = process.argv.slice( 2 );
fs.mkdirSync( out, { recursive: true } );
const G = await start( { out, port: PORT, tier: TIER } );
const { say, note, until, frames } = G;
const group = `cheers-${ Date.now() }`;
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
// ---- a cast, by her own button
await robin.page.evaluate( () => document.querySelector( 'iframe' ).contentWindow.focus() );
await robin.page.keyboard.down( 'KeyF' );
await robin.page.waitForTimeout( 1300 );
await robin.page.keyboard.up( 'KeyF' );
await robin.page.waitForTimeout( 1500 );
const c = await sam.game.evaluate( () => ( { ...window.__watch } ) );
note( JSON.stringify( c ) );
say( c.most > 0.1 && c.turn < 1.2 && c.gap < 0.01, `on Sam's game her rod's thrown and bent back ${ ( c.most * 100 ).toFixed( 0 ) }% of its length, its line on its tip` );
// ---- and what came of it
const land = async ( what, s, kg, want ) => {

	const n = await sam.game.evaluate( () => window.__watch.did.length );
	await robin.game.evaluate( ( [ s, kg ] ) => {

		const g = window.__app.game, rod = g.rod, at = window.__app.player.position;
		if ( g.landing ) g.endLanding();
		rod.setRig( 'float' );
		rod.setState( 'floating' );
		rod.bobber.set( at.x, rod.waterY, at.z - 9 );
		rod.hook();
		const t0 = performance.now();
		g.rigs.landedAtBoat = () => true;
		g.fight = { species: s || 'grunt', kg: kg || 1, tension: 0.8, surge: 0.2, distance: 9, hookM: 0, rig: 'float', place: 'bay', at: { x: at.x, z: at.z }, lineKg: 5, band: [ 0.3, 0.7 ], stamina: 0.5, sounds: 0, update: () => performance.now() - t0 < 4500 ? 'fighting' : s ? 'caught' : 'lost' };

	}, [ s, kg ] );
	await robin.page.waitForTimeout( 3000 );
	if ( what === 'a trophy' ) await G.shot( sam, `${ TIER }-fish-on` );
	await robin.page.waitForTimeout( 2600 );
	if ( want === 'wave_01' ) await robin.page.keyboard.press( 'KeyE' );
	await until( sam.game, `window.__watch.did.length > ${ n }`, 15000 ).catch( () => {} );
	await robin.page.waitForTimeout( 900 );
	await G.shot( sam, `${ TIER }-${ what.replace( /\W+/g, '-' ) }` );
	const did = await sam.game.evaluate( ( n ) => window.__watch.did.slice( n ), n );
	say( did.length === 1 && want.split( '|' ).includes( did[ 0 ] ), `${ what }: ${ did.join( ', ' ) || 'nothing' }` );
	await robin.page.waitForTimeout( 500 );
	await robin.page.keyboard.press( 'KeyE' );
	await robin.page.waitForTimeout( 4500 );

};
await land( 'an ordinary fish', 'muttonSnapper', 3, 'pump|pump2|arms|cheer_01' ); // (the first of a kind on a new island is its record)
await land( 'a trophy', 'muttonSnapper', 6.8, 'arms|cheer_01' );
await land( 'an ordinary one after', 'muttonSnapper', 2.6, 'pump|pump2' );
await land( 'a tiny one', 'muttonSnapper', 1.02, 'laugh|pump' );
await land( 'a protected one', 'tarpon', 20, 'wave_01|arms|cheer_01' );
await land( 'a protected one after', 'tarpon', 18, 'wave_01' );
await land( 'one that got away', null, 0, 'shrug' );
await G.end( 'cheers' );
