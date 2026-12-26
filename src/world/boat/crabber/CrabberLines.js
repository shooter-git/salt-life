import { HullLines, sstep, lerp } from '../HullLines.js';

// (M22) Lines of the crab boat: a 52 ft Florida trap boat, as the golden crab fleet's are (57 ft on average, 2008: docs/m22/crab.md). A
// round bilge and a full keel, a high flared bow for a head sea, and a long low run aft to work over. 16.4 ft of beam, 5 ft to the
// bottom of her keel. Frame as HullLines'.

// Where her decks and bulkheads are (boat frame, m)
export const CB = {
	zAft: - 7.6, zBow: 8.3,
	deck: 0.62, // the work deck, self-bailing through her scuppers
	step: 0.81, // the step up into the house
	sole: 1.0, // the wheelhouse's
	foc: 0.25, // the fo'c'sle's, down the companionway: her bunks
	roofUnder: 3.2, roofTop: 3.34,
	roofAft: 0.7, roofFront: 5.45, // the roof runs out aft over the hauler
	houseAft: 1.7, // the wheelhouse's aft bulkhead
	houseSide: 4.35, // where its sides turn in to its front
	houseFront: 4.9, // the front's foot on the foredeck
	houseX: 1.86,
	bulkhead: 4.75, // under the dash, the companionway through it to port
	stairAft: 3.55, stairX0: 0.02, stairX1: 0.68,
	focFront: 6.6,
	glassY: 2.12, // the foot of her windows
	gunwale: 0.2, // the width of her rail's cap
	keel: - 1.52,
	gate: 0.8, // half the width of the opening in her stern, that pots go out by
};

export class CrabberLines extends HullLines {

	constructor() {

		super( { zAft: CB.zAft, zBow: CB.zBow, deckY: CB.deck, shell: 0.08, houseBack: CB.houseAft, houseFront: CB.houseFront, stemRake: 0.42, forefootR: 0.95, widest: 2.55 } );

	}

	// low and near straight along her work deck, then sweeping up to a high bow
	sheerY( t ) {

		return 1.36 + 0.06 * t + 1.42 * Math.pow( t, 2.9 );

	}

	// her beam carried well aft and well forward, full in the bow at the rail
	sheerX( t ) {

		if ( t <= 0.5 ) {

			const a = 1 - t / 0.5;
			return 2.45 - 0.2 * a * a;

		}

		const s = ( t - 0.5 ) / 0.5;
		return 2.45 * ( 1 - Math.pow( s, 2.7 ) );

	}

	keelY( t ) {

		if ( t <= 0.5 ) return - 0.42 - 0.44 * Math.sin( Math.PI * 0.5 * t / 0.5 );
		return - 0.86 + 0.6 * Math.pow( sstep( 0.5, 1, t ), 1.7 );

	}

	chineX( t ) {

		if ( t <= 0.45 ) {

			const a = 1 - t / 0.45;
			return 2.12 - 0.12 * a * a;

		}

		const s = ( t - 0.45 ) / 0.55;
		return 2.12 * Math.pow( Math.max( 0, 1 - Math.pow( s, 1.65 ) ), 1.2 );

	}

	chineY( t ) {

		return lerp( - 0.02, - 0.16, sstep( 0, 0.45, t ) ) + 0.95 * Math.pow( sstep( 0.5, 1, t ), 1.5 );

	}

	bilgeTangent( t ) {

		return lerp( 0.26, 0.36, sstep( 0, 0.4, t ) ) * ( 1 - 0.5 * sstep( 0.6, 1, t ) );

	}

	bottomConvexity( t ) {

		return lerp( 0.03, 0.014, sstep( 0.55, 0.95, t ) );

	}

	flare( t ) {

		return lerp( - 0.012, 0.1, sstep( 0.35, 0.85, t ) ) * ( 1 - 0.3 * sstep( 0.92, 1, t ) );

	}

}
