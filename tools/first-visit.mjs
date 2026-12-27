// (M22) A first visit on a slow compiler (slow-compiler.mjs): how long till it's ready, and whether anything holds the page up after.
// Every program first used in the minutes after has to have been made before ready, or waited for off the stage: any that held the
// page is listed, with what used it, and fails it. On a build:
//   npx vite build && node --import ./tools/on-gpu.mjs --import ./tools/slow-compiler.mjs tools/first-visit.mjs [low mid high] [day night] [s after ready]
//   (SLOW_CPU=7 for the laptop's own pace; SLOW_HOLD=1 for the harsher of the two freezes; DIST=folder for another build)
import http from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SPACES = process.env.ALL_THE_SPACES || fileURLToPath( new URL( '../../all-the-spaces', import.meta.url ) );
const { chromium } = await import( join( SPACES, 'node_modules/playwright/index.mjs' ) );
const args = process.argv.slice( 2 ), pick = ( ...of ) => of.filter( ( x ) => args.includes( x ) );
const tiers = pick( 'low', 'mid', 'high' ), times = pick( 'day', 'night' ), secs = Number( args.find( ( a ) => /^\d+$/.test( a ) ) ) || 120;
const DIST = process.env.DIST || fileURLToPath( new URL( '../dist', import.meta.url ) );
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json' };
const server = http.createServer( ( q, r ) => {

	const file = join( DIST, decodeURIComponent( q.url.split( '?' )[ 0 ] ).replace( /\/$/, '/index.html' ) );
	if ( ! existsSync( file ) ) return r.writeHead( 404 ).end();
	r.writeHead( 200, { 'content-type': TYPES[ extname( file ) ] || 'application/octet-stream' } );
	createReadStream( file ).pipe( r );

} ).listen( 0 );
const FRAME = 250; // ms: a gap between frames that counts (and a hold over 100)
let bad = 0;
for ( const tier of tiers.length ? tiers : [ 'low', 'mid', 'high' ] ) for ( const time of times.length ? times : [ 'day', 'night' ] ) {

	const browser = await chromium.launch( { args: [ '--use-angle=swiftshader' ] } ), page = await browser.newPage( { viewport: { width: 1280, height: 720 } } );
	const errors = [];
	page.on( 'pageerror', ( e ) => errors.push( e.message ) );
	await page.addInitScript( () => {

		const gaps = window.__gaps = [];
		let last = 0;
		const look = () => {

			const now = performance.now();
			if ( last ) gaps.push( [ last, now - last ] );
			last = now;
			requestAnimationFrame( look );

		};
		requestAnimationFrame( look );

	} );
	await page.goto( `http://127.0.0.1:${ server.address().port }/index.html?tier=${ tier }&gpupath&weather=fair&hour=${ time === 'day' ? 10 : 22 }` );
	await page.waitForFunction( () => performance.getEntriesByName( 'load: ready' ).length, null, { timeout: 400000 } );
	await page.waitForTimeout( secs * 1000 );
	const r = await page.evaluate( ( [ FRAME ] ) => {

		const ready = performance.getEntriesByName( 'load: ready' )[ 0 ].startTime, S = window.__slow;
		return {
			ready, programs: S.jobs.length, late: S.jobs.filter( ( j ) => j.at > ready ).length, long: S.jobs.filter( ( j ) => j.at > ready && j.took > 3000 ).map( ( j ) => `${ j.name } ${ ( j.took / 1000 ).toFixed( 1 ) } s` ),
			held: S.held.filter( ( h ) => h.ms > 100 && h.at + h.ms > ready + 50 ).map( ( h ) => `${ h.name } ${ h.ms } ms at ${ ( ( h.at - ready ) / 1000 ).toFixed( 1 ) } s, by ${ h.by }` ),
			gaps: window.__gaps.filter( ( g ) => g[ 0 ] > ready && g[ 1 ] > FRAME ).sort( ( a, b ) => b[ 1 ] - a[ 1 ] ).slice( 0, 3 ).map( ( g ) => `${ Math.round( g[ 1 ] ) } ms at ${ ( ( g[ 0 ] - ready ) / 1000 ).toFixed( 1 ) } s` ),
		};

	}, [ FRAME ] );
	const ok = ! r.held.length && ! r.long.length && ! errors.length;
	bad += ! ok;
	console.log( `${ ok ? 'ok  ' : 'FAIL' } ${ tier } by ${ time }: ready ${ ( r.ready / 1000 ).toFixed( 1 ) } s, ${ r.programs } programs, ${ r.late } of them after; longest gaps between frames after: ${ r.gaps.join( ', ' ) || `none over ${ FRAME } ms` }` );
	for ( const line of [ ...r.held.map( ( h ) => 'held the page: ' + h ), ...r.long.map( ( h ) => 'long, and asked for after ready: ' + h ), ...errors ] ) console.log( '       ' + line );
	await browser.close();

}

server.close();
process.exit( bad ? 1 : 0 );
