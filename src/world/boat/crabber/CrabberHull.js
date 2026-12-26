import { BufferGeometry, Float32BufferAttribute } from '../../../engine/index.js';
import { gridSurface, loft, fanCap, orientTowards, rod, tube, cylinder, box, slab } from '../GeoKit.js';
import { sstep, lerp } from '../HullLines.js';
import { V, bx, rbx } from '../sportfisher/SportfisherHull.js';
import { CB } from './CrabberLines.js';
import { SCUPPER, WEAR } from './CrabberMaterials.js';

// (M22) Her hull: the shell and its keel, the heavy rubbing strake, the work deck in its bulwarks with the opening in her stern, the
// deck forward round her house, and the fo'c'sle's lining. q: { low } the phones' version.

export const WHITE = { color: 0xe9e6da, rough: 0.55, pattern: WEAR.house };
export const PLAIN = { color: 0xe4e1d4, rough: 0.6 };
export const DECK = { color: 0x7f8a88, rough: 0.85, pattern: WEAR.deck };
export const STEEL = { color: 0x9ba1a1, rough: 0.5, metal: 0.35, pattern: WEAR.steel };
export const BRIGHT = { color: 0xc9cdcf, rough: 0.35, metal: 0.35 };
export const BLACK = { color: 0x15171a, rough: 0.65 };
export const RUBBER = { color: 0x1d1f20, rough: 0.95 };
export const ORANGE = { color: 0xb8501c, rough: 0.75 };

// inside her bulwark at z
export const innerX = ( L, z ) => L.sheerX( L.tAtSheerZ( z ) ) - CB.gunwale;
// and at the deck there, in from her side as it falls in forward
export const deckX = ( L, z ) => Math.min( innerX( L, z ), L.hullXAt( z, CB.deck ) - 0.06 );
export const railY = ( L, z ) => L.sheerY( L.tAtSheerZ( z ) ) + 0.05;
// the deck forward: her sheer, crowned over the fo'c'sle
export function foreY( L, x, z ) {

	const t = L.tAtSheerZ( z ), xe = Math.max( 0.02, L.sheerX( t ) - L.shell ), f = Math.min( 1, Math.abs( x ) / xe );
	return L.sheerY( t ) - 0.04 + 0.26 * sstep( 3.9, 5.2, z ) * ( 1 - 0.7 * sstep( 6, 8.3, z ) ) * ( 1 - f * f );

}

// her house's half width at z, at its foot
export const houseX = ( z ) => z <= CB.houseSide ? CB.houseX : z >= CB.houseFront ? 0 : lerp( CB.houseX, 1.3, ( z - CB.houseSide ) / ( CB.houseFront - CB.houseSide ) );

export function buildHull( kit, L, q ) {

	shell( kit, L, q );
	keel( kit, L, q );
	strake( kit, L, q );
	workDeck( kit, L, q );
	foreDeck( kit, L, q );
	bow( kit, L, q );
	focsle( kit, L, q );

}

function shell( kit, L, q ) {

	const ts = L.stationParams( q.low ? 34 : 70 ), rows = ts.map( ( t ) => {

		const r = L.station( t, 1 );
		return q.low ? r.filter( ( _, j ) => j % 2 === 0 ) : r;

	} ), uvFn = ( p ) => [ p.z, p.y ];
	kit.add( 'hull', gridSurface( rows, { uvFn } ) );
	kit.add( 'hull', gridSurface( rows.map( ( r ) => r.map( ( p ) => V( - p.x, p.y, p.z ) ) ), { flip: true, uvFn } ) );
	// the transom, cut down in the middle to the deck
	const sec = rows[ 0 ], pos = [], idx = [];
	const cut = ( p ) => p.y > CB.deck && p.x < CB.gate ? CB.gate : p.x;
	for ( const p of sec ) pos.push( cut( p ), p.y, p.z, p.y > CB.deck ? CB.gate : 0, p.y, p.z, p.y > CB.deck ? - CB.gate : 0, p.y, p.z, - cut( p ), p.y, p.z );
	for ( let j = 0; j < sec.length - 1; j ++ ) for ( const [ a, b ] of [ [ 0, 1 ], [ 2, 3 ] ] ) idx.push( 4 * j + a, 4 * j + b, 4 * j + 4 + a, 4 * j + b, 4 * j + 4 + b, 4 * j + 4 + a );
	const g = new BufferGeometry();
	g.setAttribute( 'position', new Float32BufferAttribute( pos, 3 ) );
	g.setIndex( idx );
	orientTowards( g, V( 0, 0, - 1 ) );
	g.computeVertexNormals();
	kit.add( 'hull', g );

}

// a full keel, deepest aft, her screw in the aperture ahead of the rudder
const KEEL = [ [ 6.2, - 0.42 ], [ 4.5, - 0.85 ], [ 2, - 1.16 ], [ - 2, - 1.38 ], [ - 5.2, CB.keel ], [ - 5.55, - 1.4 ], [ - 5.75, - 0.7 ] ];
const keelAt = ( z ) => {

	for ( let i = 0; i < KEEL.length - 1; i ++ ) if ( z <= KEEL[ i ][ 0 ] && z >= KEEL[ i + 1 ][ 0 ] ) return lerp( KEEL[ i ][ 1 ], KEEL[ i + 1 ][ 1 ], ( KEEL[ i ][ 0 ] - z ) / ( KEEL[ i ][ 0 ] - KEEL[ i + 1 ][ 0 ] ) );
	return - 0.4;

};

export function keelVolume( L ) {

	let v = 0;
	for ( let z = - 5.75; z < 6.2; z += 0.05 ) v += 0.17 * Math.max( 0, - L.draftAt( z ) - keelAt( z ) ) * 0.05;
	return v;

}

function keel( kit, L, q ) {

	const N = q.low ? 10 : 26, rows = [];
	for ( let i = 0; i <= N; i ++ ) {

		const z = lerp( - 5.75, 6.2, i / N ), yT = - L.draftAt( z ) + 0.05, yB = Math.min( keelAt( z ), yT - 0.02 ), w = lerp( 0.1, 0.04, sstep( 2, 6.2, z ) );
		rows.push( [ V( w, yT, z ), V( w * 0.8, yB + 0.05, z ), V( 0, yB, z ), V( - w * 0.8, yB + 0.05, z ), V( - w, yT, z ) ] );

	}

	const g = loft( rows );
	orientTowards( g, V( 0, - 1, 0 ) );
	kit.add( 'hull', g );
	kit.add( 'hull', fanCap( rows[ 0 ], V( 0, 0, - 1 ) ) );
	// the shoe carried aft under the screw to the rudder's heel
	kit.add( 'fittings', bx( - 0.05, CB.keel, - 7.05, 0.05, CB.keel + 0.07, - 5.2 ), { color: 0x4a2a20, rough: 0.8 } );

}

// a heavy rubbing strake of black rubber on her side under the rail, and a second where the pots land
function strake( kit, L, q ) {

	const N = q.low ? 20 : 48;
	const run = ( drop, t0, t1, out, half, side, mat ) => {

		const rows = [];
		for ( let i = 0; i <= N; i ++ ) {

			const t = lerp( t0, t1, i / N ), y = L.sheerY( t ) - drop, x = L.halfBreadth( t, y ), z = L.zOnStation( t, y );
			rows.push( [ V( side * ( x - 0.01 ), y - half, z ), V( side * ( x + out ), y - half * 0.6, z ), V( side * ( x + out ), y + half * 0.6, z ), V( side * ( x - 0.01 ), y + half, z ) ] );

		}

		const g = loft( rows );
		orientTowards( g, V( side, 0, 0 ) );
		kit.add( 'fittings', g, mat );

	};

	for ( const s of [ 1, - 1 ] ) run( 0.1, 0.001, 0.985, 0.055, 0.06, s, RUBBER );
	run( 0.72, 0.31, 0.53, 0.04, 0.05, - 1, { color: 0x8b8d88, rough: 0.6, pattern: WEAR.steel } );
	if ( q.low ) return;
	// vertical fenders of old tyres down her port side aft, where she lies to the dock
	for ( const z of [ - 5.6, - 1.9, 1.2 ] ) {

		const y = L.sheerY( L.tAtSheerZ( z ) ) - 0.42, x = L.hullXAt( z, y ) + 0.09, g = cylinder( 0.29, 0.29, 0.16, 14 );
		g.rotateZ( Math.PI / 2 );
		g.translate( x, y, z );
		kit.add( 'fittings', g, RUBBER );
		kit.add( 'fittings', rod( V( x, y + 0.27, z ), V( x - 0.08, y + 0.5, z ), 0.012, 4 ), { color: 0x3f6f9a, rough: 0.9 } );

	}

}

function workDeck( kit, L, q ) {

	const z0 = CB.zAft + 0.06, z1 = CB.houseAft + 0.02, N = q.low ? 8 : 14;
	const at = ( i ) => lerp( z0, z1, i / N );
	const deck = [], M = 4;
	for ( let i = 0; i <= N; i ++ ) {

		const z = at( i ), x = deckX( L, z ), row = [];
		for ( let j = 0; j <= M; j ++ ) row.push( V( lerp( - x, x, j / M ), CB.deck + 0.03 * ( 1 - ( 2 * j / M - 1 ) ** 2 ), z ) );
		deck.push( row );

	}

	const d = gridSurface( deck );
	orientTowards( d, V( 0, 1, 0 ) );
	d.computeVertexNormals();
	kit.add( 'gelcoat', d, DECK );
	// her bulwarks, lined, and their caps: grey paint gone from the edges, a pipe rail over them
	for ( const s of [ 1, - 1 ] ) {

		const wall = [], cap = [];
		for ( let i = 0; i <= N; i ++ ) {

			const z = at( i ), xi = innerX( L, z ), y = railY( L, z ), xo = L.sheerX( L.tAtSheerZ( z ) ) + 0.05;
			wall.push( [ V( s * deckX( L, z ), CB.deck, z ), V( s * Math.min( xi, L.hullXAt( z, 1.05 ) - 0.06 ), 1.05, z ), V( s * xi, y, z ) ] );
			cap.push( [ V( s * ( xi - 0.03 ), y - 0.05, z ), V( s * ( xi - 0.03 ), y, z ), V( s * xo, y, z ), V( s * xo, y - 0.06, z ) ] );

		}

		const w = gridSurface( wall ), c = gridSurface( cap );
		orientTowards( w, V( - s, 0, 0 ) );
		orientTowards( c, V( 0, 1, 0 ) );
		kit.add( 'gelcoat', w, WHITE );
		kit.add( 'gelcoat', c, { color: 0x6f7a7a, rough: 0.8, pattern: WEAR.house } );
		// (scuppers: dark slots at the deck, and through her side)
		for ( let i = 0; i < SCUPPER.n; i ++ ) {

			const z = SCUPPER.from + i * SCUPPER.gap, x = deckX( L, z ), o = L.hullXAt( z, SCUPPER.y );
			kit.add( 'fittings', bx( s * x - 0.006, CB.deck, z - 0.13, s * x + 0.006, CB.deck + 0.09, z + 0.13 ), BLACK );
			kit.add( 'fittings', bx( s * o - 0.012, SCUPPER.y - 0.05, z - 0.12, s * o + 0.012, SCUPPER.y + 0.04, z + 0.12 ), BLACK );

		}

		// the frames against her side, in steel
		if ( ! q.low ) for ( let i = 0; i < 6; i ++ ) {

			const z = - 6.3 + i * 1.35, x = innerX( L, z ), y = railY( L, z ) - 0.05;
			kit.add( 'fittings', bx( s * ( x - 0.05 ) - 0.03, CB.deck, z - 0.012, s * ( x - 0.02 ) + 0.03, y, z + 0.012 ), STEEL );

		}

	}

	// her stern: a low bulwark either side of the opening, with a roller across it for the pots and the line
	const y = L.sheerY( 0 ) + 0.05, zT = CB.zAft, xe = innerX( L, zT );
	for ( const s of [ 1, - 1 ] ) {

		const a = s * CB.gate, b = s * ( xe + 0.1 );
		kit.add( 'gelcoat', bx( Math.min( a, b ), CB.deck, zT + 0.1, Math.max( a, b ), y - 0.05, zT + 0.14 ), WHITE );
		kit.add( 'gelcoat', bx( Math.min( a, b ), y - 0.05, zT - 0.03, Math.max( a, b ), y, zT + 0.17 ), { color: 0x6f7a7a, rough: 0.8, pattern: WEAR.house } );
		kit.add( 'fittings', bx( a - 0.04, CB.deck, zT - 0.02, a + 0.04, y + 0.02, zT + 0.16 ), STEEL );

	}

	const roll = cylinder( 0.075, 0.075, CB.gate * 2 - 0.1, q.low ? 8 : 14 );
	roll.rotateZ( Math.PI / 2 );
	roll.translate( 0, CB.deck + 0.075, zT + 0.02 );
	kit.add( 'fittings', roll, STEEL );
	kit.add( 'fittings', bx( - CB.gate + 0.03, CB.deck - 0.02, zT + 0.02, CB.gate - 0.03, CB.deck + 0.012, zT + 0.75 ), { color: 0x7d8380, rough: 0.55, metal: 0.25, pattern: WEAR.steel } );
	// (chain across it at sea)
	const pts = [];
	for ( let i = 0; i <= 6; i ++ ) pts.push( V( lerp( - CB.gate, CB.gate, i / 6 ), y - 0.03 - 0.17 * Math.sin( Math.PI * i / 6 ), zT + 0.07 ) );
	kit.add( 'fittings', tube( pts, 0.012, q.low ? 6 : 16, 4 ), STEEL );

}

function foreDeck( kit, L, q ) {

	// beside her house, and over the fo'c'sle to her stem
	const N = q.low ? 12 : 26, M = q.low ? 4 : 7;
	for ( const s of [ 1, - 1 ] ) {

		const rows = [];
		for ( let i = 0; i <= N; i ++ ) {

			const z = lerp( CB.houseAft - 0.02, 8.12, i / N ), xi = Math.max( 0, houseX( z ) - 0.04 ), xo = Math.max( 0.03, L.sheerX( L.tAtSheerZ( z ) ) - 0.05 ), row = [];
			for ( let j = 0; j <= M; j ++ ) {

				const x = lerp( Math.min( xi, xo ), xo, j / M );
				row.push( V( s * x, foreY( L, x, z ), z ) );

			}

			rows.push( row );

		}

		const g = gridSurface( rows );
		orientTowards( g, V( 0, 1, 0 ) );
		g.computeVertexNormals();
		kit.add( 'gelcoat', g, DECK );
		// a toe rail along its edge
		const toe = [];
		for ( let i = 0; i <= N; i ++ ) {

			const z = lerp( CB.houseAft - 0.02, 8.18, i / N ), x = Math.max( 0.02, L.sheerX( L.tAtSheerZ( z ) ) ), y = railY( L, z );
			toe.push( [ V( s * Math.max( 0, x - 0.09 ), y - 0.1, z ), V( s * Math.max( 0, x - 0.09 ), y + 0.03, z ), V( s * ( x + 0.03 ), y + 0.03, z ), V( s * ( x + 0.03 ), y - 0.06, z ) ] );

		}

		const r = gridSurface( toe );
		orientTowards( r, V( 0, 1, 0 ) );
		kit.add( 'gelcoat', r, { color: 0x6f7a7a, rough: 0.8, pattern: WEAR.house } );

	}

}

function bow( kit, L, q ) {

	// a pipe rail round her foredeck, her windlass and its chain, the roller and the anchor in it, a hatch
	const rad = q.low ? 4 : 6;
	for ( const s of [ 1, - 1 ] ) {

		const top = [];
		for ( let i = 0; i <= 7; i ++ ) {

			const z = lerp( 4.6, 7.95, i / 7 ), x = L.sheerX( L.tAtSheerZ( z ) ) - 0.05, y = railY( L, z );
			const p = V( s * Math.max( 0.12, x ), y + 0.62 * sstep( - 0.1, 0.25, i / 7 ), z );
			top.push( p );
			if ( i && ( ! q.low || i % 2 ) ) kit.add( 'fittings', rod( V( p.x, y, z ), p, 0.018, rad ), STEEL );

		}

		kit.add( 'fittings', tube( top, 0.021, q.low ? 8 : 24, rad ), STEEL );

	}

	const y = foreY( L, 0, 7.1 );
	kit.add( 'fittings', bx( - 0.2, y, 6.85, 0.2, y + 0.16, 7.2 ), STEEL );
	const drum = cylinder( 0.12, 0.12, 0.62, q.low ? 8 : 12 );
	drum.rotateZ( Math.PI / 2 );
	drum.translate( 0, y + 0.22, 7.02 );
	kit.add( 'fittings', drum, STEEL );
	kit.add( 'fittings', rod( V( 0, y + 0.2, 7.1 ), V( 0, foreY( L, 0, 8.1 ) + 0.12, 8.2 ), 0.022, 5 ), STEEL );
	const by = L.sheerY( 1 );
	kit.add( 'fittings', bx( - 0.09, by + 0.02, 7.75, 0.09, by + 0.09, 8.5 ), STEEL );
	const bh = foreY( L, 0, 6.1 );
	kit.add( 'gelcoat', rbx( - 0.33, bh - 0.02, 5.75, 0.33, bh + 0.09, 6.4, 0.03 ), WHITE );
	for ( const s of [ 1, - 1 ] ) {

		const z = 7.4, x = L.sheerX( L.tAtSheerZ( z ) ) - 0.28, h = foreY( L, x, z );
		kit.add( 'fittings', bx( s * x - 0.05, h, z - 0.16, s * x + 0.05, h + 0.13, z + 0.16 ), STEEL );

	}

}

// her stowed anchor on its roller (last in the fittings, so it can be left undrawn while it's down)
export function anchorGeometry( L, q ) {

	const y = L.sheerY( 1 ) + 0.02, out = [], z = 8.42, s = q.low ? 4 : 6;
	out.push( rod( V( 0, y + 0.12, 7.6 ), V( 0, y - 0.12, z + 0.12 ), 0.03, s ) );
	const fl = box( 0.5, 0.03, 0.34 );
	fl.rotateX( 0.95 );
	fl.translate( 0, y - 0.24, z + 0.06 );
	out.push( fl );
	out.push( rod( V( - 0.36, y - 0.13, z + 0.12 ), V( 0.36, y - 0.13, z + 0.12 ), 0.018, s ) );
	return out;

}

// a bulkhead across her at z from yA to yB, cut to her side as it narrows; open: [ x0, x1, y ] a way through it up to y
export function bulkhead( kit, L, z, yA, yB, open = null, mat = PLAIN, clear = 0.09 ) {

	const side = [], n = 10, xAt = ( y ) => Math.max( 0.05, L.hullXAt( z, Math.min( y, L.sheerY( L.tAtSheerZ( z ) ) - 0.03 ) ) - clear );
	for ( let i = 0; i <= n; i ++ ) side.push( [ xAt( lerp( yA, yB, i / n ) ), lerp( yA, yB, i / n ) ] );
	const out = side.concat( side.slice().reverse().map( ( [ x, y ] ) => [ - x, y ] ) );
	const holes = open ? [ [ [ open[ 0 ], yA + 0.01 ], [ open[ 1 ], yA + 0.01 ], [ open[ 1 ], open[ 2 ] ], [ open[ 0 ], open[ 2 ] ] ] ] : [];
	kit.add( 'gelcoat', slab( out, holes, ( x, y, back ) => V( x, y, z + ( back ? 0.04 : 0 ) ) ), mat );

}

// the fo'c'sle: her side lined (and in the wheelhouse, down to its sole), its sole
function focsle( kit, L, q ) {

	for ( const s of [ 1, - 1 ] ) {

		const rows = [], n = 4;
		for ( let i = 0; i <= n; i ++ ) {

			const z = [ CB.houseAft + 0.03, 3, 3.55, 4.15, CB.bulkhead ][ i ], top = foreY( L, 9, z ) + 0.02;
			rows.push( [ 0, 0.25, 0.5, 0.75, 1 ].map( ( f ) => {

				const y = lerp( CB.sole - 0.03, top, f );
				return V( s * Math.min( CB.houseX - 0.05, L.hullXAt( z, Math.min( y, L.sheerY( L.tAtSheerZ( z ) ) - 0.03 ) ) - 0.05 ), y, z );

			} ) );

		}

		const g = gridSurface( rows );
		orientTowards( g, V( - s, 0, 0 ) );
		kit.add( 'gelcoat', g, PLAIN );
		// (and the end of the side deck, over her bulwark beside the house)
		const z = CB.houseAft, end = [ [ CB.houseX - 0.02, CB.deck ], [ L.hullXAt( z, CB.deck ) - 0.05, CB.deck ], [ L.hullXAt( z, 1.1 ) - 0.05, 1.1 ], [ innerX( L, z ) + 0.04, 1.4 ], [ innerX( L, z ) + 0.04, foreY( L, 9, z ) ], [ CB.houseX - 0.02, foreY( L, 9, z ) ] ];
		kit.add( 'gelcoat', slab( end, [], ( x, y, back ) => V( s * x, y, z + ( back ? 0.03 : 0 ) ) ), WHITE );

	}

	const N = q.low ? 6 : 10, z0 = CB.bulkhead, z1 = CB.focFront, ys = [ 0, 0.25, 0.5, 0.75, 1 ];
	for ( const s of [ 1, - 1 ] ) {

		const rows = [];
		for ( let i = 0; i <= N; i ++ ) {

			const z = lerp( z0, z1, i / N ), top = foreY( L, 9, z ) + 0.02;
			rows.push( ys.map( ( f ) => {

				const y = lerp( CB.foc - 0.02, top, f );
				return V( s * Math.max( 0.05, L.hullXAt( z, Math.min( y, L.sheerY( L.tAtSheerZ( z ) ) - 0.02 ) ) - 0.07 ), y, z );

			} ) );

		}

		const g = gridSurface( rows );
		orientTowards( g, V( - s, 0, 0 ) );
		kit.add( 'gelcoat', g, PLAIN );

	}

	const w = Math.max( 0.3, L.hullXAt( z0, CB.foc ) - 0.06 ), w1 = Math.max( 0.1, L.hullXAt( z1, CB.foc ) - 0.06 );
	kit.add( 'gelcoat', slab( [ [ - w, z0 - 0.05 ], [ w, z0 - 0.05 ], [ w1, z1 ], [ - w1, z1 ] ], [], ( x, z, back ) => V( x, CB.foc - ( back ? 0.03 : 0 ), z ) ), { color: 0x9a8468, rough: 0.7 } );
	bulkhead( kit, L, z1 - 0.03, CB.foc, foreY( L, 0, z1 ) - 0.02, null, PLAIN, 0.05 );

}
