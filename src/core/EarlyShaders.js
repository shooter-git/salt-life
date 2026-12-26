import * as THREE from '../engine/index.js';
import { HEIGHT_GLSL } from '../world/Terrain.js';
import { createSwimMaterial } from '../world/fish/FishMaterial.js';
import { KindBatch } from '../world/reef/KindBatch.js';
import { ShoreWaves } from '../ocean/ShoreWaves.js';
import { Waves } from '../ocean/Waves.js';
import { WaterSurface } from '../ocean/WaterSurface.js';
import { PLANT_LEAF, vegMaterial } from '../world/vegetation/VegMaterials.js';

// (M22) Stand-ins for the three things whose programs take a slow compiler longest, the sea, the swimming fish and the palms' and the
// understory's leaves, to ask for them by before there's ground to make the things themselves on: what's in a program's text goes by
// the tier and the lights, not by the island. On a Windows laptop's first visit they take 9 to 18 s each, and the sea was first asked for
// ten seconds in. Never drawn: three finds each program made already when the real thing asks for one the same (if one weren't, it
// would only be made twice).
//   earlyStandIns( { tier, coverage, cover, rocks } ) -> [ { mesh, cheap } ]   (cheap: lit as App.lightUp lights it: LocalLights)
export function earlyStandIns( { tier, coverage, cover, rocks, ground } ) {

	const like = ( ...names ) => {

		const g = new THREE.BufferGeometry();
		for ( const name of names ) g.setAttribute( name, new THREE.BufferAttribute( new Float32Array( name === 'uv' ? 6 : 9 ), name === 'uv' ? 2 : 3 ) );
		return g;

	};

	const n = 8, field = { data: new Float32Array( n * n * 4 ), depth: new Float32Array( n * n ), res: n, size: ground.size, origin: ground.origin, seaLevel: 0 };
	const sea = new WaterSurface( {
		scene: new THREE.Scene(), waves: new Waves( { tier } ), terrain: { heightGlsl: HEIGHT_GLSL, heightUniforms: {} },
		shore: new ShoreWaves( { field } ), cover, rocks, tier,
	} );
	const fish = [ 0, 1 ].map( ( half ) => createSwimMaterial( { texture: null, glsl: ( name ) => KindBatch.prototype.glsl.call( { stride: 4 }, name ) }, { ground: { uniforms: {} }, lite: tier === 'low', half } ) );
	return [
		{ mesh: sea.mesh, sea: true },
		...fish.map( ( m ) => ( { mesh: new THREE.Mesh( like( 'position', 'normal' ), m ), cheap: false } ) ),
		{ mesh: new THREE.InstancedMesh( like( 'position', 'normal', 'uv' ), vegMaterial( PLANT_LEAF, null, { coverage } ), 1 ), cheap: true },
	];

}
