// (Salt Life) Plain-node tests of the spearfishing (no GPU): the held breath, the speargun's states,
// its shot against the reef and the piles, its bands, and the fight with a big fish on the shaft.
//   node test/spearfishing.mjs
import { Vector3, Scene, PerspectiveCamera } from 'three';
import { Player, BREATH } from '../src/player/Player.js';
import { Speargun, gunLayout, gunModels, groundHit } from '../src/game/Speargun.js';
import { gearStats, defaultUpgrades, UPGRADES } from '../src/game/Gear.js';
import { CatchMinigame, SHAFT_MATCH } from '../src/game/CatchMinigame.js';
import { fishWeightKg } from '../src/game/FishTable.js';
import { Colliders } from '../src/world/Colliders.js';
import { wariness, FishSchools } from '../src/world/Fish.js';
import { readFileSync } from 'node:fs';
import { Group } from 'three';
import { Game } from '../src/game/Game.js';
import { FISH, spearRule } from '../src/game/FishTable.js';
import { shotAt, glances, sightState, sightText, missText } from '../src/game/SpearSights.js';
import { DiveLight, lightToSurface } from '../src/game/DiveLight.js';
import { TerrainData } from '../src/world/TerrainData.js';
import { decodeIsland } from '../src/world/terrain/IslandDecode.js';
import { WORLD } from '../src/world/WorldLayout.js';
import { wreckGeometries } from '../src/world/Wreck.js';
import { WreckSteel, packSteel } from '../src/world/wreck/WreckSteel.js';
import { toWorld, wreckSpots } from '../src/world/wreck/WreckPlan.js';

let failed = 0;
const check = ( ok, what ) => {

	console.log( ( ok ? 'ok   ' : 'FAIL ' ) + what );
	if ( ! ok ) failed ++;

};

// ---- the held breath (Player.breathe on a stand-in swimmer)
{

	const p = { breath: BREATH, breathMax: BREATH, blackout: 0, blackouts: 0, floating: false, breathPaused: false, velocity: new Vector3( 0.7, 0, 0 ) };
	const breathe = ( s, under, sprint = false ) => {

		for ( let t = 0; t < s; t += 0.1 ) Player.prototype.breathe.call( p, 0.1, under, sprint );

	};
	breathe( 10, true );
	const easy = BREATH - p.breath;
	p.breath = BREATH;
	breathe( 10, true, true );
	const hard = BREATH - p.breath;
	p.breath = BREATH;
	p.velocity.set( 0, 0, 0 );
	breathe( 10, true );
	const still = BREATH - p.breath;
	check( Math.abs( easy - 10 ) < 0.2 && hard > easy * 1.5 && still < easy * 0.8, `breath: 10 s finning uses 10 s (${ easy.toFixed( 1 ) }), kicking hard more (${ hard.toFixed( 1 ) }), keeping still less (${ still.toFixed( 1 ) })` );
	p.breathPaused = true;
	const held = p.breath;
	breathe( 5, true );
	check( p.breath === held, 'breath: it waits while the catch card is up' );
	p.breathPaused = false;
	p.velocity.set( 0.7, 0, 0 );
	breathe( BREATH + 5, true );
	check( p.breath === 0 && p.blackout === 1 && p.blackouts === 1, 'out of breath under water: a blackout' );
	breathe( 1, true );
	check( p.blackouts === 1, 'one blackout, not one a frame' );
	breathe( 0.5, false );
	check( p.blackout > 1, 'at the surface: a few breaths before diving again' );
	breathe( 12, false );
	check( p.blackout === 0 && p.breath === BREATH, 'and the breath comes back within ~10 s' );

}

// ---- the speargun's states
const scene = new Scene(), camera = new PerspectiveCamera();
camera.position.set( 0, - 3, 0 );
camera.updateMatrixWorld();
const lv = ( speargun ) => gearStats( { ...defaultUpgrades(), speargun } );
const ahead = ( m ) => camera.position.clone().add( new Vector3( 0, 0, - m ) );
const run = ( gun, s, env = {} ) => {

	for ( let t = 0; t < s; t += 1 / 60 ) gun.update( 1 / 60, { groundAt: () => - 20, waterY: 0, ...env } );

};
{

	const gun = new Speargun( { scene, camera } );
	gun.setGear( lv( 0 ) );
	check( gun.state === 'stowed' && ! gun.fire( ahead( 3 ) ), 'stowed: it doesn\'t fire' );
	gun.equip( true );
	run( gun, 1 );
	check( gun.state === 'loaded', 'taken out loaded' );
	gun.safety = true;
	check( ! gun.fire( ahead( 3 ) ) && gun.state === 'loaded', 'with a protected fish in the sights it holds fire' );
	gun.safety = false;
	check( gun.fire( ahead( 3 ) ) && gun.state === 'flying' && gun.load[ 0 ] === 0, 'fired: the band is off, the shaft flies' );
	run( gun, 0.1 );
	const muzzleToTip = gun.tip.distanceTo( camera.position );
	run( gun, 1.5 );
	const g = gun.gear;
	const tail = gun.tip.clone().addScaledVector( gun.dir, - g.shaftM );
	check( muzzleToTip > 1.5 && tail.distanceTo( gun.muzzle ) <= g.lineM + 0.05 && [ 'spent', 'pulling' ].includes( gun.state ), `it flies out and fetches up at the end of its line (${ tail.distanceTo( gun.muzzle ).toFixed( 2 ) } m of ${ g.lineM })` );
	run( gun, 8 );
	check( gun.state === 'empty' && gun.shaftOut === false, 'the line hauled in: the shaft back in the gun' );
	for ( let t = 0; t < 0.4; t += 1 / 60 ) gun.loadBands( true, 1 / 60 );
	gun.loadBands( false, 1 / 60 );
	check( gun.state === 'empty' && gun.load[ 0 ] === 0, 'let go half way: the band slips back' );
	for ( let t = 0; t < 1; t += 1 / 60 ) gun.loadBands( true, 1 / 60 );
	check( gun.state === 'loaded', 'held: the band drawn back to its notch, loaded' );
	gun.setGear( lv( 1 ) );
	gun.equip( false );
	gun.equip( true );
	gun.fire( ahead( 3 ) );
	run( gun, 12 );
	let t1 = 0;
	for ( ; t1 < 3 && gun.state !== 'loaded'; t1 += 1 / 60 ) gun.loadBands( true, 1 / 60 );
	check( gun.bands === 2 && gun.state === 'loaded' && t1 > 1.2, `a two-band gun loads band by band (${ t1.toFixed( 1 ) } s)` );

}

// ---- the shot meets the reef, a pile; the bands
{

	const wall = ( x, z ) => ( z < - 2.2 && z > - 2.6 ? 0 : - 20 ); // a coral head across the shot, 2.2 m out
	const gun = new Speargun( { scene, camera } );
	gun.setGear( lv( 0 ) );
	gun.equip( true );
	run( gun, 1, { groundAt: wall } );
	gun.fire( ahead( 4 ) );
	run( gun, 0.5, { groundAt: wall } );
	check( gun.stuck && gun.tip.z > - 2.75 && gun.tip.z < - 2.1, `a coral head stops the shot, the tip buried in it (at ${ gun.tip.z.toFixed( 2 ) } m)` );
	check( groundHit( new Vector3( 0, - 3, 0 ), new Vector3( 0, - 3, - 4 ), wall ) < 0.6 && groundHit( new Vector3( 0, 1, 0 ), new Vector3( 0, 1, - 4 ), wall ) === Infinity, 'groundHit finds the coral head between two points, and not above it' );
	const piles = new Colliders();
	piles.addCylinder( 0, - 2, 0.15, - 10, 2, { tag: 'pile' } );
	const gun2 = new Speargun( { scene, camera } );
	gun2.setGear( lv( 0 ) );
	gun2.equip( true );
	run( gun2, 1 );
	gun2.fire( ahead( 4 ) );
	run( gun2, 0.5, { colliders: piles } );
	check( ! gun2.stuck && gun2.tip.distanceTo( new Vector3( 0, gun2.tip.y, - 2 ) ) < 0.4 && [ 'spent', 'pulling' ].includes( gun2.state ), 'a pile stops it (it bounces off)' );
	check( piles.segmentHit( new Vector3( 0, 0, 0 ), new Vector3( 0, 0, - 4 ) ) < 0.5 && piles.segmentHit( new Vector3( 1, 0, 0 ), new Vector3( 1, 0, - 4 ) ) === Infinity, 'Colliders.segmentHit: the pile in the way, or not' );
	// the bands: on their notch stretched to ~3.2 times their rest, slack under the muzzle
	let ok = true;
	for ( let l = 0; l < UPGRADES.speargun.levels.length; l ++ ) {

		const lay = gunLayout( lv( l ) );
		for ( let b = 0; b < lay.rest.length; b ++ ) {

			const stretched = Math.hypot( lay.anchor.x - 0.011, ( lay.anchor.y - b * 0.028 ) - lay.notches[ b ], lay.anchor.z - lay.shaftZ );
			if ( Math.abs( stretched / lay.rest[ b ] - 3.2 ) > 0.15 ) ok = false;

		}

	}

	check( ok, 'every gun\'s bands stretch about 3.2 times on their notches' );
	check( gunModels( lv( 1 ) ) === gunModels( lv( 1 ) ) && gunModels( lv( 0 ) ) !== gunModels( lv( 2 ) ), 'each gun\'s models are made once' );

}

// ---- the fight with a big fish on the shaft: pull with care and it's landed once tired; pull hard
// all the way and a strong one tears free; the starter gun can't hold the biggest
{

	let seed = 11;
	const rng = () => ( ( seed = ( seed * 1664525 + 1013904223 ) >>> 0 ) / 4294967296 );
	const careful = ( g ) => g.tension < 0.68 && g.surge < 0.6;
	const fight = ( species, cm, level, pull ) => {

		const g = lv( level );
		const f = new CatchMinigame( { species, kg: fishWeightKg( species, cm ), lineKg: g.spearHold, matchKg: g.spearHold * SHAFT_MATCH, reelSpeed: 1, distance: 2.5, rng, landAt: 1.0, tired: 0.25 } );
		f.maxDistance = g.lineM + ( g.spearReel ? 25 : 0.4 );
		let st = 'fighting';
		for ( let i = 0; i < 60 * 90 && st === 'fighting'; i ++ ) st = f.update( 1 / 60, pull( f ) );
		return { st, t: f.time, stamina: f.stamina };

	};
	const hog = fight( 'wrasse', 60, 0, careful );
	check( hog.st === 'caught' && hog.t > 3 && hog.t < 15, `a 60 cm hogfish on the starter gun, pulled with care: landed in ${ hog.t.toFixed( 1 ) } s, tired` );
	const jack = fight( 'jack', 75, 0, () => true );
	check( jack.st === 'snapped', 'a big crevalle jack pulled hard all the way tears off the shaft' );
	check( fight( 'wrasse', 60, 0, () => false ).st === 'escaped', 'one left to run takes the line and tears free' );
	check( fight( 'blackGrouper', 112, 0, careful ).st !== 'caught' && fight( 'blackGrouper', 112, 2, careful ).st === 'caught', 'an 18 kg black grouper: too much for the starter gun, landed on the railgun' );

}

// ---- (M11) fish in murky water notice a diver later (they see as little as you do)
{

	const slow = wariness( 0.3 ), fast = wariness( 2.5 );
	check( wariness( 0.3, 0 ) === slow && wariness( 2.5, 0 ) === fast && slow < fast, 'in clear water, as before: a slow approach gets closer than a sprint' );
	check( Math.abs( wariness( 0.3, 1 ) - slow * 0.6 ) < 1e-9 && Math.abs( wariness( 2.5, 1 ) - fast * 0.6 ) < 1e-9, 'at the murkiest, they notice you at 60% of the distance' );
	check( wariness( 1.5, 0.5 ) < wariness( 1.5, 0 ) && wariness( 1.5, 0.5 ) > wariness( 1.5, 1 ), 'the murkier, the closer you get' );

}

// ---- (M22) the sounds it plays: each there, and each of a kind it can be played as (a band drawn back asked a loop for a slice
// of itself, and threw)
{

	const { BANK } = await import( '../src/audio/soundBank.js' ), { SoundScape, MIX } = await import( '../src/audio/SoundScape.js' );
	const played = [], node = () => ( { gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} }, playbackRate: { value: 1 }, connect( d ) { return d || this; }, disconnect() {}, start( t, at, dur ) { played.push( dur ); }, stop() {} } );
	const s = Object.assign( Object.create( SoundScape.prototype, { enabled: { value: true } } ), { maxVoices: 14, limits: {}, _voices: {}, _last: {}, _fading: [], near: {}, under: {}, rod: {}, ctx: { currentTime: 0, createBufferSource: node, createGain: node }, _playing: () => 0, _want: ( b ) => ( BANK[ b ] ? { duration: 2, numberOfChannels: 1 } : null ) } );
	let threw = 0;
	for ( const f of [ () => s.bandStretch(), () => s.spearShot( 2 ), ...[ 'fish', 'steel', 'sand', 'ground', 'pile', 'glance', 'tore' ].map( ( w ) => () => s.spearHit( w ) ) ] ) {

		const n = played.length;
		try {

			f();

		} catch ( e ) {

			threw ++;

		}

		if ( played.length === n ) threw ++;

	}

	check( threw === 0 && MIX.spearClank < 0, `every sound of the gun's plays (${ played.length } recordings for nine of them)` );

}

// ---- (M22) a diver's light after dark
{

	const L = { on: false, primed: false, intensity: 55, color: { r: 1, g: 0.71, b: 0.49 }, cosInner: 0.98, cosOuter: 0.82 }, d = new DiveLight( L );
	const go = ( s, o ) => { const did = []; for ( let t = 0; t < s; t += 0.1 ) { const q = d.update( 0.1, o ); if ( q ) did.push( q ); } return did.join(); };
	const day = go( 5, { under: true, night: 0 } ), dive = go( 5, { under: true, night: 1 } ), white = L.color.b;
	check( day === '' && dive === 'on' && L.on && white > 0.7 && L.intensity > 60, 'a dive by day needs no light; one after dark has it on, whiter' );
	check( go( 3, { under: false, night: 1 } ) === '' && L.on && go( 5, { under: false, night: 1 } ) === 'off' && ! L.on && Math.abs( L.intensity - 55 ) < 0.5, 'a breath at the surface leaves it on, out of the water puts it out, a flashlight again' );
	go( 2, { under: true, night: 1 } );
	const far = L.intensity;
	go( 2, { under: true, night: 1, ahead: 0.8 } );
	check( L.intensity < far * 0.35, 'turned down close to a wall, so it isn\'t white' );
	go( 2, { under: true, night: 1 } );
	L.on = false;
	check( go( 20, { under: true, night: 1 } ) === '' && ! L.on && go( 8, { under: false, night: 1 } ) === '' && go( 3, { under: true, night: 1 } ) === '' && ! L.on, 'turned off under water, it stays off, the next dive too' );
	L.on = true;
	go( 1, { under: true, night: 1 } );
	check( go( 9, { under: false, night: 1 } ) === '' && L.on, 'and one you turned on yourself is yours to turn off' );

}

// ---- (M22) the sights: how good a shot, what's in the way, and what a miss was
{

	const grades = UPGRADES.speargun.levels.map( ( _, l ) => lv( l ) ).map( ( g ) => [ 0.4, 0.8, 1.2, 2.6 ].map( ( k ) => shotAt( g, g.spearM * k, 2 ).grade ).join( ' ' ) );
	check( grades.every( ( g ) => g === 'close good long out' ), `every gun's sights go from close to in reach, a long shot, and too far (${ grades[ 0 ] })` );
	const g = lv( 0 );
	let same = true;
	for ( let d = 1; d < 9; d += 0.1 ) for ( const kg of [ 1, 5, 20 ] ) {

		const s = shotAt( g, d, kg );
		if ( s.grade !== 'out' && glances( s.pen, kg, g.spearHold ) ) same = false;

	}

	check( same, 'a shot the sights call good never glances off for want of speed' );
	const states = [ { rule: 'protected', grade: 'close' }, { rule: 'ok', grade: 'close', wall: 'steel' }, ...[ 'close', 'good', 'long', 'out' ].map( ( grade ) => ( { rule: 'ok', grade, dist: 4 } ) ) ];
	check( new Set( states.map( sightState ) ).size === 6 && new Set( states.map( ( a ) => sightText( a, '20 in' ) ) ).size === 6, 'six states, each its own shape and its own words' );
	const t = { label: 'Black grouper', dist: 4, grade: 'long' };
	check( /steel stopped it short of the black grouper/.test( missText( { what: 'steel', far: 2 }, t, g ) ) && /^Fell short/.test( missText( { what: 'line', far: 5 }, t, g ) ) && /moved/.test( missText( { what: 'line', far: 5 }, { ...t, grade: 'close', dist: 2 }, g ) ) && missText( { what: 'steel', far: 2 }, null, g ) === null, 'a miss says why: something short of it, too far, or it moved; and nothing when nothing was aimed at' );

}

// ---- (M22) at the wreck: her steel stops the shaft and the sights, her openings let them through, and no fish that mustn't be
// taken can be, from any range, through a hole or by a stray shaft
{

	const terrain = new TerrainData( 7, decodeIsland( readFileSync( new URL( '../public/world/island-1024.bin', import.meta.url ) ) ) );
	const steel = new WreckSteel( packSteel( Object.values( wreckGeometries() ).map( ( g ) => ( { position: g.attributes.position.array, index: g.index.array, uv: g.attributes.uv.array, meta: g.attributes.aMeta.array } ) ) ) );
	const N = WORLD.northReef;
	const fish = new FishSchools( { parent: new Group(), terrain, ground: null, tier: 'low', center: WORLD.reef.center, radius: WORLD.reef.radius + 10, north: { center: N.center, radius: N.radius, anchors: wreckSpots(), wreck: wreckSpots() } } );
	const cam = new PerspectiveCamera(), gun = new Speargun( { scene: new Scene(), camera: cam } ), said = [];
	const game = Object.assign( Object.create( Game.prototype ), { gun, said, toast: ( m ) => said.push( m ), aim: null, _sawAt: 0, speared: null } );
	const struck = [];
	game.app = { fish, camera: cam, steel, colliders: new Colliders(), terrainData: terrain, reefs: { floorHeightAt: ( x, z ) => terrain.heightAt( x, z ) }, player: { mode: 'swim', under: true, floating: false, blackout: 0, groundAt: ( x, z ) => terrain.heightAt( x, z ) } };
	const env = () => ( { groundAt: ( x, z ) => terrain.heightAt( x, z ), colliders: game.app.colliders, steel, waterY: 0, struck: ( w ) => struck.push( w ), pierce: ( a, b ) => {

		const h = fish.pierce( a, b, ( i ) => game.legal( i ) );
		if ( h ) game.spearStrike( h );
		return !! h;

	} } );
	const look = ( from, to ) => {

		cam.position.copy( from );
		cam.lookAt( to );
		cam.updateMatrixWorld();

	};

	// one swimmer, put where it's wanted as whatever's wanted, everyone else out of the way
	const i = fish.groups.find( ( g ) => g.sp.name === 'jack' && g.byWreck ).offset, G1 = fish.groupOf[ i ], own = G1.sp;
	for ( const g of fish.groups ) g.active = g === G1;
	const as = ( id, cm, at ) => {

		G1.sp = { ...own, fish: id, model: own.model };
		fish.held.fill( 2, G1.offset, G1.offset + G1.count );
		fish.held[ i ] = 0;
		fish.size[ i ] = cm / 100;
		fish.pos.set( [ at.x, at.y, at.z ], i * 3 );
		G1.center.copy( at );
		G1.radius = 2;

	};

	// places a diver sees a fish at her from, clear: the open, and through holes in her
	let seed = 3;
	const rng = () => ( ( seed = ( seed * 1664525 + 1013904223 ) >>> 0 ) / 4294967296 );
	const open = [], through = [], shut = [];
	for ( let k = 0; k < 200000 && ( through.length < 12 || shut.length < 40 || open.length < 40 ); k ++ ) {

		const a = new Vector3( ...toWorld( 'stern', rng() * 20 - 1, 1 + rng() * 5, 5 + rng() * 4 ) ), inside = rng() < 0.7;
		const b = new Vector3( ...toWorld( 'stern', 1 + rng() * 15, 1 + rng() * 3, inside ? rng() * 2 : 4.6 + rng() * 2 ) );
		if ( a.distanceTo( b ) > 6.5 || a.y > - 0.6 || a.y < terrain.heightAt( a.x, a.z ) + 0.4 || b.y < terrain.heightAt( b.x, b.z ) + 0.4 || groundHit( a, b, ( x, z ) => terrain.heightAt( x, z ) ) < 1 || ! steel.clear( b.x, b.y, b.z, 0.32 ) ) continue;
		const clear = steel.hit( a, b ) > 1;
		if ( clear && ! inside && open.length < 40 ) open.push( [ a, b ] );
		if ( clear && inside && through.length < 12 ) through.push( [ a, b ] );
		if ( ! clear && inside && shut.length < 40 ) shut.push( [ a, b ] );

	}

	gun.setGear( lv( 2 ) );
	gun.equip( true );
	const ready = ( a, b ) => {

		look( a, b );
		gun.load = [ 1, 1, 1, 1 ];
		gun.setState( 'loaded' );
		game._sawAt = - 1e9;
		game.aim = null;
		for ( let t = 0; t < 40; t ++ ) gun.update( 1 / 30, env() );
		return game.sights();

	};
	let seen = 0, hid = 0;
	for ( const [ a, b ] of [ ...open, ...through ] ) {

		as( 'blackGrouper', 90, b );
		const s = ready( a, b );
		if ( s && s.rule === 'ok' ) seen ++;

	}

	for ( const [ a, b ] of shut ) {

		as( 'muttonSnapper', 50, b );
		if ( ! ready( a, b ) ) hid ++;

	}

	check( through.length >= 6 && seen === open.length + through.length && hid === shut.length, `a fish seen in the open (${ open.length }) and through her holes (${ through.length }), never through her plating (${ shut.length })` );

	// every protected kind, every other kind not for the spear, and every kind with a least size under it
	const no = [], ids = Object.keys( FISH );
	for ( const id of ids ) for ( const cm of [ 12, 30, 45, 60, 90, 140, 180 ] ) if ( spearRule( id, cm ) !== 'ok' ) no.push( [ id, cm ] );
	const kinds = new Set( no.map( ( n ) => spearRule( ...n ) ) );
	let refused = 0, tried = 0, taken = 0;
	for ( const [ id, cm ] of no ) for ( const [ a0, b ] of [ through[ tried % through.length ], open[ tried % open.length ] ] ) {

		for ( const k of [ 0.9, 2, 4, 6 ] ) {

			// (from nearer in along the same clear line, as far as it goes)
			const d = a0.distanceTo( b );
			if ( k > d ) continue;
			const a = new Vector3().lerpVectors( b, a0, k / d );
			as( id, cm, b );
			const s = ready( a, b );
			tried ++;
			if ( ! s || s.rule !== 'ok' && gun.safety && ! gun.fire( b ) && gun.state === 'loaded' ) refused ++;
			// (and a shaft let go through it whatever the sights said goes by it)
			gun.safety = false;
			game.speared = null;
			gun.fire( b );
			for ( let t = 0; t < 30 && gun.state === 'flying'; t ++ ) gun.update( 1 / 60, env() );
			if ( game.speared || gun.fish ) taken ++;
			gun.fish = null;

		}

	}

	check( kinds.has( 'protected' ) && kinds.has( 'small' ) && refused === tried, `${ no.length } kinds and sizes that mustn't be taken (${ [ ...kinds ].join( ', ' ) }), ${ tried } shots at them from 0.9 to 6 m, in the open and through a hole: the gun holds fire at every one` );
	check( taken === 0, 'and a stray shaft through one never takes it' );

	// the shaft itself: through a hole to a legal fish, and stopped by the plate beside it
	let got = 0, clang = 0;
	for ( const [ a, b ] of through ) {

		as( 'blackGrouper', 90, b );
		fish.head.set( [ 0, 0, 1 ], i * 3 );
		const s = ready( a, b );
		game.speared = null;
		if ( ! s || s.wall || s.grade === 'out' ) continue;
		gun.fire( b );
		for ( let t = 0; t < 40 && gun.state === 'flying'; t ++ ) gun.update( 1 / 60, env() );
		if ( game.speared && game.speared.id === 'blackGrouper' ) got ++;
		gun.fish = null;

	}

	game.speared = null;
	fish.held.fill( 2, G1.offset, G1.offset + G1.count );
	for ( const [ a, b ] of shut ) {

		ready( a, b );
		struck.length = 0;
		const want = a.distanceTo( b ) * steel.hit( a, b );
		gun.fire( b );
		for ( let t = 0; t < 60 && gun.state === 'flying'; t ++ ) gun.update( 1 / 60, env() );
		if ( struck[ 0 ] === 'steel' && gun.tip.distanceTo( a ) < want + 0.9 ) clang ++;
		else if ( struck[ 0 ] !== 'ground' && struck[ 0 ] !== 'line' ) clang -= 100;

	}

	check( got >= 3, `a legal fish taken through her holes (${ got } of ${ through.length } the shaft's own way there was clear)` );
	check( clang === shut.length, `and a shaft at her plating rings on it, there (${ clang } of ${ shut.length })` );

}

// ---- (M22) the light and the sea's surface: afloat at night it was in the waterline, and lit half the view white
{

	const cam = ( y, pitch ) => ( { position: { y }, matrixWorld: { elements: [ 1, 0, 0, 0, 0, 1, 0, 0, 0, - Math.sin( pitch ), Math.cos( pitch ), 0, 0, y, 0, 1 ] } } );
	const at = ( y, pitch, under ) => {

		const L = { on: true, primed: true, intensity: 55, color: { r: 1, g: 0.71, b: 0.49 }, cosInner: 0.98, cosOuter: 0.82 }, d = new DiveLight( L ), awash = lightToSurface( cam( y, pitch ), 0 );
		for ( let n = 0; n < 120; n ++ ) d.update( 1 / 60, { under, night: 1, awash } );
		return { m: awash, i: L.intensity };

	};
	const deep = at( - 4, - 0.1, true ), near = at( - 1, 0, true ), afloat = at( 0.15, 0, false ), down = at( - 1, - 1.2, true );
	check( deep.i > 60, `4 m down it's the whole of it (${ deep.i.toFixed( 0 ) })` );
	check( near.i < deep.i * 0.5 && near.i > 2, `a metre under the surface, looking along, it's turned down (${ near.i.toFixed( 1 ) })` );
	check( afloat.i < 1, `afloat, looking along, it's all but out (${ afloat.i.toFixed( 2 ) }: the water's ${ afloat.m.toFixed( 2 ) } m off)` );
	check( down.i > 60 && down.m === Infinity, 'looking down from a metre under, the surface is out of its beam, and it\'s the whole of it' );
	const worst = Math.max( ...[ - 3, - 2, - 1, - 0.5, - 0.2, 0, 0.1, 0.3, 0.6 ].flatMap( ( y ) => [ - 0.6, - 0.2, 0, 0.3, 0.8 ].map( ( a ) => { const q = at( y, a, y < 0 ); return q.m === Infinity ? 0 : q.i / Math.max( q.m, 0.25 ) ** 2; } ) ) );
	check( worst < 62 / 16 * 1.6, `nowhere near the surface is it lit much more than what's 4 m off under water (${ ( worst / ( 62 / 16 ) ).toFixed( 2 ) } times)` );

}

console.log( failed ? `${ failed } failed` : 'all passed' );
process.exit( failed ? 1 : 0 );
