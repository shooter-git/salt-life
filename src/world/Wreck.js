import * as THREE from '../engine/index.js';
import { G } from '../core/Globals.js';
import { WRECK, SECTIONS, HATCHES, BULKHEAD, HOUSE, toWorld, yawOf, keelAt, deckAt, halfBreadth, stemX, openAt, sstep } from './wreck/WreckPlan.js';
import { FRAME, WRECK_HOLES_GLSL } from './wreck/WreckHoles.js';
import { Builder, KIND, PAINT, hash, noise2, lettering, anchor, chain, toWorldGeometry } from './wreck/WreckBuilder.js';

// (M15) The wreck on the windward reef (wreck/WreckPlan.js says where it lies): a small steel coaster broken in
// two, decades on, shaped after photographs of steel wrecks in the surf (the Maheno on Fraser Island; the
// Sapona off Bimini for how a hull decays above the water).
//   - its hull a smooth shell of strakes over frames: the plating dished between the frames, lap seams and
//     rivet rows along it; the upper strakes rotted through between the frames into ragged holes (the comb the
//     photographs show), a row of portholes, the frames and the deck beams inside seen through them; dented
//   - torn at the break, its plating crumpled and flared there, its deck ripped, plates fallen on the reef
//   - its deck holed, a hatch beam fallen into the hold, the windlass, bollards, a winch, vents, the mast bent
//     over; aft, its accommodation decayed to its posts and beams and holed plates, the wheelhouse's windows
//     empty and its roof sagging, a funnel stump, the davits, a ladder; bent rail stanchions along its edges
//   - its colour rust in every shade, worked out in the hull's own metres (it stays on the plates): streaked
//     down from the holes and the seams, salt-stained, a few patches of old paint low down; below the sea grown
//     over; at the sea a dark band of weed
// Each surface says what it is (aMeta.x: 0 hull plating, 1 deck plating, 2 structure's plates, 3 solid members),
// which the shader cuts holes in and shades by; aMeta.y the plating's height to its top edge (hull) or how near
// the tear (deck); aMeta.z how far inside an opening torn in it. (M22) The holes are wreck/WreckHoles.js', the same on
// the CPU: what a spear or a diver meets is what's drawn (wreck/WreckSteel.js).
//   const w = new Wreck( { scene, colliders } )

const L = WRECK.length, B = WRECK.beam, D = WRECK.depth;
const FILL = 8; // its faces out of the sun: the scene's environment light, this many times over
// ---- the hull: a piece of it, x0..x1 along the ship, torn at its broken end (`torn`: 'fore' or 'aft' of it)
function hullPiece( b, name, x0, x1, torn, seed ) {

	const NJ = 22, xs = [];
	for ( let x = x0; x < x1 - 1e-6; x += 0.3 ) xs.push( x );
	xs.push( x1 );
	const edgeX = torn === 'aft' ? x0 : x1, dir = torn === 'aft' ? 1 : - 1;
	// near the tear (0..1 over its last 2.5 m)
	const nearTear = ( x ) => torn ? 1 - sstep( 0, 2.5, ( x - edgeX ) * dir ) : 0;
	// one side's profile, top (the bulwark's) to keel: [ { p, girth, y } ] with the ragged, crumpled tear and the
	// dents
	const side = ( x, s ) => {

		const top = deckAt( x ) + 1.0, keel = keelAt( x ), out = [];
		for ( let j = 0; j <= NJ; j ++ ) {

			const t = j / NJ, y = keel + ( top - keel ) * ( 1 - Math.pow( t, 1.2 ) );
			let xx = x;
			if ( x === edgeX && torn ) xx = x + dir * ( 1.9 * Math.pow( 1 - t, 1.4 ) + 0.9 * noise2( j * 0.9 + ( s > 0 ? 7 : 0 ), seed ) );
			let w = halfBreadth( xx, y );
			// dents, and the crumpling and flaring at the tear
			const k = nearTear( xx ), u = Math.max( 0, 1 - t );
			w += ( noise2( xx * 0.35, y * 0.5 + s * 9 + seed ) - 0.5 ) * 0.12;
			w += k * ( ( noise2( xx * 1.6 + 3, y * 1.4 + s * 5 ) - 0.5 ) * 0.7 + 0.45 * u * u );
			out.push( { p: [ xx, y - k * 0.25 * u * noise2( y, s ), s * Math.max( 0, w ) ], y } );

		}

		// (its girth up from the keel's middle, m)
		let g = halfBreadth( x, keel );
		out[ NJ ].girth = g;
		for ( let j = NJ - 1; j >= 0; j -- ) {

			g += Math.hypot( out[ j ].p[ 1 ] - out[ j + 1 ].p[ 1 ], out[ j ].p[ 2 ] - out[ j + 1 ].p[ 2 ] );
			out[ j ].girth = g;

		}

		return out;

	};
	const colOf = ( y ) => y < 2.3 ? PAINT.bottom : PAINT.side;
	const rows = xs.map( ( x ) => {

		const port = side( x, - 1 ), stbd = side( x, 1 ), top = port[ 0 ].girth;
		const row = [];
		for ( const q of port ) row.push( { p: q.p, col: colOf( q.y ), uv: [ q.p[ 0 ], q.girth ], meta: [ KIND.HULL, top, openAt( name, q.p[ 0 ], q.y, - 1 ) ] } );
		for ( let j = NJ; j >= 0; j -- ) row.push( { p: stbd[ j ].p, col: colOf( stbd[ j ].y ), uv: [ stbd[ j ].p[ 0 ] + 41 * FRAME, stbd[ j ].girth ], meta: [ KIND.HULL, top, openAt( name, stbd[ j ].p[ 0 ], stbd[ j ].y, 1 ) ] } );
		return row;

	} );
	b.grid( rows );

	// the frames inside it, every FRAME m: flat bars round the section, a hand's depth in from the plating
	for ( let x = Math.ceil( x0 / FRAME ) * FRAME; x <= x1; x += FRAME ) {

		if ( torn && ( x - edgeX ) * dir < 0.15 ) continue;
		for ( const s of [ - 1, 1 ] ) {

			const top = deckAt( x ), keel = keelAt( x ), ring = [];
			for ( let j = 0; j <= 8; j ++ ) {

				const y = keel + ( top - keel ) * j / 8, w = halfBreadth( x, y ) + nearTear( x ) * 0.3;
				ring.push( [ { p: [ x, y, s * ( w - 0.03 ) ], col: PAINT.steel, uv: [ x, y ], meta: [ KIND.SOLID, 0 ] }, { p: [ x, y, s * ( w - 0.24 ) ], col: PAINT.steel, uv: [ x, y + 0.2 ], meta: [ KIND.SOLID, 0 ] } ] );

			}

			b.grid( ring, ( r ) => openAt( name, x, keel + ( top - keel ) * ( r + 0.5 ) / 8, s ) > 0.3 ); // ((M22) gone across an opening)

		}

		// its deck beam ((M22) none across a hatch: it's cut away there, as a hatch's are)
		const y = deckAt( x ) - 0.12, w = halfBreadth( x, y );
		if ( w > 0.5 && ! HATCHES.some( ( [ h0, h1 ] ) => x > h0 + 0.1 && x < h1 - 0.1 ) ) b.box( x, y, 0, 0.06, 0.1, w - 0.1, PAINT.steel );

	}

	// the deck: rows along it, across in 10; its holds' hatches open; its plating holed, torn near the break
	const holds = HATCHES;
	const deckRows = xs.map( ( x ) => {

		const y = deckAt( x ), w = halfBreadth( x, y ), row = [];
		for ( let c = 0; c <= 10; c ++ ) {

			const z = ( c / 10 * 2 - 1 ) * w, k = nearTear( x );
			row.push( { p: [ x, y - k * 0.6 * ( 1 - Math.abs( z ) / ( w + 0.01 ) ) * noise2( z, x ), z ], col: PAINT.deck, uv: [ x, z ], meta: [ KIND.DECK, k ] } );

		}

		// ((M22) torn back raggedly at the break, and hanging)
		if ( x === edgeX && torn ) for ( const [ c, q ] of row.entries() ) {

			q.p[ 0 ] += dir * 1.5 * noise2( c * 0.8 + seed, 4.4 );
			q.p[ 1 ] -= 0.5 * noise2( c * 0.7, seed + 2 );

		}

		return row;

	} );
	b.grid( deckRows, ( r, c ) => {

		const x = ( xs[ r ] + xs[ r + 1 ] ) / 2, z = ( c + 0.5 ) / 10 * 2 - 1;
		return holds.some( ( [ h0, h1 ] ) => x > h0 && x < h1 ) && Math.abs( z ) < 0.6;

	} );

	// the hatches' coamings (holed plates round them), their beams across (one fallen into the hold)
	for ( const [ h0, h1 ] of holds ) {

		if ( h0 < x0 || h0 > x1 ) continue;
		const y = deckAt( ( h0 + h1 ) / 2 ), w = 0.6 * halfBreadth( ( h0 + h1 ) / 2, y );
		for ( const s of [ - 1, 1 ] ) b.plate( [ h0, y, s * w ], [ h1 - h0, 0, 0 ], [ 0, 0.75, 0 ], 12, 2, PAINT.steel );
		for ( const xx of [ h0, h1 ] ) b.plate( [ xx, y, - w ], [ 0, 0, 2 * w ], [ 0, 0.75, 0 ], 8, 2, PAINT.steel );
		for ( let k = 1; k < 3; k ++ ) {

			const xx = h0 + ( h1 - h0 ) * k / 3;
			if ( k === 2 && h0 > 0.4 * L && h0 < 0.6 * L ) b.box( xx - 0.6, y - 1.6, 0.3, 0.09, 0.14, w, PAINT.steel, KIND.SOLID, [ 0.5, 0.4, 0.2 ] );
			else if ( h0 > 0.4 * L ) b.box( xx, y + 0.78, 0, 0.09, 0.14, w + 0.05, PAINT.steel );

		}

	}

	// ((M22) her ribs standing out past the torn plating at the break, bent, some of them short: what says "the break" from off)
	if ( torn ) for ( let k = 1; k <= 3; k ++ ) for ( const s of [ - 1, 1 ] ) {

		const x = edgeX - dir * ( 0.12 + 0.55 * k ), tall = ( 0.95 - 0.2 * k ) * ( 0.75 + 0.35 * hash( k + seed, s ) ), pts = [];
		for ( let j = 0; j <= 7; j ++ ) {

			const y = 0.12 + tall * D * j / 7, u = j / 7, out = ( hash( k, s + seed ) - 0.35 ) * 0.7 * u * u;
			pts.push( [ x - dir * 0.5 * u * u * hash( k + 3, s + seed ), y, s * ( halfBreadth( edgeX, y ) - 0.12 + out ) ] );

		}

		b.tube( pts, 0.075, PAINT.steel, 5 );

	}

	// the forecastle's front, holed; and bent stanchions along its edges, some gone
	if ( x1 > L - 7 ) {

		const x = L - 7.15, y = deckAt( x - 0.3 ), w = halfBreadth( x, y );
		b.plate( [ x, y, - w ], [ 0, 0, 2 * w ], [ 0, 1.3, 0 ], 10, 3, PAINT.side );
		for ( let xx = L - 6.5; xx < L - 1.5; xx += 1.1 ) for ( const s of [ - 1, 1 ] ) {

			if ( hash( xx * 3, s ) < 0.3 ) continue;
			const yy = deckAt( xx ) + 1.0, ww = halfBreadth( xx, yy ) - 0.05, bend = ( hash( xx, s + 4 ) - 0.3 ) * 0.8;
			b.tube( [ [ xx, yy, s * ww ], [ xx, yy + 0.5, s * ( ww + 0.05 ) ], [ xx + bend * 0.3, yy + 0.95, s * ( ww + bend * 0.4 ) ] ], 0.025, PAINT.steel, 4 );

		}

	}

}

// (M22) a place on her side: its point, and the ways along her (forward), up her plating and out of it (unit)
function onSide( x, y, s ) {

	const w = halfBreadth( x, y ), ax = [ 0.1, 0, s * ( halfBreadth( x + 0.05, y ) - halfBreadth( x - 0.05, y ) ) ], up = [ 0, 0.1, s * ( halfBreadth( x, y + 0.05 ) - halfBreadth( x, y - 0.05 ) ) ];
	const unit = ( v ) => v.map( ( q ) => q / ( Math.hypot( ...v ) || 1 ) ), a = unit( ax ), u = unit( up );
	const out = unit( [ a[ 1 ] * u[ 2 ] - a[ 2 ] * u[ 1 ], a[ 2 ] * u[ 0 ] - a[ 0 ] * u[ 2 ], a[ 0 ] * u[ 1 ] - a[ 1 ] * u[ 0 ] ] );
	return { p: [ x, y, s * w ], along: a, up: u, out: out[ 2 ] * s < 0 ? out.map( ( q ) => - q ) : out };

}

// glow sticks, each a hand long, tied upright at its place
function glow( b, at ) {

	for ( const [ x, y, z ] of at ) {

		const from = b.count;
		b.tube( [ [ x, y, z ], [ x, y + 0.2, z ] ], 0.022, 0x9ff06a, 6 );
		for ( let i = from; i < b.count; i ++ ) b.m[ i * 3 ] = KIND.GLOW;

	}

}

// ---- what stands on the bow piece: the windlass, bollards, a winch, vents, the mast bent over and its boom
function bowGear( b ) {

	const fy = deckAt( L - 4 );
	// the windlass: its bed, two drums
	b.box( L - 4.2, fy + 0.25, 0, 0.5, 0.25, 1.3, PAINT.steel );
	for ( const s of [ - 1, 1 ] ) b.tube( [ [ L - 4.2, fy + 0.7, s * 0.3 ], [ L - 4.2, fy + 0.7, s * 1.25 ] ], 0.32, PAINT.steel, 10 );
	for ( const [ x, s ] of [ [ L - 6, - 1 ], [ L - 6, 1 ], [ 24, - 1 ], [ 24, 1 ] ] ) {

		const y = deckAt( x ), w = halfBreadth( x, y ) - 0.7;
		b.box( x, y + 0.05, s * w, 0.55, 0.05, 0.25, PAINT.steel );
		for ( const d of [ - 0.3, 0.3 ] ) b.tube( [ [ x + d, y, s * w ], [ x + d, y + 0.45, s * w ] ], 0.13, PAINT.steel, 8 );

	}

	// a cargo winch by the mast
	const wx = 0.6 * L, wy = deckAt( wx );
	b.box( wx - 1.4, wy + 0.4, 0, 0.6, 0.4, 0.7, PAINT.steel );
	b.tube( [ [ wx - 1.4, wy + 0.9, - 0.9 ], [ wx - 1.4, wy + 0.9, 0.9 ] ], 0.28, PAINT.steel, 10 );
	// mushroom vents
	for ( const [ x, z ] of [ [ 22, 2.2 ], [ 27.5, - 2.4 ], [ 33.6, 2.0 ] ] ) {

		const y = deckAt( x );
		b.tube( [ [ x, y, z ], [ x, y + 0.7, z ] ], 0.14, PAINT.steel, 8 );
		b.tube( [ [ x, y + 0.7, z ], [ x, y + 0.85, z ] ], 0.3, PAINT.steel, 10 );

	}

	// ((M22) her stem: a forged bar down its raked edge, the bow's line from any side)
	b.tube( Array.from( { length: 12 }, ( _, k ) => { const y = 0.02 + ( D + 2.6 ) * k / 11; return [ stemX( y ) + 0.04, y, 0 ]; } ), 0.11, PAINT.steel, 6 );
	// (her hawse pipes, one each bow, low on the flare: a heavy lipped ring round a dark mouth; the starboard anchor still housed in
	// its own, the port one's chain run out: down her side here, and on over the reef to where it was let go (WreckDebris.js))
	const HX = L - 5.6, HY = D - 0.2;
	for ( const s of [ - 1, 1 ] ) {

		const at = onSide( HX, HY, s );
		b.ring( at.p, at.along, at.up, 0.36, 0.12, PAINT.steel, { n: 14, m: 6 } );
		b.disc( at.p.map( ( v, k ) => v - at.out[ k ] * 0.02 ), at.along, at.up, 0.34, 0x050403, { n: 12, rings: 1, kind: KIND.SOLID } );

	}

	anchor( b, ( ( q ) => q.p.map( ( v, k ) => v + q.out[ k ] * 0.3 ) )( onSide( HX, HY - 0.75, 1 ) ), onSide( HX, HY, 1 ), 0.95 );
	const lead = [];
	for ( let k = 0; k <= 9; k ++ ) {

		const y = HY - ( HY + 0.25 ) * k / 9, q = onSide( HX - k * 0.06, Math.max( 0.4, y ), - 1 );
		lead.push( [ q.p[ 0 ], y, q.p[ 2 ] - 0.14 - 0.03 * k ] );

	}

	chain( b, lead );
	// (her name, in weld bead, on each bow, and the paint in it still pale: which end this is, close to)
	for ( const s of [ - 1, 1 ] ) lettering( b, 'MARY JOSEPH', 0.52, ( u, v ) => {

		const x = s < 0 ? L - 3.2 - u : L - 8.6 + u, q = onSide( Math.min( x, L - 0.9 ), D + 0.8 + v, s );
		return [ q.p, q.out ];

	}, PAINT.letters, 0.045 );
	// (a glow stick tied to her stem's foot, for a dive after dark: one here, two at the break, three at her stern)
	glow( b, [ [ L - 2.9, 0.75, - 0.42 ] ] );

	// the mast, bent over to port, its crosstree, its boom fallen across the hatch
	const h = 8, lean = 0.5, pts = [];
	for ( let k = 0; k <= 8; k ++ ) {

		const t = k / 8, a = lean * t * t;
		pts.push( [ wx + 0.3 * t, wy + h * t * Math.cos( a ), - h * t * Math.sin( a ) ] );

	}

	b.tube( pts, 0.17, PAINT.steel, 8 );
	const [ tx, ty, tz ] = pts[ 6 ];
	b.box( tx, ty, tz, 0.08, 0.08, 1.5, PAINT.steel, KIND.SOLID, [ 0, 0, 0.3 ] );
	b.tube( [ [ wx + 0.2, wy + 1.2, 0 ], [ wx + 4.5, wy + 0.4, 1.6 ], [ wx + 7.5, wy - 0.4, 2.5 ] ], 0.12, PAINT.steel, 6 );

}

// ---- what's aft, on the stern piece: the transom; the accommodation decayed to its posts and beams and holed
// plates, the wheelhouse's empty windows and sagging roof, a funnel stump, the davits, a ladder, bollards
function sternGear( b ) {

	// the transom, holed as the rest ((M22) narrower now, her sides drawn in to it, and her name and port across it in weld bead)
	const NJ = 12, rows = [];
	for ( let j = 0; j <= NJ; j ++ ) {

		const y = keelAt( 0 ) + ( deckAt( 0 ) + 1 - keelAt( 0 ) ) * j / NJ, w = halfBreadth( 0.02, y );
		const row = [];
		for ( let c = 0; c <= 8; c ++ ) row.push( { p: [ 0.02, y, ( c / 8 * 2 - 1 ) * w ], col: PAINT.side, uv: [ ( c / 8 * 2 - 1 ) * w + 40, y ], meta: [ KIND.HULL, deckAt( 0 ) + 3.8 ] } );
		rows.push( row );

	}

	b.grid( rows );
	const across = ( z0, y0 ) => ( u, v ) => [ [ 0, y0 + v, z0 + u ], [ - 1, 0, 0 ] ];
	lettering( b, 'MARY JOSEPH', 0.42, across( - 2.08, 4.1 ), PAINT.letters, 0.04 );
	// ((M22) under her counter: the propeller, bronze and bare in patches still, on its shaft out of the bossing; the sternpost and
	// the sole piece under it; the rudder hard over behind: her stern, from any side)
	b.tube( [ [ 5.4, 1.15, 0 ], [ 3.4, 1.15, 0 ], [ 2.35, 1.15, 0 ] ], 0.24, PAINT.steel, 8 );
	b.tube( [ [ 2.4, 1.15, 0 ], [ 1.55, 1.15, 0 ] ], 0.13, PAINT.steel, 8 );
	b.tube( [ [ 6, 0.06, 0 ], [ 3, 0.05, 0 ], [ 0.35, 0.08, 0 ] ], 0.1, PAINT.steel, 6 );
	b.tube( [ [ 0.75, 0.08, 0 ], [ 0.75, 1.4, 0 ], [ 0.75, keelAt( 0.75 ) + 0.1, 0 ] ], 0.09, PAINT.steel, 6 );
	const BRONZE = 0xb08a4a;
	b.tube( [ [ 2.14, 1.15, 0 ], [ 1.95, 1.15, 0 ], [ 1.6, 1.15, 0 ], [ 1.45, 1.15, 0 ] ], 0.19, BRONZE, 10 );
	for ( let q = 0; q < 4; q ++ ) {

		// (a blade: broad and rounded, pitched, dished a little; one of them bent by the reef)
		const a = q / 4 * Math.PI * 2 + 0.5, ca = Math.cos( a ), sa = Math.sin( a ), blade = [];
		for ( let j = 0; j <= 6; j ++ ) {

			const t = j / 6, r = 0.14 + 0.9 * t, w = 0.36 * Math.sin( Math.PI * Math.min( 1, 0.16 + t * 0.86 ) ) + 0.02, pitch = 1.05 - 0.6 * t, row = [];
			for ( let i = 0; i <= 4; i ++ ) {

				const c = ( i / 4 - 0.5 ) * 2 * w, fore = Math.sin( pitch ) * c + ( q === 2 ? - 0.35 * t * t : 0 ), round = Math.cos( pitch ) * c;
				row.push( { p: [ 1.78 + fore, 1.15 + r * sa + round * ca, r * ca - round * sa ], col: BRONZE, uv: [ i * 0.1, r ], meta: [ KIND.SOLID, 0 ] } );

			}

			blade.push( row );

		}

		b.grid( blade );

	}

	const rud = [], over = 0.55;
	for ( let j = 0; j <= 4; j ++ ) rud.push( [ - 1.25, - 0.6, 0, 0.32 ].map( ( d ) => ( { p: [ 0.55 + d * Math.cos( over ), 0.22 + 2.2 * j / 4 + ( d < - 1 && j === 4 ? - 0.3 : 0 ), d * Math.sin( over ) ], col: PAINT.bottom, uv: [ d + 3, j * 0.55 ], meta: [ KIND.SOLID, 0 ] } ) ) );
	b.grid( rud );
	b.box( 0.55, 1.4, 0, 0.09, 1.25, 0.1, PAINT.steel, KIND.SOLID, [ 0, 0, 0 ] );
	for ( const y of [ 0.6, 1.9 ] ) b.box( 0.55 - 0.45 * Math.cos( over ), y, - 0.45 * Math.sin( over ), 0.55, 0.07, 0.08, PAINT.steel, KIND.SOLID, [ 0, - over, 0 ] );
	// ((M22) the bulkhead between the hold the break opens and her engine room, a doorway through it; the engine's block and its
	// cylinders' tops standing in there)
	const W0 = halfBreadth( BULKHEAD.x, 1.8 ) - 0.05, H0 = deckAt( BULKHEAD.x ) - 0.15, [ za, zb, ya, yb ] = BULKHEAD.door, nz = 16, ny = 8;
	b.plate( [ BULKHEAD.x, 0.1, - W0 ], [ 0, 0, 2 * W0 ], [ 0, H0, 0 ], nz, ny, PAINT.side, ( i, j ) => {

		const z = - W0 + ( i + 0.5 ) / nz * 2 * W0, y = 0.1 + ( j + 0.5 ) / ny * H0;
		return z > za && z < zb && y > ya && y < yb || Math.abs( z ) > halfBreadth( BULKHEAD.x, y ) - 0.05;

	} );
	b.box( 6.9, 0.55, 0.9, 1.5, 0.45, 0.5, PAINT.steel );
	for ( let k = 0; k < 4; k ++ ) b.tube( [ [ 5.85 + k * 0.7, 0.95, 0.9 ], [ 5.85 + k * 0.7, 1.45, 0.9 ] ], 0.24, PAINT.steel, 7 );
	const y0 = deckAt( 5 ), { x0: X0, x1: X1, w: W, h: H } = HOUSE;
	// the house: its posts, its top beams, its walls (plates: holed), a window or two
	for ( const x of [ X0, ( X0 + X1 ) / 2, X1 ] ) for ( const z of [ - W, W ] ) b.box( x, y0 + H / 2, z, 0.07, H / 2, 0.07, PAINT.steel );
	for ( const z of [ - W, W ] ) b.box( ( X0 + X1 ) / 2, y0 + H, z, ( X1 - X0 ) / 2, 0.07, 0.07, PAINT.steel );
	for ( const x of [ X0, X1 ] ) b.box( x, y0 + H, 0, 0.07, 0.07, W, PAINT.steel );
	for ( const z of [ - W, W ] ) b.plate( [ X0, y0, z ], [ X1 - X0, 0, 0 ], [ 0, H, 0 ], 14, 5, PAINT.house, ( i, j ) => j === 3 && ( i % 5 === 2 ) || i > 8 && i < 11 && j < 4 ); // ((M22) and a doorway each side)
	b.plate( [ X1, y0, - W ], [ 0, 0, 2 * W ], [ 0, H, 0 ], 12, 5, PAINT.house, ( i, j ) => j === 3 && i % 4 === 1 );
	// its roof, holed, the wheelhouse on it
	b.plate( [ X0, y0 + H, - W ], [ X1 - X0, 0, 0 ], [ 0, 0, 2 * W ], 14, 12, PAINT.house );
	const Y1 = y0 + H, A0 = 3.4, A1 = 7.6, V = 2.3, Hw = 2.1;
	for ( const x of [ A0, A1 ] ) for ( const z of [ - V, V ] ) b.box( x, Y1 + Hw / 2, z, 0.07, Hw / 2, 0.07, PAINT.steel );
	// (its front: its windows' frames, the glass long gone)
	b.plate( [ A1, Y1, - V ], [ 0, 0, 2 * V ], [ 0, Hw, 0 ], 10, 6, PAINT.house, ( i, j ) => ( j === 3 || j === 4 ) && i % 2 === 1 );
	for ( const z of [ - V, V ] ) b.plate( [ A0, Y1, z ], [ A1 - A0, 0, 0 ], [ 0, Hw, 0 ], 9, 6, PAINT.house, ( i, j ) => ( j === 3 || j === 4 ) && i > 1 && i < 8 && i % 2 === 0 );
	// (its roof sagging in, fallen at its back corner)
	const roof = [];
	for ( let j = 0; j <= 6; j ++ ) {

		const row = [];
		for ( let i = 0; i <= 8; i ++ ) {

			const s = i / 8, t = j / 6, x = A0 + ( A1 - A0 ) * s, z = - V + 2 * V * t;
			const sag = 0.35 * Math.sin( Math.PI * s ) * Math.sin( Math.PI * t ) + 0.9 * ( 1 - s ) * t * t;
			row.push( { p: [ x, Y1 + Hw - sag, z ], col: PAINT.house, uv: [ x, z ], meta: [ KIND.DECK, 0.6 ] } );

		}

		roof.push( row );

	}

	b.grid( roof );
	// the funnel, leaning ((M22) most of it standing, a band of her owners' paint round it: the tallest thing on her, just under
	// the sea, and seen from off either side)
	const fun = [], FH = 2.7;
	for ( let k = 0; k <= 7; k ++ ) {

		const row = [], y = Y1 + FH * k / 7, lean = 0.3 * ( k / 7 ) * ( k / 7 ), band = k > 3 && k < 6;
		for ( let j = 0; j <= 14; j ++ ) {

			const a = j / 14 * Math.PI * 2;
			row.push( { p: [ 2.5 + Math.cos( a ) * 0.72 - lean, y, Math.sin( a ) * 0.72 - lean * 0.6 ], col: band ? 0xb8a888 : 0x2a2220, uv: [ j / 14 * 4.5, y ], meta: [ band ? KIND.SOLID : KIND.PLATE, ( 7 - k ) * 0.4 ] } );

		}

		fun.push( row );

	}

	b.grid( fun );
	b.ring( [ 2.5 - 0.3, Y1 + FH, - 0.18 ], [ 1, 0, 0 ], [ 0, 0, 1 ], 0.74, 0.05, PAINT.steel, { n: 14, m: 5 } );
	b.tube( [ [ 3.35, Y1 + 0.2, 0.5 ], [ 3.3, Y1 + FH * 0.8, 0.35 ] ], 0.07, PAINT.steel, 5 );
	// ((M22) the glow sticks: three along her taffrail, two at the break)
	glow( b, [ [ 0.12, deckAt( 0 ) + 1.02, - 1.1 ], [ 0.12, deckAt( 0 ) + 1.02, 0 ], [ 0.12, deckAt( 0 ) + 1.02, 1.1 ] ] );
	glow( b, [ [ 15.2, deckAt( 15 ) + 1.02, - halfBreadth( 15.2, D ) + 0.02 ], [ 14.7, deckAt( 15 ) + 1.02, - halfBreadth( 14.7, D ) + 0.02 ] ] );
	// the davits, a ladder, bollards
	for ( const z of [ - 1, 1 ] ) {

		const pts = [];
		for ( let k = 0; k <= 6; k ++ ) {

			const t = k / 6;
			pts.push( [ 4.5, y0 + 2.6 * Math.sin( t * Math.PI / 2 ), z * ( W + 0.25 + 0.9 * ( 1 - Math.cos( t * Math.PI / 2 ) ) ) ] );

		}

		b.tube( pts, 0.08, PAINT.steel, 6 );

	}

	for ( const s of [ - 1, 1 ] ) b.tube( [ [ X1 + 0.6, y0, s * 0.35 ], [ X1 + 0.1, Y1, s * 0.35 ] ], 0.035, PAINT.steel, 4 );
	for ( let k = 1; k < 8; k ++ ) {

		const t = k / 8;
		b.tube( [ [ X1 + 0.6 - 0.5 * t, y0 + ( Y1 - y0 ) * t, - 0.35 ], [ X1 + 0.6 - 0.5 * t, y0 + ( Y1 - y0 ) * t, 0.35 ] ], 0.02, PAINT.steel, 4 );

	}

	for ( const s of [ - 1, 1 ] ) {

		const x = 0.9, y = deckAt( x ), w = halfBreadth( x, y ) - 0.6;
		for ( const d of [ - 0.3, 0.3 ] ) b.tube( [ [ x + d, y, s * w ], [ x + d, y + 0.45, s * w ] ], 0.13, PAINT.steel, 8 );

	}

}

// ---- the weathering, in the shader: holes, the plating's relief, rust; growth below the sea
const WEATHER = /* glsl */`
float wkHash( vec3 p ) { p = fract( p * 0.3183099 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
float wkNoise( vec3 x ) {
	vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( mix( wkHash( i ), wkHash( i + vec3( 1, 0, 0 ) ), f.x ), mix( wkHash( i + vec3( 0, 1, 0 ) ), wkHash( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
		mix( mix( wkHash( i + vec3( 0, 0, 1 ) ), wkHash( i + vec3( 1, 0, 1 ) ), f.x ), mix( wkHash( i + vec3( 0, 1, 1 ) ), wkHash( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z );
}
float wkFbm( vec3 p ) { return wkNoise( p ) * 0.55 + wkNoise( p * 2.07 + 3.1 ) * 0.28 + wkNoise( p * 4.3 + 7.7 ) * 0.17; }
${ WRECK_HOLES_GLSL }`;

export class Wreck {

	constructor( { scene, colliders = null } ) {

		this.group = new THREE.Group();
		this.group.name = 'Wreck';
		scene.add( this.group );
		this.water = { value: new THREE.Vector3() }; // ((M22) the lit water's colour about her, as the view under it has it)
		const mat = this.material = new THREE.MeshStandardMaterial( { vertexColors: true, roughness: 0.9, metalness: 0.05, side: THREE.DoubleSide } );
		mat.name = 'Wreck';
		mat.onBeforeCompile = ( shader ) => {

			Object.assign( shader.uniforms, { wreckSea: G.seaLevel, wreckNight: G.night, wreckAbsorb: G.waterAbsorption, wreckWater: this.water } );
			shader.vertexShader = shader.vertexShader.replace( '#include <common>', '#include <common>\nattribute vec3 aMeta;\nvarying vec3 vWkMeta;\nvarying vec2 vWkUv;\nvarying vec3 vWkW;' )
				.replace( '#include <worldpos_vertex>', '#include <worldpos_vertex>\n\tvWkW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;\n\tvWkMeta = aMeta;\n\tvWkUv = uv;' );
			shader.fragmentShader = shader.fragmentShader.replace( '#include <common>', `#include <common>\nvarying vec3 vWkMeta;\nvarying vec2 vWkUv;\nvarying vec3 vWkW;\nuniform float wreckSea, wreckNight;\nuniform vec3 wreckAbsorb, wreckWater;\n${ WEATHER }` )
				.replace( '#include <color_fragment>', /* glsl */`#include <color_fragment>
	vec2 wkUv = vWkUv;
	float wkKind = floor( vWkMeta.x + 0.5 ), wkH = vWkW.y - wreckSea;
	float wkHoleK = wkHole( wkUv, wkKind, vWkMeta.y, vWkMeta.z, vWkW.y );
	if ( wkHoleK > 0.5 ) discard;
	// the plating's relief (bump, m): dished between the frames, lapped at each strake's seam, rivet rows, the
	// rust flaking; a hole's rim curled
	float wkRel = 0.0;
	// (none of it under the growth, below the sea; and faded as it gets finer than the pixel: no stripes far off)
	float wkSharp = smoothstep( - 0.6, 0.2, wkH ) * ( 1.0 - smoothstep( 0.02, 0.06, fwidth( wkUv.x ) ) );
	if ( wkKind < 1.5 ) {
		float fr = fract( wkUv.x / ${ FRAME.toFixed( 2 ) } ), sv = fract( wkUv.y / 1.25 );
		// (the dishing between the frames, faint: uneven from one bay to the next)
		float bayK = 0.5 + wkNoise( vec3( floor( wkUv.x / ${ FRAME.toFixed( 2 ) } ), floor( wkUv.y / 1.25 ), 31.0 ) );
		wkRel = ( - 0.008 * sin( 3.14159 * fr ) * bayK * ( wkKind < 0.5 ? 1.0 : 0.4 ) + 0.006 * sv ) * wkSharp;
		vec2 rv = vec2( fract( wkUv.x / 0.11 ) - 0.5, ( sv - 0.04 ) * 1.25 / 0.11 );
		float fine = 1.0 - smoothstep( 0.004, 0.012, fwidth( wkUv.x ) );
		wkRel += 0.005 * ( 1.0 - smoothstep( 0.18, 0.3, length( rv ) ) ) * fine * wkSharp;
	}
	wkRel += ( wkNoise( vec3( wkUv * 23.0, wkKind ) ) - 0.5 ) * 0.008 + smoothstep( 0.25, 0.5, wkHoleK ) * 0.02;
	// its colour: rust in every shade (brown, orange, nearly black), streaked down from the holes and the
	// seams, salt-stained; old paint here and there low on the hull and on the house
	float n1 = wkFbm( vec3( wkUv * 0.6, 2.0 ) ), n2 = wkNoise( vec3( wkUv * 3.1, 5.0 ) );
	float streak = wkFbm( vec3( wkUv.x * 3.4, wkUv.y * 0.22, 9.0 ) );
	float above = wkHole( wkUv + vec2( 0.0, 0.7 ), wkKind, vWkMeta.y, vWkMeta.z, vWkW.y ) + wkHole( wkUv + vec2( 0.0, 1.5 ), wkKind, vWkMeta.y, vWkMeta.z, vWkW.y ) * 0.6;
	// (as the Maheno's: a warm orange-brown over most of it, lighter where the sun's bleached it, dark where
	// it's wet or flaking deep, the orange run down below each hole)
	vec3 rust = mix( vec3( 0.36, 0.15, 0.055 ), vec3( 0.6, 0.29, 0.1 ), n1 );
	rust = mix( rust, vec3( 0.74, 0.4, 0.14 ), clamp( smoothstep( 0.55, 0.8, streak ) * 0.7 + smoothstep( 0.1, 0.5, above ) * 0.7, 0.0, 1.0 ) );
	rust = mix( rust, vec3( 0.18, 0.08, 0.04 ), smoothstep( 0.72, 0.9, wkNoise( vec3( wkUv * 0.9, 11.0 ) ) ) * 0.5 );
	rust = mix( rust, vec3( 0.62, 0.52, 0.42 ), smoothstep( 0.7, 0.9, wkFbm( vec3( wkUv * 0.35, 13.0 ) ) ) * 0.45 );
	// (and darker toward the sea: wet from the spray)
	rust *= mix( 0.8, 1.0, smoothstep( 0.0, 1.2, wkH ) );
	float paintK = smoothstep( 0.62, 0.72, wkFbm( vec3( wkUv * 0.5, 17.0 ) ) ) * ( wkKind < 0.5 ? smoothstep( 2.4, 3.8, vWkMeta.y - wkUv.y ) : wkKind > 1.5 && wkKind < 2.5 ? 0.8 : 0.3 );
	vec3 wkC = mix( rust, diffuseColor.rgb * ( 0.8 + 0.4 * n2 ), paintK );
	wkC *= 0.8 + 0.35 * n2;
	wkC = mix( wkC, wkC * 0.55, smoothstep( 0.25, 0.5, wkHoleK ) );
	// below the sea: grown over, in the world's metres, not the plates' (patches that run across the frames and the seams). ((M22) by
	// which way it faces, so her shape's told by it: what looks up has a turf of algae with pale silt lain in it; her sides the
	// old rust with coralline crusts and sponges over it; what hangs over, dark, with orange cup corals. Thicker the deeper)
	vec3 gw = vWkW, wkV = vNormal * ( gl_FrontFacing ? 1.0 : - 1.0 );
	float wkUp = dot( wkV, ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) / max( length( wkV ), 1e-4 );
	float g1 = wkFbm( gw * 0.45 + 21.0 ), g2 = wkNoise( gw * 1.9 + 23.0 ), g3 = wkFbm( gw * 0.95 + 29.0 ), g4 = wkNoise( gw * 6.7 + 31.0 );
	float wkDeep = smoothstep( 1.0, 7.0, - wkH ), wkTop = smoothstep( 0.25, 0.75, wkUp + ( g4 - 0.5 ) * 0.3 ), wkLow = smoothstep( 0.1, 0.65, - wkUp + ( g4 - 0.5 ) * 0.3 );
	// (the steel itself still, brown to nearly black, its frames' line down it)
	vec3 growth = mix( vec3( 0.2, 0.115, 0.07 ), vec3( 0.33, 0.17, 0.085 ), g2 ) * ( 0.7 + 0.6 * g4 );
	growth = mix( growth, mix( vec3( 0.56, 0.36, 0.38 ), vec3( 0.42, 0.24, 0.3 ), g2 ), smoothstep( 0.44, 0.7, g1 ) * ( 0.35 + 0.3 * wkDeep ) );
	growth = mix( growth, mix( vec3( 0.2, 0.2, 0.1 ), vec3( 0.34, 0.31, 0.14 ), g2 ) * ( 0.75 + 0.5 * g4 ), smoothstep( 0.36, 0.7, g3 ) * 0.6 * ( 1.0 - wkLow ) );
	growth = mix( growth, mix( vec3( 0.42, 0.41, 0.25 ), vec3( 0.62, 0.57, 0.42 ), smoothstep( 0.3, 0.7, g3 ) ) * ( 0.8 + 0.4 * g4 ), wkTop * 0.85 );
	growth = mix( growth, vec3( 0.1, 0.065, 0.05 ) * ( 0.7 + 0.6 * g2 ), wkLow * 0.8 );
	// (sponges, in patches: more of them deeper, on her sides and under her; cup corals where she hangs over)
	float spg = smoothstep( 0.76 - 0.1 * wkDeep, 0.84 - 0.1 * wkDeep, wkNoise( gw * 3.4 + 27.0 ) ) * smoothstep( 0.35, 0.65, g3 ) * ( 1.0 - 0.7 * wkTop );
	growth = mix( growth, g2 < 0.45 ? vec3( 0.78, 0.3, 0.07 ) : g2 < 0.6 ? vec3( 0.55, 0.43, 0.15 ) : vec3( 0.5, 0.12, 0.13 ), spg * 0.85 );
	growth = mix( growth, vec3( 0.98, 0.45, 0.08 ), smoothstep( 0.72, 0.8, wkNoise( gw * 9.0 + 41.0 ) ) * smoothstep( 0.45, 0.6, g1 ) * wkLow );
	float wkLine = 1.0 - smoothstep( 0.0, 0.45, abs( wkH - 0.15 + ( wkNoise( vWkW * 0.8 ) - 0.5 ) * 0.4 ) );
	wkC = mix( growth, wkC, smoothstep( - 0.25, 0.3, wkH ) );
	wkC = mix( wkC, vec3( 0.1, 0.13, 0.06 ), wkLine * 0.75 );
	// ((M22) her name's paint, still pale under a thin scum, and the propeller's bronze, rubbed bright on its edges; the glow sticks)
	float wkMark = 0.0;
	if ( wkKind > 3.5 ) {
		wkMark = 1.0;
		wkC = diffuseColor.rgb * ( wkKind > 4.5 ? 1.0 : 0.62 + 0.38 * g2 );
	} else if ( wkKind > 2.5 && diffuseColor.r > 0.3 ) wkC = mix( wkC, diffuseColor.rgb * ( 0.6 + 0.5 * g4 ), 0.35 + 0.3 * smoothstep( 0.45, 0.6, g3 ) );
	diffuseColor.rgb = wkC;
	vec3 wkGlow = wkKind > 4.5 ? vec3( 0.35, 1.0, 0.3 ) * wreckNight * 2.2 : vec3( 0.0 );
	// ((M22) the light on it gone down through the sea and across it, as the reef's is: the red first; and the lit water all about
	// it, which is all that lights a side the sun isn't on. Your own light comes only as far as from you: LocalLights')
	float wkUnder = clamp( - wkH * 3.0, 0.0, 1.0 );
	vec3 wkSea = exp( - wreckAbsorb * max( 0.0, - wkH ) * 1.1 );
	float wkRough = mix( 0.95, 0.7, paintK ) * ( wkH < 0.0 ? 1.0 : 0.95 );` )
				.replace( '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = wkRough;' )
				.replace( '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += wkGlow;' )
				.replace( '#include <lights_fragment_end>', /* glsl */`
	reflectedLight.directDiffuse *= wkSea;
	reflectedLight.directSpecular *= wkSea * ( 1.0 - 0.8 * wkUnder );
#if defined( RE_IndirectDiffuse )
	irradiance = irradiance * wkSea + wreckWater * ( 3.6 + 1.2 * wkUp ) * wkUnder;
	iblIrradiance *= wkSea;
#endif
#if defined( RE_IndirectSpecular )
	radiance *= wkSea * ( 1.0 - 0.9 * wkUnder );
#endif
#include <lights_fragment_end>` )
				.replace( '#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
	{
		// (the relief, as a bump: its slope across the screen)
		vec3 sp = - vViewPosition, sx = dFdx( sp ), sy = dFdy( sp );
		vec3 r1 = cross( sy, normal ), r2 = cross( normal, sx );
		float det = dot( sx, r1 );
		vec2 dh = vec2( dFdx( wkRel ), dFdy( wkRel ) );
		vec3 grad = sign( det ) * ( dh.x * r1 + dh.y * r2 );
		// ((M22) a collapsed footprint, or a sliver of a face: normalize() of a zero vector is NaN on a graphics card, which the
		// high tier's bloom spread over the whole frame: every view of the wreck was black there)
		vec3 wkN = abs( det ) * normal - grad;
		float wkNl = dot( wkN, wkN );
		if ( wkNl > 1e-20 ) normal = wkN * inversesqrt( wkNl );
		if ( ! ( dot( normal, normal ) > 0.5 ) ) normal = vec3( 0.0, 0.0, 1.0 );
	}` );

		};

		mat.customProgramCacheKey = () => 'wreck5';
		// (the sky's light and the sea's on its faces the sun isn't on: the world's fill is kept low for the sand,
		// and a hull's sides by the sea take far more of it, as the fingerpost does: game/Signpost.js. Its
		// material holds the environment's map for it: three puts the scene's own intensity in place of a
		// material's that reads the scene's)
		const sync = ( renderer, scene ) => {

			if ( mat.envMap !== scene.environment ) {

				if ( ! mat.envMap !== ! scene.environment ) mat.needsUpdate = true;
				mat.envMap = scene.environment;

			}

			mat.envMapIntensity = scene.environmentIntensity * FILL;
			// (App's fog under water; from above, what it'd be)
			const f = scene.fog && G.cameraUnderwater.value > 0.5 ? scene.fog.color : null, k = 1 - 0.85 * G.night.value;
			if ( f ) this.water.value.set( f.r, f.g, f.b );
			else this.water.value.set( 0.03 * k, 0.17 * k, 0.2 * k );

		};
		this.pieces = {};
		this._sync = sync;
		const geos = wreckGeometries();
		for ( const [ name, g ] of Object.entries( geos ) ) {

			const mesh = new THREE.Mesh( g, mat );
			mesh.onBeforeRender = sync;
			mesh.name = `Wreck ${ name }`;
			mesh.castShadow = true;
			mesh.receiveShadow = true;
			this.group.add( mesh );
			this.pieces[ name ] = mesh;
			const s = SECTIONS[ name ];
			if ( colliders && s ) for ( let x = s.x0 + 2.5; x < s.x1; x += 5 ) {

				const [ cx, cy, cz ] = toWorld( name, Math.min( x, s.x1 - 2.5 ), D * 0.55, 0 );
				colliders.addBox( new THREE.Vector3( cx, cy, cz ), new THREE.Vector3( 2.6, D * 0.6, B / 2 - 0.4 ), yawOf( name ), { tag: 'wreck' } );

			}

		}

	}

	// (M22) what lies about her, laid out with the reef it lies on (wreck/WreckDebris.js, by way of world/Reef.js); null: gone with it
	setDebris( d ) {

		if ( this.debris ) {

			this.debris.geometry.dispose();
			this.debris.removeFromParent();
			this.debris = null;

		}

		if ( ! d ) return null;
		const g = new THREE.BufferGeometry();
		for ( const [ name, a, n ] of [ [ 'position', d.position, 3 ], [ 'normal', d.normal, 3 ], [ 'color', d.color, 3 ], [ 'uv', d.uv, 2 ], [ 'aMeta', d.meta, 3 ] ] ) g.setAttribute( name, new THREE.BufferAttribute( a, n ) );
		g.setIndex( new THREE.BufferAttribute( d.index, 1 ) );
		g.computeBoundingSphere();
		const mesh = this.debris = new THREE.Mesh( g, this.material );
		mesh.name = 'Wreck debris';
		mesh.onBeforeRender = this._sync;
		mesh.receiveShadow = mesh.castShadow = true;
		this.group.add( mesh );
		return mesh;

	}

}

// its pieces' geometry, in the world: { bow, stern } (BufferGeometry: position, normal, color, uv, aMeta). Also the reef's
// layout's, to settle what grows on it (reef/ReefLayout.js). What lies about her is wreck/WreckDebris.js'
export function wreckGeometries() {

	const out = {};
	for ( const [ name, s ] of Object.entries( SECTIONS ) ) {

		const b = new Builder();
		hullPiece( b, name, s.x0, s.x1, name === 'bow' ? 'aft' : 'fore', name === 'bow' ? 3 : 7 );
		if ( name === 'stern' ) sternGear( b );
		else bowGear( b );
		out[ name ] = toWorldGeometry( b.geometry(), ( x, y, z ) => toWorld( name, x, y, z ) );

	}

	return out;

}
