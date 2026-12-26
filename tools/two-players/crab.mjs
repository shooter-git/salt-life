// (M22) The crab boat with two real games (docs/m22/crab.md): her owner at her helm and a guest on her deck, who baits her pots, sets a string
// of them off her stern, hooks its buoy and sorts what comes up, all done by her owner's game, and seen from both: the pots on her deck,
// the work at her rail, her buoy on the sea; her copy at her berth, and what an older game makes of her.
//   node --import ./tools/on-gpu.mjs tools/two-players/crab.mjs [dir] [port]     (or on the CPU, in tools/render-slot.sh)
import { OTHER as other, start } from './lib.mjs';
const [ out = 'qa-output', PORT = '5318' ] = process.argv.slice( 2 );
const G = await start( { out, port: PORT } );
const { say, note, until, frames, press, shot } = G;
const owner = await G.open( 'Robin', 'crabber', 30 ), guest = await G.open( 'Sam', 'kayak', 30 );
await until( guest.game, `${ other } && ${ other }.cur` );
await until( owner.game, `${ other } && ${ other }.cur` );

// her copy, from his game, at her berth
await until( guest.game, `${ other }.boat && ${ other }.cur.boatId === 'crabber'`, 60000 ).catch( () => {} );
say( await guest.game.evaluate( `${ other }.cur && ${ other }.cur.boatId` ) === 'crabber', 'his game knows she\'s in the crab boat' );
await owner.game.evaluate( () => { const s = window.__app.game.state; s.money = 9000; s.upgrades.crabPots = 1; s.crab.bait = 3; window.__app.game.applyGear(); s.emit(); } );
say( await G.aboard( owner, guest ), 'Sam\'s aboard the crab boat' );
await G.helm( owner );
await G.toSea( owner, { x: 420, z: 2424 } );
await until( guest.game, 'Math.hypot( window.__app.player.boat.position.x - 420, window.__app.player.boat.position.z - 2424 ) < 60', 40000 ).catch( () => {} );
await until( guest.game, `Array.isArray( ${ other }.cur.cw ) && ${ other }.cur.cw[ 0 ] === 5`, 30000 ).catch( () => {} );
await until( guest.game, 'window.__app.game.crab.meshes && window.__app.game.crab.meshes.traps.count >= 5', 30000 ).catch( () => {} );
const seen = await guest.game.evaluate( () => { const c = window.__app.game.crab; return { drawn: c.meshes ? c.meshes.traps.count : 0, under: c.under() && c.under().id }; } );
say( seen.drawn === 5, `her five pots seen on her deck from his game: ${ JSON.stringify( seen ) }` );

const stand = async ( x, z ) => {

	await guest.game.evaluate( ( [ x, z ] ) => { const p = window.__app.player; p.deckPos.set( x, 0.62, z ); }, [ x, z ] );
	await frames( guest.game, 5 );
	return guest.game.evaluate( () => window.__app.player.prompt && window.__app.player.prompt.text );

};
const hers = () => owner.game.evaluate( () => { const g = window.__app.game, c = g.state.crab, j = g.crab.job; return { bait: c.bait, baited: c.baited, strings: c.strings.map( ( s ) => s.pots.length ), bare: c.strings.map( ( s ) => s.pots.filter( ( p ) => p.bait === false ).length ), job: j && `${ j.kind }${ j.phase ? ':' + j.phase : '' }`, inv: g.state.inventory.filter( ( f ) => f.species === 'goldenCrab' ).reduce( ( n, f ) => n + f.n, 0 ) }; } );

// her bait, by his hand
const p0 = await stand( 0.5, 0.5 );
say( /Bait a pot/.test( p0 || '' ), `at her bait chest: "${ p0 }"` );
for ( let i = 0; i < 3; i ++ ) {

	await press( guest, 'KeyE', 2 );
	await until( owner.game, `window.__app.game.state.crab.baited === ${ i + 1 }`, 15000 ).catch( () => {} );
	await guest.game.waitForTimeout( 2200 );

}

const b1 = await hers();
say( b1.baited === 3 && b1.bait === 0, `three of hers baited by him: ${ JSON.stringify( b1 ) }` );

// a string, off her stern
await until( guest.game, 'window.__app.player.boat.flat < 1', 30000 ).catch( () => {} );
const p1 = await stand( 0, - 5.6 );
say( /Set a string here/.test( p1 || '' ), `at her stern: "${ p1 }"` );
await press( guest, 'KeyE', 2 );
await until( owner.game, 'window.__app.game.state.crab.strings.length === 1', 20000 ).catch( () => {} );
await until( guest.game, `${ other }.cur.cw && ${ other }.cur.cw[ 3 ] === 1`, 15000 ).catch( () => {} );
say( ( await hers() ).job === 'set', `he's started one: ${ JSON.stringify( await hers() ) }` );
const driving = owner.game.evaluate( () => new Promise( ( r ) => { const b = window.__app.boatCtl, t0 = performance.now(), k = () => { if ( ! window.__app.game.crab.job || performance.now() - t0 > 180000 ) return r(); b.setInput( b.speed < 1.8 ? 0.3 : 0.02, 0, 0.03 ); requestAnimationFrame( k ); }; k(); } ) );
await frames( guest.game, 20 );
await shot( guest, 'crab-set' );
await driving;
const s1 = await hers();
say( s1.strings[ 0 ] >= 3 && s1.bare[ 0 ] === s1.strings[ 0 ] - 3, `the string's down, the baited ones first: ${ JSON.stringify( s1 ) }` );
await until( guest.game, `( ( window.__app.game.traps.others[ 'robin-1' ] || {} ).c || [] ).length === 1`, 30000 ).catch( () => {} );
say( await guest.game.evaluate( `( ( window.__app.game.traps.others[ 'robin-1' ] || {} ).c || [] ).length` ) === 1, 'her buoy reaches his game' );

// three days on: alongside it, and he hooks it
await owner.game.evaluate( () => { const a = window.__app, s = a.game.state.crab.strings[ 0 ], b = a.boatCtl, l = s.pots.at( - 1 ); s.T -= 72; for ( const p of s.pots ) p.q = 0.8; b.velocity.set( 0, 0, 0 ); b.throttle = 0; const y = b.getYaw(); b.position.set( l.x + 3.5 * Math.cos( y ), 0.1, l.z - 3.5 * Math.sin( y ) ); } );
await guest.game.waitForTimeout( 4000 );
await until( guest.game, `${ other }.cur.cw && ${ other }.cur.cw[ 10 ] > 0`, 20000 ).catch( () => {} );
const p2 = await stand( - 1.1, 0.6 );
say( /Hook the buoy/.test( p2 || '' ), `at her hauler: "${ p2 }"` );
await press( guest, 'KeyE', 2 );
await until( owner.game, '!! window.__app.game.crab.job', 15000 ).catch( () => {} );
say( /haul/.test( ( await hers() ).job || '' ), `he's hooked it: ${ JSON.stringify( await hers() ) }` );
await until( guest.game, `${ other }.cur.cw && ${ other }.cur.cw[ 4 ] === 4`, 160000 ).catch( () => {} );
const p3 = await stand( - 0.28, - 1.1 );
say( /Sort the pot/.test( p3 || '' ), `the first pot's on her rack: "${ p3 }"` );
await frames( guest.game, 8 );
await shot( guest, 'crab-rack' );
for ( let i = 0; i < 60; i ++ ) {

	if ( ! ( await hers() ).job ) break;
	if ( await guest.game.evaluate( `${ other }.cur.cw && ${ other }.cur.cw[ 4 ] === 4` ) ) await press( guest, 'KeyE', 2 );
	await guest.game.waitForTimeout( 1500 );

}

const s2 = await hers();
say( ! s2.job && ! s2.strings.length && s2.inv > 10, `all of it in, and the catch in her hold: ${ JSON.stringify( s2 ) }` );
say( await guest.game.evaluate( () => ! window.__app.game.state.inventory.some( ( f ) => f.species === 'goldenCrab' ) ), 'and none of it in his' );

// her two hands, on her deck and seen from his
await owner.game.evaluate( () => { const g = window.__app.game; g.state.upgrades.crabHands = 2; g.applyGear(); g.state.emit(); } );
await until( guest.game, `Array.isArray( ${ other }.cur.cp ) && ${ other }.cur.cp.length === 2`, 20000 ).catch( () => {} );
await guest.game.waitForTimeout( 6000 );
const hands = await guest.game.evaluate( `( ( ${ other }.boat.userData.hands || [] ).map( ( h ) => ( { where: h.where, seen: h.root.visible, dressed: !! h.character } ) ) )` );
say( hands.length === 2 && hands.every( ( h ) => h.seen && h.where && h.where.startsWith( 'crab-' ) ), `her two hands on her deck, from his game: ${ JSON.stringify( hands ) }` );
await stand( 0.9, - 2.2 );
await frames( guest.game, 8 );
await shot( guest, 'crab-hands' );
await G.end( 'crab' );
