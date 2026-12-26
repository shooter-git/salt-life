import { rod, tube, cylinder, torus, mergePrepared, prepare, mat4 } from '../GeoKit.js';
import { V, bx, rbx } from '../sportfisher/SportfisherHull.js';
import { CB } from './CrabberLines.js';
import { STEEL, BRIGHT, BLACK, RUBBER, WHITE, innerX, railY } from './CrabberHull.js';
import { WEAR } from './CrabberMaterials.js';

// (M22) What she works with, on her deck: the hauler and its davit at the starboard rail under the roof's overhang, the rack beside it that
// a pot lands on, the sorting table inboard of that, the bait chest and the chiller against the house to port, the crab hold's hatch
// amidships, and room aft for twenty pots stacked and lashed either side of a clear way to the opening in her stern. Where each is, for
// whoever works it (game/CrabWork.js, and the hands): the figures here.

export const POT = { L: 1.22, W: 0.76, H: 0.46 }; // a golden crab trap: 48 x 30 x 18 in (SAFMC: docs/m22/crab.md)
export const HAULER = { x: - 1.93, z: 0.5, y: 1.98, r: 0.23 }; // the sheave's middle
export const BLOCK = { x: - 2.78, z: 0.28, y: 3.02 }; // the davit's block, where the line comes up out of the sea to
export const RACK = { x0: - 2.5, x1: - 1.5, z0: - 1.62, z1: - 0.32, y: 1.47 }; // where a pot lands, on the rail
export const TABLE = { x0: - 1.4, x1: - 0.62, z0: - 1.85, z1: - 0.35, y: 1.5 };
export const HOLD = { x0: - 0.62, x1: 0.62, z0: - 3.75, z1: - 2.55, y: CB.deck + 0.36 };
export const BAIT = { x0: 0.85, x1: 1.95, z0: 0.2, z1: 0.85, y: CB.deck + 0.86 };
export const CHILLER = { x0: 1.35, x1: 2.05, z0: - 0.95, z1: - 0.1, y: CB.deck + 0.92 };
export const LAUNCH = { x: 0, z: CB.zAft + 0.5 }; // where a pot goes over her stern

// Where the pots stow, in the order they fill: [ x, level, z ]. Long side across her, two high to begin with, clear of the way aft
export const STOW = [];
for ( const levels of [ [ 0, 1 ], [ 2 ] ] ) for ( const z of [ - 6.95, - 6.12, - 5.29, - 4.46 ] ) for ( const lv of levels ) for ( const s of [ 1, - 1 ] ) if ( STOW.length < 20 ) STOW.push( [ s * 1.47, lv, z ] );
const LEVEL = POT.H + 0.02;
export const stowMatrix = ( i ) => {

	const [ x, lv, z ] = STOW[ i ];
	return mat4( x + 0.012 * ( ( i * 7 ) % 5 - 2 ), CB.deck + 0.04 + lv * LEVEL, z, 0, ( ( i * 13 ) % 7 - 3 ) * 0.008, 0 );

};

export function buildGear( kit, L, q ) {

	const r = q.low ? 6 : 12;
	// ---- the hauler: a hydraulic head on a post at the rail, its hoses, its lever; its sheave turns by itself (sheaveGeometry)
	const H = HAULER;
	kit.add( 'fittings', bx( H.x - 0.13, CB.deck, H.z - 0.13, H.x + 0.13, CB.deck + 0.05, H.z + 0.13 ), STEEL );
	kit.add( 'fittings', rod( V( H.x, CB.deck, H.z ), V( H.x, H.y - 0.05, H.z ), 0.075, r ), { color: 0xc8821e, rough: 0.6, pattern: WEAR.steel } );
	kit.add( 'fittings', rbx( H.x + 0.05, H.y - 0.17, H.z - 0.15, H.x + 0.33, H.y + 0.15, H.z + 0.15, 0.03 ), { color: 0xc8821e, rough: 0.6, pattern: WEAR.steel } );
	for ( const dz of [ - 0.06, 0.06 ] ) kit.add( 'fittings', tube( [ V( H.x + 0.3, H.y, H.z + dz ), V( H.x + 0.5, H.y - 0.3, H.z + dz ), V( H.x + 0.36, CB.deck + 0.5, H.z + 0.4 ), V( H.x + 0.35, CB.deck + 0.05, 1.6 ) ], 0.018, q.low ? 8 : 18, q.low ? 3 : 5 ), RUBBER );
	kit.add( 'fittings', rod( V( H.x + 0.24, H.y + 0.13, H.z ), V( H.x + 0.3, H.y + 0.34, H.z - 0.08 ), 0.012, 4 ), BRIGHT );
	// ---- the davit: a bent pipe over the side, stayed to the house, its block hung from it
	const B = BLOCK;
	kit.add( 'fittings', tube( [ V( - 1.97, CB.deck, 1.12 ), V( - 1.97, 2.55, 1.12 ), V( - 2.12, 3.12, 1.02 ), V( - 2.5, 3.36, 0.64 ), V( B.x, 3.4, B.z ) ], 0.055, q.low ? 12 : 28, r ), { color: 0xc8821e, rough: 0.6, pattern: WEAR.steel } );
	kit.add( 'fittings', rod( V( - 1.95, CB.roofUnder - 0.02, 1.25 ), V( - 2.2, 3.1, 1.02 ), 0.025, 5 ), STEEL );
	kit.add( 'fittings', rod( V( B.x, 3.4, B.z ), V( B.x, B.y + 0.12, B.z ), 0.014, 4 ), STEEL );
	for ( const s of [ 1, - 1 ] ) kit.add( 'fittings', bx( B.x + s * 0.045 - 0.008, B.y - 0.14, B.z - 0.07, B.x + s * 0.045 + 0.008, B.y + 0.14, B.z + 0.07 ), STEEL );
	const sh = cylinder( 0.12, 0.12, 0.07, r );
	sh.rotateZ( Math.PI / 2 );
	kit.add( 'fittings', sh.translate( B.x, B.y - 0.02, B.z ), BRIGHT );
	// ---- the rack: rails out over her side that a pot's swung on to, and a flat steel plate
	const R = RACK;
	for ( const z of [ R.z0 + 0.12, ( R.z0 + R.z1 ) / 2, R.z1 - 0.12 ] ) kit.add( 'fittings', rod( V( R.x0 - 0.12, R.y + 0.02, z ), V( R.x1, R.y, z ), 0.028, r ), STEEL );
	kit.add( 'fittings', bx( R.x0 + 0.25, R.y - 0.03, R.z0, R.x1, R.y - 0.015, R.z1 ), STEEL );
	for ( const z of [ R.z0, R.z1 ] ) {

		kit.add( 'fittings', rod( V( R.x0 - 0.12, R.y + 0.02, z ), V( R.x1, R.y + 0.02, z ), 0.022, r ), STEEL );
		kit.add( 'fittings', rod( V( R.x1 - 0.04, CB.deck, z ), V( R.x1 - 0.04, R.y, z ), 0.028, 6 ), STEEL );

	}

	// ---- the sorting table: a shallow steel tray at waist height with a gate in its end, a gauge and a mallet left on it
	const T = TABLE;
	kit.add( 'fittings', bx( T.x0, T.y - 0.02, T.z0, T.x1, T.y, T.z1 ), { color: 0xaab0b0, rough: 0.45, metal: 0.35, pattern: WEAR.steel } );
	for ( const [ a, b, c, d ] of [ [ T.x0, T.z0, T.x0 + 0.015, T.z1 ], [ T.x1 - 0.015, T.z0, T.x1, T.z1 ], [ T.x0, T.z0, T.x1, T.z0 + 0.015 ], [ T.x0, T.z1 - 0.015, T.x1, T.z1 ] ] ) kit.add( 'fittings', bx( a, T.y, b, c, T.y + 0.13, d ), STEEL );
	for ( const x of [ T.x0 + 0.05, T.x1 - 0.05 ] ) for ( const z of [ T.z0 + 0.05, T.z1 - 0.05 ] ) kit.add( 'fittings', rod( V( x, CB.deck, z ), V( x, T.y, z ), 0.022, 5 ), STEEL );
	kit.add( 'fittings', bx( T.x0 + 0.05, CB.deck + 0.28, T.z0 + 0.05, T.x1 - 0.05, CB.deck + 0.3, T.z1 - 0.05 ), STEEL );
	kit.add( 'fittings', bx( T.x1 - 0.14, T.y, T.z1 - 0.32, T.x1 - 0.1, T.y + 0.01, T.z1 - 0.06 ), { color: 0xd2b11c, rough: 0.6 } );
	// fish boxes under it, and one of crab ice
	for ( const [ z, c ] of [ [ - 1.45, 0x2f6f9a ], [ - 0.75, 0xc7c9c4 ] ] ) kit.add( 'fittings', rbx( T.x0 + 0.08, CB.deck + 0.3, z - 0.28, T.x1 - 0.08, CB.deck + 0.55, z + 0.28, 0.02 ), { color: c, rough: 0.7 } );
	// ---- the crab hold: a coaming and two lids, the chilled water's pipes into it
	const h = HOLD;
	kit.add( 'gelcoat', rbx( h.x0, CB.deck, h.z0, h.x1, h.y - 0.07, h.z1, 0.02 ), WHITE );
	for ( const [ a, b ] of [ [ h.z0 - 0.02, ( h.z0 + h.z1 ) / 2 - 0.01 ], [ ( h.z0 + h.z1 ) / 2 + 0.01, h.z1 + 0.02 ] ] ) kit.add( 'gelcoat', rbx( h.x0 - 0.03, h.y - 0.07, a, h.x1 + 0.03, h.y, b, 0.025 ), { color: 0xc9ccc2, rough: 0.6, pattern: WEAR.house } );
	for ( const x of [ - 0.3, 0.3 ] ) kit.add( 'fittings', bx( x - 0.08, h.y, h.z0 + 0.2, x + 0.08, h.y + 0.025, h.z0 + 0.24 ), BRIGHT );
	const C = CHILLER;
	for ( const dx of [ 0, 0.09 ] ) kit.add( 'fittings', tube( [ V( h.x1 - 0.05, CB.deck + 0.12 + dx, h.z1 - 0.15 ), V( 0.95, CB.deck + 0.07 + dx * 0.6, h.z1 - 0.1 ), V( 1.25 + dx, CB.deck + 0.06, - 1.6 ), V( 1.6 + dx, CB.deck + 0.16, C.z0 ) ], 0.032, q.low ? 8 : 20, q.low ? 4 : 6 ), { color: dx ? 0x26485e : 0x7a2f26, rough: 0.7 } );
	// ---- the chiller for it: a compressor in a louvred box
	kit.add( 'gelcoat', rbx( C.x0, CB.deck + 0.05, C.z0, C.x1, C.y, C.z1, 0.02 ), WHITE );
	if ( ! q.low ) for ( let i = 0; i < 6; i ++ ) kit.add( 'fittings', bx( C.x0 - 0.008, CB.deck + 0.3 + i * 0.07, C.z0 + 0.1, C.x0 + 0.004, CB.deck + 0.33 + i * 0.07, C.z1 - 0.1 ), BLACK );
	kit.add( 'fittings', cylinder( 0.2, 0.2, 0.03, r ).translate( ( C.x0 + C.x1 ) / 2, C.y + 0.01, ( C.z0 + C.z1 ) / 2 ), BLACK );
	// ---- the bait chest, and the tubs the pots' bait wells are packed from
	const b = BAIT;
	kit.add( 'gelcoat', rbx( b.x0, CB.deck + 0.03, b.z0, b.x1, b.y - 0.08, b.z1, 0.03 ), WHITE );
	kit.add( 'gelcoat', rbx( b.x0 - 0.02, b.y - 0.08, b.z0 - 0.02, b.x1 + 0.02, b.y, b.z1 + 0.02, 0.025 ), { color: 0x5d7f8c, rough: 0.6, pattern: WEAR.house } );
	for ( const [ x, z, c ] of [ [ 1.0, - 0.35, 0x2f6f9a ], [ 0.95, - 0.85, 0xc7c9c4 ] ] ) {

		kit.add( 'fittings', cylinder( 0.19, 0.15, 0.36, r + 2, 1, true ).translate( x, CB.deck + 0.21, z ), { color: c, rough: 0.7 } );
		kit.add( 'fittings', cylinder( 0.165, 0.165, 0.02, r + 2 ).translate( x, CB.deck + 0.33, z ), { color: 0x8a6a60, rough: 0.6 } );

	}

	// ---- coils of line: the strings' ground line in a bin by the way aft, and hung on her side
	kit.add( 'fittings', rbx( - 2.0, CB.deck, - 3.55, - 1.15, CB.deck + 0.5, - 2.45, 0.02 ), { color: 0x6f6a5c, rough: 0.85 } );
	for ( let i = 0; i < ( q.low ? 3 : 6 ); i ++ ) kit.add( 'fittings', torus( 0.32 - i % 2 * 0.05, 0.035, q.low ? 4 : 6, q.low ? 10 : 20 ).applyMatrix4( mat4( - 1.57, CB.deck + 0.45 + i * 0.045, - 3.0 + ( i % 2 ) * 0.04, Math.PI / 2, 0, 0 ) ), { color: i % 2 ? 0x2f7f8a : 0xb8862c, rough: 0.9 } );
	for ( const z of [ - 2.4, - 3.4 ] ) {

		const x = innerX( L, z ) - 0.07, y = railY( L, z ) - 0.35;
		for ( const R0 of q.low ? [ 0.19 ] : [ 0.19, 0.155 ] ) kit.add( 'fittings', torus( R0, 0.03, 4, 14 ).applyMatrix4( mat4( x, y, z, 0, Math.PI / 2, 0 ) ), { color: 0x9a4f22, rough: 0.9 } );

	}

	// the grapnel, hung on the bulwark: for a line that's lost its float
	kit.add( 'fittings', rod( V( - innerX( L, - 4 ) + 0.06, CB.deck + 0.2, - 4 ), V( - innerX( L, - 4 ) + 0.06, CB.deck + 0.68, - 4 ), 0.02, 5 ), STEEL );
	for ( let k = 0; k < 4; k ++ ) {

		const a = k * Math.PI / 2 + 0.4, x = - innerX( L, - 4 ) + 0.06, y = CB.deck + 0.2;
		kit.add( 'fittings', rod( V( x, y, - 4 ), V( x + 0.05 * Math.cos( a ), y + 0.14, - 4 + 0.16 * Math.sin( a ) ), 0.014, 4 ), STEEL );

	}

	// a hose on the deck, a pair of boots, a gaff in its clips
	kit.add( 'fittings', rod( V( innerX( L, - 1.5 ) - 0.04, railY( L, - 1.5 ) - 0.2, - 1.4 ), V( innerX( L, - 3.6 ) - 0.04, railY( L, - 3.6 ) - 0.22, - 3.7 ), 0.016, 5 ), { color: 0xa9854c, rough: 0.7 } );
	if ( ! q.low ) kit.add( 'fittings', tube( [ V( 2.05, CB.deck + 0.03, - 1.2 ), V( 1.7, CB.deck + 0.03, - 1.7 ), V( 1.95, CB.deck + 0.03, - 2.3 ), V( 1.5, CB.deck + 0.03, - 2.9 ), V( 1.8, CB.deck + 0.03, - 3.6 ) ], 0.02, 30, 5 ), { color: 0x3e6a3a, rough: 0.8 } );

}

// the hauler's sheave: two dished plates the line runs down between, that turn (about their own x)
export function sheaveGeometry( q ) {

	const list = [], n = q.low ? 10 : 20, R = HAULER.r;
	for ( const s of [ 1, - 1 ] ) {

		const p = cylinder( s > 0 ? R : R * 0.55, s > 0 ? R * 0.55 : R, 0.05, n );
		p.rotateZ( - Math.PI / 2 );
		p.translate( s * 0.03, 0, 0 );
		list.push( prepare( p, { color: 0xb9bebf, rough: 0.35, metal: 0.4, pattern: WEAR.steel } ) );

	}

	for ( let k = 0; k < 4; k ++ ) {

		const b = bx( - 0.062, 0.05, - 0.015, 0.062, R * 0.9, 0.015 );
		b.rotateX( k * Math.PI / 2 );
		list.push( prepare( b, STEEL ) );

	}

	return mergePrepared( list );

}
