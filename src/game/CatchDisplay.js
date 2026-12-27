import { Matrix4 } from '../engine/index.js';
import { FishProps } from '../world/village/FishProps.js';
import { createPropMaterial } from '../world/fish/FishMaterial.js';
import { SPECIES } from '../world/fish/FishSpecies.js';
import { seedOf } from '../world/fish/LegendLooks.js';
import { FISH, fishLengthCm } from './FishTable.js';

// Real fish (the world's fish models with the swimming fish's skin, baked like the village's:
// world/village/FishProps) for the game:
//  - the fish you just landed, hanging from the line by the gills and struggling, for a moment
//  - fish on ice at the buyer's stall (static)
// A hanging fish is baked the first time its species is caught, at unit length in three curls of its
// body (the struggle flips between them); its mesh is then placed, turned and scaled. (Tidewater drew
// both through one instanced batch with the curl in its vertex shader, on its WebGPU engine.)
const CURLS = [ - 0.7, 0, 0.7 ];
const ORIGIN = new Matrix4();

const keyOf = ( species, legend ) => ( legend ? species + '*' : species );

// body length (m) for a weight: the species' length-weight relation (FishTable.fishLengthCm), so the
// fish on the line is the size the catch card reports
export function fishLength( species, kg ) {

	return fishLengthCm( species, kg ) / 100;

}

export class CatchDisplay {

	// stall: the fish on ice, { species, frame (Matrix4, world), L, pose ('side' | 'sideFlip'), ice };
	// lite: the low tier's materials
	constructor( { scene, stall = [], lite = false } ) {

		this.scene = scene;
		this.lite = lite;
		// (the swimming fish's skin and the fins': fish/FishMaterial.js; the catch card's portrait
		// shares them)
		this.material = [ createPropMaterial( { lite } ), createPropMaterial( { lite, fins: true } ) ];
		this.hanging = {}; // species -> its meshes, one per curl
		this.shown = null;
		this.t = 0;
		this.offstage = null; // ((M22) App.offstage: a mesh not drawn till its programs are made)
		this.stallMesh = null; // the fish on ice
		this.stallIce = null; // and the ice
		if ( stall.length ) {

			const fp = new FishProps();
			for ( const s of stall ) fp.add( 'whole', FISH[ s.species ].model, s.frame, s.pose || 'side', s.L, { wet: 0.7, seed: ( s.frame.elements[ 12 ] * 7.31 ) % 1 } );
			for ( const s of stall.filter( ( x ) => x.ice ) ) fp.add( 'ice', null, s.ice, 'flat', 0.5, { seed: 0.3 } );
			this.stallMesh = this.bake( fp, 1, true );
			this.stallMesh.name = 'StallFish';
			scene.add( this.stallMesh );
			const ice = this.stallIce = fp.mesh;
			if ( ice ) {

				ice.name = 'StallIce';
				ice.castShadow = false;
				scene.add( ice );

			}

		}

	}

	// the whole fish of `fp`, with the skin, at level of detail `lod`
	bake( fp, lod, still = false ) {

		fp.build( { lod, skinned: true, lite: this.lite, still } );
		const mesh = fp.fishMesh;
		mesh.castShadow = false;
		return mesh;

	}

	// ((M22) legend: the kind's legend's look, world/fish/LegendLooks.js; one's kept beside its kind's)
	meshesOf( species, legend = false ) {

		const key = keyOf( species, legend );
		let list = this.hanging[ key ];
		if ( list ) return list;
		const model = FISH[ species ].model;
		list = this.hanging[ key ] = CURLS.map( ( curl ) => {

			const fp = new FishProps();
			fp.add( 'whole', model, ORIGIN, 'gill', 1, { anchor: FishProps.gillAnchor( model ), curl, wet: 1, ...( legend ? { legend, seed: seedOf( species ) } : null ) } );
			const mesh = this.bake( fp, 0 );
			mesh.name = 'CaughtFish';
			mesh.visible = false;
			mesh.frustumCulled = false;
			this.scene.add( mesh );
			if ( this.offstage ) this.offstage( mesh );
			return mesh;

		} );
		return list;

	}

	// (Salt Life) a fish of `species` at unit length, hanging by the gills from its origin, still: what
	// another player landed (together/Together.js). Not in the scene; the caller places and disposes it
	hangingFish( species, legend = false ) {

		const model = FISH[ species ].model;
		const fp = new FishProps();
		fp.add( 'whole', model, ORIGIN, 'gill', 1, { anchor: FishProps.gillAnchor( model ), curl: 0.2, wet: 1, ...( legend ? { legend, seed: seedOf( species ) } : null ) } );
		const mesh = this.bake( fp, 1 );
		mesh.name = 'TheirCatch';
		mesh.frustumCulled = false;
		if ( this.offstage ) this.offstage( mesh );
		return mesh;

	}

	// hang `species` from `mouth` (world point: the end of the line), facing the camera
	show( species, kg, mouth, faceYaw, dt, legend = false ) {

		if ( ! FISH[ species ] ) return;
		const key = keyOf( species, legend );
		if ( this.shown !== key ) this.hide();
		this.shown = key;
		this.t += dt;
		const L = fishLength( species, kg );
		// struggling: the body curls side to side and the whole fish swings on the line, tiring
		const flap = Math.sin( this.t * 11 ) * 0.9 * Math.exp( - this.t * 0.5 );
		const swing = Math.sin( this.t * 2.6 ) * 0.25 * Math.exp( - this.t * 0.4 );
		const pick = flap < - 0.3 ? 0 : flap > 0.3 ? 2 : 1;
		this.meshesOf( species, legend ).forEach( ( mesh, i ) => {

			mesh.visible = i === pick;
			if ( i !== pick ) return;
			mesh.position.copy( mouth );
			mesh.rotation.set( 0, faceYaw + swing, 0 );
			mesh.scale.setScalar( L );

		} );

	}

	hide() {

		if ( this.shown === null ) return;
		for ( const mesh of this.hanging[ this.shown ] || [] ) mesh.visible = false;
		this.shown = null;
		this.t = 0;

	}

}

export { SPECIES };
