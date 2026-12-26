#!/usr/bin/env node
// (M22) Does what stops a spear agree with what's drawn of the wreck? From random places round her and in her, the game's own
// wreck is drawn in its own material (its holes cut by its own shader), each pixel its distance; and the same rays are put to
// the game's own test for the shaft and the sights. A ray disagrees when one's stopped inside the shot's reach and the other
// isn't, or they're stopped more than TOL apart. Rays the reef stops first aren't counted: they aren't the wreck's.
//
//   a dev server on PORT (5314), then   node --import ./tools/on-gpu.mjs tools/wreck/rays.mjs [views (60)] [pixels across (96)]

import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath( new URL( '../..', import.meta.url ) );
const SPACES = process.env.ALL_THE_SPACES || join( ROOT, '../all-the-spaces' );
const { chromium } = await import( join( SPACES, 'node_modules/playwright/index.mjs' ) );
const VIEWS = Number( process.argv[ 2 ] ) || 60, ACROSS = Number( process.argv[ 3 ] ) || 96, PORT = process.env.PORT || 5314;
const browser = await chromium.launch( { args: [ '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist' ] } );
const page = await browser.newPage( { viewport: { width: 640, height: 360 } } );
page.on( 'pageerror', ( e ) => console.log( 'pageerror', e.message.slice( 0, 300 ) ) );
await page.goto( `http://127.0.0.1:${ PORT }/?tier=low&weather=fair&hour=10&gpupath&boat=lobster` );
await page.waitForFunction( () => window.__app && window.__app._started && window.__app.wreck && window.__app.fish, null, { timeout: 600000 } );
await page.evaluate( () => {

	const a = window.__app, p = a.player;
	if ( a.game.guide ) { a.game.guide.seen.intro = true; if ( a.game.guide.open ) a.game.guide.close(); }
	a.settings.timeSpeed = 0;
	p.mode = 'swim';
	p.position.set( - 452, - 1, - 830 );

} );
await page.waitForFunction( () => window.__app.northReef, null, { timeout: 300000 } );
await page.waitForTimeout( 3000 );
const out = await page.evaluate( async ( { VIEWS, ACROSS } ) => {

	const THREE = await import( '/src/engine/index.js' ), { inWreck, toWorld } = await import( '/src/world/wreck/WreckPlan.js' );
	const { groundHit } = await import( '/src/game/Speargun.js' );
	const app = window.__app, R = app.renderer, W = app.wreck, T = app.terrainData;
	let seed = 5;
	const rng = () => ( ( seed = ( seed * 1664525 + 1013904223 ) >>> 0 ) / 4294967296 );
	// (her own material, its colour put out as the distance)
	const bare = new THREE.Scene(), src = W.material, mat = src.clone();
	mat.onBeforeCompile = ( s, r ) => {

		src.onBeforeCompile( s, r );
		s.fragmentShader = s.fragmentShader.replace( /\}\s*$/, '\tgl_FragColor = vec4( length( vViewPosition ), 0.0, 0.0, 1.0 );\n}' );

	};
	mat.customProgramCacheKey = () => 'wreck-distance';
	mat.toneMapped = false;
	const held = W.group.children.filter( ( m ) => m.isMesh );
	for ( const m of held ) { const c = new THREE.Mesh( m.geometry, mat ); c.frustumCulled = false; bare.add( c ); }
	const H = Math.round( ACROSS * 0.75 ), rt = new THREE.WebGLRenderTarget( ACROSS, H, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter } );
	const cam = new THREE.PerspectiveCamera( 70, ACROSS / H, 0.02, 80 );
	const REACH = 6, TOL = 0.12, px = new Float32Array( ACROSS * H * 4 );
	const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
	const floor = ( x, z ) => app.player.groundAt( x, z, a.y + 0.3 );
	const steel = app.steel || null;
	const stop = () => {

		// what the game says stops a shaft going from a to b: [ share of the way, by the wreck or not ]
		const g = groundHit( a, b, floor ), c = steel ? steel.hit( a, b ) : app.colliders.segmentHit( a, b );
		if ( g < c ) {

			const x = a.x + ( b.x - a.x ) * g, y = a.y + ( b.y - a.y ) * g, z = a.z + ( b.z - a.z ) * g;
			return [ g, ! steel && inWreck( x, z, 0.4 ) && T.heightAt( x, z ) < y - 0.35 ];

		}

		return [ c, true ];

	};
	const n = { rays: 0, reef: 0, both: 0, neither: 0, air: 0, through: 0 }, worst = [];
	const was = R.getRenderTarget(), tone = R.toneMapping, gaps = [];
	for ( let v = 0; v < VIEWS; v ++ ) {

		// somewhere round her or in her, in the water, looking anywhere
		const name = rng() < 0.65 ? 'stern' : 'bow', s = name === 'stern' ? [ - 5, 21 ] : [ 14, 43 ];
		const at = toWorld( name, s[ 0 ] + rng() * ( s[ 1 ] - s[ 0 ] ), 0.5 + rng() * 6, ( rng() - 0.5 ) * 14 );
		if ( at[ 1 ] > - 0.4 || at[ 1 ] < floor( at[ 0 ], at[ 2 ] ) + 0.2 && T.heightAt( at[ 0 ], at[ 2 ] ) + 0.4 > at[ 1 ] ) { v --; continue; }
		cam.position.set( ...at );
		if ( steel && ! steel.clear( ...at, 0.1 ) ) { v --; continue; } // (nobody's eye gets this near: the tool's near plane cuts through it)
		const to = toWorld( name, s[ 0 ] + rng() * ( s[ 1 ] - s[ 0 ] ), rng() * 5, ( rng() - 0.5 ) * 7 );
		cam.lookAt( to[ 0 ], to[ 1 ], to[ 2 ] );
		cam.updateMatrixWorld();
		R.setRenderTarget( rt );
		R.setClearColor( 0x000000, 0 );
		R.clear();
		R.render( bare, cam );
		R.readRenderTargetPixels( rt, 0, 0, ACROSS, H, px );
		for ( let j = 1; j < H; j += 3 ) for ( let i = 1; i < ACROSS; i += 3 ) {

			const drawn = px[ ( j * ACROSS + i ) * 4 ] || Infinity;
			d.set( ( i + 0.5 ) / ACROSS * 2 - 1, ( j + 0.5 ) / H * 2 - 1, 0.5 ).unproject( cam ).sub( cam.position ).normalize();
			a.copy( cam.position );
			b.copy( a ).addScaledVector( d, REACH );
			const [ t, hers ] = stop(), said = t * REACH;
			if ( ! hers && Number.isFinite( said ) && said < Math.min( drawn, REACH ) ) { n.reef ++; continue; }
			n.rays ++;
			// (both within the shot's reach, or both past it; at its very end the two are a hair apart, not one stopped)
			const dr = Math.min( drawn, REACH ), sa = Math.min( said, REACH ), gap = Math.abs( dr - sa );
			if ( gap <= TOL ) {

				if ( dr >= REACH && sa >= REACH ) n.neither ++;
				else n.both ++, gaps.push( gap );
				continue;

			}

			if ( sa < dr ) n.air ++;
			else n.through ++;
			if ( worst.length < 400 ) worst.push( { at: a.toArray().map( ( q ) => + q.toFixed( 3 ) ), dir: d.toArray().map( ( q ) => + q.toFixed( 4 ) ), drawn: + drawn.toFixed( 3 ), said: + said.toFixed( 3 ), kind: steel ? steel.at.kind : null } );

		}

	}

	R.setRenderTarget( was );
	R.toneMapping = tone;
	gaps.sort( ( p, q ) => p - q );
	return { n, worst, median: gaps[ gaps.length >> 1 ], p99: gaps[ Math.floor( gaps.length * 0.99 ) ], by: steel ? 'her steel' : 'her boxes and the reef\'s height field' };

}, { VIEWS, ACROSS } );
const { n } = out, bad = n.air + n.through, pc = ( k ) => ( k / n.rays * 100 ).toFixed( 2 ) + '%';
console.log( `by ${ out.by }: ${ n.rays } rays (${ n.reef } more the reef stopped first)` );
console.log( `  agree ${ pc( n.both + n.neither ) }   (stopped by both ${ n.both }, by neither ${ n.neither }; apart by ${ ( out.median * 100 ).toFixed( 2 ) } cm at the median, ${ ( out.p99 * 100 ).toFixed( 2 ) } cm at the 99th)` );
console.log( `  disagree ${ pc( bad ) }   stopped in thin air ${ pc( n.air ) }, through drawn steel ${ pc( n.through ) }` );
if ( process.argv.includes( '--worst' ) ) console.log( out.worst.filter( ( w, k ) => k % 30 === 0 ).map( ( w ) => JSON.stringify( w ) ).join( '\n' ) );
await browser.close();
process.exit( 0 );
