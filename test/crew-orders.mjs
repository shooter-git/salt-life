// (M22) A paid hand's orders (game/crew/CrewOrders.js, docs/m22/orders.md): what each boat's hands can be told, why an order can't be
// given, how far offshore and what holds it there, and an order from given to done: held for a fish and taken up again, called off,
// the helm taken, you over her side, and every way it fails, each in plain words. And what's sent of it to those riding along.
//   node test/crew-orders.mjs
import { register } from 'node:module';
register( 'data:text/javascript,' + encodeURIComponent( `
export async function resolve( specifier, context, next ) {
	if ( specifier === '@allthespaces/portal/three' ) return { url: 'data:text/javascript,export const gltfLoader = {};', shortCircuit: true };
	return next( specifier, context );
}` ) );
globalThis.window = globalThis.window || { devicePixelRatio: 1 };
const { CrewOrder, HANDS, LIMIT, ORDERS, handsOf, leftSaid, mostOut, noWay, whyNot } = await import( '../src/game/crew/CrewOrders.js' );
const { WHY } = await import( '../src/game/crew/SeaRoute.js' );
const { Hands, HAND_RPM, ordersRead } = await import( '../src/game/crew/Hands.js' );
const { SKIPPER } = await import( '../src/game/crew/Pilot.js' );
const { UPGRADES, defaultUpgrades, gearStats } = await import( '../src/game/Gear.js' );
const { burnOf } = await import( '../src/game/Seaworthy.js' );
const { THROW, drawS, handsAt, throwS } = await import( '../src/game/crew/BuoyHook.js' );
const { Vector3 } = await import( '../src/engine/index.js' );

let fails = 0;
const ok = ( c, msg ) => {

	if ( ! c ) fails ++;
	console.log( c ? 'ok  ' : 'FAIL', msg );

};

const NM = 1852;
const perM = ( id ) => ( burnOf( id )[ 0 ] + burnOf( id )[ 1 ] * HAND_RPM ** 2 ) / SKIPPER[ id ].cruise;
const base = ( over = {} ) => ( { mode: 'deck', taken: null, handed: null, fish: false, hauling: false, moored: false, hauled: false, fuelL: 150, fuelName: 'diesel', perM: perM( 'lobster' ), engine: 'running', flooding: false, strain: 0.1, strainOut: 0.2, wind: 7, lay: 15, warned: false, metresHome: 900, edge: 13000, marks: 2, buoy: null, stripped: false, set: 1, way: 0.3, stopped: false, plan: null, pilot: null, left: null, ...over } );

// ---- hired
{

	const u = defaultUpgrades();
	ok( ! handsOf( 'lobster', gearStats( u, 'lobster' ) ), 'no one aboard till he\'s hired' );
	u.deckhand = 1;
	u.sfMate = 1;
	const L = handsOf( 'lobster', gearStats( u, 'lobster' ) ), S = handsOf( 'sportfisher', gearStats( u, 'sportfisher' ) );
	ok( L && S && L.orders.join() === 'retrieve,dock,offshore,marker' && S.orders.join() === 'dock,offshore,marker' && ! handsOf( 'console', gearStats( u, 'console' ) ) && ! handsOf( 'kayak', gearStats( u, 'kayak' ) ), 'the lobster boat\'s deckhand has the four, the sportfisher\'s mate all but the buoy, and no one on the others' );
	ok( UPGRADES.deckhand.on === 'lobster' && gearStats( u, 'lobster' ).deckhandDay === 160 && UPGRADES.deckhand.unlock === false && Object.values( HANDS ).every( ( h ) => h.orders.every( ( o ) => ORDERS[ o ] ) ), 'he\'s $160 a day, hers, and not one of the sportfisher\'s unlock' );

}

// ---- why not
{

	const n = ( id, over, mark ) => whyNot( id, base( over ), mark );
	ok( ! n( 'dock' ) && ! n( 'offshore' ) && ! n( 'marker', {}, { m: 1000 } ), 'out on a fair day, fuel in her: any of them' );
	ok( n( 'dock', { moored: true } ) === 'She\'s home' && ! n( 'offshore', { moored: true } ) && /^Blowing too hard/.test( n( 'offshore', { moored: true, wind: 18 } ) ), 'at her berth: she\'s home; he\'ll take her off it, but not in a blow' );
	ok( /hauled out/.test( n( 'dock', { hauled: true } ) ) && /Sam has her helm/.test( n( 'dock', { handed: 'Sam' } ) ) && /Out of diesel/.test( n( 'dock', { fuelL: 0 } ) ) && /water/.test( n( 'marker', { flooding: true } ) ) && /hauler/.test( n( 'dock', { hauling: true } ) ), 'hauled out, another at her helm, no fuel, flooding, a trap on the hauler: each said' );
	ok( /hurricane/.test( n( 'offshore', { warned: true } ) ) && ! n( 'dock', { warned: true } ) && /Too much sea/.test( n( 'marker', { strain: 1.1 } ) ) && ! n( 'dock', { strain: 1.1 } ), 'a hurricane coming, or too much sea: only home' );
	ok( /No marks/.test( n( 'marker', { marks: 0 } ) ) && /Not the fuel/.test( n( 'marker', { fuelL: 3 }, { m: 9000 } ) ) && /Not the fuel/.test( n( 'dock', { fuelL: 1, metresHome: 9000 } ) ), 'no marks, or not the fuel to get there' );
	const b = ( m, over = {} ) => ( { buoy: { m, port: false }, ...over } );
	ok( ! n( 'retrieve', b( 12 ) ) && ! n( 'retrieve', b( 12, { fuelL: 0 } ) ) && /ft off/.test( n( 'retrieve', b( 30 ) ) ) && /port side/.test( n( 'retrieve', { buoy: { m: 6, port: true } } ) ) && /too fast/.test( n( 'retrieve', b( 6, { way: 3 } ) ) ) && /Too much sea/.test( n( 'retrieve', b( 6, { strain: 1 } ) ) ), 'a buoy within his throw, to starboard, her way off her; else why not' );
	ok( /buoy's gone/.test( n( 'retrieve', { stripped: true } ) ) && /None of your buoys/.test( n( 'retrieve' ) ) && /no traps set/.test( n( 'retrieve', { set: 0 } ) ) && /dock/.test( n( 'retrieve', b( 6, { moored: true } ) ) ) && /at her rail/.test( n( 'retrieve', b( 6, { rail: true } ) ) ), 'its buoy stripped, none about, none set, tied up, or one at her rail already' );

}

// ---- how far out
{

	const tank = mostOut( base( { fuelL: 40 } ) ), full = mostOut( base() ), sf = mostOut( base( { fuelL: 1500, perM: perM( 'sportfisher' ) } ) );
	ok( tank.nm > 0.5 && /third of her fuel/.test( tank.why ) && tank.nm < full.nm, `on her first tank ${ tank.nm } NM, on her biggest ${ full.nm }: a third out, a third back, a third kept` );
	ok( sf.nm === Math.floor( 13000 / NM * 2 ) / 2 && /far grounds/.test( sf.why ), `the sportfisher, full, from the bay: ${ sf.nm } NM, to the far grounds' end` );
	ok( mostOut( base( { strainOut: 0.7 } ) ).nm === LIMIT.roughNm && mostOut( base( { strainOut: 1.2 } ) ).nm === 0 && /Too much sea/.test( whyNot( 'offshore', base( { strainOut: 1.2 } ) ) ), 'rough out there, no more than 2; too much for her, none' );
	ok( /third of her fuel/i.test( whyNot( 'offshore', base( { fuelL: 2 } ) ) ), 'near empty: not even half a mile, and why' );

}

// ---- an order, from given to done
const run = ( o, steps ) => {

	const said = [];
	for ( const [ n, over, dt = 0.1 ] of steps ) for ( let i = 0; i < n; i ++ ) said.push( ...o.step( dt, base( over ) ) );
	return said;

};

{

	const o = new CrewOrder( { id: 'marker', who: 'mate', name: 'Mark 3' } ), way = { ok: true, metres: 2 * NM };
	let s = run( o, [ [ 5, {} ] ] );
	ok( o.state === 'finding' && ! s.length && o.how === 'working out the way' && ! o.helm, 'given: he works out the way' );
	s = run( o, [ [ 1, { plan: way } ] ] );
	ok( o.state === 'going' && o.helm && s[ 0 ] === 'Your mate has her: Mark 3, 2.0 NM' && o.what === 'Making for Mark 3', `then she's in his hands: "${ s[ 0 ] }"` );
	run( o, [ [ 1, { pilot: 'going', left: 1000 } ] ] );
	ok( o.how === '0.5 NM', `and how far there is left shown (${ o.how })` );
	s = run( o, [ [ 50, { fish: true } ] ] );
	ok( o.state === 'held' && ! o.helm && s.length === 1 && /^A fish on: go to marker waits/.test( s[ 0 ] ) && /fish on/.test( o.how ), `a fish on: "${ s[ 0 ] }"` );
	s = run( o, [ [ 30, {} ] ] );
	ok( o.state === 'held' && ! s.length, 'the fish off: a few seconds yet' );
	s = run( o, [ [ 15, {} ] ] );
	ok( o.state === 'finding' && s[ 0 ] === 'Your mate\'s carrying on: Mark 3', `then "${ s[ 0 ] }", the way worked out again from there` );
	s = run( o, [ [ 1, { plan: way } ], [ 1, { pilot: 'lost' } ] ] );
	ok( o.state === 'finding' && ! s.length, 'set off his way: he finds another, saying nothing of it' );
	s = run( o, [ [ 1, { plan: way } ], [ 1, { pilot: 'there' } ] ] );
	ok( o.over && o.state === 'done' && s[ 0 ] === 'Mark 3: she\'s stopped by it', `there: "${ s[ 0 ] }"` );

}

const going = ( id = 'offshore', over = {} ) => {

	const o = new CrewOrder( { id, metres: 1.5 * NM, name: 'Mark 1', ...over } );
	run( o, [ [ 1, { plan: { ok: true, metres: 1.5 * NM } } ] ] );
	return o;

};

{

	let o = going(), s = run( o, [ [ 1, { mode: 'helm' } ] ] );
	ok( o.over && o.state === 'off' && s[ 0 ] === 'You have her helm', 'you take the helm: off, that frame' );
	o = going();
	s = run( o, [ [ 1, { taken: 'Sam' } ] ] );
	ok( o.over && /^Sam has her helm/.test( s[ 0 ] ), 'or one of your crew does' );
	o = going();
	s = [ ...o.off( 'you' ), ...run( o, [ [ 20, {} ] ] ) ];
	ok( o.state === 'stopping' && o.helm && ! s.length, 'called off: he takes the way off her first' );
	s = run( o, [ [ 1, { stopped: true } ] ] );
	ok( o.state === 'off' && /called off/.test( s[ 0 ] ), `then "${ s[ 0 ] }"` );
	o = going();
	run( o, [ [ 1, { mode: 'gone' } ] ] );
	const stopping = o.state === 'stopping';
	s = run( o, [ [ 1, { mode: 'gone', stopped: true } ] ] );
	ok( stopping && o.state === 'failed' && /you're off her/.test( s[ 0 ] ), `you go over her side: he stops her (${ s[ 0 ] })` );
	o = going();
	run( o, [ [ 1, { mode: 'gone' } ], [ 1, { mode: 'helm' } ] ] );
	ok( o.over && o.why === 'helm', 'and taking the helm as he stops her is taking the helm' );

}

{

	const fails1 = ( over, dt = 0.1, n = 1, id = 'offshore' ) => {

		const o = going( id );
		run( o, [ [ n, over, dt ] ] );
		const s = run( o, [ [ 1, { ...over, stopped: true } ] ] );
		return o.state === 'failed' ? s[ 0 ] : o.state;

	};

	ok( /out of diesel/.test( fails1( { fuelL: 0 } ) ) && /taking on water/.test( fails1( { flooding: true } ) ), 'out of fuel, or flooding: he stops her, and says so' );
	ok( fails1( { engine: 'stalled' }, 1, 5 ) === 'going' && /can't start her/.test( fails1( { engine: 'stalled' }, 1, 20 ) ), 'a stalled engine: he cranks her a while, then says he can\'t' );
	ok( fails1( { strain: 1.2 }, 1, 5 ) === 'going' && /more sea than/.test( fails1( { strain: 1.2 }, 1, 15 ) ) && fails1( { strain: 1.2 }, 1, 15, 'dock' ) === 'going' && /more sea/.test( fails1( { strain: 1.8 }, 1, 15, 'dock' ) ), 'more sea than she can stand, not one gust of it: he stops her; running for home, it takes more' );
	const o = going();
	let s = [];
	for ( let i = 0; i < 4 && ! o.over; i ++ ) s = run( o, [ [ 1, { pilot: 'stuck' } ], [ 1, { plan: { ok: true, metres: 900 }, stopped: true } ] ] );
	ok( o.state === 'failed' && /no way/.test( s[ 0 ] || o.said ), `making no way after ${ LIMIT.stuck } goes at getting off: "${ o.said }"` );
	const said = ( plan, id = 'marker' ) => {

		const q = new CrewOrder( { id, name: 'Mark 2' } );
		return run( q, [ [ 1, { plan } ] ] )[ 0 ];

	};

	ok( /ashore/.test( said( { ok: false, why: WHY.land } ) ) && /3 ft there at low water/.test( said( { ok: false, why: WHY.shallow, depth: 0.9 } ) ) && Object.values( WHY ).every( ( w ) => noWay( 'marker', { why: w } ).length > 10 ), `a mark she can't get to: "${ said( { ok: false, why: WHY.shallow, depth: 0.9 } ) }"` );
	const far = said( { ok: true, metres: 400 * NM } );
	ok( /it's 400\.0 NM round, and she's fuel for/.test( far ), `further round than she's fuel for: "${ far }"` );

}

// ---- what those riding along are told of it (the pose's Od), and anything else
{

	const h = Object.create( Hands.prototype );
	h.order = going( 'marker' );
	h.order.mark = { id: 7 };
	h.order.left = 1234;
	const Od = h.wire(), r = ordersRead( JSON.parse( JSON.stringify( Od ) ) );
	ok( r && r.what === 'Making for mark 7' && r.how === '0.7 NM' && JSON.stringify( { Od } ).length < 32, `sent as ${ JSON.stringify( { Od } ) }: "${ r.what }, ${ r.how }"` );
	ok( [ null, 1, [], [ 1, 1 ], [ 9, 0, 0, 0 ], [ 1, 9, 0, 0 ], [ 1, 1, NaN, 0 ], [ 1, 1, - 5, 0 ], 'x' ].every( ( x ) => ordersRead( x ) === null ), 'and nonsense is nothing' );

}

// ---- the throw: his hands where a man's reach, back behind him and then over
{

	const r = new Vector3(), l = new Vector3(), sh = [ new Vector3( - 0.19, 1.42, 0 ), new Vector3( 0.19, 1.42, 0 ) ];
	let far = 0, back = 0, high = 0;
	for ( const [ phase, total ] of [ [ 'throw', throwS ], [ 'draw', drawS( 13 ) ], [ 'up', 5 ] ] ) for ( let t = 0; t <= total; t += 0.05 ) {

		handsAt( phase, t, total, r, l );
		far = Math.max( far, r.distanceTo( sh[ 0 ] ), l.distanceTo( sh[ 1 ] ) );
		if ( phase === 'throw' ) {

			back = Math.min( back, r.z );
			high = Math.max( high, r.y );

		}

	}

	ok( far < 0.75 && back < - 0.2 && high > 1.55, `the throw: his hand ${ ( - back ).toFixed( 2 ) } m behind him, then up to ${ high.toFixed( 2 ) } m, never past his reach (${ far.toFixed( 2 ) } m)` );
	ok( throwS < 2.5 && drawS( LIMIT.reach ) > 8 && drawS( LIMIT.reach ) < 20 && THROW.up > 1, `thrown in ${ throwS.toFixed( 1 ) } s, drawn in from ${ LIMIT.reach } m in ${ drawS( LIMIT.reach ).toFixed( 0 ) }` );
	ok( leftSaid( 100 ) === '330 ft' && leftSaid( 1852 ) === '1.0 NM', 'how far: feet close to, then nautical miles' );

}

if ( fails ) {

	console.log( `${ fails } failed` );
	process.exit( 1 );

}

console.log( 'all passed' );
