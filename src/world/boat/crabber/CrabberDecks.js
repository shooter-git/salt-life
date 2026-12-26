import { lerp } from '../HullLines.js';
import { V } from '../sportfisher/SportfisherHull.js';
import { CB } from './CrabberLines.js';
import { innerX, railY } from './CrabberHull.js';
import { HELM } from './CrabberHouse.js';
import { BAIT, CHILLER, HAULER, HOLD, RACK, TABLE } from './CrabberGear.js';

// (M22) Where you can stand on her: the work deck, two steps up into the wheelhouse, and down the companionway to the fo'c'sle. Her foredeck's
// not walked: the windlass has its switch at the helm, as the sportfisher's has.

const STAIR = 1.2; // how far the companionway's steps run

export function soleAt( x, z, y ) {

	if ( z < CB.houseAft - 0.32 ) return CB.deck;
	if ( z < CB.houseAft ) return Math.abs( x ) < 0.5 ? CB.step : CB.deck;
	const stair = x > CB.stairX0 && x < CB.stairX1 && z > CB.stairAft;
	if ( z > CB.bulkhead ) return CB.foc;
	if ( stair ) return lerp( CB.sole, CB.foc, Math.min( 1, ( z - CB.stairAft ) / STAIR ) );
	return CB.sole <= y + 0.05 ? CB.sole : CB.deck;

}

// keeps a walker of radius r inside her (p: boat frame)
export function keepOnDeck( L, p, r ) {

	p.z = Math.min( CB.focFront - 0.15 - r, Math.max( L.zAft + 0.16 + r, p.z ) );
	let h;
	if ( p.z > CB.bulkhead ) h = p.z < 4.95 ? CB.stairX1 : 0.1; // between the bunks
	else if ( p.z > CB.houseAft + 0.05 ) h = CB.houseX - 0.06 - r;
	else h = innerX( L, p.z ) - 0.02 - r;
	// (down the companionway, between its sides)
	if ( p.z > CB.stairAft + 0.6 && p.z <= CB.bulkhead + 0.12 && p.y < CB.sole - 0.2 ) {

		p.x = Math.min( CB.stairX1 - r * 0.8, Math.max( CB.stairX0 + r * 0.8, p.x ) );
		return;

	}

	p.x = Math.min( h, Math.max( - h, p.x ) );

}

export function buildColliders( L ) {

	const boxes = [];
	const add = ( tag, x0, by, z0, x1, ty, z1, walkable = false, solid = true ) => {

		const b = { tag, center: V( ( x0 + x1 ) / 2, ( by + ty ) / 2, ( z0 + z1 ) / 2 ), half: V( Math.abs( x1 - x0 ) / 2, Math.abs( ty - by ) / 2, Math.abs( z1 - z0 ) / 2 ), walkable, solid };
		boxes.push( b );
		return b;

	};
	const d = CB.deck, s = CB.sole, W = CB.houseX, roof = CB.roofUnder;
	// her bulwarks and her stern
	for ( const [ z0, z1 ] of [ [ L.zAft, - 4.5 ], [ - 4.5, - 1.5 ], [ - 1.5, CB.houseAft ] ] ) for ( const sd of [ 1, - 1 ] ) {

		const xi = Math.min( innerX( L, z0 ), innerX( L, z1 ) );
		add( 'bulwark', sd * xi, d, z0, sd * 2.55, railY( L, ( z0 + z1 ) / 2 ), z1 );

	}

	add( 'transom', - 2.5, d, L.zAft - 0.1, 2.5, railY( L, L.zAft ), L.zAft + 0.14 );
	// the house: its sides, its aft bulkhead with the door left open, its front
	for ( const sd of [ 1, - 1 ] ) add( 'houseSide', sd * ( W - 0.06 ), d, CB.houseAft, sd * W, roof, CB.bulkhead );
	add( 'bulkhead', - W, d, CB.houseAft - 0.01, - 0.4, roof, CB.houseAft + 0.06 );
	add( 'bulkhead', 0.4, d, CB.houseAft - 0.1, W, roof, CB.houseAft + 0.06 );
	add( 'dash', - W, s - 0.4, HELM.dashZ - 0.02, CB.stairX0 - 0.05, HELM.dashY + 1.1, CB.bulkhead + 0.05 );
	add( 'dash', CB.stairX1 + 0.05, CB.foc, HELM.dashZ - 0.02, W, HELM.dashY + 1.1, CB.bulkhead + 0.05 );
	for ( const x of [ CB.stairX0 - 0.03, CB.stairX1 + 0.03 ] ) add( 'stairSide', x - 0.02, CB.foc, CB.stairAft + 0.6, x + 0.02, HELM.dashY, CB.bulkhead );
	// what's in it
	add( 'settee', 1.28, s, 1.85, W, s + 0.5, 3.4, true );
	add( 'table', 0.72, s, 2.15, 1.24, s + 0.74, 3.05 );
	add( 'galley', - W, s, 1.78, - 1.24, s + 0.9, 2.57 );
	add( 'helmSeat', HELM.x - 0.24, s, 2.68, HELM.x + 0.24, s + 1.25, 3.18 );
	for ( const sd of [ 1, - 1 ] ) add( 'bunk', sd * 0.28, CB.foc, 4.95, sd * 1.6, CB.foc + 0.8, CB.focFront );
	add( 'roof', - W - 0.14, roof, CB.roofAft, W + 0.14, CB.roofTop, CB.roofFront, true, false );
	// what's on her deck
	add( 'hauler', HAULER.x - 0.2, d, HAULER.z - 0.18, HAULER.x + 0.34, HAULER.y + 0.25, HAULER.z + 0.18 );
	add( 'davit', - 2.06, d, 1.02, - 1.88, 2.6, 1.22 );
	add( 'rack', RACK.x0, d, RACK.z0, RACK.x1, RACK.y, RACK.z1 );
	add( 'table', TABLE.x0, d, TABLE.z0, TABLE.x1, TABLE.y + 0.13, TABLE.z1 );
	add( 'crabHold', HOLD.x0, d, HOLD.z0, HOLD.x1, HOLD.y, HOLD.z1, true );
	add( 'baitChest', BAIT.x0, d, BAIT.z0, BAIT.x1, BAIT.y, BAIT.z1 );
	add( 'chiller', CHILLER.x0, d, CHILLER.z0, CHILLER.x1, CHILLER.y, CHILLER.z1 );
	add( 'lineBin', - 2.0, d, - 3.55, - 1.15, d + 0.55, - 2.45 );
	add( 'exhaust', 1.5, d, 1.42, 1.74, roof, 1.62 );
	return boxes;

}
