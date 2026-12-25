// (M16) Lobster traps (game/Traps.js, world/boat/TrapModel.js): the track and what it doesn't count toward, where one may be
// set, the soak by the nights, what comes up against real catch rates, the gauge, what a hurricane does ((M22) none lost, none moved), the save per
// player, the buoys everyone sees, and what's drawn against its budget.
import { readFileSync } from 'node:fs';
import { UPGRADES, gearStats, defaultUpgrades, UNLOCK, unlockProgress } from '../src/game/Gear.js';
import { tipFor } from '../src/game/Guide.js';
import { GameState } from '../src/game/GameState.js';
import { FISH, CARAPACE } from '../src/game/FishTable.js';
import { lastHurricane } from '../src/game/Weather.js';
import { MAX_MARKS } from '../src/game/Chart.js';
import { BOTTOMS, SOAK, STORM, WARP_M, HAULER_MS, FLOAT, grown, SEEN, aboardTraps, backTold, baitCovers, baitOne, baitedAboard, bottomAt, buoyColours, buoyGrown, buoyOffset, buoyRecord, cleanBuoys, cleanTraps, haulOf, meanCatch, newTraps, nightsIn, ownedTraps, settle, soakOf, soakSaid, touchedBy, trapsTold, whyNot } from '../src/game/Traps.js';
import { TrapWork } from '../src/game/TrapWork.js';
import { MAX, STOW, TRAP, trapColliders, trapGeometry, buoyGeometry, lobsterInTrap } from '../src/world/boat/TrapModel.js';
import { triangleCount } from '../src/world/boat/GeoKit.js';
import { HullLines } from '../src/world/boat/HullLines.js';
import { BoatModel } from '../src/world/BoatModel.js';

let failed = 0;
const ok = ( c, label ) => {

	console.log( `${ c ? 'ok  ' : 'FAIL' } ${ label }` );
	if ( ! c ) failed ++;

};

// ---- the track: 2, then 4, then 8, on the lobster boat, none toward the sportfisher's unlock
const track = UPGRADES.traps;
ok( track.on === 'lobster' && track.unlock === false, 'the traps are the lobster boat\'s, and not asked for by the sportfisher\'s unlock' );
ok( track.levels.map( ( l ) => l.traps ).join() === '0,2,4,8', 'none, then 2, 4, 8' );
const u = defaultUpgrades();
u.traps = 2;
ok( gearStats( u, 'lobster' ).traps === 4 && gearStats( u, 'console' ).traps === undefined, 'they count only aboard her' );
ok( ownedTraps( u ) === 4, 'but they\'re yours whichever boat you\'re in' );
const hers = [ 'hold', 'fuel', 'engine', 'baitWell', 'fishFinder', 'lights', 'anchor', 'bilgePump' ].reduce( ( n, k ) => n + UNLOCK[ k ], 0 );
ok( hers === 12 && UNLOCK.traps === undefined && unlockProgress( u ).done === unlockProgress( defaultUpgrades() ).done, 'the unlock\'s 12 of hers are still 12, traps or no traps' );

// ---- the bottom, and where one may be set
ok( bottomAt( { reefDist: 10 } ) === 'edge' && bottomAt( { reefDist: - 20 } ) === 'coral', 'off the reef\'s edge; on live coral' );
ok( bottomAt( { reefDist: 200, sand: 1 } ) === 'sand' && bottomAt( { reefDist: 200, grass: 1 } ) === 'grass' && bottomAt( { reefDist: 200 } ) === 'hard' && bottomAt( { reefDist: 200, creek: 1 } ) === 'mud', 'sand, grass, hard bottom, mangrove mud' );
ok( bottomAt( { onMap: false } ) === 'shelf' && bottomAt( { onMap: false, patch: 0.8 } ) === 'edge', 'off the island\'s map: the shelf, and the bank\'s patch reefs' );
ok( BOTTOMS.edge.q > BOTTOMS.hard.q && BOTTOMS.hard.q > BOTTOMS.shelf.q && BOTTOMS.shelf.q > BOTTOMS.grass.q && BOTTOMS.grass.q > BOTTOMS.sand.q && BOTTOMS.sand.q > BOTTOMS.mud.q, 'each fishes as it should against the next' );
const here = { depth: 12, bottom: 'edge' };
ok( whyNot( here ) === null, 'set here' );
ok( whyNot( { ...here, depth: WARP_M + 1 } ) && whyNot( { ...here, depth: 1 } ) && whyNot( { ...here, bottom: 'coral' } ) && whyNot( { ...here, speed: 3 } ) && whyNot( { ...here, dock: 10 } ), 'not past the warp, too shallow, on coral, under way, or in the fairway' );

// ---- the soak
ok( nightsIn( 12, 18 ) === 0, 'set at noon, hauled at dusk: no night' );
ok( nightsIn( 12, 36 ) === 1 && nightsIn( 12, 12 + 24 * 7 ) === 7, 'a night a day' );
ok( Math.abs( nightsIn( 22, 24 ) - 0.2 ) < 1e-9, 'part of a night' );
const trap = { T: 12, at: null, seed: 1 };
const after = ( d ) => meanCatch( 1, soakOf( trap, 12 + d * 24, 0 ) );
ok( after( 0.1 ) === 0, 'nothing before dark' );
ok( after( 1 ) < after( 3 ) && after( 3 ) < after( 7 ) && after( 7 ) < after( 14 ), 'catch rises with the soak' );
ok( after( 3 ) - after( 1 ) > after( 14 ) - after( 12 ), 'at a decreasing rate' );
ok( after( 40 ) < after( 14 ) && after( 400 ) > after( 14 ) * SOAK.floor * 0.9, 'and falls as they find the way out, to a floor' );
// ((M17) Austin's fit, 1977: a haul's catch as the soak's B^0.10, of the two weeks' catch (n / 14)^0.1)
ok( Math.abs( grown( 1 ) - 0.768 ) < 0.001 && Math.abs( grown( 3 ) - 0.857 ) < 0.001 && Math.abs( grown( 7 ) - 0.933 ) < 0.001 && grown( 14 ) === 1 && grown( 30 ) === 1, `of the fortnight's catch: ${ grown( 1 ).toFixed( 2 ) } after a night, ${ grown( 3 ).toFixed( 2 ) } after three, ${ grown( 7 ).toFixed( 2 ) } after a week (M16's 0.29, 0.64, 0.91)` );
ok( grown( 0 ) === 0 && Math.abs( grown( 0.5 ) - grown( 1 ) / 2 ) < 1e-9, 'within the first night they come in as it goes' );
ok( Math.abs( meanCatch( 1, { days: 14, nights: 14 }, false ) - SOAK.most * 0.35 ) < 1e-9, 'unbaited, its share of the two weeks\' catch' );
ok( after( 1 ) > 0.75 * after( 14 ), `a night's soak brings most of a fortnight's: ${ after( 1 ).toFixed( 2 ) } of ${ after( 14 ).toFixed( 2 ) }` );
ok( HAULER_MS === 1.2, 'the hauler at 236 ft a minute, within makers\' 166 to 600' ); // ((M17) of its own best: its bait's used up long before)
ok( soakOf( { T: 500, at: 0 }, 400, 3600e3 * 48 ).hours === 48, 'a room whose clock\'s behind: the real time' );

// what comes up, over many hauls: lobsters a trap, how many legal, against the fishery
const many = ( id, days, depth, q = BOTTOMS[ id ].q, size = BOTTOMS[ id ].sizeCm ) => {

	let n = 0, legal = 0, berried = 0, by = 0;
	const N = 4000;
	for ( let i = 0; i < N; i ++ ) {

		const h = haulOf( { seed: i * 7919 + 1, T: 12, at: null }, q, size, depth, 12 + days * 24, 0 );
		n += h.lobsters.length;
		legal += h.lobsters.filter( ( l ) => l.cm >= FISH.lobster.minCm && ! l.berried ).length;
		berried += h.lobsters.filter( ( l ) => l.berried ).length;
		if ( h.others.length ) by ++;

	}

	return { per: n / N, legal: legal / N, share: legal / Math.max( 1, n ), berried: berried / Math.max( 1, n ), by: by / N };

};

const edge = many( 'edge', 10, 15 ), grass = many( 'grass', 10, 5 ), sand = many( 'sand', 10, 10 );
console.log( '    a ten-day soak: reef\'s edge', edge, '· grass', grass, '· sand', sand );
ok( edge.per > 2 && edge.per < 4, 'about 3 lobsters a trap on the best ground, as lightly fished Florida\'s 24 kg a season' );
// ((M19) at the Bahamas' 3 1/4 in, not Florida's 3 in the fishery's 55% was had at: the same lobsters, fewer of them legal)
ok( edge.share > 0.3 && edge.share < 0.5, `about a third of them legal, at the Bahamas' 3 1/4 in (${ ( edge.share * 100 ).toFixed( 0 ) }%)` );
ok( grass.share < edge.share * 0.5, 'the grass: mostly shorts' );
ok( sand.per < edge.per * 0.2, 'open sand: next to nothing' );
ok( edge.by > 0.25 && edge.by < 0.4, 'a third come up with something else in them' );
ok( edge.berried > 0.02 && edge.berried < 0.1, 'a few carrying eggs' );
const h0 = haulOf( { seed: 77, T: 12, at: null }, 1, 1.5, 12, 200, 0 ), h1 = haulOf( { seed: 77, T: 12, at: null }, 1, 1.5, 12, 200, 0 );
ok( JSON.stringify( h0 ) === JSON.stringify( h1 ), 'the same soak, the same trap: the same catch, however often it\'s asked' );
ok( h0.lobsters.every( ( l ) => l.kg > 0 && l.cm >= 15 && l.cm <= 42 ), 'sized as the lobsters on the reef' );

// ---- the gauge: the game's own rule, as a diver's
const gauged = new GameState( null );
gauged.addFish( 'lobster', 0.3, 12, { method: 'trap', cm: 20, day: 3, release: 'short' } );
ok( gauged.lastCatch.why === 'short' && ! gauged.lastCatch.kept, 'a short one goes back' );
gauged.addFish( 'lobster', 0.8, 12, { method: 'trap', cm: 27, day: 3, release: 'berried' } );
ok( gauged.lastCatch.why === 'berried' && ! gauged.lastCatch.kept, 'a berried one goes back' );
gauged.upgrades.hold = 2;
gauged.boat = 'lobster'; // (her insulated hold, 160 kg)
// ((M19) the Bahamas' rules for a resident: no bag a day, but no more than 250 lb aboard)
ok( ! FISH.lobster.bag && Math.abs( FISH.lobster.aboardKg - 250 * 0.45359237 ) < 0.1 && Math.abs( FISH.lobster.minCm * CARAPACE - 3.25 * 2.54 ) < 0.03, 'the Bahamas\' crawfish: 3 1/4 in of carapace, no bag a day, 250 lb aboard' );
let kept = 0;
for ( let i = 0; i < 200 && ! gauged.lastCatch?.aboard; i ++ ) if ( gauged.addFish( 'lobster', 1.5, 12, { method: 'trap', cm: 30, day: 3 } ) ) kept ++;
const aboard = gauged.aboardKg( 'lobster' );
ok( kept > 6 && gauged.lastCatch.aboard && ! gauged.lastCatch.kept && aboard <= FISH.lobster.aboardKg && aboard > FISH.lobster.aboardKg - 1.5, `${ kept } kept in a day, ${ aboard.toFixed( 1 ) } kg aboard, then the next goes back: 250 lb's the most` );

// ---- a hurricane: it reaches more of the shallow ones than the deep, and more the stronger it is
ok( touchedBy( 1, 5 ) > touchedBy( 1, 30 ) && touchedBy( 3, 5 ) > touchedBy( 1, 5 ), 'the shallower and the stronger, the more touched' );
ok( touchedBy( 1, 5 ) < 0.6 && touchedBy( 3, 5 ) * STORM.buoy > 0.3 && touchedBy( 3, 5 ) * STORM.buoy < 0.5, `a big one on the shallows has about as many buoys as Irma had traps (${ ( touchedBy( 3, 5 ) * STORM.buoy * 100 ).toFixed( 0 ) }%)` );
const seaAt = ( d ) => () => d;
// (your own hurricane, of each category: the same one for the same `since`)
const ofCat = {};
for ( let since = 100; since < 4000 && Object.keys( ofCat ).length < 3; since += 7 ) {

	const h = lastHurricane( since + 300, 400, 'hurricane', since );
	if ( h && ! ofCat[ h.cat ] ) ofCat[ h.cat ] = since;

}

ok( Object.keys( ofCat ).join() === '1,2,3', `(M22) a hurricane's reckoned at its own category (${ Object.keys( ofCat ) }): with none given they were all 4s to a trap` );
const fates = ( d, since = ofCat[ 3 ], n = 300 ) => {

	const traps = newTraps();
	for ( let i = 0; i < n; i ++ ) traps.set.push( { x: i, z: 0, T: since - 90, at: 0, seed: i * 1009 + 7, buoy: true, mark: i, seen: since - 90, q: 1, size: 0 } );
	const ev = settle( traps, since + 300, { depth: seaAt( d ), pick: 'hurricane', since, now: 1000 } );
	return { traps, ev, cut: traps.set.filter( ( t ) => ! t.buoy ).length };

};
const shallow = fates( 5 ), deep = fates( 30 ), weak = fates( 5, ofCat[ 1 ] );
console.log( '    a Category 3, 300 traps:', shallow.ev.length, 'touched at 5 m,', shallow.cut, 'buoys gone;', deep.ev.length, 'and', deep.cut, 'at 30 m; a Category 1 at 5 m:', weak.ev.length, 'and', weak.cut );
ok( shallow.ev.length > deep.ev.length * 1.5 && shallow.cut > deep.cut && shallow.cut > weak.cut, 'more in the shallows, and the bigger it is' );
ok( shallow.ev.every( ( e ) => e.fate === 'buoy' ? ! e.trap.buoy : e.fate === 'open' && e.trap.buoy ) && shallow.ev.length === shallow.traps.set.filter( ( t ) => t.T !== ofCat[ 3 ] - 90 ).length, 'each said as it was: its buoy gone, or only knocked open' );
ok( settle( shallow.traps, ofCat[ 3 ] + 300, { depth: seaAt( 5 ), pick: 'hurricane', since: ofCat[ 3 ] } ).length === 0, 'and the same storm\'s not reckoned twice' );
ok( settle( newTraps(), 600, { depth: seaAt( 5 ), pick: null, since: 0 } ).length === 0, 'no traps, no story' );

// (M22) none lost and none moved, whatever blows: many seeds, categories 1 to 4 and depths, and through the save each time
{

	let storms = 0, cut = 0, bad = 0, un = 0;
	const G = new GameState( null );
	G.upgrades.traps = 3;
	const owned = ownedTraps( G.upgrades );
	for ( const [ cat, since ] of [ ...Object.entries( ofCat ), [ 4, ofCat[ 3 ] ] ] ) for ( const depth of [ 1.5, 5, 12, 25, 36.6 ] ) for ( let k = 0; k < 60; k ++ ) {

		const set = [];
		for ( let i = 0; i < 1 + k % 8; i ++ ) set.push( { x: 100 * i + k * 0.1, z: - 40 - k, T: since - 200, at: 0, seed: ( k * 7919 + i * 104729 + Number( cat ) * 31 ) >>> 0, buoy: i % 5 !== 4, mark: 10 + i, seen: since - 200, q: 0.8, size: 0.5, ...( i % 2 ? { bait: false } : {} ) } );
		G.traps = cleanTraps( JSON.parse( JSON.stringify( { set, bait: 3, baited: 1 } ) ) );
		const was = JSON.parse( JSON.stringify( G.traps.set ) ), aboard = aboardTraps( G.traps, G.upgrades );
		// (there's no Category 4 here (Weather's HURRICANE.cats): touchedBy's still asked of one, and settle with its worst)
		settle( G.traps, since + 300, { depth: seaAt( Number( cat ) === 4 ? 0.1 : depth ), pick: 'hurricane', since, now: 5 } );
		const now = cleanTraps( JSON.parse( JSON.stringify( G.traps ) ) );
		storms ++;
		if ( now.set.length !== was.length || now.set.length + aboardTraps( now, G.upgrades ) !== owned || aboardTraps( now, G.upgrades ) !== aboard ) bad ++;
		now.set.forEach( ( t, i ) => {

			const w = was[ i ];
			if ( t.x !== w.x || t.z !== w.z || t.mark !== w.mark || t.seed !== w.seed || t.q !== w.q ) bad ++;
			if ( w.buoy && ! t.buoy ) cut ++;
			if ( ! w.buoy && t.buoy ) bad ++;
			if ( ( w.bait === false && t.bait !== false ) || t.T < w.T || t.T > since + 300 ) bad ++;
			if ( t.bait === false && w.bait !== false ) un ++;

		} );

	}

	ok( touchedBy( 4, 1 ) <= 0.95 && touchedBy( 4, 1 ) > touchedBy( 3, 1 ), 'a Category 4 touches more again' );
	ok( bad === 0 && cut > 100, `${ storms } hurricanes through the save: as many traps yours after as before, each where it was set, its mark and its bottom kept (${ cut } buoys gone, ${ un } with bait used up before it)` );

}

const T3 = ofCat[ 3 ], old1 = newTraps();
for ( let i = 0; i < 80; i ++ ) old1.set.push( { x: i, z: 0, T: T3 - 24 * 9, at: 0, seed: i * 1009 + 7, buoy: true, mark: i, seen: T3 - 24 * 9, q: 1, size: 0 }, { x: i, z: 9, T: T3 - 20, at: 0, seed: i * 1009 + 8, buoy: true, mark: i, seen: T3 - 20, q: 1, size: 0 } );
settle( old1, T3 + 300, { depth: seaAt( 5 ), pick: 'hurricane', since: T3, now: 5 } );
const hit = old1.set.filter( ( t ) => t.at === 5 );
ok( hit.length > 40 && hit.every( ( t ) => ( t.z === 0 ) === ( t.bait === false ) ), 'one it knocked open soaks afresh, on the bait it had left: none, if that was used up before' );
const note = trapsTold( [ { fate: 'buoy' }, { fate: 'buoy' }, { fate: 'open' } ] ), one = trapsTold( [ { fate: 'buoy' } ] ), opened = trapsTold( [ { fate: 'open' } ] );
ok( note.length === 2 && /2 of your buoys/.test( note[ 0 ] ) && /tie on another/.test( note[ 0 ] ) && /down to one more/.test( note[ 1 ] ) && one.length === 1 && opened.length === 1, `Marta's note: ${ note.join( ' ' ) } | ${ one } | ${ opened }` );
ok( ! /lost|gone in|drag|moved/.test( [ ...note, ...one, ...opened ].join( ' ' ) ), 'and nothing lost or dragged in it' );
ok( trapsTold( [] ) === null, 'nothing to say' );

// ---- the save, per player
const st = new GameState( null );
st.upgrades.traps = 3;
ok( aboardTraps( st.traps, st.upgrades ) === 8, 'all 8 aboard' );
st.traps.set.push( { x: 12.5, z: - 30, T: 40, at: 1000, seed: 9, buoy: false, mark: 3, seen: 41, q: 0.8, size: 0.5 } );
ok( aboardTraps( st.traps, st.upgrades ) === 7, 'less the one set' );
const back = new GameState( null );
ok( back.fromJSON( JSON.parse( JSON.stringify( st.toJSON() ) ) ) && JSON.stringify( back.traps ) === JSON.stringify( st.traps ), 'kept in the save' );
const older = new GameState( null );
const j = st.toJSON();
delete j.traps;
ok( older.fromJSON( JSON.parse( JSON.stringify( j ) ) ) && older.traps.set.length === 0, 'a save from before has none' );
const junk = cleanTraps( { set: [ null, { x: 'a' }, { x: 1, z: 2, T: 3 }, ...Array( 20 ).fill( { x: 1, z: 2, T: 3 } ) ], lost: - 4, back: 'x' } );
ok( junk.set.length === 8 && junk.lost === undefined && junk.back === 0 && junk.set[ 0 ].buoy === true, 'and a bad one\'s cleaned' );
st.reset();
ok( st.traps.set.length === 0 && st.traps.back === 0, 'a new game has none' );
ok( new GameState( null ).chart.mark( 1, 2, 3, true ).trap === true, 'a trap\'s mark says so' );
const ch = new GameState( null );
ch.chart.mark( 1, 2, 3, true );
ch.chart.mark( 4, 5, 6 );
const ch2 = new GameState( null );
ch2.chart.fromJSON( JSON.parse( JSON.stringify( ch.chart.toJSON() ) ) );
ok( ch2.chart.marks[ 0 ].trap === true && ! ch2.chart.marks[ 1 ].trap, 'and it\'s saved with the chart' );
for ( let i = 0; i < 60; i ++ ) ch.chart.mark( i, i );
const crowded = ch.chart.mark( 7, 8, 9, true ), ch3 = new GameState( null );
ch3.chart.fromJSON( JSON.parse( JSON.stringify( ch.chart.toJSON() ) ) );
ok( ch.chart.own === MAX_MARKS && ch.chart.mark( 1, 1 ) === null && crowded && ch3.chart.marks.length === MAX_MARKS + 2 && ch3.chart.marks.some( ( m ) => m.id === crowded.id ), '(M22) a trap\'s mark has room on a chart full of your own, and is kept' );

// ---- the buoys everyone sees
const rec = buoyRecord( { name: 'Marisol', traps: { set: [ { x: 1.26, z: 2, buoy: true }, { x: 9, z: 9, buoy: false } ] }, at: 5000 } );
ok( rec.b.length === 1 && rec.b[ 0 ][ 0 ] === 1.3, 'only those with a buoy on' );
const clean = cleanBuoys( { a: rec, b: { v: 1, at: 5000, b: [ [ 1 ], 'x' ] }, c: { v: 2, at: 5000, b: [ [ 1, 2 ] ] }, d: { ...rec, at: - 1e12 }, e: null }, 6000 );
ok( Object.keys( clean ).join() === 'a' && clean.a.n === 'Marisol', 'others\' saves, of any version, and long gone ones let go' );
ok( JSON.stringify( buoyOffset( 12.3, - 4, 10 ) ) === JSON.stringify( buoyOffset( 12.3, - 4, 10 ) ) && Math.hypot( buoyOffset( 12.3, - 4, 10 ).x, buoyOffset( 12.3, - 4, 10 ).z ) <= 6, 'each buoy lies off its trap the same on every device' );
const pal = new Set();
for ( let i = 0; i < 60; i ++ ) pal.add( buoyColours( `player-${ i }` ).join() );
ok( pal.size >= 6 && buoyColours( null ).length === 2, 'each owner has their own colours' );
// ((v2.8.0) a bright float, orange or yellow, whoever's it is: their own colour's its band)
ok( [ ...pal ].every( ( c ) => [ FLOAT.orange, FLOAT.yellow ].includes( Number( c.split( ',' )[ 0 ] ) ) ) && [ ...pal ].some( ( c ) => c.startsWith( FLOAT.yellow + ',' ) ) && [ ...pal ].some( ( c ) => c.startsWith( FLOAT.orange + ',' ) ), 'every float bright orange or yellow' );
{

	const g = buoyGeometry(), P = g.attributes.position, A = g.attributes.aux;
	let top = - 1, wide = 0;
	for ( let i = 0; i < P.count; i ++ ) if ( A.getW( i ) < 2.5 ) {

		top = Math.max( top, P.getY( i ) );
		wide = Math.max( wide, Math.hypot( P.getX( i ), P.getZ( i ) ) );

	}

	ok( wide > 0.2 && top > 0.33, `a ball 43 cm across riding high: ${ ( wide * 200 ).toFixed( 0 ) } cm, ${ ( top * 100 ).toFixed( 0 ) } cm out of the water (the bullet was 15 cm across)` );

}

// ---- (M22) made out from the helm: drawn bigger with the distance (docs/m22/traps.md: a pixel and lost by 150 m before)
{

	const k = 360 / Math.tan( 35 * Math.PI / 180 ), phone = 195 / Math.tan( 35 * Math.PI / 180 ), px = ( d, kk = k, mine = true ) => SEEN.across * buoyGrown( d, kk, mine ) / d * kk;
	ok( buoyGrown( 5, k ) < 1.001 && buoyGrown( 20, k ) < 1.02 && buoyGrown( 40, k ) < 1.2, 'near by, its own size, its band as it was' );
	let least = Infinity, was = 0, on = true;
	for ( let d = 5; d <= 300; d += 5 ) {

		const g = buoyGrown( d, k );
		least = Math.min( least, px( d ) );
		if ( g < was ) on = false;
		was = g;

	}

	ok( least >= 4.9 && on && buoyGrown( 5000, k ) === SEEN.most, `never under ${ least.toFixed( 1 ) } px across to 300 m at 1280 x 720, growing smoothly to ${ SEEN.most } times and no more (it was ${ ( SEEN.across / 150 * k ).toFixed( 1 ) } px at 150 m)` );
	ok( px( 150, phone ) > 4.9 && px( 150, k, false ) > 3.9 && px( 150, k, false ) < px( 150 ), 'on a phone too; someone else\'s a little less than yours' );
	const crowd = new TrapWork( { app: { tier: 'high', camera: { position: { x: 0, y: 2, z: 0 } }, terrainData: { heightAt: () => - 8 }, settings: { day: 1, timeOfDay: 1 }, together: null }, state: { traps: { set: Array.from( { length: 8 }, ( _, i ) => ( { x: 400 + i, z: 0, T: 0, seed: 1, buoy: true } ) ) } } } );
	crowd.others = Object.fromEntries( [ 'a', 'b', 'c' ].map( ( id, j ) => [ id, { n: id, b: Array.from( { length: 8 }, ( _, i ) => [ 50 + i * 9, j * 20 ] ) } ] ) );
	crowd._gather();
	ok( crowd._near.length === MAX.buoy && crowd._near.filter( ( n ) => n.mine ).length === 8 && crowd._near[ 0 ].d < crowd._near[ 9 ].d, 'with more about than are drawn, all of yours are' );

}

ok( [ 'keyboard', 'touch', 'gamepad' ].every( ( d ) => [ 'trapBait', 'bottomMode' ].every( ( id ) => /<b>/.test( tipFor( id, d, new GameState( null ) ) ) ) ), 'the tips on them have their words on every device' );

// ---- (M22) its bait, and how long it's soaked, said of one that's down; and how far the bait you have goes
ok( soakSaid( { bait: false }, { nights: 0.2 } ) === 'not a night down yet · no bait in it' && soakSaid( {}, { nights: 1 } ) === 'a night down · baited' && soakSaid( {}, { nights: 6.2 } ) === '6 nights down · its bait\'s used up', 'baited or not, and how long it\'s been down' );
{

	const has = ( bait, level ) => baitCovers( { bait }, { traps: level } );
	ok( has( 0, 3 ) === null && has( 4, 0 ) === null && has( 4, 3 ) === 'bait for 4 traps of your 8' && has( 12, 3 ) === 'bait for 12 traps: all 8 once, and 4 over' && has( 8, 2 ) === 'bait for 8 traps: all 4 twice' && has( 2, 1 ) === 'bait for 2 traps: both once', `how far it goes: ${ has( 12, 3 ) }` );
	const m = new TrapWork( { app: { settings: { day: 3, timeOfDay: 12 } }, state: { traps: { set: [ { mark: 7, T: 12, buoy: false, bait: false }, { mark: 8, T: 36, buoy: true } ] } } } );
	ok( m.markSaid( 7 ) === '2 nights down · no bait in it · its buoy\'s gone: dive on it' && m.markSaid( 8 ) === 'a night down · baited' && m.markSaid( 9 ) === null, `said at its mark on the chart: ${ m.markSaid( 7 ) }` );

}

// ---- what's drawn: its budget (6,000 triangles, 3 draw calls), the stow in her hull, walkable colliders
const L = new HullLines();
const tris = { trap: triangleCount( trapGeometry() ), buoy: triangleCount( buoyGeometry() ), lobster: triangleCount( lobsterInTrap() ) };
const worst = MAX.trap * tris.trap + MAX.buoy * tris.buoy + MAX.lobster * tris.lobster;
console.log( '    triangles:', tris, 'worst case', worst );
ok( worst <= 6000, `the worst case is ${ worst } of 6,000 triangles` );
ok( STOW.length === 8, '8 stow on her deck' );
const zs = [ ... new Set( STOW.map( ( s ) => s[ 2 ] ) ) ];
ok( STOW.every( ( [ x, , z ] ) => Math.abs( x ) + TRAP.W / 2 < L.halfBreadth( L.tAtSheerZ( z - TRAP.L / 2 ), L.deckY + 0.05 ) && z - TRAP.L / 2 > L.zAft + L.shell && z + TRAP.L / 2 < L.houseBack ) && zs.length, 'inside her bulwarks, clear of the transom and the house' );
const boxes = trapColliders( L, 8 );
ok( boxes.length === 8 && boxes.every( ( b ) => b.tag === 'trap' && b.walkable && b.solid ) && trapColliders( L, 0 ).length === 0, 'colliders for those aboard, none for those not' );
const boat = new BoatModel();
ok( ! boat.colliders.some( ( c ) => c.tag === 'trap' ) && ! Object.keys( boat.meshes ).includes( 'trap' ), 'none on her until they\'re aboard: the deck\'s as M14 left it' );

// ---- (v2.8.0) bait loaded into the traps on her deck, one at a time, and the baited ones set first
const bs = new GameState( null );
bs.upgrades.traps = 3;
ok( baitedAboard( bs.traps, bs.upgrades ) === 0 && ! baitOne( bs.traps, bs.upgrades ), 'with no bait, none baited and none to bait' );
bs.traps.bait = 3;
ok( baitOne( bs.traps, bs.upgrades ) && baitOne( bs.traps, bs.upgrades ) && bs.traps.bait === 1 && baitedAboard( bs.traps, bs.upgrades ) === 2, 'two baited, from the bait aboard' );
const toasts = [];
const bw = new TrapWork( { app: { settings: { day: 3, timeOfDay: 10 }, terrainData: { heightAt: () => - 8 } }, state: bs, tradeDay: 3, toast: ( t ) => toasts.push( t ), keyName: ( k ) => k } );
for ( let i = 0; i < 3; i ++ ) bw._startSet( 10 + i * 5, 20, 8, 'hard', aboardTraps( bs.traps, bs.upgrades ) );
ok( bs.traps.set.map( ( t ) => t.bait !== false ).join() === 'true,true,false' && baitedAboard( bs.traps, bs.upgrades ) === 0 && bs.traps.bait === 1, 'the two baited went over first, the third with none: the bait aboard\'s not put in of itself' );
ok( ! bw._hailed.has( '1,1' ) && bw._hailed.size === 3, '(M22) and not told of its buoy at once, over that' );
ok( /no bait in it.*B baits the next one first/.test( toasts.at( - 1 ) ), 'and you\'re told to bait one first' );
const rail = { kind: 'haul', phase: 'rail' };
ok( bw._bait( rail ) && rail.baited && rail.bag && bs.traps.bait === 0 && baitedAboard( bs.traps, bs.upgrades ) === 1, 'one hauled is baited again at the rail, before it\'s stacked' );
ok( bw._bait( rail ) === null && bw._bait() === null, 'and not twice, nor with the bait gone' );
bs.traps.bait = 99;
while ( baitOne( bs.traps, bs.upgrades ) );
ok( baitedAboard( bs.traps, bs.upgrades ) === aboardTraps( bs.traps, bs.upgrades ) && bs.traps.bait === 99 - 4, 'never more baited than are aboard' );
const bb = new GameState( null );
ok( bb.fromJSON( JSON.parse( JSON.stringify( bs.toJSON() ) ) ) && bb.traps.baited === 5 && cleanTraps( { set: [], baited: 40 } ).baited === 8 && cleanTraps( { set: [] } ).baited === 0, 'kept in the save, and cleaned' );

// ---- a diver at a trap whose buoy's gone ties on another (TrapWork), and only at their own, only there
const lostBuoy = { x: 10, z: 20, buoy: false };
const diver = new TrapWork( { app: {}, state: { traps: { set: [ lostBuoy, { x: 40, z: 20, buoy: true } ] }, save() {} }, toast() {} } );
diver.app = { camera: { position: { x: 60, y: - 9, z: 20 } }, terrainData: { heightAt: () => - 10 } };
const person = { prompt: null };
diver._offerDiver( person, { hit: () => false } );
ok( person.prompt === null, 'nothing to tie on away from it, nor at one with its buoy' );
diver.app.camera.position.x = 11;
diver._offerDiver( person, { hit: () => false } );
ok( /new buoy/.test( person.prompt.text ) && lostBuoy.buoy === false, 'at the trap it\'s offered' );
diver._offerDiver( person, { hit: () => true } );
ok( lostBuoy.buoy === true && diver._dirty, 'and tied on, for everyone to see' );

// ---- (M22) the whole of it: set, a hurricane, its buoy gone, its mark and Marta's note, a diver at it, and hauled
{

	const gs = new GameState( null ), said = [], notes = [], sea = 9;
	gs.upgrades.traps = 1;
	const since = ofCat[ 3 ], app = { _started: true, settings: { day: 0, timeOfDay: 0, weatherSince: since }, weatherPick: () => 'hurricane', terrainData: { heightAt: () => - sea }, camera: { position: { x: 0, y: 0, z: 0 } }, spray: null, audio: null, together: null };
	const game = { app, state: gs, tradeDay: 3, toast: ( t ) => said.push( t ), keyName: ( k ) => k, placeAt: () => null, hud: { showAwayNote: ( p, sub ) => notes.push( [ sub, ...p ] ) } };
	const w = new TrapWork( game ), clock = ( T ) => Object.assign( app.settings, { day: Math.floor( T / 24 ) + 1, timeOfDay: T % 24 } );
	clock( since - 40 );
	w._startSet( 100.3, - 50.2, sea, 'edge', 2 );
	w.job = null; // (it's down)
	const t = gs.traps.set[ 0 ], id = t.mark;
	for ( let i = 0; i < 99 && t.buoy; i ++ ) { // (a trap this storm takes the buoy of)

		t.seed = i;
		Object.assign( t, { buoy: true, seen: since - 40, T: since - 40 } );
		clock( since + 300 );
		w._settleT = 0;
		w._reckon( 1 );
		if ( t.buoy ) w._told.length = 0;

	}

	ok( ! t.buoy && gs.traps.set.length === 1 && t.x === 100.3 && t.mark === id && gs.chart.marks.some( ( m ) => m.id === id && m.trap ), 'its buoy\'s gone; it\'s down where it was set, at its mark still' );
	game.awayTold = {};
	w._note();
	const held = notes.length;
	game.awayTold = null;
	w._note();
	w._note();
	ok( held === 0 && notes.length === 1 && notes[ 0 ][ 0 ] === 'After the hurricane' && /tie on another/.test( notes[ 0 ][ 1 ] ), 'Marta\'s note on it, once, and after hers on your boat' );
	gs.chart.unmark( id );
	w._remark( t );
	ok( gs.chart.marks.some( ( m ) => m.id === t.mark && m.trap && m.x === 100 && m.z === - 50 ), 'a mark taken off by hand is put back' );
	app.camera.position = { x: 100.5, y: - sea + 1, z: - 50 };
	const me = { prompt: null };
	w._offerDiver( me, { hit: () => true } );
	ok( t.buoy && /new buoy/.test( me.prompt.text ) && buoyRecord( { name: '', traps: gs.traps, at: 0 } ).b.length === 1, 'dived on, and another tied on, for everyone to see' );
	w._startHaul( t );
	w._landed( w.job );
	ok( gs.traps.set.length === 0 && aboardTraps( gs.traps, gs.upgrades ) === 2 && ! gs.chart.marks.some( ( m ) => m.trap ) && w.job.soak.nights > 5, 'and hauled: both aboard again, its mark off your chart' );

	// an old save's: two lost, one dragged off its mark
	const o = new GameState( null );
	o.upgrades.traps = 2;
	const mk = o.chart.mark( 10, 10, 2, true ).id;
	const raw = { ...JSON.parse( JSON.stringify( o.toJSON() ) ), traps: { set: [ { x: 700, z: 20, T: 5, at: null, seed: 1, buoy: true, mark: mk, seen: 5, q: null, size: 0 } ], lost: 2, bait: 1 } };
	const load = ( d ) => {

		const g = new GameState( null );
		g.fromJSON( JSON.parse( JSON.stringify( d ) ) );
		return g;

	};
	const g1 = load( raw ), g2 = load( g1.toJSON() );
	ok( aboardTraps( g1.traps, g1.upgrades ) === 3 && g1.traps.back === 2 && g2.traps.back === 2 && aboardTraps( g2.traps, g2.upgrades ) === 3, 'those an older game had lost are back on her deck, and kept to be told of till they are' );
	const w2 = new TrapWork( { ...game, state: g2, tradeDay: 9 } );
	notes.length = 0;
	w2._firstLook();
	w2._note();
	const m2 = g2.chart.marks.filter( ( m ) => m.trap );
	ok( notes.length === 1 && notes[ 0 ][ 1 ] === backTold( 2 )[ 0 ] && load( g2.toJSON() ).traps.back === 0, `told once by Marta: ${ notes[ 0 ].slice( 1 ).join( ' ' ) } | ${ backTold( 1 )[ 0 ] }` );
	ok( m2.length === 1 && m2[ 0 ].x === 700 && g2.traps.set[ 0 ].mark === m2[ 0 ].id, 'and one dragged off its mark has its mark where it lies' );

}

// ---- no reserved words in the shaders (GLSL): TrapModel's is its own, and nothing's added to a shared one
const src = readFileSync( new URL( '../src/world/boat/TrapModel.js', import.meta.url ), 'utf8' );
const glsl = src.slice( src.indexOf( 'createTrapMaterial' ), src.indexOf( 'what\'s drawn', src.indexOf( 'createTrapMaterial' ) ) );
ok( ! /\b(patch|half|sample|input|output|filter|common|partition|active|noise|flat)\s*[=;,)]/.test( glsl ), 'no reserved words in its shader' );

process.exit( failed ? 1 : 0 );
