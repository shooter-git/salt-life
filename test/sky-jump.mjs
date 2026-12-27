// (v2.18.2) The clock jumping (a rest till dawn, joining others, a pick of the hour): the eye's adapted to the new hour at once, so what
// the sea and everything lit by the sky give back has to be the new hour's sky in the same frame. It was made over seven frames, and
// till then the hour before's was shown at the new one's exposure: noon's sky in the sea at dawn, white; the night's at noon, near black.
// And the clouds' panorama, which the reflections (and on low the sky) are made from: over 16 frames, 64 on low.
// The reflections' refresh (sky/Environment.js) and the panorama's slots (sky/SkyProClouds.js) with a renderer that only counts, and
// that the sky (Sky.js) asks both for all of it at a jump.
import { readFileSync } from 'node:fs';
import { Vector3, Vector4, MeshBasicMaterial } from '../src/engine/index.js';
import { Environment } from '../src/sky/Environment.js';
import { SkyProClouds } from '../src/sky/SkyProClouds.js';

let failed = 0;
const ok = ( c, s ) => {

	console.log( ( c ? 'ok   ' : 'FAIL ' ) + s );
	if ( ! c ) failed ++;

};

const drawn = []; // what's been drawn, in order: a face (0..5), or 'filter'
function make() {

	let face = 0;
	const renderer = {
		coordinateSystem: 2000, getRenderTarget: () => null, getActiveCubeFace: () => 0, getActiveMipmapLevel: () => 0,
		setRenderTarget: ( t, f ) => { if ( t ) face = f; }, render: () => drawn.push( face ),
	};
	const E = new Environment( renderer, {}, new MeshBasicMaterial(), { size: 64, interval: 60 } );
	E.pmrem = { fromCubemap: () => { drawn.push( 'filter' ); return { texture: {} }; } };
	return E;

}

const sun = ( deg ) => new Vector3( Math.cos( deg * Math.PI / 180 ), Math.sin( deg * Math.PI / 180 ), 0 );
const WHOLE = '0,1,2,3,4,5,filter';
const frame = ( E, s, soon = false, jump = false ) => {

	drawn.length = 0;
	E.update( 1 / 60, s, soon, jump );
	return drawn.join();

};

{

	const E = make();
	ok( frame( E, sun( 60 ) ) === WHOLE, 'the first is made whole, in its frame' );
	ok( frame( E, sun( 60 ) ) === '', 'and then nothing, the sun where it was' );
	const spread = [];
	for ( let i = 0; i < 7; i ++ ) spread.push( frame( E, sun( 62 ) ) );
	ok( spread.join( '|' ) === '0|1|2|3|4|5|filter', 'the sun gone on: a face a frame, then the filter, as ever' );
	ok( frame( E, sun( - 5 ), false, true ) === WHOLE, 'a jump: the whole of it in the jump\'s own frame' );
	ok( frame( E, sun( - 5 ) ) === '', 'and nothing left over' );

}

{

	// the jump coming part way through a refresh: its faces so far are the hour before's
	const E = make();
	frame( E, sun( 60 ) );
	for ( let i = 0; i < 3; i ++ ) frame( E, sun( 62 ) );
	ok( frame( E, sun( - 5 ), false, true ) === WHOLE, 'part way through a refresh: all six faces again, none of the hour before\'s kept' );
	ok( frame( E, sun( - 5 ) ) === '', 'and the one under way is dropped' );

}

// ---- the clouds' panorama: a stand-in with what its slots read, on low (64 of them) and with a view trace (16)
for ( const [ tier, lattice, view ] of [ [ 'low', 8, false ], [ 'mid', 4, true ] ] ) for ( const hurricane of view ? [ false ] : [ false, true ] ) {

	const pano = ( name ) => ( { name, texture: { name } } ), slots = [];
	const P = [ pano( 'noon' ), pano( 'back' ), ...( view ? [] : [ pano( 'before' ) ] ) ];
	const C = {
		quality: { view, pano: [ 64, 32 ], panoLattice: lattice, stepMeters: 40, panoSteps: 96, panoLightTaps: 3, fullLightingAlpha: 0.4 },
		uniforms: { scfMarch: {}, scfPano: { value: [ 0, 0, 1, 0 ] }, scsEye: { value: new Vector4( 0, 0, 0, hurricane ? 1 : 0 ) } },
		sampleUniforms: { cloudsSwap: { value: 1 }, cloudsView: { value: P[ 0 ].texture }, cloudsPanorama: { value: P[ 0 ].texture }, cloudsPanoramaPrev: { value: P[ 0 ].texture } },
		renderer: {}, panoramas: P, panorama: P[ 0 ], panoWarm: 0, panoVersion: 1, warmLattice: lattice, warmFrames: lattice ** 2, frameIndex: 0, passes: 0, _steady: null,
		panoSlot: { viewport: new Vector4(), scissor: new Vector4() }, _hold: () => [],
		panoPass: { uniforms: { scPanorama: {} }, render: () => slots.push( C.uniforms.scfPano.value.slice( 0, 2 ).join() ) },
		panoScatterPass: { render: ( r, to ) => { C.into = to; } },
	};
	const S = C.sampleUniforms, slot = SkyProClouds.prototype._panoramaSlot, what = `${ tier }${ hurricane ? ', in a hurricane' : '' }`;
	// (as update has it)
	C.panoWarm = C.warmFrames;
	do slot.call( C, true ); while ( C.panoWarm > 0 );
	ok( slots.length === lattice ** 2 && new Set( slots ).size === lattice ** 2, `${ what }: a jump makes every slot of a new panorama, each once (${ slots.length })` );
	ok( C.panorama.name === 'back' && S.cloudsPanorama.value === C.panorama.texture && S.cloudsView.value === C.panorama.texture && C.panoVersion === 2, `${ what }: and it's the one the sky and the sea sample` );
	ok( S.cloudsSwap.value === 1 && S.cloudsPanoramaPrev.value === C.panorama.texture, `${ what }: none of the hour before's left in it` );

}

const clouds = readFileSync( new URL( '../src/sky/SkyProClouds.js', import.meta.url ), 'utf8' );
ok( /for \( let i = this\.hurried \? this\.hurry : 1; i > 0; i -- \)/.test( clouds ) && /this\.hurry = this\.warmFrames;/.test( clouds ), 'the clouds make all of it in the jump\'s own frame, and a slot a frame otherwise' );
const sky = readFileSync( new URL( '../src/sky/Sky.js', import.meta.url ), 'utf8' );
ok( /const jump = this\._adaptSun\.dot\( dir \) < [\d.]+;[\s\S]*this\.adaptation = jump \? target :[\s\S]*this\.clouds\.update\([^;]*, jump \);[\s\S]*this\.environment\.update\( dt, dir, soon, jump \|\| this\.clouds\.renewed \);/.test( sky ), 'the sky asks for both, the clouds first, by the same jump that has the eye adapted at once' );

ok( /if \( holdMoon \) this\.clouds\.hurry = this\.clouds\.warmFrames \/ 8;/.test( sky ), 'on a CPU\'s WebGL, where the whole of it is seconds, over eight frames' );

console.log( failed ? `${ failed } failed` : 'all passed' );
process.exit( failed ? 1 : 0 );
