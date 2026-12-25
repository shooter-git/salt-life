// (M22) The boat you leave out there (docs/m22/harbour.md): a sportfisher left off the wreck at night "at anchor" was on the reef
// by dawn, because she'd no anchor and nothing said so. Here: what holds her as you leave her helm, go over her side or are
// handed her back by the mate, what's said when nothing does, that what's said is so (where she touches and when, on the real
// hull in the real sea), and that at anchor she stays where she was left through a tide's worth of wind.
//
//   node test/anchored.mjs
import { register } from 'node:module';
import { readFileSync } from 'node:fs';
register( 'data:text/javascript,' + encodeURIComponent( `
export async function resolve( specifier, context, next ) {
	if ( specifier === '@allthespaces/portal/three' ) return { url: 'data:text/javascript,export const gltfLoader = {};', shortCircuit: true };
	return next( specifier, context );
}` ) );
globalThis.window = globalThis.window || { devicePixelRatio: 1 };
const { loadBoat, BOATS } = await import( '../src/world/boat/Boats.js' );
const { BoatController, RODE_SLACK } = await import( '../src/player/BoatController.js' );
const { Vector3 } = await import( '../src/engine/index.js' );
const { G } = await import( '../src/core/Globals.js' );
const { TerrainData } = await import( '../src/world/TerrainData.js' );
const { decodeIsland } = await import( '../src/world/terrain/IslandDecode.js' );
const { Waves } = await import( '../src/ocean/Waves.js' );
const { WaterQuery } = await import( '../src/ocean/WaterQuery.js' );
const { WORLD } = await import( '../src/world/WorldLayout.js' );
const { Game } = await import( '../src/game/Game.js' );
const { Mate } = await import( '../src/game/rigs/Mate.js' );
const { AnchorWatch, adriftSaid, driftAhead, looseSaid, lowAhead, minutesSaid, shoalest, swingClear } = await import( '../src/game/AnchorWatch.js' );
const { TIDE_LOWEST, tideAt } = await import( '../src/game/IslandClock.js' );
const { gearStats, defaultUpgrades } = await import( '../src/game/Gear.js' );
const { ABLE } = await import( '../src/game/Seaworthy.js' );

let failed = 0;
const ok = ( c, s ) => {

	console.log( ( c ? 'ok   ' : 'FAIL ' ) + s );
	if ( ! c ) failed ++;

};

// ---- the rules
{

	let worst = 0;
	for ( let T = 0; T < 24 * 40; T += 7.3 ) for ( let t = T; t < T + 25; t += 0.25 ) worst = Math.max( worst, lowAhead( T ) - tideAt( t ) );
	ok( worst < 1e-3 && lowAhead( 100 ) >= TIDE_LOWEST, `the lowest of the day ahead is the lowest there is in it (${ worst.toFixed( 5 ) } m)` );
	const bank = ( x, z ) => ( Math.hypot( x - 12, z ) < 3 ? - 1 : - 10 );
	ok( shoalest( 0, 0, 8, bank ) === - 10 && shoalest( 0, 0, 15, bank ) === - 1, 'a bank 9 m off is in reach at 15 m of swing, not at 8' );
	ok( swingClear( { x: 0, z: 0, reach: 8, heightAt: bank, low: - 0.5, draught: 1.4 } ) > 7 && swingClear( { x: 0, z: 0, reach: 15, heightAt: bank, low: - 0.5, draught: 1.4 } ) < 0, 'and she\'d touch on it' );
	const shelf = ( x ) => Math.max( 0, 10 - 0.1 * x ), a = driftAhead( { x: 0, z: 0, toX: 1, toZ: 0, speed: 0.5, draught: 1.4, depthAt: shelf } );
	ok( a && Math.abs( a.metres - 83 ) < 5 && Math.abs( a.seconds - a.metres / 0.5 ) < 1e-6, `drifting up a slope: she'd touch ${ a.metres } m on, in ${ a.seconds } s` );
	ok( driftAhead( { x: 0, z: 0, toX: - 1, toZ: 0, speed: 0.5, draught: 1.4, depthAt: shelf } ) === null && driftAhead( { x: 0, z: 0, toX: 1, toZ: 0, speed: 0, draught: 1.4, depthAt: shelf } ) === null, 'not off it, nor in no wind' );
	ok( minutesSaid( 240 ) === 'in about 4 minutes' && minutesSaid( 60 ) === 'in a minute or so' && minutesSaid( 20 ) === 'any moment', 'how long, as it\'s said' );
	ok( looseSaid( 'none', { seconds: 240 } ) === 'No anchor aboard her · she\'ll drift onto the shallows in about 4 minutes' && /slowly off with the wind$/.test( looseSaid( 'sock', null ) ) && /^Her lines are out/.test( looseSaid( 'lines', null ) ), `said: "${ looseSaid( 'none', { seconds: 240 } ) }"` );

}

// ---- each thing said once, and again only once it's been put right
{

	const w = new AnchorWatch(), said = [], run = ( s, n = 3 ) => {

		for ( let i = 0; i < n * 60; i ++ ) {

			const r = w.update( 1 / 60, { due: false, home: false, off: false, left: false, metres: 0, aground: false, why: 'none', ahead: () => null, ...s } );
			if ( r ) said.push( r.text );

		}

		return said.splice( 0 );

	};

	ok( run( { loose: false } ).length === 0, 'held, nothing\'s said' );
	ok( run( { loose: true } ).length === 0, 'adrift with you aboard and no ground downwind, nothing' );
	const far = () => ( { metres: 120, seconds: 240 } ), near = () => ( { metres: 40, seconds: 80 } );
	const a = run( { loose: true, ahead: far }, 8 ), b = run( { loose: true, ahead: near }, 8 ), c = run( { loose: true, aground: true }, 8 );
	ok( a.length === 1 && a[ 0 ] === adriftSaid( 1, far() ) && b.length === 1 && /take her helm$/.test( b[ 0 ] ) && c.length === 1 && /aground/.test( c[ 0 ] ), `told ahead, again near, and as she touches: "${ a[ 0 ] }", "${ b[ 0 ] }", "${ c[ 0 ] }"` );
	run( { loose: false } );
	const over = run( { loose: true, off: true, ahead: far }, 1 );
	ok( over.length === 1 && over[ 0 ] === looseSaid( 'none', far() ), `over her side: "${ over[ 0 ] }"` );
	const gone = [ 20, 70, 90, 220, 400 ].map( ( metres ) => run( { loose: true, off: true, metres, ahead: far }, 4 ) );
	ok( gone.map( ( g ) => g.length ).join() === '0,1,0,1,0' && /230 ft away$/.test( gone[ 1 ][ 0 ] ), `and as she leaves you behind, at 60 m and at 200: "${ gone[ 1 ][ 0 ] }"` );
	run( { loose: false } );
	run( { loose: false, home: true } );
	ok( run( { loose: true, left: true }, 1 / 60 ).length === 1 && run( { loose: true, left: true }, 1 / 60 ).length === 0, 'off her helm with no anchor aboard: once an outing' );
	run( { loose: false } );
	ok( run( { loose: true, off: true, aground: true }, 1 ).length === 0, 'run onto the sand to step ashore, nothing\'s said of it' );
	// (her anchor on its way down as you go over her side: it's not said till it hasn't held)
	w.reset();
	run( { loose: true } );
	ok( run( { loose: true, off: true, due: true }, 1 ).length === 0 && run( { loose: true, off: true, why: 'deep' }, 1 )[ 0 ].startsWith( 'Too deep for her anchor' ), 'while her anchor\'s going down it waits, then says why it didn\'t' );

}

// ---- the real game's own: her anchor as you leave her, off the wreck at the windward reef
const terrain = new TerrainData( 7, decodeIsland( new Uint8Array( readFileSync( new URL( '../public/world/island.bin', import.meta.url ) ) ) ) );
const R = WORLD.northReef.center, FPS = 30, dt = 1 / FPS;
G.seaLevel.value = 0;
G.windSpeed.value = 7;
const waves = new Waves( { tier: 'low', terrain } );
waves.setWindDir( G.windDir.value, { x: R.x, z: R.z } );
waves.setSea( 1, 1 );

// a boat out there with you at her helm, and as much of the game as her anchor asks
async function outThere( id, dx, dz, { upgrades = {}, lines = false } = {} ) {

	const model = await loadBoat( id, 'low' ), query = new WaterQuery( waves, terrain ), b = new BoatController( { model, query, terrain, colliders: null } );
	b.position.set( R.x + dx, 0, R.z + dz );
	b.quaternion.setFromAxisAngle( new Vector3( 0, 1, 0 ), id === 'sportfisher' ? Math.PI / 2 : 0 ); // (which way she lies to start with decides which way she works along the wind)
	b.moored = false;
	b.beached = false;
	b.driven = true;
	const said = [], app = { boatCtl: b, boat: model, terrainData: terrain, settings: { day: 3, timeOfDay: 21 }, player: { mode: 'boat', riding: false, boat: b, position: new Vector3() } };
	const g = Object.assign( Object.create( Game.prototype ), {
		app, rigs: { linesOut: lines }, daysOut: { sea: 1, sockPoint: ( v ) => v }, hud: { toast: ( t ) => said.push( t ) }, plunk() {}, rode: { visible: false, material: { uniforms: { lineA: { value: new Vector3() } } } }, layRode() {},
		state: { boat: id, stats: gearStats( { ...defaultUpgrades(), ...upgrades }, id ) }, _wasDriven: true, _anchorDue: false,
	} );
	const tick = () => {

		G.time.value += dt;
		b.queueQueries();
		query.update();
		b.update( dt );
		const left = ! b.driven && g._wasDriven;
		g.updateAnchor( b.driven && ! g._wasDriven, left );
		g._wasDriven = b.driven;
		g.watchAnchor( dt, left );
		if ( app.player.mode !== 'swim' ) app.player.position.copy( b.position );

	};
	const run = ( s, until = () => false ) => {

		let t = 0;
		for ( ; t < s && ! until(); t += dt ) tick();
		return t;

	};
	run( 3 );
	return { b, g, said, run, player: app.player, leave() { b.driven = false; app.player.mode = 'deck'; }, over() { b.driven = false; app.player.mode = 'swim'; } };

}

{

	ok( BOATS.sportfisher.stats.anchorM >= 30 && gearStats( { ...defaultUpgrades(), deepAnchor_sportfisher: 1 }, 'sportfisher' ).anchorM === 244, 'the sportfisher comes with an anchor on her windlass, and the deep one\'s still to be had' );
	const s = await outThere( 'sportfisher', - 10, - 105 );
	const depth = - terrain.heightAt( s.b.position.x, s.b.position.z );
	s.leave();
	s.run( 2 );
	ok( s.b.anchor && /^Anchor down in/.test( s.said[ 0 ] ), `left 70 m to windward of the wreck in ${ depth.toFixed( 0 ) } m: "${ s.said[ 0 ] }"` );
	s.over();
	const at = s.b.anchor.clone();
	let most = 0;
	s.run( 420, () => {

		most = Math.max( most, Math.hypot( s.b.position.x - at.x, s.b.position.z - at.z ) );
		return false;

	} );
	ok( most < RODE_SLACK + 9.5 && s.b.anchor && s.said.length === 1, `and seven minutes on, a night's worth, she's within ${ most.toFixed( 1 ) } m of it, and nothing more was said` );

}

// ---- with none aboard (the lobster boat before she's sold one; the sportfisher as she was): you're told, in time, and what you're
// told is so. (The lobster boat goes over the reef's flat, nearly touching all the way across, so hers is early)
for ( const [ id, x, z, out ] of [ [ 'sportfisher', 0, - 120, 60 ], [ 'lobster', 0, - 85, 300 ] ] ) {

	const s = await outThere( id, x, z );
	s.g.state.stats.anchorM = 0;
	s.run( 10 );
	s.over();
	s.run( 0.5 );
	const first = s.said.splice( 0 );
	ok( ! s.b.anchor && first.length === 1 && /^No anchor aboard her · she'll drift/.test( first[ 0 ] ), `${ id }, over her side with no anchor aboard: "${ first[ 0 ] }"` );
	// (on until she touches)
	const aground = () => s.b.contact.aground, told = [];
	let t = 0;
	while ( t < 900 && ! aground() ) {

		t += s.run( 1, aground );
		for ( const x of s.said.splice( 0 ) ) told.push( { t, x } );

	}

	const last = told.filter( ( q ) => /aground (in|any)/.test( q.x ) ).pop(), n = last && /(\d+) minutes/.exec( last.x ), says = n ? n[ 1 ] * 60 : 60;
	ok( aground() && last && t - last.t > 30, `she went aground ${ ( t / 60 ).toFixed( 1 ) } minutes on, and it was told ${ last ? ( t - last.t ).toFixed( 0 ) : '-' } s before: "${ last && last.x }"` );
	ok( last && Math.abs( says - ( t - last.t ) ) < out, `within ${ last ? Math.abs( says - ( t - last.t ) ).toFixed( 0 ) : '-' } s of when it said` );
	ok( told.some( ( q ) => /drifting off without you/.test( q.x ) ), 'and that she was leaving you behind' );

}

// ---- the other ways she was left adrift
{

	const deep = await outThere( 'sportfisher', 0, - 200 );
	deep.leave();
	deep.run( 1 );
	ok( ! deep.b.anchor && /^Too deep to anchor .* she'll drift$/.test( deep.said[ 0 ] ), `past what it holds in: "${ deep.said[ 0 ] }"` );
	deep.said.length = 0;
	deep.over();
	deep.run( 1 );
	ok( /^Too deep for her anchor · she'll drift/.test( deep.said.at( - 1 ) ), `and again as you go over her side: "${ deep.said.at( - 1 ) }"` );

	const lines = await outThere( 'sportfisher', - 10, - 105, { lines: true } );
	lines.leave();
	lines.run( 1 );
	ok( ! lines.b.anchor && ! lines.said.some( ( x ) => /anchor/i.test( x ) ), 'off her helm with a spread out, she\'s left to run on, as before' );
	lines.g.rigs.linesOut = false;
	lines.over();
	lines.run( 2 );
	ok( !! lines.b.anchor, 'her lines in and over her side: her anchor goes down then (before M22 it never did)' );
	const out = await outThere( 'sportfisher', - 10, - 105, { lines: true } );
	out.leave();
	out.run( 1 );
	out.said.length = 0;
	out.over();
	out.run( 1 );
	ok( ! out.b.anchor && /^Her lines are out, so her anchor isn't/.test( out.said[ 0 ] ), `over her side with them out: "${ out.said[ 0 ] }"` );

	// (her anchor got up by hand, to drift: it's left up)
	const up = await outThere( 'sportfisher', - 10, - 105 );
	up.leave();
	up.run( 1 );
	up.b.anchor = null;
	up.g._anchorUp = true; // (Game.updateBow)
	up.said.length = 0;
	up.over();
	up.run( 1 );
	ok( ! up.b.anchor && /^Her anchor's up · she'll drift/.test( up.said[ 0 ] ), `got up by hand, it stays up: "${ up.said[ 0 ] }"` );
	up.b.driven = true;
	up.player.mode = 'boat';
	up.run( 1 );
	up.leave();
	up.run( 3 );
	ok( !! up.b.anchor, 'till you\'ve had her helm again' );

	// (the mate gets it up to back her down on a fish)
	const m = await outThere( 'sportfisher', - 10, - 105 ), mate = Object.assign( Object.create( Mate.prototype ), { game: m.g } );
	m.leave();
	m.run( 1 );
	ok( !! m.b.anchor, 'at anchor, a fish on' );
	mate._drive( dt, { at: new Vector3( m.b.position.x + 40, 0, m.b.position.z ), distance: 40, landAt: 5 } );
	m.run( 1 );
	ok( ! m.b.anchor && m.b.helmsman === 'mate', 'the mate has her, her anchor up' );
	mate.handBack();
	m.run( 6 );
	ok( ! m.b.driven && !! m.b.anchor, 'he hands her back, and it\'s down again (before M22 she was adrift, unsaid)' );

	// (let go where she'd swing onto the wreck, or into the shallows)
	const w = await outThere( 'sportfisher', - 5, - 50 );
	w.leave();
	w.run( 1 );
	ok( !! w.b.anchor && /swing onto the wreck/.test( w.said[ 0 ] ), `too near the wreck: "${ w.said[ 0 ] }"` );
	const sh = await outThere( 'sportfisher', 60, - 40 );
	sh.leave();
	sh.run( 1 );
	ok( !! sh.b.anchor && /touch bottom there at low water/.test( sh.said[ 0 ] ), `in ${ ( - terrain.heightAt( sh.b.anchor.x, sh.b.anchor.z ) ).toFixed( 1 ) } m by the flat (she draws ${ ABLE.sportfisher.draught }): "${ sh.said[ 0 ] }"` );

}

console.log( failed ? `${ failed } failed` : 'all passed' );
process.exit( failed ? 1 : 0 );
