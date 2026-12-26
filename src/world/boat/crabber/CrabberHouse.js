import { CircleGeometry, Matrix4, PlaneGeometry } from '../../../engine/index.js';
import { slab, rod, tube, cylinder, torus, sphere, lathe, mat4 } from '../GeoKit.js';
import { lerp } from '../HullLines.js';
import { atlasUV } from '../Instruments.js';
import { V, bx, rbx, wallZ, plate } from '../sportfisher/SportfisherHull.js';
import { CB } from './CrabberLines.js';
import { WHITE, STEEL, BRIGHT, BLACK, RUBBER, ORANGE, bulkhead, foreY } from './CrabberHull.js';
import { WEAR } from './CrabberMaterials.js';

// (M22) Her wheelhouse: a plain plywood-and-glass box, its windows raked forward to keep the glare and the spray off them, open aft on to
// the work deck by one door. The helm to starboard with the hauler in sight out of its side window, a table and a settee to port, the
// galley aft, and the companionway down under the dash to two bunks in the fo'c'sle. On the roof her mast, radar, raft, spare floats and
// the floodlights over the deck.

const y0 = CB.glassY, y1 = 3.05, RAKE = 0.34; // the windows' foot and head, and how far forward they lean for each m up
export const HELM = { x: - 0.78, z: 3.72, eye: V( - 0.78, CB.sole + 1.6, 3.7 ), dashZ: 4.12, dashY: 2.0 };
const ply = { color: 0xb79b72, rough: 0.6 }, dark = { color: 0x6a4a30, rough: 0.6 };
const inside = { color: 0xd9d8c8, rough: 0.6 };
const W = CB.houseX, S = CB.houseSide, F = CB.houseFront;

const rect = ( a, b, c, d ) => [ [ a, b ], [ c, b ], [ c, d ], [ a, d ] ];

export function buildHouse( kit, L, q, parts ) {

	walls( kit, L, q );
	roof( kit, L, q, parts );
	helm( kit, L, q, parts );
	inside_( kit, L, q );

}

// a pane standing a hair inside its hole
function pane( kit, outline, map ) {

	kit.add( 'glass', slab( outline, [], map, { back: false, edges: false } ) );

}

function walls( kit, L, q ) {

	const T = 0.05;
	// the sides
	for ( const s of [ 1, - 1 ] ) {

		const holes = [ rect( 1.98, y0, 2.92, y1 ), rect( 3.06, y0, 4.2, y1 ) ];
		kit.add( 'gelcoat', slab( [ [ CB.houseAft, foreY( L, 9, CB.houseAft ) - 0.05 ], [ S, foreY( L, 9, S ) - 0.05 ], [ S, CB.roofUnder ], [ CB.houseAft, CB.roofUnder ] ], holes, ( z, y, back ) => V( s * ( W - ( back ? T : 0 ) ), y, z ) ), WHITE );
		for ( const h of holes ) pane( kit, h, ( z, y ) => V( s * ( W - T / 2 ), y, z ) );
		// (a rubber edge round each)
		if ( ! q.low ) for ( const h of holes ) kit.add( 'fittings', tube( h.map( ( [ z, y ] ) => V( s * W, y, z ) ), 0.014, 24, 4, true, 0.02 ), RUBBER );

	}

	// the front: three panes, the outer two turned back to her sides
	const face = ( xa, za, xb, zb, n ) => {

		const len = Math.hypot( xb - xa, zb - za ), nx = ( zb - za ) / len, nz = - ( xb - xa ) / len, out = nz < 0 ? - 1 : 1;
		const map = ( u, y, back ) => {

			const lean = Math.max( 0, y - y0 ) * RAKE - ( back ? T : 0 );
			return V( lerp( xa, xb, u / len ) + nx * out * lean * 0.6, y, lerp( za, zb, u / len ) + Math.abs( nz ) * lean + ( Math.abs( nz ) < 0.99 ? Math.max( 0, y - y0 ) * RAKE * 0.35 : 0 ) );

		};
		const holes = [];
		for ( let i = 0; i < n; i ++ ) holes.push( rect( 0.07 + ( len - 0.07 ) * i / n, y0 + 0.03, ( len - 0.07 ) * ( i + 1 ) / n, y1 ) );
		kit.add( 'gelcoat', slab( rect( 0, 1.98, len, CB.roofUnder ), holes, map ), WHITE );
		for ( const h of holes ) pane( kit, h, ( u, y ) => map( u, y, false ).lerp( map( u, y, true ), 0.5 ) );

	};
	face( - 1.3, F, 1.3, F, 2 );
	face( 1.3, F, W, S, 1 );
	face( - W, S, - 1.3, F, 1 );

	// aft: the door in the middle, hooked open, a window either side
	const holes = [ rect( - 1.65, 1.95, - 0.62, 2.9 ), rect( 0.62, 1.95, 1.3, 2.9 ), [ [ - 0.4, CB.sole ], [ 0.4, CB.sole ], [ 0.4, 2.98 ], [ - 0.4, 2.98 ] ] ];
	kit.add( 'gelcoat', wallZ( rect( - W, CB.deck, W, CB.roofUnder ), holes, CB.houseAft, T ), WHITE );
	for ( const h of holes.slice( 0, 2 ) ) pane( kit, h, ( x, y ) => V( x, y, CB.houseAft + T / 2 ) );
	const door = slab( rect( 0, CB.sole + 0.02, 0.78, 2.96 ), [ rect( 0.14, 2.05, 0.64, 2.8 ) ], ( u, y, back ) => V( 0.44 + u, y, CB.houseAft - 0.03 - ( back ? 0.04 : 0 ) ) );
	kit.add( 'gelcoat', door, { color: 0x4f6f7c, rough: 0.6, pattern: WEAR.house } );
	pane( kit, rect( 0.14, 2.05, 0.64, 2.8 ), ( u, y ) => V( 0.44 + u, y, CB.houseAft - 0.05 ) );
	// the step up to it, and grab rails
	kit.add( 'gelcoat', rbx( - 0.5, CB.deck, CB.houseAft - 0.32, 0.5, CB.step, CB.houseAft + 0.02, 0.015 ), { color: 0x7f8a88, rough: 0.85, pattern: WEAR.deck } );
	for ( const x of [ - 0.5, 1.4 ] ) kit.add( 'fittings', tube( [ V( x, 1.5, CB.houseAft ), V( x, 1.55, CB.houseAft - 0.07 ), V( x, 2.35, CB.houseAft - 0.07 ), V( x, 2.4, CB.houseAft ) ], 0.014, 12, 5 ), STEEL );

}

function roof( kit, L, q, parts ) {

	// the roof, run out aft over the hauler and forward as a brow, its edge rounded and taped
	const hw = W + 0.14, R = [ [ - hw, CB.roofAft ], [ hw, CB.roofAft ], [ hw, S + 0.35 ], [ 1.42, CB.roofFront ], [ - 1.42, CB.roofFront ], [ - hw, S + 0.35 ] ];
	kit.add( 'gelcoat', plate( R, [], CB.roofTop, CB.roofTop - CB.roofUnder ), WHITE );
	const edge = R.map( ( [ x, z ] ) => V( x, CB.roofTop - 0.07, z ) );
	if ( ! q.low ) kit.add( 'gelcoat', tube( edge, 0.075, 60, 6, true, 0.02 ), { color: 0x4f6f7c, rough: 0.65, pattern: WEAR.house } );
	for ( const s of [ 1, - 1 ] ) kit.add( 'fittings', rod( V( s * ( hw - 0.12 ), railAt( L ), CB.roofAft + 0.1 ), V( s * ( hw - 0.12 ), CB.roofUnder, CB.roofAft + 0.1 ), 0.03, 6 ), STEEL );

	const y = CB.roofTop, r = q.low ? 5 : 8;
	// the mast: a stub of pipe with a yard, the radar on its own bracket, her lamps, two whips
	kit.add( 'fittings', rod( V( 0, y, 2.35 ), V( 0, y + 2.1, 2.35 ), 0.05, r, 0.035 ), { color: 0xd5d3c6, rough: 0.6, pattern: WEAR.steel } );
	for ( const s of [ 1, - 1 ] ) kit.add( 'fittings', rod( V( s * 0.75, y, 1.5 ), V( 0, y + 1.45, 2.33 ), 0.02, 5 ), { color: 0xd5d3c6, rough: 0.6, pattern: WEAR.steel } );
	kit.add( 'fittings', rod( V( - 0.6, y + 1.6, 2.35 ), V( 0.6, y + 1.6, 2.35 ), 0.018, 5 ), STEEL );
	kit.add( 'fittings', bx( - 0.2, y + 0.8, 2.35, 0.2, y + 0.84, 2.85 ), STEEL );
	kit.add( 'fittings', cylinder( 0.13, 0.17, 0.24, r + 2 ).translate( 0, y + 0.96, 2.66 ), { color: 0xe6e4da, rough: 0.5 } );
	parts.radarPivot = V( 0, y + 1.1, 2.66 );
	parts.masthead = V( 0, y + 2.02, 2.42 );
	parts.anchorLamp = V( 0, y + 2.18, 2.35 );
	kit.add( 'glow', cylinder( 0.035, 0.035, 0.07, 8 ).translate( 0, y + 2.02, 2.42 ), { color: 0xffffff, pattern: 0 } );
	for ( const [ x, h ] of [ [ - 1.5, 2.3 ], [ 1.55, 2.9 ] ] ) kit.add( 'fittings', rod( V( x, y, 3.9 ), V( x * 1.02, y + h, 3.75 ), 0.012, 4, 0.004 ), { color: 0xe8e8e2, rough: 0.5 } );
	// side lamps in their boards
	for ( const s of [ 1, - 1 ] ) {

		kit.add( 'fittings', bx( s * ( hw + 0.02 ) - 0.02, y - 0.02, 3.6, s * ( hw + 0.02 ) + 0.02, y + 0.16, 4.05 ), { color: s > 0 ? 0x5a1512 : 0x123c1c, rough: 0.7 } );
		kit.add( 'glow', bx( s * ( hw + 0.05 ) - 0.02, y + 0.03, 3.95, s * ( hw + 0.05 ) + 0.02, y + 0.12, 4.02 ), { color: s > 0 ? 0xff1606 : 0x08ff3a, pattern: 0 } );

	}

	parts.sideLamp = [ hw + 0.08, y + 0.08, 3.98 ];
	// floodlights along the roof's aft edge, over the deck
	for ( const x of [ - 1.6, - 0.55, 0.55, 1.6 ] ) {

		const m = mat4( x, y + 0.14, CB.roofAft + 0.02, - 0.62, 0, 0 );
		kit.add( 'fittings', rbx( - 0.13, - 0.08, - 0.05, 0.13, 0.08, 0.05, 0.015 ).applyMatrix4( m ), BLACK );
		kit.add( 'glow', bx( - 0.11, - 0.06, - 0.062, 0.11, 0.06, - 0.05 ).applyMatrix4( m ), { color: 0xffffff, pattern: 4 } );

	}

	// the searchlight and the horn, forward
	parts.searchlight = V( - 0.6, y + 0.2, 5.1 );
	parts.horn = V( 0.6, y + 0.1, 5.2 );
	const lamp = cylinder( 0.1, 0.075, 0.17, r + 2 );
	lamp.rotateX( Math.PI / 2 );
	kit.add( 'fittings', lamp.translate( - 0.6, y + 0.2, 5.0 ), STEEL );
	kit.add( 'fittings', rod( V( - 0.6, y, 5 ), V( - 0.6, y + 0.14, 5 ), 0.02, 5 ), STEEL );
	const horn = cylinder( 0.07, 0.02, 0.3, r );
	horn.rotateX( Math.PI / 2 );
	kit.add( 'fittings', horn.translate( 0.6, y + 0.1, 5.05 ), BRIGHT );
	// the raft in its canister, and spare floats lashed down under a net
	const raft = cylinder( 0.27, 0.27, 0.92, q.low ? 8 : 14 );
	raft.rotateZ( Math.PI / 2 );
	kit.add( 'gelcoat', raft.translate( 1.05, y + 0.34, 3.0 ), WHITE );
	for ( const x of [ 0.75, 1.35 ] ) kit.add( 'fittings', bx( x - 0.02, y, 2.7, x + 0.02, y + 0.1, 3.3 ), STEEL );
	const floats = [ [ - 0.75, 0.2, 1.35, 0 ], [ - 1.2, 0.2, 1.3, 1 ], [ - 1.6, 0.2, 1.45, 0 ], [ - 0.95, 0.2, 1.75, 1 ], [ - 1.4, 0.2, 1.8, 0 ], [ - 1.15, 0.54, 1.55, 0 ] ];
	for ( const [ x, dy, z, c ] of q.low ? floats.slice( 0, 4 ) : floats ) kit.add( 'fittings', sphere( 0.21, q.low ? 7 : 14, q.low ? 5 : 9 ).translate( x, y + dy, z ), { color: c ? 0xd9a514 : 0xd9550f, rough: 0.6 } );
	// her exhaust: a dry stack up the back of the house to port, lagged, black at the top
	kit.add( 'fittings', rod( V( 1.62, CB.deck, 1.52 ), V( 1.62, y + 0.75, 1.52 ), 0.09, r + 2 ), { color: 0xa9a596, rough: 0.85, pattern: WEAR.steel } );
	kit.add( 'fittings', rod( V( 1.62, y + 0.7, 1.52 ), V( 1.62, y + 1.05, 1.44 ), 0.07, r + 2 ), BLACK );

}
const railAt = ( L ) => L.sheerY( L.tAtSheerZ( CB.roofAft + 0.1 ) ) + 0.05;

function toAtlas( geo, name ) {

	const [ u0, v0, u1, v1 ] = atlasUV( name ), uv = geo.attributes.uv;
	for ( let i = 0; i < uv.count; i ++ ) uv.setXY( i, u0 + ( u1 - u0 ) * uv.getX( i ), v0 + ( v1 - v0 ) * uv.getY( i ) );
	return geo;

}

function helm( kit, L, q, parts ) {

	const z0 = HELM.dashZ, y = HELM.dashY, hx = HELM.x, bh = CB.bulkhead;
	// the dash: a plywood shelf right across under the windows, a sloped panel before the helm, and the bulkhead under it, the
	// companionway through it to port
	kit.add( 'gelcoat', bx( - 1.7, y - 0.04, z0, 1.7, y, bh + 0.1 ), ply );
	bulkhead( kit, L, z0 + 0.1, CB.sole - 0.03, y - 0.03, [ CB.stairX0 - 0.03, CB.stairX1 + 0.03, y - 0.05 ], inside );
	bulkhead( kit, L, bh, CB.foc, y, [ CB.stairX0 - 0.02, CB.stairX1 + 0.02, y - 0.05 ], inside );
	for ( const x of [ CB.stairX0 - 0.03, CB.stairX1 + 0.03 ] ) kit.add( 'gelcoat', bx( x - 0.02, CB.foc, CB.stairAft + 0.6, x + 0.02, y - 0.04, bh ), inside );
	const slope = 0.62, len = 0.44, n = V( 0, Math.cos( slope ), - Math.sin( slope ) ), up = V( 0, Math.sin( slope ), Math.cos( slope ) );
	const at = ( x, f, lift = 0 ) => V( hx + x, y - 0.12, z0 - 0.03 ).addScaledVector( up, f * len ).addScaledVector( n, lift );
	const on = ( g, x, f, lift ) => g.applyMatrix4( new Matrix4().makeBasis( V( - 1, 0, 0 ), up, n ).setPosition( at( x, f, lift ) ) );
	kit.add( 'fittings', on( rbx( - 0.62, - len / 2, - 0.02, 0.62, len / 2, 0.02, 0.01 ), 0, 0.5, 0 ), { color: 0x23262a, rough: 0.7 } );
	kit.add( 'fittings', bx( hx - 0.62, y - 0.2, z0 - 0.02, hx + 0.62, y - 0.1, z0 + 0.1 ), { color: 0x23262a, rough: 0.7 } );
	for ( const [ x, f, name ] of [ [ - 0.5, 0.5, 'fuel' ], [ - 0.36, 0.72, 'tach' ], [ 0.36, 0.72, 'speed' ], [ 0.5, 0.5, 'temp' ], [ 0.36, 0.3, 'volts' ] ] ) {

		if ( ! q.low ) kit.add( 'fittings', on( torus( 0.054, 0.007, 4, 16 ), x, f, 0.028 ), BRIGHT );
		kit.add( 'display', toAtlas( on( new CircleGeometry( 0.053, q.low ? 12 : 20 ), x, f, 0.026 ), name ), {} );

	}

	// the screens stood along the shelf, canted to the wheel: the sounder nearest the hauler's side
	for ( const [ x, name, turn ] of [ [ hx - 0.62, 'sounder', 0.32 ], [ hx - 0.02, 'chart', 0 ], [ hx + 0.58, 'radar', - 0.32 ] ] ) {

		const w = 0.46, h = 0.33, m = mat4( x, y + h / 2 - 0.02, 4.62, 0.2, turn, 0, 1, 1, 1, 'YXZ' );
		kit.add( 'fittings', rbx( - w / 2, - h / 2, - 0.04, w / 2, h / 2, 0.04, 0.015 ).applyMatrix4( m ), BLACK );
		const s = new PlaneGeometry( w - 0.05, h - 0.05 );
		s.rotateY( Math.PI );
		s.translate( 0, 0, - 0.042 );
		kit.add( 'display', toAtlas( s.applyMatrix4( m ), name ), {} );

	}

	// the wheel, big and wooden; the levers to its right; the compass over it
	const hub = at( 0, 0.36, 0.02 ), center = hub.clone().addScaledVector( n, 0.15 );
	kit.add( 'fittings', rod( hub, center.clone().addScaledVector( n, - 0.03 ), 0.024, 8 ), STEEL );
	parts.wheelCenter = center;
	parts.wheelAxis = n.clone().negate();
	const tx = hx - 0.42, ty = y, tz = z0 + 0.2;
	kit.add( 'fittings', rbx( tx - 0.09, ty, tz - 0.09, tx + 0.09, ty + 0.05, tz + 0.09, 0.012 ), BLACK );
	parts.throttlePivot = V( tx, ty + 0.05, tz );
	const cz = z0 + 0.27, bowl = lathe( [ [ 0, 0 ], [ 0.05, 0 ], [ 0.064, 0.012 ], [ 0.07, 0.05 ], [ 0.07, 0.08 ], [ 0, 0.08 ] ], q.low ? 10 : 20 );
	kit.add( 'fittings', bowl.translate( hx, y, cz ), BLACK );
	const dome = sphere( 0.056, q.low ? 10 : 20, 6, 0, Math.PI * 2, 0, Math.PI / 2 );
	kit.add( 'glass', dome.translate( hx, y + 0.08, cz ) );
	parts.compassAt = V( hx, y + 0.1, cz );
	// the VHF, hung from the ceiling over the helm
	kit.add( 'fittings', rbx( hx - 0.1, CB.roofUnder - 0.17, 4.12, hx + 0.1, CB.roofUnder - 0.05, 4.3, 0.01 ), BLACK );
	const face = new PlaneGeometry( 0.18, 0.074 );
	face.rotateY( Math.PI );
	kit.add( 'display', toAtlas( face.translate( hx, CB.roofUnder - 0.11, 4.117 ), 'vhf' ), {} );
	// the helm's chair: a pedestal and a patched seat, behind where you stand
	const sx = hx, sz = 2.95;
	kit.add( 'fittings', rod( V( sx, CB.sole, sz ), V( sx, CB.sole + 0.62, sz ), 0.05, 8 ), STEEL );
	kit.add( 'gelcoat', rbx( sx - 0.24, CB.sole + 0.62, sz - 0.22, sx + 0.24, CB.sole + 0.74, sz + 0.24, 0.05, 2 ), { color: 0x2f3a40, rough: 0.8 } );
	kit.add( 'gelcoat', rbx( sx - 0.24, CB.sole + 0.72, sz - 0.27, sx + 0.24, CB.sole + 1.25, sz - 0.17, 0.05, 2 ), { color: 0x2f3a40, rough: 0.8 } );

}

// the wheelhouse's sole, in to her side as she narrows
function soleOutline( L ) {

	const side = [], x = ( z ) => Math.min( W - 0.04, L.hullXAt( z, CB.sole - 0.03 ) - 0.05 );
	for ( const z of [ CB.houseAft + 0.02, 3, 3.55, 4.15, CB.bulkhead ] ) side.push( [ x( z ), z ] );
	return side.concat( side.slice().reverse().map( ( [ a, z ] ) => [ - a, z ] ) );

}

function inside_( kit, L, q ) {

	const s = CB.sole;
	// the sole, its hole for the companionway, and the steps down
	kit.add( 'gelcoat', plate( soleOutline( L ), [ rect( CB.stairX0, CB.stairAft, CB.stairX1, CB.bulkhead - 0.01 ) ], s, 0.03 ), { color: 0x5e6a66, rough: 0.85, pattern: 0 } );
	for ( let i = 0; i < 3; i ++ ) {

		const z = lerp( CB.stairAft, CB.bulkhead, i / 3 ), y = s - ( i + 1 ) * ( s - CB.foc ) / 4;
		kit.add( 'gelcoat', bx( CB.stairX0, y - 0.03, z, CB.stairX1, y, z + 0.4 ), dark );
		kit.add( 'gelcoat', bx( CB.stairX0, y, z - 0.01, CB.stairX1, y + ( s - CB.foc ) / 4, z + 0.01 ), ply );

	}

	// to port: a settee and a table with a fiddle; charts, a mug
	kit.add( 'gelcoat', bx( 1.3, s, 1.85, W - 0.05, s + 0.42, 3.4 ), ply );
	kit.add( 'gelcoat', rbx( 1.27, s + 0.42, 1.87, W - 0.06, s + 0.53, 3.38, 0.04 ), { color: 0x5a3b34, rough: 0.8 } );
	kit.add( 'gelcoat', rbx( W - 0.16, s + 0.5, 1.87, W - 0.05, s + 1.0, 3.38, 0.04 ), { color: 0x5a3b34, rough: 0.8 } );
	kit.add( 'gelcoat', bx( 0.72, s + 0.7, 2.15, 1.24, s + 0.74, 3.05 ), dark );
	kit.add( 'fittings', rod( V( 0.98, s, 2.6 ), V( 0.98, s + 0.7, 2.6 ), 0.04, 6 ), STEEL );
	kit.add( 'gelcoat', bx( 0.8, s + 0.741, 2.3, 1.16, s + 0.745, 2.85 ), { color: 0xe9e2c9, rough: 0.9 } );
	kit.add( 'fittings', cylinder( 0.04, 0.036, 0.09, 8 ).translate( 1.14, s + 0.79, 2.95 ), { color: 0x2f5d8a, rough: 0.4 } );
	// to starboard, aft: the galley: a counter, a two-ring stove with its kettle, a sink, lockers over it
	kit.add( 'gelcoat', bx( - W + 0.05, s, 1.8, - 1.28, s + 0.86, 2.55 ), ply );
	kit.add( 'gelcoat', bx( - W + 0.05, s + 0.86, 1.78, - 1.24, s + 0.9, 2.57 ), { color: 0xc9c6b6, rough: 0.4 } );
	kit.add( 'fittings', bx( - 1.72, s + 0.9, 1.86, - 1.36, s + 0.95, 2.2 ), BLACK );
	kit.add( 'fittings', cylinder( 0.07, 0.09, 0.13, 10 ).translate( - 1.55, s + 1.02, 2.02 ), BRIGHT );
	// oilskins on their hooks by the door
	for ( const [ x, c ] of [ [ - 0.55, ORANGE.color ], [ 0.6, 0xc9a21a ] ] ) kit.add( 'gelcoat', rbx( x - 0.13, s + 0.75, CB.houseAft + 0.06, x + 0.13, s + 1.65, CB.houseAft + 0.16, 0.04 ), { color: c, rough: 0.75 } );
	kit.add( 'glow', cylinder( 0.09, 0.09, 0.025, 12 ).translate( 0, CB.roofUnder - 0.013, 3.0 ), { color: 0xffe2b0, pattern: 5 } );

	kit.add( 'glow', cylinder( 0.07, 0.07, 0.02, 10 ).translate( 0, foreY( L, 0, 5.3 ) - 0.03, 5.3 ), { color: 0xffe2b0, pattern: 5 } );
	// the fo'c'sle: a bunk down each side, a blanket on it
	for ( const sd of [ 1, - 1 ] ) {

		const rows = 4, z0 = 4.95, z1 = CB.focFront - 0.04, y = CB.foc + 0.72;
		for ( let i = 0; i < rows; i ++ ) {

			const a = lerp( z0, z1, i / rows ), b = lerp( z0, z1, ( i + 1 ) / rows ), xo = Math.max( 0.4, L.hullXAt( b, y ) - 0.04 ), xi = Math.min( 0.28, xo - 0.1 );
			kit.add( 'gelcoat', bx( Math.min( sd * xi, sd * xo ), y - 0.05, a, Math.max( sd * xi, sd * xo ), y + 0.09, b ), i ? { color: sd > 0 ? 0x7fa6b2 : 0xa8765c, rough: 0.95 } : { color: 0xf0ecdc, rough: 0.9 } );
			kit.add( 'gelcoat', bx( sd * xi - 0.015, L.hullXAt( b, CB.foc ) > xi + 0.06 ? CB.foc : y - 0.1, a, sd * xi + 0.015, y + 0.16, b ), ply );

		}

	}

}
