// (M22) A boat under orders (game/crew/SeaRoute.js and Pilot.js, docs/m22/orders.md), on the real boats' physics and the real
// island in plain Node: the ways through the water she's found, and steered along by her own lever and wheel from starts all
// round the island, in the bay and far out, in fair weather, a breeze and a gale, on flat water and in the CPU's sea; each getting
// there without touching the ground or a pile. And the places she can't get to, said at once.
//   node test/pilot.mjs            PILOT_ALL=1 the lot (three boats in every wind, four minutes); PILOT_BOAT=lobster one boat
import { register } from 'node:module';
register( 'data:text/javascript,' + encodeURIComponent( `
export async function resolve( specifier, context, next ) {
	if ( specifier === '@allthespaces/portal/three' ) return { url: 'data:text/javascript,export const gltfLoader = {};', shortCircuit: true };
	return next( specifier, context );
}` ) );
globalThis.window = globalThis.window || { devicePixelRatio: 1 };
const { readFileSync } = await import( 'node:fs' );
const { Vector3, Scene } = await import( '../src/engine/index.js' );
const { G } = await import( '../src/core/Globals.js' );
const { TerrainData } = await import( '../src/world/TerrainData.js' );
const { decodeIsland } = await import( '../src/world/terrain/IslandDecode.js' );
const { Offshore, decodeSeabed } = await import( '../src/world/terrain/Offshore.js' );
const { Builder } = await import( '../src/world/village/GeoBuilder.js' );
const { Colliders } = await import( '../src/world/Colliders.js' );
const { Rand, InstancedProps } = await import( '../src/world/Props.js' );
const { mulberry32 } = await import( '../src/util/Noise.js' );
const { buildPier } = await import( '../src/world/Pier.js' );
const { Wreck } = await import( '../src/world/Wreck.js' );
const { WORLD } = await import( '../src/world/WorldLayout.js' );
const { loadBoat } = await import( '../src/world/boat/Boats.js' );
const { BoatController } = await import( '../src/player/BoatController.js' );
const { Waves } = await import( '../src/ocean/Waves.js' );
const { WaterQuery } = await import( '../src/ocean/WaterQuery.js' );
const { weatherAt, seaSwell, seaTurn, seaPeriodOf, towardOf } = await import( '../src/game/Weather.js' );
const { ableOf, seaHere, strainOf } = await import( '../src/game/Seaworthy.js' );
const { berthOf, comeIn, lieAt, approachOf } = await import( '../src/game/fleet/Berths.js' );
const { plan, seaChart, run, WHY, ROUTE } = await import( '../src/game/crew/SeaRoute.js' );
const { Pilot, SKIPPER, easeOf, shapeOf } = await import( '../src/game/crew/Pilot.js' );

let fails = 0;
const ok = ( c, msg ) => {

	if ( ! c ) fails ++;
	console.log( c ? 'ok  ' : 'FAIL', msg );

};

const bin = ( f ) => new Uint8Array( readFileSync( new URL( `../public/world/${ f }`, import.meta.url ) ) );
const REEFS = [ WORLD.reef, WORLD.northReef ].map( ( r ) => ( { x: r.center.x, z: r.center.z, r: r.radius } ) );
const T = new TerrainData( 7, decodeIsland( bin( 'island.bin' ) ), { offshore: new Offshore( decodeSeabed( bin( 'offshore.bin' ) ) ) } ), chart = seaChart( T, REEFS );
const SEA = - 0.3; // m: a low tide
// what stands in the water: the pier, the wreck, and the other boats at their berths
const SHAPES = { console: [ 7.14, 2.59 ], lobster: [ 8.2, 2.9 ], sportfisher: [ 14.85, 4.88 ], crabber: [ 16.2, 4.9 ] };
const solidsOf = ( me ) => {

	const C = new Colliders(), B = new Builder(), rand = new Rand( mulberry32( 90210 ) );
	buildPier( { B, terrain: T, colliders: C, rand, lights: [], inst: new InstancedProps( B ), signB: new Builder(), hang: () => new Builder(), stormB: () => new Builder() } );
	new Wreck( { scene: new Scene(), colliders: C } );
	for ( const [ id, [ long, beam ] ] of Object.entries( SHAPES ) ) if ( id !== me ) {

		const P = berthOf( id );
		C.addBox( new Vector3( P.position.x, 0.4, P.position.z ), new Vector3( beam / 2, 1.4, long / 2 ), P.heading, { tag: 'mooredBoat' } );

	}

	return C;

};

const boats = {};
for ( const id of [ 'lobster', 'sportfisher', 'console', 'crabber' ] ) boats[ id ] = { model: await loadBoat( id, 'low' ), solids: solidsOf( id ) };
// (home: bow in, by the way in she has, near enough for her lines: Berths.lieAt, approachOf)
const home = ( id, turn = Math.PI ) => {

	// (bow in: as he brings her in, for her lines to take)
	const B = berthOf( id ), w = turn ? comeIn( id ) : lieAt( id, B.position.x, B.position.z, B.heading );
	return { ...w, berth: true, lane: approachOf( id ).out, lines: ( x, z, yaw ) => lieAt( id, x, z, yaw ) };

};
const find = ( id, from, to, low = SEA - 0.1 ) => {

	const job = plan( { chart, boat: shapeOf( id, boats[ id ].model.handling, ableOf( id ).draught ), from, to, water: { low, swell: 0.2 }, solids: boats[ id ].solids } );
	let r = job.next();
	while ( ! r.done ) r = job.next();
	return r.value;

};

// steered there: { ok, why, t, plans, pile, ground (m/s, the hardest), off: m from the end of it }
function sail( id, from, to, cond, { sea = false, secs = 3000, near = null } = {} ) {

	const { model, solids } = boats[ id ], w = weatherAt( 30, cond ), dir = towardOf( w.windAngle ), A = ableOf( id ), wind = { x: dir.x * w.wind, z: dir.y * w.wind };
	G.seaLevel.value = SEA;
	G.windSpeed.value = w.wind;
	G.windDir.value.set( dir.x, dir.y );
	let query;
	if ( sea ) {

		const waves = new Waves( { tier: 'low', terrain: T } );
		waves.setWindDir( dir, from );
		waves.setSea( seaSwell( w.swell, w.blow ), w.windSea );
		waves.setSwell( 0, w.period, w.period, from, G.time.value, seaTurn( w.swell, w.blow ), seaPeriodOf( w.swell, w.windSea, w.blow ) );
		query = new WaterQuery( waves, T );

	} else {

		query = { latency: 0.05, allocate: () => 0, setPoint() {}, cpuValid: true, version: 0, resultTime: 0, cpu: new Float32Array( 4096 ), resultInputs: new Float64Array( 4096 ), update() {

			this.version ++;
			this.resultTime = G.time.value;

		} };
		for ( let i = 0; i < 1024; i ++ ) query.cpu[ i * 4 ] = SEA;

	}

	const b = new BoatController( { model, query, terrain: T, colliders: solids } );
	b.windAt = () => w.wind;
	b.moored = false;
	b.driven = true;
	b.position.set( from.x, SEA, from.z );
	b.quaternion.setFromAxisAngle( new Vector3( 0, 1, 0 ), from.yaw || 0 );
	// (off her berth: pushed off, as crew/Hands.js has her)
	const fend = approachOf( id ).fend;
	if ( fend && Math.hypot( from.x - berthOf( id ).position.x, from.z - berthOf( id ).position.z ) < 1 ) b.velocity.set( fend[ 0 ], 0, fend[ 1 ] );
	const p = new Pilot( id ), dt = 1 / 60, opt = { berth: to.berth ? to : null };
	const out = { ok: false, why: null, t: 0, plans: 0, pile: 0, ground: 0, top: 0, ran: 0 };
	while ( out.plans < 6 ) {

		const r = find( id, { x: b.position.x, z: b.position.z, yaw: b.getYaw() }, to );
		out.plans ++;
		if ( ! r.ok ) return { ...out, why: `no way: ${ r.why }` };
		out.metres = out.metres ?? r.metres;
		p.go( r.points, opt );
		for ( ;; ) {

			out.t += dt;
			G.time.value += dt;
			b.queueQueries();
			query.update();
			const H = seaHere( w, G.seaLevel.value - T.heightAt( b.position.x, b.position.z ) );
			const state = p.step( b, dt, { ease: easeOf( strainOf( id, H, w.wind ), H, A.seas[ 0 ] ), wind, near } );
			if ( state === 'there' ) {

				const end = to.berth ? to : r.points[ r.points.length - 1 ];
				return { ...out, ok: true, off: Math.hypot( b.position.x - end.x, b.position.z - end.z ), yaw: b.getYaw(), speed: b.speed };

			}

			if ( out.t > secs ) return { ...out, why: 'time' };
			if ( state !== 'going' ) {

				out.why = state;
				break;

			}

			b.setInput( p.th, p.st, dt );
			b.update( dt );
			const c = b.contact;
			out.pile = Math.max( out.pile, c.pile );
			if ( c.aground ) out.ground = Math.max( out.ground, 0.01, c.ground, c.slide );
			c.pile = c.ground = c.slide = 0;
			c.aground = false;
			out.top = Math.max( out.top, b.speed );
			out.ran += b.speed * dt;
			if ( near ) for ( const n of near ) n.least = Math.min( n.least ?? Infinity, Math.hypot( b.position.x - n.x, b.position.z - n.z ) );

		}

	}

	return out;

}

// ---- the ways through
{

	const at = home( 'lobster', 0 ), from = { x: at.x, z: at.z, yaw: at.heading };
	const said = ( to, why ) => {

		const r = find( 'lobster', from, to );
		return ! r.ok && r.why === why ? r : null;

	};

	ok( said( { x: 0, z: - 300 }, WHY.land ) && said( { x: 20, z: - 42 }, WHY.land ), 'a mark on the land, or on the beach: no way, and why' );
	const reef = said( { x: - 78, z: 58 }, WHY.shallow ), top = said( { x: - 5700, z: 8280 }, WHY.shallow );
	ok( reef && reef.depth < 3 && top, `inside the bay's reef, or on the bank's bar: too shoal for her (${ reef && reef.depth.toFixed( 1 ) } m there at low water)` );
	ok( find( 'console', from, { x: 60, z: - 14 } ).why === WHY.shallow || find( 'lobster', from, { x: 60, z: - 14 } ).why === WHY.shallow, 'the shallows by the beach: too shoal for the lobster boat' );
	ok( find( 'lobster', { x: 0, z: - 300, yaw: 0 }, { x: 300, z: 900 } ).why === WHY.here, 'and from nowhere she could be' );
	const N = find( 'lobster', from, { x: 100, z: - 1100 } ), straight = Math.hypot( 100 - from.x, - 1100 - from.z );
	ok( N.ok && N.metres > straight * 1.5, `round the island to its north side: ${ N.metres.toFixed( 0 ) } m, not the ${ straight.toFixed( 0 ) } over it` );
	const bank = find( 'lobster', from, { x: - 6600, z: 9600 } );
	ok( bank.ok && bank.points.length > 4 && bank.metres > Math.hypot( 6664, 9563 ), `past the bank: round its bar (${ bank.metres.toFixed( 0 ) } m)` );
	// (deep enough all the way, for her keel at low water; and never over anything solid)
	const least = ( r, id ) => {

		let d = Infinity;
		for ( let i = 1; i < r.points.length; i ++ ) {

			const a = r.points[ i - 1 ], b = r.points[ i ], n = Math.ceil( Math.hypot( b.x - a.x, b.z - a.z ) / 2 );
			for ( let k = 0; k <= n; k ++ ) d = Math.min( d, SEA - 0.1 - T.heightAt( a.x + ( b.x - a.x ) * k / n, a.z + ( b.z - a.z ) * k / n ) );

		}

		return d - ableOf( id ).draught;

	};

	for ( const id of Object.keys( boats ) ) {

		const H = home( id ), ways = [ find( id, { x: H.x, z: H.z, yaw: H.heading }, { x: 100, z: - 1100 } ), find( id, { x: 100, z: - 1100, yaw: 0 }, H ), find( id, { x: - 9000, z: 9500, yaw: 0 }, H ) ];
		ok( ways.every( ( r ) => r.ok && least( r, id ) > 0.3 ), `the ${ id }: ${ ways.map( ( r ) => r.ok ? `${ least( r, id ).toFixed( 1 ) } m` : r.why ).join( ', ' ) } under her keel at the least, out round the island, and home from there and from past the bank` );

	}

	const out = find( 'lobster', from, { out: 1.5 * 1852 } ), end = out.points[ out.points.length - 1 ];
	ok( out.ok && Math.abs( out.metres - 2778 ) < 5 && T.heightAt( end.x, end.z ) < - ROUTE.deep && Math.hypot( end.x, end.z + 442 ) > 2500, `1.5 nautical miles offshore: ${ out.metres.toFixed( 0 ) } m of it, ending over ${ ( - T.heightAt( end.x, end.z ) ).toFixed( 0 ) } m of water` );
	const north = find( 'lobster', { x: 100, z: - 1000, yaw: 0 }, { out: 1852 } ), e2 = north.points[ north.points.length - 1 ];
	ok( north.ok && e2.z < - 2000, `and from the north side, on out to the north (${ e2.x.toFixed( 0 ) }, ${ e2.z.toFixed( 0 ) })` );
	// (a way in and out she's given, as a berth might have: Berths.approachOf)
	const lane = [ [ at.x + 1, at.z + 14 ], [ at.x + 6, at.z + 40 ], [ at.x + 6, at.z + 70 ] ], given = find( 'lobster', { ...from, lane }, { x: 300, z: 900 } );
	ok( given.ok && lane.slice( 0, 2 ).every( ( [ x, z ] ) => given.points.some( ( p ) => Math.hypot( p.x - x, p.z - z ) < 0.1 ) ), 'out by the way her berth has, when it has one' );
	// (a few milliseconds a slice)
	const job = plan( { chart, boat: shapeOf( 'lobster', boats.lobster.model.handling, 1 ), from: { x: 100, z: - 1100, yaw: 0 }, to: at, water: { low: SEA }, solids: boats.lobster.solids } );
	let n = 0;
	while ( ! run( job, 2 ) ) n ++;
	ok( n > 4 && job.result.ok, `worked out a couple of milliseconds a frame: ${ n + 1 } frames` );

}

// ---- steered
const show = ( r ) => `${ r.t.toFixed( 0 ) } s${ r.plans > 1 ? `, ${ r.plans - 1 } more try` : '' }`;
const clean = ( r ) => r.ok && r.pile < 0.3 && r.ground === 0;
const roads = ( id ) => ( { x: home( id ).x, z: home( id ).z + 20, room: 30, near: 200 } );
const ALL = !! process.env.PILOT_ALL, ids = process.env.PILOT_BOAT ? [ process.env.PILOT_BOAT ] : [ 'lobster', 'sportfisher', 'crabber' ];
if ( ALL && ! process.env.PILOT_BOAT ) ids.push( 'console' );
for ( const id of ids ) for ( const cond of [ 'fair', 'breezy', 'gale' ] ) {

	const U = weatherAt( 30, cond ).wind, H = U > SKIPPER[ id ].lay ? roads( id ) : home( id ), B = home( id ), O = home( id, 0 ), at = { x: O.x, z: O.z, yaw: O.heading }, turned = { x: B.x, z: B.z, yaw: B.heading };
	const trips = [
		[ 'home from behind the island', { x: 100, z: - 1100, yaw: 1 }, H ], [ 'from by the windward reef', { x: - 560, z: - 1000, yaw: 2 }, H ], [ 'from the west flats\' edge', { x: - 1000, z: 100, yaw: 0 }, H ],
		[ 'from the east', { x: 900, z: - 300, yaw: - 2 }, H ], [ 'from far out', { x: 2500, z: 3000, yaw: 0.5 }, H ], [ 'mark to mark', { x: 900, z: 400, yaw: 3 }, { x: - 700, z: 500 } ],
		// (past `leave` he won't take her off her berth)
		...( U > SKIPPER[ id ].leave ? [ [ 'out from the bay', { x: 20, z: 150, yaw: 3 }, { out: 2000 } ] ] : [ [ 'out 1.5 nautical miles', at, { out: 2778 } ], [ 'to a mark south, from bow in', turned, { x: 300, z: 900 } ], [ 'to a mark north, from bow in', turned, { x: - 300, z: - 1150 } ] ] ),
	];
	// (and all about the bay, whichever way she's lying)
	let s = 7;
	const rnd = () => ( s = ( s * 16807 ) % 2147483647 ) / 2147483647;
	while ( trips.length < ( ALL ? 28 : 16 ) ) {

		const x = - 40 + rnd() * 160, z = 50 + rnd() * 150;
		if ( ( x > 40 && x < 72 && z < 62 ) || ( x < - 10 && z < 110 ) || ( x > 105 && z < 100 ) ) continue;
		trips.push( [ `the bay (${ x.toFixed( 0 ) }, ${ z.toFixed( 0 ) })`, { x, z, yaw: rnd() * 6.28 }, H ] );

	}

	const rs = trips.map( ( [ name, from, to ] ) => ( { name, r: sail( id, from, to, cond ) } ) ), bad = rs.filter( ( x ) => ! clean( x.r ) );
	// (the console, light and quick to blow about, is let nudge her finger now and then. There's no hand to hire on her yet)
	// ((M22) nor the crab boat, 16 m of her on one screw, once in fair weather)
	const most = id === 'console' ? 3 : id === 'crabber' && cond === 'fair' ? 1 : ALL && ( ( id === 'sportfisher' && cond === 'breezy' ) || ( id === 'lobster' && cond === 'gale' ) ) ? 1 : 0;
	ok( bad.length <= most, `the ${ id } in ${ { fair: 'fair weather', breezy: 'a breeze', gale: 'a gale' }[ cond ] }${ U > SKIPPER[ id ].lay ? ', to off the pier' : '' }: ${ rs.length - bad.length } of ${ rs.length } there, nothing touched (${ rs.slice( 0, 6 ).map( ( x ) => show( x.r ) ).join( '; ' ) })${ bad.length ? `. Not: ${ bad.map( ( x ) => `${ x.name }: ${ x.r.ok ? `touched, ${ Math.max( x.r.pile, x.r.ground ).toFixed( 1 ) } m/s` : x.r.why }` ).join( '; ' ) }` : '' }` );
	const long = rs.filter( ( x ) => x.r.ok && x.r.metres > 700 );
	ok( long.every( ( x ) => x.r.top < SKIPPER[ id ].cruise * 1.35 && x.r.ran < x.r.metres * 1.35 + 60 ), `   no faster than ${ Math.max( ...long.map( ( x ) => x.r.top ) ).toFixed( 1 ) } m/s, and straight about it` );

}

// ---- and in the sea itself, not on flat water
for ( const id of ids ) {

	const rs = [ [ 'fair', { x: 90, z: 330, yaw: 2 }, home( id ) ], [ 'breezy', { x: - 20, z: 300, yaw: 1 }, weatherAt( 30, 'breezy' ).wind > SKIPPER[ id ].lay ? roads( id ) : home( id ) ], [ 'breezy', { x: 600, z: 700, yaw: 0 }, { x: 60, z: 1300 } ], [ 'gale', { x: 300, z: 700, yaw: 0 }, roads( id ) ] ].map( ( [ c, a, b ] ) => sail( id, a, b, c, { sea: true } ) );
	ok( rs.every( id === 'console' ? ( r ) => r.ok : clean ), `the ${ id } in the sea, fair, breezy and a gale: ${ rs.map( ( r ) => r.ok ? `${ show( r ) }${ r.pile || r.ground ? ' touched' : '' }` : r.why ).join( '; ' ) }` );

}

// ---- someone in the water in her way: slowed for, and gone round
{

	const swim = [ { x: 0, z: 700, swimmer: true, vx: 0, vz: 0 } ], r = sail( 'lobster', { x: 0, z: 400, yaw: 0 }, { x: 0, z: 1000 }, 'fair', { near: swim } );
	ok( clean( r ) && swim[ 0 ].least > 7, `a swimmer right in her way: gone round, ${ swim[ 0 ].least.toFixed( 0 ) } m off` );

}

if ( fails ) {

	console.log( `${ fails } failed` );
	process.exit( 1 );

}

console.log( 'all passed' );
