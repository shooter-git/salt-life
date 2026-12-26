// (M22) Two real games (tools/two-players): the villagers, from the clock alone. Robin and Sam see each in the same place, through a
// walk; both talk to the same one at once, each told for what they've got; and the crawfish's season is the same for both.
//   pnpm dev, then   node --import ./tools/on-gpu.mjs tools/two-players/villagers.mjs [dir for screenshots] [port]
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join( dirname( fileURLToPath( import.meta.url ) ), '../..' );
const PW = process.env.PLAYWRIGHT || join( ROOT, '../all-the-spaces/node_modules/playwright/index.mjs' );
const { chromium } = await import( PW );
const [ out = 'qa-output', PORT = '5189' ] = process.argv.slice( 2 );
const browser = await chromium.launch( { args: [ '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist' ] } );
const ctx = await browser.newContext( { viewport: { width: 640, height: 400 } } );
let problems = 0;
const say = ( ok, what ) => {

	console.log( ( ok ? 'ok   ' : 'FAIL ' ) + what );
	if ( ! ok ) problems ++;

};

const group = `folk-${ Date.now() }`;
const open = async ( name, boat ) => {

	const page = await ctx.newPage();
	page.on( 'pageerror', ( e ) => { problems ++; console.log( name, 'PAGEERROR', e.message.slice( 0, 300 ) ); } );
	await page.goto( `http://127.0.0.1:${ PORT }/tools/two-players/?name=${ name }&id=${ name.toLowerCase() }-1&tier=low&group=${ group }&src=${ encodeURIComponent( `/?gpupath&weather=fair&hour=9.7&boat=${ boat }` ) }` );
	const f = () => page.frames().find( ( x ) => x !== page.mainFrame() );
	for ( let i = 0; i < 500; i ++ ) {

		if ( await f().evaluate( () => !! ( window.__app && window.__app._started && window.__app._peopleIn ) ).catch( () => false ) ) break;
		await page.waitForTimeout( 1000 );

	}

	await f().evaluate( () => { const g = window.__app.game; g.guide.seen.intro = true; if ( g.guide.open ) g.guide.close(); g.guide._wait = - 1; } );
	return { page, game: f() };

};

const robin = await open( 'Robin', 'lobster' ), sam = await open( 'Sam', 'kayak' );
const both = ( fn, arg ) => Promise.all( [ robin, sam ].map( ( p ) => p.game.evaluate( fn, arg ) ) );
await robin.game.evaluate( () => window.__app.together.setClock( 8.65, 3, 0.01 ) );
await robin.page.waitForTimeout( 3000 );

// where each is, by each one's own frame, with the hour it was at (a tab behind another draws seldom: compared at the same hour)
const at = await both( async () => {

	const { everyone } = await import( '/src/game/Villagers.js' ), a = window.__app, list = [];
	for ( let i = 0; i < 12; i ++ ) { await new Promise( ( r ) => setTimeout( r, 500 ) ); const c = a.game.folk._clock, w = everyone( c.hour, c.day ); list.push( [ c.hour, c.day, ...Object.values( w ).flatMap( ( q ) => [ q.x, q.z, q.doing ] ) ] ); }
	return { list, now: a.settings.timeOfDay, day: a.settings.day, t: Date.now() };

} );
say( at[ 0 ].day === 3 && at[ 1 ].day === 3 && Math.abs( at[ 0 ].now - at[ 1 ].now - ( at[ 0 ].t - at[ 1 ].t ) / 1000 * 0.01 ) < 0.02, `one clock: ${ at[ 0 ].now.toFixed( 3 ) } and ${ at[ 1 ].now.toFixed( 3 ) } on day 3` );
const near = ( L, h ) => L.reduce( ( a, b ) => ( Math.abs( b[ 0 ] - h ) < Math.abs( a[ 0 ] - h ) ? b : a ) );
let worst = 0;
for ( const r of at[ 0 ].list ) { const s = near( at[ 1 ].list, r[ 0 ] ); for ( let i = 2; i < r.length; i += 3 ) worst = Math.max( worst, Math.hypot( r[ i ] - s[ i ], r[ i + 1 ] - s[ i + 1 ] ) - Math.abs( r[ 0 ] - s[ 0 ] ) * 100 * 1.3 ); }
say( worst < 0.3 && at[ 0 ].list.some( ( r ) => r.includes( 'walk' ) ), `everyone in the same place for both, one of them walking (${ Math.max( 0, worst ).toFixed( 2 ) } m apart at most, for the hour)` );

// both up to Inez, one each end of her counter, and both ask
await robin.game.evaluate( () => window.__app.together.setClock( 10, 3, 0 ) );
await robin.page.waitForTimeout( 2500 );
const talk = async ( p, x ) => {

	await p.page.bringToFront();
	await p.game.evaluate( async ( x ) => {

		const a = window.__app, P = a.player, z = - 111.4;
		P.position.set( x, P.groundAt( x, z, 5 ), z );
		P.yaw = Math.atan2( - ( 40.4 - x ), - ( - 114.1 - z ) );
		P.pitch = - 0.1;
		for ( let i = 0; i < 300 && ! a.game.folk.byId.inez.character; i ++ ) await new Promise( ( r ) => setTimeout( r, 100 ) );

	}, x );
	await p.page.waitForTimeout( 1500 );
	const press = async ( key ) => { await p.page.keyboard.down( key ); await p.page.waitForTimeout( 150 ); await p.page.keyboard.up( key ); };
	await p.game.evaluate( () => { window.focus(); document.body.focus(); } );
	await press( 'KeyE' );
	await p.page.waitForTimeout( 800 );
	await press( 'Digit1' );
	await p.page.waitForTimeout( 800 );

};
await talk( robin, 39.6 );
await talk( sam, 41.6 );
const told = await both( () => { const a = window.__app, h = a.game.hud; return { open: h.standOpen && h.vendor.id, line: a.game.folk.byId.inez.line, yd: a.game.yearDay, back: a.game.folk._back.inez }; } );
if ( ! told.every( ( t ) => t.open ) ) console.log( '    ', JSON.stringify( await both( () => { const a = window.__app, P = a.player; return { prompt: P.prompt && P.prompt.text, me: P.position.toArray(), at: a.game.folk.at.inez, on: a.input.enabled, seen: a.game.folk.byId.inez.root.visible }; } ) ) );
say( told.every( ( t ) => t.open === 'inez' && t.line ), `both talking to Inez at once: "${ told[ 0 ].line }" and "${ told[ 1 ].line }"` );
say( told[ 0 ].yd === 3 && told[ 1 ].yd === 3, 'the same day of the year for both' );
for ( const [ p, n ] of [ [ robin, 'robin' ], [ sam, 'sam' ] ] ) { await p.page.bringToFront(); await p.page.waitForTimeout( 600 ); await p.page.screenshot( { path: `${ out }/folk-${ n }.jpg`, type: 'jpeg', quality: 75 } ); }
await browser.close();
console.log( problems ? `${ problems } problem(s)` : 'all well' );
process.exit( problems ? 1 : 0 );
