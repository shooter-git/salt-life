// (M22) The wreck dived by two: a fish speared there by one, as the other's game has it: the gun in their hands, the shaft out
// and the fish on it, the word of the catch; both games' fish laid out alike about her, and her steel the same to both.
//   tools/render-slot.sh node --import ./tools/on-gpu.mjs tools/two-players/wreck.mjs [dir] [port]
import { OTHER as other, start } from './lib.mjs';
import { toWorld } from '../../src/world/wreck/WreckPlan.js';
const [ out = 'qa-output', PORT = '5314' ] = process.argv.slice( 2 );
const G = await start( { out, port: PORT, drawing: true } );
const { say, note, until, frames, shot } = G;
const robin = await G.open( 'Robin', 'lobster' ), sam = await G.open( 'Sam', 'lobster' );
for ( const w of [ robin, sam ] ) await w.game.evaluate( ( at ) => {

	const a = window.__app, p = a.player, g = a.game;
	g.state.upgrades.speargun = 2;
	g.applyGear();
	window.__keepDrawing = true;
	window.__said = [];
	const t = g.toast.bind( g );
	g.toast = ( m, ...r ) => { window.__said.push( m ); return t( m, ...r ); };
	const up = p.update;
	window.__at = at;
	p.update = function ( dt ) { if ( window.__at ) { this.position.set( ...window.__at ); this.velocity.set( 0, 0, 0 ); this.breath = this.breathMax; } return up.call( this, dt ); };
	p.mode = 'swim';
	p.floating = false;
	p.position.set( ...at );

}, w === robin ? toWorld( 'stern', 12.4, 2.8, - 9.2 ) : toWorld( 'stern', 8.6, 2.4, - 12 ) );
await until( robin.game, 'window.__app.steel && window.__app.fish && window.__app.puffs' );
await until( sam.game, 'window.__app.steel && window.__app.fish && window.__app.puffs' );
const like = await Promise.all( [ robin, sam ].map( ( w ) => w.game.evaluate( () => { const a = window.__app, F = a.fish; return { sizes: F.groups.filter( ( g ) => g.route ).map( ( g ) => g.sp.name + F.size[ g.offset ].toFixed( 4 ) ).join(), steel: a.steel.I.length + ':' + a.steel.P.reduce( ( s, v ) => s + v, 0 ).toFixed( 1 ) }; } ) ) );
say( like[ 0 ].sizes === like[ 1 ].sizes, 'the same fish live about her on both games' );
say( like[ 0 ].steel === like[ 1 ].steel, 'and the same steel stops a shaft on both' );
await until( sam.game, `${ other } && ${ other }.cur && ${ other }.cur.mode === 'swim'` );
// Sam looks at Robin; Robin takes the gun out and shoots the grouper that holds alongside
const face = ( w, to ) => w.game.evaluate( ( to ) => { const p = window.__app.player, c = window.__app.camera.position, dx = to[ 0 ] - c.x, dy = to[ 1 ] - c.y, dz = to[ 2 ] - c.z; p.yaw = Math.atan2( - dx, - dz ); p.pitch = Math.atan2( dy, Math.hypot( dx, dz ) ); }, to );
await face( sam, toWorld( 'stern', 12.4, 2.6, - 7.6 ) );
await robin.page.evaluate( () => document.querySelector( 'iframe' ).contentWindow.focus() );
await G.press( robin, 'KeyR', 4 );
await until( sam.game, `${ other }.cur.gun > 0` );
say( true, 'Robin\'s speargun out, seen in Robin\'s hands on Sam\'s game' );
await robin.game.evaluate( () => {

	// (the grouper alongside, brought into the sights, and the trigger pulled)
	const a = window.__app, F = a.fish, g = a.game, q = F.groups.find( ( q ) => q.route === 'hold' ), i = q.offset;
	F.size[ i ] = 0.65; // (one that comes straight in)
	q.way.state = 'hold';
	q.way.t = 60;
	window.__try = setInterval( () => {

		if ( g.speared || g.gun.state !== 'loaded' ) return;
		const c = a.camera.position, x = F.pos[ i * 3 ] - c.x, y = F.pos[ i * 3 + 1 ] - c.y, z = F.pos[ i * 3 + 2 ] - c.z;
		a.player.yaw = Math.atan2( - x, - z );
		a.player.pitch = Math.atan2( y, Math.hypot( x, z ) );
		if ( g.aim && g.aim.rule === 'ok' && ! g.aim.wall ) g.gun.fire( c.clone().set( F.pos[ i * 3 ], F.pos[ i * 3 + 1 ], F.pos[ i * 3 + 2 ] ) );

	}, 50 );

} );
await until( robin.game, 'window.__app.game.speared', 60000 ).catch( () => {} );
const id = await robin.game.evaluate( () => { clearInterval( window.__try ); const s = window.__app.game.speared; return s && s.id; } );
say( !! id, `Robin's shaft is through a fish (${ id })` );
await frames( sam.game, 4 );
const seen = await sam.game.evaluate( ( o ) => { const c = eval( o ), S = c.spear; return { gun: c.cur.gun, shaft: !! ( S && S.shaft && S.shaft.visible ), keys: S ? Object.keys( S ) : [] }; }, other );
note( JSON.stringify( seen ) );
say( seen.shaft, 'and Sam sees the shaft out on its line' );
await shot( sam, 'wreck-sam-sees' );
await until( robin.game, 'window.__app.game.speared && window.__app.game.speared.card || ! window.__app.game.speared', 90000 );
await robin.game.evaluate( () => { const g = window.__app.game; if ( g.speared && g.speared.card ) g.finishSpeared(); } );
note( `Robin: ${ await robin.game.evaluate( () => window.__said.slice( - 4 ).join( ' | ' ) + ' caught ' + JSON.stringify( ( window.__app.game.state.lastCatch || {} ).species || null ) ) }` );
await until( sam.game, `window.__said.some( ( m ) => /speared/.test( m ) )`, 30000 ).catch( () => {} );
const told = await sam.game.evaluate( () => window.__said.join( ' | ' ) );
say( /speared/.test( told ), `Sam's told of it: ${ told.slice( - 160 ) }` );
await G.end( 'wreck' );
