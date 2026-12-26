#!/usr/bin/env node
// (M22) The wreck dived as a player would, in the real game: in the water beside the boat, down to her stern, a shot into her
// plating, a fish stalked and taken with the bands loaded again by hand, up for air when it's wanted, in at the break and out
// by an opening, kicked straight at her side, and back to the boat. By the game's own keys and clicks (W, Shift, Space, C, R, the
// mouse's button); only the look's turned for it, as a mouse would. Says what happened at each step, and keeps pictures.
//
//   a dev server on PORT (5314), then   node --import ./tools/on-gpu.mjs tools/wreck/dive.mjs <out dir> [tier] [hour]

import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath( new URL( '../..', import.meta.url ) );
const SPACES = process.env.ALL_THE_SPACES || join( ROOT, '../all-the-spaces' );
const { chromium } = await import( join( SPACES, 'node_modules/playwright/index.mjs' ) );
const { toWorld, toShip, OPENINGS } = await import( '../../src/world/wreck/WreckPlan.js' );
const [ OUT = join( ROOT, 'qa-output/wreck' ), TIER = 'high', HOUR = '10' ] = process.argv.slice( 2 ), PORT = process.env.PORT || 5314;
mkdirSync( OUT, { recursive: true } );
const browser = await chromium.launch( { args: [ '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required' ] } );
const page = await browser.newPage( { viewport: { width: 1280, height: 720 } } );
let failed = 0;
const say = ( ok, what ) => { if ( ! ok ) failed ++; console.log( ( ok ? 'ok   ' : 'FAIL ' ) + what ); }, note = ( what ) => console.log( `     ${ what }` );
page.on( 'pageerror', ( e ) => say( false, 'pageerror ' + e.message.slice( 0, 200 ) + ( e.stack || '' ).split( '\n' ).slice( 1, 4 ).join( ' ' ).slice( 0, 400 ) ) );
page.on( 'console', ( m ) => { if ( m.type() === 'error' && ! /Failed to load/.test( m.text() ) ) say( false, 'console ' + m.text().slice( 0, 300 ) ); } );
await page.goto( `http://127.0.0.1:${ PORT }/?tier=${ TIER }&weather=fair&hour=${ HOUR }&fullsea&gpupath&boat=lobster` );
await page.waitForFunction( () => window.__app && window.__app._started && window.__app.fish && window.__app.wreck, null, { timeout: 600000 } );
const beside = toWorld( 'stern', - 20, 0, - 15 );
await page.evaluate( ( { at, hour } ) => {

	const a = window.__app, g = a.game, p = a.player, b = a.boatCtl;
	if ( g.guide ) { g.guide.seen.intro = true; if ( g.guide.open ) g.guide.close(); g.guide.update = () => {}; }
	a.together.setClock( hour, a.settings.day, 0.0001 );
	g.state.upgrades.speargun = 1;
	g.applyGear();
	// (her boat anchored off the stern, and you in the water by her)
	b.moored = false;
	b.position.set( at[ 0 ], b.position.y, at[ 2 ] );
	b.velocity.set( 0, 0, 0 );
	if ( ! b.anchor && b.dropAnchor ) b.dropAnchor();
	p.mode = 'swim';
	p.position.set( at[ 0 ] + 4, 0, at[ 2 ] + 3 );
	p.velocity.set( 0, 0, 0 );
	const D = window.__dive = { said: [], to: null, at: null, look: null, near: Infinity, through: 0, was: null };
	const toast = g.toast.bind( g ), hear = a.audio.spearHit.bind( a.audio );
	g.toast = ( m, ...r ) => { D.said.push( m ); return toast( m, ...r ); };
	a.audio.spearHit = ( w ) => { D.said.push( `(${ w })` ); return hear( w ); };
	const up = p.update, V = a.camera.position.constructor, q = new V(), w = new V();
	p.update = function ( dt ) {

		// (the look eased toward what's wanted, as a hand on a mouse: 2.6 rad/s at the most)
		const t = D.look ? D.look() : D.to;
		if ( t ) {

			q.set( t[ 0 ], t[ 1 ], t[ 2 ] ).sub( a.camera.position );
			const yaw = Math.atan2( - q.x, - q.z ), pitch = Math.atan2( q.y, Math.hypot( q.x, q.z ) ), k = 2.6 * dt;
			let d = ( yaw - this.yaw ) % ( Math.PI * 2 );
			if ( d > Math.PI ) d -= Math.PI * 2;
			if ( d < - Math.PI ) d += Math.PI * 2;
			this.yaw += Math.max( - k, Math.min( k, d ) );
			this.pitch += Math.max( - k, Math.min( k, pitch - this.pitch ) );
			D.near = q.length();

		}

		w.copy( a.camera.position );
		const r = up.call( this, dt );
		// (through a plate, ever?)
		if ( a.steel && this.mode === 'swim' && this.blackout !== 1 && w.distanceTo( a.camera.position ) < 1 && a.steel.hit( w, a.camera.position ) < 1 ) D.through ++;
		return r;

	};

}, { at: beside, hour: + HOUR } );
const D = ( f, x ) => page.evaluate( f, x ), wait = ( ms ) => page.waitForTimeout( ms ), shot = async ( n ) => { await page.screenshot( { path: join( OUT, `dive-${ TIER }-${ HOUR }-${ n }.png` ) } ); };
const state = () => D( () => { const a = window.__app, p = a.player, g = a.game; return { breath: p.breath, max: p.breathMax, under: p.under, y: p.position.y, near: window.__dive.near, gun: g.gun.state, aim: g.aim && { label: g.aim.label, grade: g.aim.grade, wall: g.aim.wall, rule: g.aim.rule, dist: g.aim.dist }, speared: g.speared && { id: g.speared.id, kg: g.speared.kg, card: !! g.speared.card }, fight: g.spearFight && { t: g.spearFight.tension, surge: g.spearFight.surge }, light: a.localLights.flashlight.on, said: window.__dive.said.splice( 0 ), mode: p.mode }; } );
const down = new Set(), key = async ( k, on ) => { if ( on === down.has( k ) ) return; if ( on ) down.add( k ); else down.delete( k ); await page.keyboard[ on ? 'down' : 'up' ]( k ); };
const heard = [], tell = ( s ) => { for ( const m of s.said ) { heard.push( m ); note( `"${ m }"` ); } };
const breathe = async ( s ) => {

	// up for air, as anyone must, and down again
	if ( s.breath > 13 || ! s.under ) return;
	await key( 'KeyW', false );
	await key( 'ShiftLeft', false );
	await key( 'Space', true );
	for ( let k = 0; k < 200; k ++ ) { await wait( 100 ); s = await state(); tell( s ); if ( ! s.under && s.breath > s.max * 0.95 ) break; }
	await key( 'Space', false );

};
const swim = async ( to, { reach = 1, fast = false, limit = 60 } = {} ) => {

	await D( ( to ) => { window.__dive.look = null; window.__dive.to = to; }, to );
	const t0 = Date.now();
	for ( ;; ) {

		const s = await state();
		tell( s );
		if ( s.near < reach ) break;
		if ( ( Date.now() - t0 ) / 1000 > limit ) { await key( 'KeyW', false ); return false; }
		await breathe( s );
		await key( 'ShiftLeft', fast );
		await key( 'KeyW', true );
		await wait( 80 );

	}

	await key( 'KeyW', false );
	await key( 'ShiftLeft', false );
	return true;

};
const click = async ( ms = 70 ) => { await page.mouse.down(); await wait( ms ); await page.mouse.up(); };

await page.mouse.move( 640, 360 );
await click();
await wait( 4000 );
await shot( '1-by-the-boat' );
say( await swim( toWorld( 'stern', - 6.5, 3, - 7 ), { reach: 1.5, limit: 90 } ), 'from the boat down to her stern' );
await wait( 600 );
await shot( '2-her-stern' );
let s = await state();
if ( + HOUR > 19 || + HOUR < 5 ) say( s.light, 'your light\'s on, down there in the dark' );
await page.keyboard.press( 'KeyR' );
await wait( 1200 );
// ---- a shot into her plating
await swim( toWorld( 'stern', 9.8, 3, - 7 ), { reach: 0.8 } );
await D( ( to ) => { window.__dive.to = to; }, toWorld( 'stern', 9.6, 3.1, - 3.6 ) );
await wait( 1500 );
heard.length = 0;
await click();
await wait( 180 );
await shot( '3-into-the-steel' );
await wait( 700 );
tell( await state() );
say( heard.includes( '(steel)' ), 'a shot at her side rings on the steel, and stops there' );
const load = async () => {

	for ( let k = 0; k < 120; k ++ ) { s = await state(); tell( s ); if ( s.gun === 'empty' ) break; if ( s.gun === 'loaded' ) return true; await wait( 100 ); }
	await page.mouse.down();
	for ( let k = 0; k < 60; k ++ ) { await wait( 100 ); s = await state(); if ( s.gun === 'loaded' ) break; }
	await page.mouse.up();
	return ( await state() ).gun === 'loaded';

};
say( await load(), 'the shaft hauled in and the bands drawn back, held' );
// ---- a fish stalked: the nearest of the wreck's own you may take
let got = null, best = Infinity;
for ( let tries = 0; tries < 6 && ! got; tries ++ ) {

	await D( () => {

		const a = window.__app, F = a.fish, c = a.camera.position;
		let b = null, bd = Infinity;
		for ( const g of F.groups ) if ( g.route && g.sp.name !== 'goliathGrouper' ) for ( let k = 0; k < g.count; k ++ ) {

			const i = g.offset + k;
			if ( F.held[ i ] || ! a.game.legal( i ) ) continue;
			const p = c.clone().set( F.pos[ i * 3 ], F.pos[ i * 3 + 1 ], F.pos[ i * 3 + 2 ] ), d = p.distanceTo( c ) + ( a.steel.hit( c, p ) < 1 ? 12 : 0 ) + ( g.way.state === 'cover' ? 6 : 0 );
			if ( d < bd ) { bd = d; b = i; }

		}

		window.__dive.fish = b;
		window.__dive.look = () => ( b === null ? null : [ F.pos[ b * 3 ], F.pos[ b * 3 + 1 ], F.pos[ b * 3 + 2 ] ] );

	} );
	const t0 = Date.now();
	for ( ;; ) {

		s = await state();
		tell( s );
		await breathe( s );
		if ( s.aim && s.aim.rule === 'ok' && ! s.aim.wall && ( s.aim.grade === 'close' || s.aim.grade === 'good' ) ) break;
		if ( Date.now() - t0 > 40000 ) break;
		// (slowly: with the gun out it's a stalk)
		await key( 'KeyW', s.near > 1.6 );
		await wait( 60 );

	}

	await key( 'KeyW', false );
	if ( ! s.aim || s.aim.rule !== 'ok' ) continue;
	best = Math.min( best, s.aim.dist );
	note( `in the sights: ${ s.aim.label }, ${ s.aim.dist.toFixed( 1 ) } m, ${ s.aim.grade }` );
	if ( tries === 0 ) await shot( '4-stalked' );
	heard.length = 0;
	await click();
	let held = false;
	for ( let k = 0; k < 450; k ++ ) {

		await wait( 80 );
		s = await state();
		tell( s );
		if ( k === 5 ) await shot( `5-shot-${ tries }` );
		if ( s.speared && s.speared.card ) { got = s.speared; break; }
		if ( s.fight ) { const pull = s.fight.t < 0.6 && s.fight.surge < 0.6; if ( pull !== held ) { held = pull; await page.mouse[ pull ? 'down' : 'up' ](); } } else if ( held ) { held = false; await page.mouse.up(); }
		if ( s.gun === 'empty' ) break;

	}

	if ( held ) await page.mouse.up();
	if ( got ) break;
	await load();

}

say( !! got, got ? `taken: ${ got.id }, ${ got.kg.toFixed( 1 ) } kg` : `no fish taken in six tries (the nearest in the sights ${ best.toFixed( 1 ) } m)` );
await wait( 800 );
await shot( '6-the-card' );
await click();
await wait( 600 );
await D( () => { window.__dive.look = null; } );
await page.keyboard.press( 'KeyR' );
const air = async () => {

	// (a full breath before going inside her)
	await key( 'Space', true );
	for ( let k = 0; k < 250; k ++ ) { await wait( 100 ); s = await state(); tell( s ); if ( ! s.under && s.breath > s.max * 0.95 ) break; }
	await key( 'Space', false );

};
await air();
// ---- in at the break, through the hold, out by the opening in her port side
await swim( toWorld( 'stern', 14, 3, - 9 ), { reach: 1.5 } );
await swim( toWorld( 'stern', 20.4, 1.5, - 5 ), { reach: 0.6, limit: 20 } );
await swim( toWorld( 'stern', 20, 1.3, - 2.4 ), { reach: 0.6, limit: 12 } );
note( `by the break, at ${ toShip( 'stern', ...await D( () => window.__app.camera.position.toArray() ) ).map( ( v ) => v.toFixed( 1 ) ) }` );
await swim( toWorld( 'stern', 18, 1.5, - 0.8 ), { reach: 0.7, limit: 20 } );
const inHold = await swim( toWorld( 'stern', 13, 1.8, - 0.6 ), { reach: 0.7, limit: 25 } );
await shot( '7-in-the-hold' );
const inside = ( await D( ( [ a, b ] ) => { const S = window.__app.steel, c = window.__app.camera.position; return [ a, b ].filter( ( q ) => S.hit( c, c.clone().set( ...q ) ) < 1 ).length; }, [ toWorld( 'stern', 13, 2, 9 ), toWorld( 'stern', 4, 2, 0 ) ] ) ) === 2;
const outAgain = await swim( toWorld( 'stern', 12.6, 2.4, - 5.6 ), { reach: 0.7, limit: 25 } );
say( inHold && inside && outAgain, 'in at the break, into her hold, and out by the opening in her side' );
// ---- kicked straight at her plating
await swim( toWorld( 'stern', 9.8, 3, - 6.6 ), { reach: 0.6 } );
await swim( toWorld( 'stern', 9.8, 3, 0 ), { reach: 0.5, fast: true, limit: 3 } );
const q = toShip( 'stern', ...await D( () => window.__app.camera.position.toArray() ) ), by = OPENINGS.find( ( o ) => o.piece === 'stern' && o.side < 0 && Math.abs( o.x - q[ 0 ] ) < 2.6 );
say( q[ 2 ] < - 3.5 || !! by, q[ 2 ] < - 3.5 ? `kicked hard at her side: still outside her (${ q[ 2 ].toFixed( 1 ) } m off her middle)` : `kicked hard at her side, along it, and in by the opening there (at ${ q[ 0 ].toFixed( 1 ) } m)` );
await swim( toWorld( 'stern', by ? by.x : 9.8, by ? by.y : 3, - 7 ), { reach: 0.8, limit: 12 } );
// ---- and back: up the way you came, to the boat
const back = await D( () => { const b = window.__app.boatCtl.position; return [ b.x, - 0.4, b.z ]; } );
say( await swim( back, { reach: 5, limit: 90 } ), 'back at the boat' );
await shot( '8-back' );
const end = await D( () => ( { through: window.__dive.through, catch: window.__app.game.state.lastCatch && window.__app.game.state.lastCatch.species } ) );
say( end.through === 0, `through her steel: ${ end.through } times in the whole dive` );
await browser.close();
console.log( failed ? `${ failed } failed` : 'all as it should be' );
process.exit( failed ? 1 : 0 );
