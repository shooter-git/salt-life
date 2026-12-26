import { Color, Vector3 } from '../../../engine/index.js';
import { alignY, cylinder, mergePrepared, prepare, rod, torus } from '../GeoKit.js';
import { crabGeometry } from '../../fish/CreatureGeometry.js';
import { tinted, wireFace } from '../TrapModel.js';
import { POT } from './CrabberGear.js';

// (M22) A golden crab pot, as the council's paper has them (docs/m22/crab.md): 48 x 30 x 18 in, coated wire on a frame of smooth rebar, a
// funnel in its top, two round escape gaps let into an end, zinc at its corners, and the bait well on its spike in the middle of its
// floor. Drawn by TrapModel's TrapMeshes in the lobster traps' own material: the same three draws, no new program. Its frame: the
// middle of its bottom at the origin, its long side across (x).
//   POTS: TrapMeshes' `kind`   (pots, crabs and buoys drawn at once, the most)

const V = ( x, y, z ) => new Vector3( x, y, z );
const BAR = { color: 0x4a3426, rough: 0.8, pattern: 2 };

// (low: the phones', twenty of them on her deck: its bars open-ended, no rings to its escape gaps)
export function potGeometry( low = false ) {

	const open = ( a, b, r ) => cylinder( r, r, a.distanceTo( b ), 3, 1, true ).applyMatrix4( alignY( a.clone().add( b ).multiplyScalar( 0.5 ), b.clone().sub( a ) ) );
	const parts = [], x = POT.L / 2, z = POT.W / 2, h = POT.H, bar = ( a, b, r = 0.0075 ) => parts.push( tinted( prepare( low ? open( a, b, r ) : rod( a, b, r, 3 ), BAR ), 0 ) );
	for ( const y of [ 0.01, h ] ) {

		for ( const s of [ 1, - 1 ] ) {

			bar( V( - x, y, s * z ), V( x, y, s * z ) );
			bar( V( s * x, y, - z ), V( s * x, y, z ) );

		}

	}

	for ( const a of [ 1, - 1 ] ) for ( const b of [ 1, - 1 ] ) bar( V( a * x, 0.01, b * z ), V( a * x, h, b * z ), 0.012 );
	// the wire: its sides, its floor, its top round the funnel's mouth
	const face = ( pts, rust, from ) => parts.push( wireFace( pts, rust, null, from, 0.25 ) );
	for ( const s of [ 1, - 1 ] ) {

		face( [ V( - x, 0, s * z ), V( x, 0, s * z ), V( x, h, s * z ), V( - x, h, s * z ) ], 0.1, s * 0.4 );
		face( [ V( s * x, 0, - z ), V( s * x, 0, z ), V( s * x, h, z ), V( s * x, h, - z ) ], 0.12, s * 0.9 );

	}

	face( [ V( - x, 0.012, - z ), V( x, 0.012, - z ), V( x, 0.012, z ), V( - x, 0.012, z ) ], 0.14, 2.1 );
	const m = 0.2, n = 0.12, d = h - 0.17;
	for ( const s of [ 1, - 1 ] ) {

		face( [ V( - x, h, s * z ), V( x, h, s * z ), V( x, h, s * m ), V( - x, h, s * m ) ], 0.1, 3 );
		face( [ V( s * x, h, - m ), V( s * x, h, m ), V( s * m, h, m ), V( s * m, h, - m ) ], 0.1, 3.7 );
		// (the funnel, down into it)
		face( [ V( - m, h, s * m ), V( m, h, s * m ), V( n, d, s * n ), V( - n, d, s * n ) ], 0.1, 4.2 );
		face( [ V( s * m, h, - m ), V( s * m, h, m ), V( s * n, d, n ), V( s * n, d, - n ) ], 0.1, 4.6 );

	}

	// two escape gaps in its end, and the bridle's eye
	if ( ! low ) for ( const s of [ 1, - 1 ] ) {

		const g = torus( 0.058, 0.008, 3, 8 );
		g.rotateY( Math.PI / 2 );
		g.translate( x + 0.004, 0.13, s * 0.2 );
		parts.push( tinted( prepare( g, { color: 0xb8bcbc, rough: 0.35, pattern: 2 } ), 0 ) );

	}

	// the bait well: a plastic drum of holes with its bait in it, seen only in one that's baited
	parts.push( tinted( prepare( cylinder( 0.08, 0.08, 0.22, low ? 5 : 7 ).translate( 0.02, 0.125, 0 ), { color: 0xc9b9a8, rough: 0.7, pattern: 2 } ), 4 ) );
	if ( ! low ) parts.push( tinted( prepare( cylinder( 0.084, 0.084, 0.03, 7 ).translate( 0.02, 0.245, 0 ), { color: 0x8a3a30, rough: 0.6, pattern: 2 } ), 4 ) );
	return mergePrepared( parts );

}

// a golden crab in one, or on the table: 1 across its shell, scaled to it (CreatureGeometry's, its far shape)
export function crabInPot() {

	const g = prepare( crabGeometry( { lod: 2 } ), { color: 0xffffff, rough: 0.5, pattern: 2 } );
	const p = g.attributes.position, c = g.attributes.color, col = new Color();
	for ( let i = 0; i < p.count; i ++ ) {

		const y = p.getY( i ), z = p.getZ( i ), x = Math.abs( p.getX( i ) );
		col.set( y < - 0.06 && x < 0.45 ? 0xdcc49a : z > 0.66 && x < 0.24 ? 0x2a1a10 : z > 0.14 && x < 0.42 ? 0xa85a2c : x > 0.6 && y < 0.03 ? 0xb06a34 : 0xc88a4a );
		c.setXYZ( i, col.r, col.g, col.b );

	}

	return g;

}

export const POT_MAX = { trap: 28, buoy: 10, lobster: 14 };
export const pots = ( low = false ) => ( { trap: potGeometry( low ), inside: crabInPot(), max: POT_MAX, name: 'CrabPots' } );
