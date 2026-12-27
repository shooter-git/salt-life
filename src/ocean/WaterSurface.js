import * as THREE from '../engine/index.js';
import { CDLOD } from '../core/CDLOD.js';
import { G } from '../core/Globals.js';
import { rippleTexture } from './SeaTextures.js';
import { WHALE_WATER_GLSL, whaleMarkUniforms } from './WhaleWater.js';
import { SeaDetail } from './SeaDetail.js';
import { Whitecaps, WHITECAP_CREST } from './Whitecaps.js';
import { LEE } from './Waves.js';
import { useLocalLights } from '../materials/LocalLights.js';
import { SEA_CAVE_GLSL, SEA_CAVE_CALM_GLSL, seaCaveUniforms } from '../world/terrain/CaveLight.js';
import { SEEN } from '../materials/SeenInWater.js';

// The sea: one instanced CDLOD grid that follows the camera out to the horizon. Its surface is the
// open sea's Gerstner waves (Waves), fading out over the outer surf zone, plus Tidewater's breaking
// shore waves (ShoreWaves): shoaling, plunging, the whitewater bore, and the swash sheet that runs
// up the sand and drains back.
//
// The water is drawn after the opaque scene. Its own colour is the light scattered back up from inside
// it, lit by the sky and the sun (not by which way the surface faces): turquoise over the sand, deep
// blue offshore, milky in the surf, by the depth read from the terrain's height texture. Over the
// shallows it lets the sea floor show through; its reflections stay at full strength there
// (premultiplied output: the water's own light is weighted by its opacity, the reflections are not).
// (Salt Life) In a breeze the open sea's crests break: whitecaps ((M14) each its own: Whitecaps.js, set by
// the weather; none, and nothing drawn for them, in light airs). (M13) In a hurricane's wind the sea's
// streaked white with foam blown into long streaks along the wind, the bay and all (this.spume).
// (M11) It reflects the sky as a mirror would (the scene's environment, made in the same light as the
// sky you see, at REFLECT), as much as the water's Fresnel lets it: little looking down, nearly all of it
// toward the horizon. From under water its underside keeps the faint fill it had (waterEnvUnder): there
// a real one mirrors the dark sea below, not the sky.

// ((v2.10.0) high's was 32, on nodes of 8 m: far off, its triangles are thinner than a pixel, and each of a pixel's samples they
// cross is shaded again. At 24 the waves fade a quarter nearer than they did; on nodes of 4 m, one level more, the ten metres
// round you are finer than they were, 0.17 m for 0.25: a boat's wake at 3 knots has crests of 1 to 1.5 m)
const LOD_GRID = { low: 7, mid: 20, high: 24 };
// node size at the finest LOD (m): phones take a coarser sea (their triangle budget is 300k)
const LEAF = { low: 16, mid: 8, high: 4 };
const LEVELS = { low: 12, mid: 12, high: 13 };
const SHORE_DEEP = 26; // m: the shore waves' envelope is 0 beyond this depth
// (M15) the sea's drawn about an origin that follows the camera this many metres at a time (CDLOD's follow):
// with its vertices as world positions, tens of km out a 32-bit float's step (2 mm at 20 km) set the whole sea
// shimmering, and on mid its grid's snap missed
const ORIGIN_STEP = 512;
// the ripples' two textures' scales (/m), and so their offsets for the origin (update)
const RIPPLE = [ 0.11, 0.043 ];
// (M16) a blow's rough water on the same texture, for the seas the grid's too coarse to draw (past a few hundred metres on
// low, only its longest): two layers of it in the wind's frame, a tile's m along and across the wind, as the texture has a
// feature every sixteenth of a tile; how fast each runs, as waves of its length do (m/s); each one's way across the wind (rad,
// so their grids don't line up); how steep they're drawn
const ROUGH = [ { along: 120, across: 210, speed: 4.8, turn: 0.35 }, { along: 340, across: 560, speed: 7.9, turn: - 0.5 } ];
const ROUGH_SLOPE = 0.36;
const roughDir = ( i ) => { const c = Math.cos( ROUGH[ i ].turn ), s = Math.sin( ROUGH[ i ].turn ), k = ( v ) => v.toFixed( 5 ); return `vec2( ${ k( c ) } * seaDetailWindDir.x - ${ k( s ) } * seaDetailWindDir.y, ${ k( s ) } * seaDetailWindDir.x + ${ k( c ) } * seaDetailWindDir.y )`; };
// (M9) the rain's rings' two cells (m), (M15) and so their offsets for the origin: drawn near you, about it
const RING_CELL = [ 0.55, 0.8 ];
// (M15) the foam's finer patterns, each a noise of where the water is, keyed about the sea's origin (a 32-bit
// float's step tens of km out, 4 mm at 40 km, set their edges flickering): each noise's value at the origin
// split here, in doubles, into whole cells and a fraction of one (waterKey[ i ]: cells x, z, fraction x, z),
// the shader adding the noise's own map of the water about the origin. The lace's four noises (scale,
// offset); the lace's two scales on the water (the whitecaps' froth, the windrows' foam); the whitecaps'
// marbling's eight, on its frame along and across the wind (m, so scaled)
const LACE_NOISE = [ [ 1.7, 0 ], [ 4.3, 7.1 ], [ 11, 3.3 ], [ 2.6, 1.9 ] ];
const FROTH = 4.5, ROWS = 3.3;
const MARBLE_NOISE = [ [ 0.3, 0 ], [ 0.3, 3.7 ], [ 1, 0 ], [ 2.3, 7.1 ], [ 5.3, 2.6 ], [ 1.3, 1.9 ], [ 0.12, 9.2 ], [ 0.15, 5.5 ] ];
const MARBLE = [ 2.2, 3.6 ];
// (M15) a hurricane's spume's: its streaks' two noises and its broad one (along and across the wind: scale,
// offset), and its lace's scale on the water (its four noises LACE_NOISE's), on the marbling's frame
const SPUME_NOISE = [ [ 0.025, 0.45, 0 ], [ 0.0575, 0.27, 5.3 ], [ 0.08, 0.08, 0 ] ], SPUME_LACE = 1.2;
const KEY = { froth: 0, rows: 4, marble: 8, spume: 16, count: 23 };
// (M15) what's found out there (game/Finds.js, setFinds): the weedlines drawn (the nearest, by tier) and the
// bait boils; the weed's colour (sRGB, wet Sargassum: an olive-brown and its golden tips), how it's broken
// into mats along a line (m: the mats' and the gaps' length, as a noise's), and the boil's white water's
// patches (m) and how fast they come and go
// (step 20) a device that draws on its CPU's sea has no caves in it (lean)
const SEA_CAVE_LEAN = 'float seaCaveCalm( vec2 xz ) { return 0.0; }\nvec3 seaCaveLightAt( vec2 xz ) { return vec3( 1.0, 0.0, 0.0 ); }\n';
const WEED_MAX = { low: 6, mid: 12, high: 12 }, BOIL_MAX = 4;
// ((M16) how fast the water's own light comes in over a boat seen through it, per m of the sight line)
const WATER_SCATTER = 0.22;
// (v2.10.0) m of water over the seabed from which none of it's seen from above, on any device (the sea's opacity: 1 by here)
export const SEA_OPAQUE = 4.5;
const WEED = { dark: [ 0.21, 0.17, 0.07 ], gold: [ 0.55, 0.44, 0.19 ], mats: 14, edge: 2.5, front: [ 3, 0.8 ] };
// (M15) the water's colour (sRGB, as the light it sends back up: the body's below). Its own: the island's
// coastal water over its shelf, the green water (its run-off and the life over the shelf: teal, its blue less
// than its green, and less clear, its plankton taking the blue: `murk`), within `coast` m of the island's
// middle; and the open ocean's past the drop-off and out there (over the bank too), the blue water (the
// clearest there is, sending back the most blue and the least green: a vivid blue beside the shelf's teal):
// the edge where the green water meets the blue, as fishermen have it. The front between them over the shelf's edge, at about
// front[0] m of depth, wandering ±front[1] m of it (a noise `wander` m across: off the slope's contours, as the
// currents set it), sharp over ±front[2] m. Along it a slick (`slick`: the two waters converge there, and a
// front's seen from a boat by its line of glassy water, mirroring the sky, and the foam gathered down its
// middle): within width[0] m of it, gone by width[1], in stretches (a noise `patch` m across), its water
// flattened by `flat` and a line of foam `foam[0]` m wide, as white as foam[1] at most. Over it all, the sand's light coming back up (`sand`: as the
// shallowest water shows it, the bay's turquoise at 0.8 m, as it always was), fading by colour as the water
// takes it, both ways: e^-kd, k the water's absorption (Globals', as the seabed's own tint: 1.6 x a)
const WATER = {
	shelf: [ 0.05, 0.24, 0.205 ], deep: [ 0.01, 0.066, 0.196 ], sand: [ 0.26, 0.65, 0.61 ],
	front: [ 110, 30, 12 ], wander: 1700, slick: { width: [ 14, 42 ], patch: 160, flat: 0.75, foam: [ 4, 0.65 ] },
	k: G.waterAbsorption.value.toArray().map( ( a ) => a * 1.6 ), murk: [ 0, 0.025, 0.05 ], coast: [ 3500, 6000 ],
};
const g = ( v ) => Number.isInteger( v ) ? v.toFixed( 1 ) : String( v ); // (a GLSL float)
const _look = new THREE.Vector3();
// (M15) the foam's noises' keys (waterKey's) at the sea's origin O: the lace's on the water, the marbling's
// on its frame M ( x, z, along, across, wind ), moved to the camera cam first if the wind w has turned
// (WaterSurface's update; test/sea-origin.mjs)
export function foamKeys( O, M, w, cam, keys ) {

	const key = ( i, x, z ) => {

		const cx = Math.floor( x ), cz = Math.floor( z );
		keys[ i ].set( cx, cz, x - cx, z - cz );

	};
	LACE_NOISE.forEach( ( [ s, o ], i ) => {

		key( KEY.froth + i, s * FROTH * O.x + o, s * FROTH * O.z + o );
		key( KEY.rows + i, s * ROWS * O.x + o, s * ROWS * O.z + o );

	} );
	if ( w.x !== M.wind.x || w.y !== M.wind.y ) {

		const dx = cam.x - M.x, dz = cam.z - M.z;
		M.along += dx * M.wind.x + dz * M.wind.y;
		M.across += - dx * M.wind.y + dz * M.wind.x;
		M.x = cam.x; M.z = cam.z;
		M.wind.copy( w );

	}
	const dx = O.x - M.x, dz = O.z - M.z, a = dx * w.x + dz * w.y + M.along, c = - dx * w.y + dz * w.x + M.across;
	const along = a * MARBLE[ 0 ], across = c * MARBLE[ 1 ];
	MARBLE_NOISE.forEach( ( [ s, o ], i ) => key( KEY.marble + i, s * along + o, s * across + o ) );
	// ((M15) a hurricane's spume, on the same frame, drifted down the wind by M.spume m)
	const sa = a - ( M.spume || 0 );
	SPUME_NOISE.forEach( ( [ u, v, o ], i ) => key( KEY.spume + i, u * sa + o, v * c + o ) );
	LACE_NOISE.forEach( ( [ s, o ], i ) => key( KEY.spume + 3 + i, s * SPUME_LACE * sa + o, s * SPUME_LACE * c + o ) );

}
export const FOAM_NOISE = { LACE_NOISE, FROTH, ROWS, MARBLE_NOISE, MARBLE, KEY, SPUME_NOISE, SPUME_LACE, RIPPLE, RING_CELL };

// (the marbling's noise i of arg, about the origin: GLSL)
const marble = ( i, arg ) => `waterNoiseK( ${ arg } * ${ g( MARBLE_NOISE[ i ][ 0 ] ) }, waterKey[ ${ KEY.marble + i } ] )`;
// (M11) the sky's reflection off the surface: the environment as it is (1, a mirror's: the sky drawn as
// you see it); and where three turns a reflected ray into the world (a ray pointing down is turned up)
const REFLECT = 1;
// (M16) the sky's light on the surface for its Fresnel's multiple scattering: its colour, worked out already, for what little
// that comes to on a surface with no diffuse colour of its own (1/255 at most, side by side): the panorama's looked at once,
// for what it mirrors, not again for that (two more lookups a pixel, in a bilinear of its own)
const IBL_FROM = 'iblIrradiance += getIBLIrradiance( geometryNormal );';
if ( ! THREE.ShaderChunk.lights_fragment_maps.includes( IBL_FROM ) ) throw new Error( 'WaterSurface: three\'s lights_fragment_maps changed (' + IBL_FROM + ')' );
const LIGHTS_MAPS = THREE.ShaderChunk.lights_fragment_maps.replace( IBL_FROM, 'iblIrradiance = waterSky * 0.5;' );
const REFLECT_RAY = 'reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );';
// (M20) The moon in the sea (stream SEA: docs/m20/sea.md). The waves' slopes it's spread by, Cox and Munk's (1954): along the
// wind up * U, across it cross0 + cross * U (U the wind, m/s: their 12.5 m wind taken as the game's 10 m one), less what of
// them the sea's drawn already, its waves and ripples in its normals (k of them left: judged against the photographs' paths
// in docs/m20/sources-sea.md); and the key light's own glint, kept off the sea while the moon's the key light, which a light
// is if it's within KEY of the key's way (its colour put out in three's lights' loop)
export const MOON_SLOPE = { up: 3.16e-3, cross0: 0.003, cross: 1.92e-3, k: 0.8 };
// ((M20) FINISH: on high the glint kept under the bloom's threshold (`share` of it), which takes the scene's light before the
// frame's exposure. By night the path's light was many times it, the exposure being up to 6 times the day's, and the bloom spread
// it over the whole night as a haze. Where there's no bloom (low, mid) nothing's capped: docs/m20/finish.md)
export const MOON_CAP = { share: 0.95 };
const MOON_KEY = 0.9999;
const KEY_LIGHTS = [ 'getSunLightInfo( sunLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );' ];
for ( const k of KEY_LIGHTS ) if ( ! THREE.ShaderChunk.lights_fragment_begin.includes( k ) ) throw new Error( 'WaterSurface: three\'s lights_fragment_begin changed (' + k + ')' );
const LIGHTS_BEGIN = KEY_LIGHTS.reduce( ( s, k ) => s.replace( k, k + '\n#ifndef WATER_PLAIN\n\t\tdirectLight.color *= waterKeyOff( directLight.direction );\n#endif' ), THREE.ShaderChunk.lights_fragment_begin );
if ( ! THREE.ShaderChunk.envmap_physical_pars_fragment.includes( REFLECT_RAY ) ) throw new Error( 'WaterSurface: three\'s envmap_physical_pars_fragment changed (' + REFLECT_RAY + ')' );
// an sRGB colour as a linear GLSL vec3 (shading is linear)
const rgb = ( r, g, b ) => {

	const c = new THREE.Color().setRGB( r, g, b, THREE.SRGBColorSpace );
	return `vec3( ${ c.r.toFixed( 4 ) }, ${ c.g.toFixed( 4 ) }, ${ c.b.toFixed( 4 ) } )`;

};

export class WaterSurface {

	// lean: (step 20) a device that draws on its CPU: no weedlines nor the front's slick in the sea's shader, a third
	// of what it took to build there, in the 45 s a creation has to load, and nowhere it could go at a playable rate.
	// plain: ((v2.1.5) there too) loaded with a plain sea (WATER_PLAIN), the whole one put in after the start (full):
	// the sea's shader was two thirds of what the loading frame built there (1.7 of 2.7 s on four cores here), and
	// All the Spaces' server failed the cold first screen's 45 s now and then
	constructor( { scene, waves, terrain, shore = null, cover = null, rocks = null, tier = 'low', lean = false, plain = false } ) {

		this.waves = waves;
		this.wakes = waves.wakes; // ((M17) the boats' wakes' far arms: WakeWaves)
		// ((M17) and the finest of its grid's spacings, for what of them it draws near you: the CPU's heights are those)
		this.wakes.spacing = ( LEAF[ tier ] ?? LEAF.low ) / ( LOD_GRID[ tier ] ?? LOD_GRID.low );
		this.terrain = terrain;
		this.shore = shore;
		this.lod = new CDLOD( { gridSize: LOD_GRID[ tier ] ?? LOD_GRID.low, leafSize: LEAF[ tier ] ?? LEAF.low, levels: LEVELS[ tier ] ?? LEVELS.low, minY: - 4, maxY: 4, prefix: 'oceanLod', follow: ORIGIN_STEP } );
		const SH = !! shore;
		// gusts, slicks and windrows drifting with the wind (update( dt ) moves them)
		this.detail = new SeaDetail( { lite: tier === 'low' } );
		// (Salt Life) the open sea's crests breaking white ((M14) Whitecaps: set by WeatherDriver from the wind);
		// whitecap, the share of the sea they whiten
		this.whitecaps = new Whitecaps( { waves, tier } );
		this.whitecap = this.whitecaps.cover;
		// (M13) how much of the sea's streaked with blown foam (0..1: the weather's, in a hurricane's wind)
		this.spume = { value: 0 };

		const uniforms = {
			...this.lod.uniforms,
			...terrain.heightUniforms,
			...waves.uniforms,
			...waves.wakes.uniforms, // ((M17) the wakes' far arms: WakeWaves)
			...( SH ? shore.uniforms : {} ),
			waterSeaLevel: G.seaLevel,
			waterTime: G.time,
			waterSunColor: G.sunColor,
			waterSunDir: G.sunDir,
			waterSky: G.skyIrradiance,
			waterRipples: { value: rippleTexture() },
			...whaleMarkUniforms,
			...this.detail.uniforms,
			...this.whitecaps.uniforms,
			waterSpume: this.spume,
			// (M15) the weedlines ( x0, z0, x1, z1 about the sea's origin; width, life, seed ) and the boils ( x, z
			// about the origin, r, life ): setFinds
			waterWeed: { value: Array.from( { length: 2 * ( WEED_MAX[ tier ] ?? WEED_MAX.low ) }, () => new THREE.Vector4() ) },
			waterWeedCount: { value: 0 },
			waterBoil: { value: Array.from( { length: BOIL_MAX }, () => new THREE.Vector4() ) },
			waterBoilCount: { value: 0 },
			waterRain: G.rain, // (M9: the rings where the drops land)
			// ((M15) the ripple textures' offsets for the sea's origin: each's own scale, fract'd in doubles)
			waterRippleAt: { value: new THREE.Vector4() },
			waterRoughAt: { value: new THREE.Vector4() },
			// (and the rain's rings': how far the origin is into a cell of each size (m), and how many cells in)
			waterRingAt: { value: new THREE.Vector4() },
			waterRingCells: { value: new THREE.Vector4() },
			// (and the foam's noises' keys)
			waterKey: { value: Array.from( { length: KEY.count }, () => new THREE.Vector4( 0, 0, 0, 0 ) ) },
			// ((M14) none under what covers the sea: the pier, the boathouse (world/Cover.js), a rock's overhang
			// (world/RockCover.js))
			...( cover ? cover.uniforms : {} ),
			...( rocks ? rocks.uniforms : {} ),
			waterFlash: G.skyFlash, // (M10: lightning in the reflections)
			waterFlashShape: G.skyFlashShape, // ((M12) its glow's shape: Sky's)
			waterSkyExposure: G.skyExposure,
			// ((M20) the moon in the sea: toward it, and 1 / its disc's solid angle; its disc's light and whether it's the key; the
			// slopes it's spread by along and across the wind, and the wind's way: Sky, update)
			waterMoon: G.moonGlint,
			waterMoonLight: G.moonLight,
			waterMoonSlope: { value: new THREE.Vector4( 0.01, 0.01, 1, 0 ) },
			waterMoonCap: { value: 1e4 }, // ((M20) the most the glint's luminance is, the scene's light: MOON_CAP, update; 1e4 none)
			// (M11) the underside's reflection, of the surface's: the scene's fill (update)
			waterEnvUnder: { value: 0.07 },
		};
		this.envUnder = uniforms.waterEnvUnder;
		this.moonSlope = uniforms.waterMoonSlope;
		this.moonCap = uniforms.waterMoonCap;
		this.bloomThreshold = Infinity; // ((M20) high's bloom's, App's: MOON_CAP)
		this.rippleAt = uniforms.waterRippleAt;
		this.roughAt = uniforms.waterRoughAt;
		this.ringAt = uniforms.waterRingAt;
		this.ringCells = uniforms.waterRingCells;
		this.keys = uniforms.waterKey.value;
		this._finds = { weed: uniforms.waterWeed, weedCount: uniforms.waterWeedCount, boil: uniforms.waterBoil, boilCount: uniforms.waterBoilCount, max: WEED_MAX[ tier ] ?? WEED_MAX.low, near: [] };
		// (M15) the whitecaps' marbling's frame along and across the wind: a point, and the along and across
		// distances there (m). As the wind turns it's moved to the camera, so the marbling turns about you (about
		// the world's origin, tens of km out it swept across the sea as the wind went round)
		this.marble = { x: 0, z: 0, along: 0, across: 0, wind: G.windDir.value.clone(), spume: 0 };

		// (M11) the sky it reflects: the scene's environment given to it as its own (update), so its strength
		// is REFLECT (with no envMap of its own three would give it the scene's environmentIntensity: Sky's
		// small fill for the lit materials, about 0.05 to 0.09, which the sea once reflected at)
		this.scene = scene;
		const mat = this.material = new THREE.MeshStandardMaterial( { color: 0xffffff, roughness: 0.1, metalness: 0, envMapIntensity: REFLECT, transparent: true, side: THREE.DoubleSide } );
		// (high) refraction: the frame drawn so far (all that's opaque: the seabed, the reef, the hull
		// under water) copied just before the sea is drawn (one copy a frame, no second scene pass),
		// and seen through the surface bent by its waves and ripples
		this.refract = tier === 'high';
		// ((v2.2.3) and a boat's height left in the frame's alpha for it, only here: SeenInWater. App builds the sea before the boats)
		SEEN.written = this.refract;
		if ( this.refract ) {

			mat.defines = { ...( mat.defines || {} ), WATER_REFRACT: '' };
			uniforms.waterRefract = { value: null };
			uniforms.waterRefractSize = { value: new THREE.Vector2( 1, 1 ) };

		}

		// (in one pass: three draws a see-through double-sided material twice, back faces then front,
		// with a program for each; a sheet seen from one side at a time doesn't need it)
		mat.forceSinglePass = true;
		mat.name = 'Water';
		// the lamps' light on the sea (their glints too, above low)
		useLocalLights( mat, { water: true, cheap: tier === 'low' } );
		mat.premultipliedAlpha = true;
		mat.onBeforeCompile = ( shader ) => {

			Object.assign( shader.uniforms, uniforms, seaCaveUniforms );
			shader.vertexShader = shader.vertexShader
				.replace( '#include <common>', '#include <common>\n' + this.lod.glsl + terrain.heightGlsl + waves.glsl + ( SH ? shore.glsl : '' ) + ( lean ? SEA_CAVE_LEAN : SEA_CAVE_GLSL + SEA_CAVE_CALM_GLSL ) + '#ifndef WATER_PLAIN\n' + waves.wakes.glsl + '#endif\n' + /* glsl */`
uniform float waterSeaLevel;
varying vec3 vWater;
varying vec3 vWaterL; // (M15) about the sea's origin
varying float vWaterFade;
varying float vWaterWind; // (M15) how grown the wind sea is here (the island's lee: Waves' waveWindGrown)
varying vec4 vSurf; // whitewater, clear plunging face, roller relief, swash sheet (0..1)
varying vec3 vWaterN;
varying vec2 vCaveL; // ((step 21) a sea cave's light here, read in this stage: the fragment's 16 textures, many GPUs' limit, were full)
varying vec2 vWaterX0; // (M14) the grid's point: the water's own (its foam rides it); (M15) about the sea's origin
` )
				.replace( '#include <beginnormal_vertex>', /* glsl */`
	${ this.lod.vertexNodes() }
	// ((M15) the grid's point about the sea's origin, and in the world, for all that's keyed on where it is)
	vec2 xL = lod.xz;
	vec2 x0 = xL + oceanLodAt;
	float ground = terrainHeightAt( x0 );
	float depth = waterSeaLevel - ground;
	float fade = waveFade( depth );
	vec3 wn;
	vec3 total = waveDisplacementLod( x0, fade, lod.spacing, wn );
#ifndef WATER_PLAIN
	// ((M17) the boats' wakes' far arms, from their tracks (WakeWaves), on the grid's point as the CPU's query has them (Waves.wakeAt):
	// ((M20) each crest as high as it is until it's near 0.78 of the depth, then broken, held under it, white where it breaks: it
	// was faded out from 1.5 m of depth). Not in the plain sea a device that draws on its CPU loads with)
	float wakeFoam = 0.0;
	if ( wakeTracks > 0 ) {
		vec2 wakeSlope;
		float wakeSlopeK, wakeR;
		total.y += wakeBreak( wakeAt( xL, lod.spacing, wakeSlope ), depth, wakeSlopeK, wakeR );
		wn.xz -= wakeSlope * wakeSlopeK;
		wakeFoam = smoothstep( 0.8, 1.4, wakeR );
	}
#else
	float wakeFoam = 0.0;
#endif
	// ((M15) in a sea cave's gully, inlet and cave: a gentler surge)
	float caveCalm = seaCaveCalm( x0 );
	total *= 1.0 - 0.4 * caveCalm;
	wn = normalize( mix( wn, vec3( 0.0, 1.0, 0.0 ), 0.4 * caveCalm ) );
	vec3 objectNormal = normalize( wn );
	vSurf = vec4( 0.0 );
	float y = waterSeaLevel + total.y;
${ SH ? /* glsl */`
	// near the shore: the breaking waves on top of the open sea, and the run-up sheet on the sand
	if ( depth < ${ SHORE_DEEP.toFixed( 1 ) } ) {
		ShoreSample sw = shoreEvaluate( x0, depth, ground );
		// ((M15) and no breakers there, nor a run-up sheet up its walls)
		float calmK = 1.0 - 0.85 * caveCalm;
		sw.disp *= calmK;
		sw.nShore = normalize( mix( vec3( 0.0, 1.0, 0.0 ), sw.nShore, calmK ) );
		sw.face *= calmK;
		sw.roller *= calmK;
		sw.foam *= mix( 1.0, 0.35, caveCalm );
		sw.swashLevel = mix( waterSeaLevel - 5.0, sw.swashLevel, calmK );
		total += sw.disp;
		y = waterSeaLevel + total.y;
		// the open sea's slopes ride on the shore wave's, added as slopes: where the shore wave's gone (at
		// SHORE_DEEP) it's the open sea's own normal, as beyond (its up part kept: a seam along that depth
		// lit up as each crest crossed it)
		vec3 nS = sw.nShore;
		vec2 slope = nS.xz / max( nS.y, 0.2 ) + objectNormal.xz / max( objectNormal.y, 0.2 );
		objectNormal = normalize( vec3( slope.x, 1.0, slope.y ) );
		vSurf = vec4( sw.foam, sw.face, sw.roller, 0.0 );
		// ((M14) seen from afar, where the grid's too coarse for the breakers (a few vertices a wave), the
		// white they'd leave there on average: a reef's break line seen from a boat or the air)
		vSurf.x = mix( vSurf.x, sw.meanFoam, smoothstep( 0.12, 0.3, lod.spacing / max( sw.lam, 1.0 ) ) );
		// thin run-up sheet on the sand: take whichever surface is higher (smooth max)
		float k = 0.04;
		float hmx = clamp( ( sw.swashLevel - y ) / k * 0.5 + 0.5, 0.0, 1.0 );
		float smax = mix( y, sw.swashLevel, hmx ) + hmx * ( 1.0 - hmx ) * k;
		vSurf.w = smoothstep( -0.02, 0.03, sw.swashLevel - y );
		y = smax;
		// where the sheet is the surface, it lies on the sand: no wave motion, no plunging face
		float still = 1.0 - hmx;
		total.xz *= still;
		vSurf.xyz *= vec3( 1.0, still, still );
		objectNormal = normalize( mix( objectNormal, vec3( 0.0, 1.0, 0.0 ), hmx ) );
	}` : '' }
	// ((M20) a wake's crests white where they break in the shallows)
	vSurf.x = max( vSurf.x, wakeFoam );
	// hide the water sheet below dry land (beyond the swash zone)
	float below = depth < -3.0 ? min( ground - 2.0, waterSeaLevel - 1.0 ) : ground - 0.06;
	if ( y < ground ) y = min( y, below );
	// ((M15) drawn about the origin, where the mesh is: three takes it the rest of the way, in doubles)
	vec3 wPos = vec3( xL.x + total.x, y, xL.y + total.z );
	vWaterL = wPos;
	vWater = wPos + vec3( oceanLodAt.x, 0.0, oceanLodAt.y );
	vCaveL = seaCaveLightAt( vWater.xz ).xy;
	vWaterX0 = xL;
	vWaterFade = fade;
	vWaterWind = waveWindGrown;
	vWaterN = objectNormal;` )
				.replace( '#include <begin_vertex>', 'vec3 transformed = wPos;' );

			shader.fragmentShader = shader.fragmentShader
				.replace( '#include <common>', '#include <common>\n' + ( lean ? SEA_CAVE_LEAN : SEA_CAVE_CALM_GLSL ) + terrain.heightGlsl + ( SH ? shore.glsl : '' ) + waves.glsl + this.whitecaps.glsl + ( cover ? cover.glsl : '' ) + ( rocks ? rocks.glsl : '' ) + /* glsl */`
uniform float waterTime;
uniform vec3 waterSunColor;
uniform vec3 waterSunDir;
uniform vec3 waterSky;
varying vec3 vWater;
varying float vWaterFade;
varying float vWaterWind; // (M15) how grown the wind sea is here (the island's lee: Waves' waveWindGrown)
varying vec4 vSurf;
varying vec3 vWaterN;
varying vec2 vWaterX0;
varying vec2 vCaveL;
uniform sampler2D waterRipples;
uniform float waterSpume;
uniform vec4 waterWeed[ ${ 2 * ( WEED_MAX[ tier ] ?? WEED_MAX.low ) } ];
uniform int waterWeedCount;
uniform vec4 waterBoil[ ${ BOIL_MAX } ];
uniform int waterBoilCount;
uniform float waterRain;
uniform vec4 waterFlash;
uniform vec4 waterFlashShape;
uniform float waterSkyExposure;
uniform vec4 waterMoon;
uniform vec4 waterMoonLight;
uniform vec4 waterMoonSlope;
uniform float waterMoonCap;
// ((M20) the key light kept off the sea while the moon's the key: the moon's own glint below takes its place)
float waterKeyOff( vec3 dirV ) {
	return dot( dirV, normalize( ( viewMatrix * vec4( waterSunDir, 0.0 ) ).xyz ) ) > ${ g( MOON_KEY ) } ? 1.0 - waterMoonLight.w : 1.0;
}
// ((M20) Smith's masking for Gaussian slopes of rms sigma, seen mu = cos( angle ) off the surface's normal (Walter et al. 2007's
// fit for Beckmann's): how much of the facets that would send the moon to you hide behind the waves before them)
float waterMoonLambda( float mu, float sigma ) {
	float a = mu / ( max( sqrt( 1.0 - mu * mu ), 1e-4 ) * 1.4142 * sigma );
	return a < 1.6 ? ( 1.0 - 1.259 * a + 0.396 * a * a ) / ( 3.535 * a + 2.181 * a * a ) : 0.0;
}
uniform vec3 oceanLodView; // (M15) the camera about the sea's origin
uniform vec4 waterRippleAt;
uniform vec4 waterRoughAt;
uniform vec4 waterRingAt;
uniform vec4 waterRingCells;
uniform vec4 waterKey[ ${ KEY.count } ];
varying vec3 vWaterL;
#ifdef WATER_REFRACT
uniform sampler2D waterRefract;
uniform vec2 waterRefractSize;
#endif
${ WHALE_WATER_GLSL }
${ this.detail.glsl }
// (M15) a cell's value, 0..1: an integer hash of it and k. The sin of a dot it was grew too big for a float's
// fineness tens of km out: the whitecaps' foam went flat and the rain's rings fell into a lattice. (Step 20) Two
// multiplies: the fuller pcg2d this was doubled what the sea's shader took to build and to draw on a CPU's GPU,
// it being in every noise, and this one's noise looks the same (test/phones.mjs)
float waterHash( vec2 c, uint k ) {
	uvec2 v = uvec2( ivec2( c ) ) + uvec2( k * 7919u, k * 104729u );
	uint h = ( v.x * 1597334677u ^ v.y * 3812015801u ) * 1597334677u;
	return float( ( h ^ h >> 16u ) >> 8u ) * ( 1.0 / 16777216.0 );
}
// (the noise in cell i, f into it: the same hash of its four corners at once)
float waterNoiseAt( vec2 i, vec2 f ) {
	vec2 u = f * f * ( 3.0 - 2.0 * f );
	uvec2 v = uvec2( ivec2( i ) );
	uvec4 h = ( ( v.xxxx + uvec4( 0u, 1u, 0u, 1u ) ) * 1597334677u ^ ( v.yyyy + uvec4( 0u, 0u, 1u, 1u ) ) * 3812015801u ) * 1597334677u;
	vec4 n = vec4( ( h ^ h >> 16u ) >> 8u ) * ( 1.0 / 16777216.0 );
	return mix( mix( n.x, n.y, u.x ), mix( n.z, n.w, u.x ), u.y );
}
float waterNoise( vec2 p ) { vec2 i = floor( p ); return waterNoiseAt( i, p - i ); }
// (M15) the same, p about the sea's origin and keyed (waterKey's: the noise's whole cells and fraction there)
float waterNoiseK( vec2 p, vec4 key ) { p += key.zw; vec2 i = floor( p ); return waterNoiseAt( i + key.xy, p - i ); }
// (M9) rain on the water: a ring spreading from each drop, in cells (one drop a cell at a time, somewhere
// in its middle, its ring never reaching the cell's edge); the slope of the rings at p, scaled by how
// hard it rains (fewer cells have a drop in a drizzle). ((M15) p about the origin and how far the origin is
// into a cell, and how many whole cells it is from the world's: the cell's the world's, in a float's
// fineness here)
vec2 waterRainRing( vec2 p, vec2 at, vec2 cells, float cell, float rate, float seed, float amount ) {
	vec2 pc = ( p + at ) / cell, c0 = floor( pc ), q = pc - c0, c = c0 + cells;
	uint k = uint( seed * 10.0 ) * 3u;
	vec3 h = vec3( waterHash( c, k + 1u ), waterHash( c, k + 2u ), waterHash( c, k + 3u ) );
	float age = fract( waterTime * rate + h.z );
	// (its drop: which of the cell's turns rain on it, by how hard it rains)
	float turn = floor( waterTime * rate + h.z );
	if ( fract( sin( turn * 12.9898 + h.x * 78.233 ) * 43758.5453 ) > amount ) return vec2( 0.0 );
	vec2 d = q - ( 0.4 + 0.2 * h.xy );
	float r = length( d ), ring = age * 0.36;
	float x = ( r - ring ) * 28.0;
	// (a ripple's slope across the ring, fading as it spreads)
	float slope = - 2.0 * x * exp( - x * x ) * ( 1.0 - age ) * ( 1.0 - age );
	return d / max( r, 1e-4 ) * slope;
}
// foam lace: bubbles that cluster and tear into a net as the foam thins out (of its four noises)
float waterLaceOf( vec4 m, float cover ) {
	float n = m.x * 0.55 + m.y * 0.3 + m.z * 0.15;
	float cells = abs( m.w - 0.5 ) * 2.0; // ridges: the strands of the net
	float net = mix( n, 1.0 - cells, 0.45 );
	return smoothstep( 1.0 - cover, 1.0 - cover + 0.18, net );
}
// ((step 20) its noises round a loop: a call's a copy of the code to the compiler, and there are ten laces)
float waterLace( vec2 p, float cover ) {
	const vec2 N[ 4 ] = vec2[ 4 ]( ${ LACE_NOISE.map( ( [ a, b ] ) => `vec2( ${ g( a ) }, ${ g( b ) } )` ).join( ', ' ) } );
	vec4 m;
	for ( int i = 0; i < 4; i ++ ) m[ i ] = waterNoise( p * N[ i ].x + N[ i ].y );
	return waterLaceOf( m, cover );
}
// ((M15) p about the sea's origin, its noises' keys from waterKey[ k ] on)
// (M16) a layer of a blow's rough water: its way across the water d, a tile's size along and across it, where the origin is in
// it, how far it's run: its slope
vec2 waterRough( vec2 d, vec2 tile, vec2 at, float run ) {
	vec2 w = vec2( - d.y, d.x );
	vec2 g = texture2D( waterRipples, vec2( dot( vWaterL.xz, d ), dot( vWaterL.xz, w ) ) / tile + at - vec2( run, 0.0 ) ).xy * 2.0 - 1.0;
	return d * g.x + w * g.y;
}
float waterLaceK( vec2 p, int k, float cover ) {
	const float N[ 4 ] = float[ 4 ]( ${ LACE_NOISE.map( ( [ a ] ) => g( a ) ).join( ', ' ) } );
	vec4 m;
	for ( int i = 0; i < 4; i ++ ) m[ i ] = waterNoiseK( p * N[ i ], waterKey[ k + i ] );
	return waterLaceOf( m, cover );
}
` )
				.replace( '#include <color_fragment>', /* glsl */`
	float floorH = terrainHeightAt( vWater.xz );
	float depth = max( vWater.y - floorH, 0.0 );
	float meanDepth = max( waterSeaLevel_ - floorH, 0.0 );
	// see-through only over the shallows: deeper, the water's own colour is all there is
	float cover = smoothstep( 0.0, ${ g( SEA_OPAQUE ) }, depth ) * 0.85 + 0.15;
	// ((v2.1.5) WATER_PLAIN: the plain sea a device that draws on its CPU loads with (plain, in the constructor):
	// none of the surf's lace, swash edge or milkiness, the whitecaps, the spume, the windrows, the boils, the
	// rain's rings or a blow's rough water, the whale's marks or the sea's gusts and slicks)
#ifdef WATER_PLAIN
	float turbid = 0.0;
#else
	float turbid = ${ SH ? 'shoreSurfTurbidity( vWater.xz, meanDepth )' : '0.0' };
#endif
	if ( turbid > 0.0 ) turbid *= 1.0 - 0.8 * seaCaveCalm( vWater.xz );
	// whitewater: the breakers' foam as lace, denser at the roller; a soft line where the swash
	// runs out on the sand
	vec2 drift = vec2( 0.0, waterTime * 0.12 );
	float ww = clamp( vSurf.x, 0.0, 1.0 );
	// two scales of lace: clumps of bubbles (~0.5 m) torn into a fine net; solid only at the very top
	// of the roller ((M16) only where there's whitewater: eight noises on every pixel of the open sea, for nothing)
	float foam = 0.0;
#ifdef WATER_PLAIN
	foam = ww * 0.7;
#else
	if ( ww > 0.0 ) {
		float lace = waterLace( vWater.xz * 2.1 + drift, ww * 0.9 ) * 0.65 + waterLace( vWater.xz * 5.3 + drift * 1.7 + 3.1, ww * 0.8 ) * 0.35;
		foam = max( lace * ww, smoothstep( 0.75, 1.0, ww ) * 0.75 );
	}
#endif
	float film = depth;
${ SH ? /* glsl */`
#ifdef WATER_PLAIN
	float sheetEdge = smoothstep( 0.0, 0.03, film );
#else
	vec4 se = shoreSwashEdge( vWater.xz, film );
	float frontD = se.y;
	float uprush = smoothstep( 0.46, 0.32, se.z );
	// ((M17) foam at the swash's front only where a wave's broken and run up the sand: by its run-up (se.w, m up a beach's
	// face: 0.8 to 2.5 of it is 5 to 17 cm up), so none where the waves are taken out, as over the flat bared by the tide,
	// nor in the island's lee on a still day)
	float frontFoam = smoothstep( 0.9, 0.0, frontD ) * smoothstep( -0.05, 0.08, frontD ) * uprush * smoothstep( 0.8, 2.5, se.w );
	if ( frontFoam > 0.0 ) foam = max( foam, waterLace( vWater.xz * 4.5 + 3.7, 0.65 ) * frontFoam * ( 1.0 - 0.9 * seaCaveCalm( vWater.xz ) ) * 0.85 );
	// the swash sheet ends on its analytic front, not on the mesh triangles
	float sheetEdge = smoothstep( 0.0, 0.012, se.x );
#endif` : `
	float sheetEdge = smoothstep( 0.0, 0.03, film );
	float lap = sin( dot( vWater.xz, vec2( 0.11, 0.93 ) ) * 1.7 - waterTime * 1.3 ) * 0.5 + 0.5;
	foam = max( foam, ( 1.0 - smoothstep( 0.0, 0.08 + 0.16 * lap, depth ) ) * ( 0.35 + 0.45 * lap ) );` }
	// the humpback's marks: churned white water, and the flat slick of its fluke print (WhaleWater)
#ifdef WATER_PLAIN
	vec2 whaleMk = vec2( 0.0 );
	vec4 seaD = vec4( 1.0, 0.5, 0.0, 0.0 );
#else
	vec2 whaleMk = whaleMarksOn > 0.5 ? whaleWater( vWater.xz ) : vec2( 0.0 );
	foam = max( foam, whaleMk.x );
	// the sea's large-scale detail: rougher gusts, calm slicks, the windrows' foam ((M14) beaded lines of it,
	// granular as the whitecaps' foam; seen from afar, as much white spread)
	vec4 seaD = seaDetailSample( vWater.xz );
#endif
	// ((M15) the edge where the green water meets the blue, and the slick along it: worked out here, as it
	// sweeps the whitecaps and windrows off its water)
	float frontOff = meanDepth - ${ g( WATER.front[ 0 ] ) } - ${ g( WATER.front[ 1 ] ) } * ( waterNoise( vWater.xz / ${ g( WATER.wander ) } ) * 2.0 - 1.0 );
	float blueWater = smoothstep( - ${ g( WATER.front[ 2 ] ) }, ${ g( WATER.front[ 2 ] ) }, frontOff );
	// ((M15) and the slick along it: how far off the line (m across it: its depth off the front's over the
	// slope there), glassy water damping the ripples, in stretches)
	float waterFrontSlick = 0.0, frontAcross = 1e4, frontStretch = 0.0;
${ lean ? '' : /* glsl */`
	if ( abs( frontOff ) < 80.0 ) {
		// (round a loop: the ground's height, two maps' worth, is big to have four copies of)
		vec2 slope = vec2( 0.0 );
		int sides = 4 + int( min( waterSunColor.r, 0.0 ) );
		for ( int i = 0; i < sides; i ++ ) {
			vec2 at = vec2( i == 0 ? 8.0 : i == 1 ? - 8.0 : 0.0, i == 2 ? 8.0 : i == 3 ? - 8.0 : 0.0 );
			slope += at / 8.0 * terrainHeightAt( vWater.xz + at );
		}
		slope /= 16.0;
		float across = abs( frontOff ) / max( length( slope ), 0.02 );
		float stretch = smoothstep( 0.25, 0.45, waterNoise( vWater.xz / ${ g( WATER.slick.patch ) } + 4.1 ) );
		stretch *= 1.0 - smoothstep( ${ g( WATER.coast[ 0 ] ) }, ${ g( WATER.coast[ 1 ] ) }, length( vWater.xz - vec2( ${ g( LEE.x ) }, ${ g( LEE.z ) } ) ) );
		// (its edges ragged: wider and narrower as it goes)
		float edge = ${ g( WATER.slick.width[ 1 ] ) } * ( 0.6 + 0.8 * waterNoise( vWater.xz / 70.0 + 3.3 ) );
		waterFrontSlick = ( 1.0 - smoothstep( ${ g( WATER.slick.width[ 0 ] ) }, edge, across ) ) * stretch;
		frontAcross = across;
		frontStretch = stretch;
		seaD.z = max( seaD.z, waterFrontSlick );
		seaD.x *= 1.0 - 0.9 * waterFrontSlick;
		// (and the windrows' foam swept off it: the surface film holds the water still)
		seaD.w *= 1.0 - waterFrontSlick;
	}
`}
	float wrFw = length( fwidth( vWaterX0 ) );
#ifndef WATER_PLAIN
	if ( seaD.w > 0.0 ) {
		float wr = min( seaD.w * 1.5, 0.75 );
		foam = max( foam, mix( waterLaceK( vWaterX0 * ${ g( ROWS ) }, ${ KEY.rows }, wr ), wr, smoothstep( 0.35, 1.2, wrFw ) ) * 0.8 );
	}
	// (Salt Life) whitecaps: ((M14) the open sea's crests breaking here and there, each its own: a roller down
	// a crest's face while it breaks, and the foam it's left behind it thinning (Whitecaps.js)); more in the
	// gusts; out over the open sea only (the shore waves have their own)
	if ( whitecapCover > 0.0 ) {
		vec2 wc = min( whitecapsAt( vWaterX0 ) * vWaterFade * vWaterWind * ( 0.55 + 0.9 * seaD.y ), 1.0 ) * ( 1.0 - waterFrontSlick );
		// ((M16) in a blow, up on its long seas' crests)
		// (the crests breaking, that is: what they've left lies where it fell, as much in the troughs as anywhere)
		if ( whitecapCrest.x > 0.0 ) {
			float wcOn = mix( 1.0, smoothstep( ${ g( WHITECAP_CREST[ 0 ] ) }, ${ g( WHITECAP_CREST[ 1 ] ) }, ( vWater.y - waterSeaLevel_ ) / whitecapCrest.y ), whitecapCrest.x );
			wc *= vec2( wcOn, mix( 1.0, wcOn, 0.3 ) );
		}
		// the foam left marbled (white with dark veins, swirled and drawn out along the wind), thinning
		// unevenly and tearing into lace, froth at its edges, less white than the roller; the roller solid,
		// its edge torn. (Seen from afar, as much white spread.) ((M15) Its frame along and across the wind about
		// the sea's origin, its noises keyed)
		vec2 wcD = seaDetailWindDir, wcQ = vec2( dot( vWaterX0, wcD ), dot( vWaterX0, vec2( - wcD.y, wcD.x ) ) ) * vec2( ${ g( MARBLE[ 0 ] ) }, ${ g( MARBLE[ 1 ] ) } );
		float wcFw = length( fwidth( wcQ ) );
		if ( wc.y > 0.002 ) {
			float far = smoothstep( 1.2, 3.5, wcFw );
			float cover = min( wc.y * ( 0.5 + ${ marble( 6, 'wcQ' ) } ), 0.8 - 0.2 * whitecapCrest.x ); // (never a solid sheet: ((M16) a long sea's head's foam's wide)
			float left = cover, net = 0.5;
			// ((M16) seen from afar it's only as much white spread, and none of its noises or its froth's four are read:
			// that's most of the sea's pixels, at a low angle from a deck)
			if ( far < 1.0 ) {
				vec2 q = wcQ + 1.1 * vec2( ${ marble( 0, 'wcQ' ) }, ${ marble( 1, 'wcQ' ) } );
				float fine = 1.0 - smoothstep( 0.25, 0.7, wcFw );
				float n = ${ marble( 2, 'q' ) } * 0.5 + ${ marble( 3, 'q' ) } * 0.3 + ${ marble( 4, 'q' ) } * 0.2 * fine;
				net = mix( n + 0.1 * ( 1.0 - fine ), 1.0 - abs( ${ marble( 5, 'q' ) } - 0.5 ) * 2.0, 0.45 );
				float w = 0.14 + wcFw * 0.5;
				left = mix( smoothstep( 1.0 - cover - w * 0.5, 1.0 - cover + w * 0.5, net ), cover, far );
				// (froth: its bubbles, near by)
				if ( fine > 0.0 ) left *= mix( 1.0, 0.35 + 0.65 * waterLaceK( vWaterX0 * ${ g( FROTH ) }, ${ KEY.froth }, 0.7 ), fine );
			}
			// (the roller's whitest in a head or two along the crest)
			float roll = 0.0;
			if ( wc.x > 0.0 ) roll = smoothstep( 0.2, 0.6, wc.x * ( 0.6 + 0.8 * mix( net, 0.5, far ) ) * ( 0.45 + 0.9 * ${ marble( 7, 'wcQ' ) } ) );
			foam = max( foam, max( left * 0.78, roll ) );
		}
	}
	// (M13) in a hurricane's wind the sea's streaked white (Beaufort 10 to 12: "dense streaks of foam along
	// the direction of the wind", "the sea completely white"): foam blown into streaks tens of metres long and
	// a metre or two across, drifting downwind, over the bay as well as the open sea (not on the sand's film)
	if ( waterSpume > 0.0 ) {
		// ((M15) along and across the wind about the sea's origin, on the marbling's frame, its noises keyed
		// (foamKeys: the origin's place on it, drifted down the wind): its lace held tens of km out, and turning
		// about you as the wind turns)
		// ((M16) nothing's read past where it's faded out, and no lace where it has no cover to speak of)
		float spDist = length( oceanLodView - vWaterL );
		if ( spDist < 2000.0 ) {
			vec2 wd = seaDetailWindDir, wp = vec2( - wd.y, wd.x ), sq = vec2( dot( vWaterX0, wd ), dot( vWaterX0, wp ) );
			float streak = smoothstep( 0.45, 0.8, waterNoiseK( sq * vec2( ${ g( SPUME_NOISE[ 0 ][ 0 ] ) }, ${ g( SPUME_NOISE[ 0 ][ 1 ] ) } ), waterKey[ ${ KEY.spume } ] ) )
				* smoothstep( 0.25, 0.65, waterNoiseK( sq * vec2( ${ g( SPUME_NOISE[ 1 ][ 0 ] ) }, ${ g( SPUME_NOISE[ 1 ][ 1 ] ) } ), waterKey[ ${ KEY.spume + 1 } ] ) );
			float spCover = waterSpume * ( 0.75 * streak + 0.2 * waterNoiseK( sq * ${ g( SPUME_NOISE[ 2 ][ 0 ] ) }, waterKey[ ${ KEY.spume + 2 } ] ) ) * smoothstep( 0.15, 0.8, depth ) * ( 1.0 - smoothstep( 600.0, 2000.0, spDist ) );
			if ( spCover > 0.01 ) foam = max( foam, waterLaceK( sq * ${ g( SPUME_LACE ) }, ${ KEY.spume + 3 }, min( spCover, 0.75 ) ) * 0.85 );
		}
	}
#endif
${ lean ? '' : /* glsl */`
	if ( frontAcross < 30.0 ) {
		// ((M15) the foam gathered down the front's middle, ragged: in clumps and gaps, wider and narrower, wandering a few
		// metres off the line, a thin lace near by and as much white spread from afar)
		float clumps = smoothstep( 0.3, 0.55, waterNoise( vWater.xz / 55.0 + 7.3 ) ) * frontStretch;
		float wide = ${ g( WATER.slick.foam[ 0 ] ) } * ( 0.4 + 1.2 * waterNoise( vWater.xz / 23.0 + 2.9 ) );
		float line = ( 1.0 - smoothstep( 0.0, wide, abs( frontAcross - 5.0 * ( waterNoise( vWater.xz / 40.0 + 5.5 ) - 0.5 ) ) ) ) * clumps;
		if ( line > 0.0 ) foam = max( foam, mix( waterLace( vWater.xz * 0.9 + 1.7, 0.45 ), 0.4, smoothstep( 0.4, 1.5, length( fwidth( vWater.xz ) ) ) ) * line * ${ g( WATER.slick.foam[ 1 ] ) } * ( 0.35 + 0.65 * waterNoise( vWater.xz / 9.0 + 1.3 ) ) );
	}
`}
	// ((M15) what's found out there (setFinds): the weedlines, mats of Sargassum strung along each, broken
	// and ragged, with stray clumps beside them, all in the line's own frame (along it and across it: as the
	// sea's origin moves it doesn't); and the weed the front gathers, along its slick. From afar, as much
	// colour spread)
	float weed = 0.0, weedTone = 0.0;
	float fw = length( fwidth( vWaterX0 ) );
${ lean ? '' : /* glsl */`
	// ((M22) loops a compiler isn't told the length of, so it can't write them out: LocalLights)
	int weeds = ${ WEED_MAX[ tier ] ?? WEED_MAX.low } + int( min( waterSunColor.r, 0.0 ) );
	for ( int i = 0; i < weeds; i ++ ) {
		if ( i >= waterWeedCount ) break;
		vec4 A = waterWeed[ 2 * i ], B = waterWeed[ 2 * i + 1 ];
		vec2 ax = A.zw;
		float L = B.w;
		vec2 rp = vWaterX0 - A.xy;
		float u = dot( rp, ax ), v = dot( rp, vec2( - ax.y, ax.x ) );
		float reach = B.x * 2.5 + ${ g( WEED.edge ) } * 2.0;
		if ( abs( v ) > reach + fw || u < - reach || u > L + reach ) continue;
		// (mats along it, and gaps; wider and narrower; ragged at their edges)
		float matN = waterNoise( vec2( u / ${ g( WEED.mats ) }, B.z ) );
		float mats = smoothstep( 0.4, 0.55, matN ) * smoothstep( 0.0, 30.0, u ) * smoothstep( L, L - 30.0, u );
		float hw = B.x * 0.5 * ( 0.5 + waterNoise( vec2( u / 37.0, B.z + 7.7 ) ) );
		// (two noises at an angle to each other: no grid in its ragged edge)
		vec2 lp = vec2( u, v ), lr = mat2( 0.8, 0.6, - 0.6, 0.8 ) * lp;
		float rag = ( waterNoise( lp / ${ g( WEED.edge ) } + B.z * 3.1 ) * 0.65 + waterNoise( lr / 0.9 + B.z ) * 0.35 - 0.5 ) * ${ g( WEED.edge ) } * 1.6;
		float mat = mats * ( 1.0 - smoothstep( hw * 0.6, hw + 0.5, abs( v ) + rag ) );
		// (near by, not solid: clumps of it, a forearm, a hand and a few fingers across, packed in a mat's middle
		// and parting toward its ragged edge, the water between them; each size of them evened out to its
		// share as it gets finer than the pixel)
		float pack = 1.0 - smoothstep( 0.0, hw + 0.5, abs( v ) + rag );
		float k1 = 1.0 - smoothstep( 0.5, 1.5, fw ), k2 = 1.0 - smoothstep( 0.18, 0.5, fw ), k3 = 1.0 - smoothstep( 0.07, 0.2, fw );
		float cl = 0.5 + ( waterNoise( lr + B.z * 6.1 ) - 0.5 ) * 0.4 * k1 + ( waterNoise( lp / 0.35 + B.z * 2.3 ) - 0.5 ) * 0.4 * k2 + ( waterNoise( vec2( lr.y, - lr.x ) / 0.13 + B.z * 4.1 ) - 0.5 ) * 0.3 * k3;
		// (its relief: the tangles' tops, their fronds and bladders, and the hollows down between them, a hand,
		// a finger and less across; the holes open where they're deepest)
		float k4 = 1.0 - smoothstep( 0.03, 0.09, fw );
		float rl = 0.5 + ( waterNoise( vec2( lp.y, - lp.x ) / 0.25 + B.z * 7.3 ) - 0.5 ) * 0.5 * k2 + ( waterNoise( lr / 0.1 + B.z * 1.9 ) - 0.5 ) * 0.35 * k3 + ( waterNoise( lp / 0.04 + B.z ) - 0.5 ) * 0.25 * k4;
		float cut = mix( 0.78, 0.22, pack ), soft = 0.05 + 0.25 * ( 1.0 - ( 0.4 * k1 + 0.4 * k2 + 0.3 * k3 ) / 1.1 );
		mat *= smoothstep( cut - soft, cut + soft, cl + ( rl - 0.5 ) * 0.6 );
		// (stray clumps a few m out from it)
		float stray = smoothstep( 0.8, 0.9, waterNoise( lr / 0.9 + B.z * 1.7 ) + ( rl - 0.5 ) * 0.5 ) * smoothstep( 0.4, 0.5, mix( 0.5, cl, k2 ) ) * ( 1.0 - smoothstep( hw, hw + 1.2 * B.x, abs( v ) ) ) * 0.7 * mats;
		// (awash at its fringe: the water over it)
		float w = max( mat, stray ) * B.y * ( 1.0 - 0.35 * ( 1.0 - smoothstep( 0.0, 0.4, pack ) ) );
		// (from afar: its share of the pixel)
		w = mix( w, mats * B.y * min( 1.0, B.x / max( fw, 1e-3 ) ) * 0.7, smoothstep( 1.0, 4.0, fw ) );
		if ( w > weed ) {
			weed = w;
			// (the tops in the light, darker down between them; goldener and browner patches)
			weedTone = clamp( 0.5 + ( rl - 0.5 ) * 2.0 + ( waterNoise( lr / 2.6 + B.z * 5.3 ) - 0.5 ) * 0.7, 0.0, 1.0 );
		}
	}
	if ( frontAcross < 30.0 ) {
		float fl = ( 1.0 - smoothstep( 0.0, ${ g( WEED.front[ 0 ] ) } * ( 0.5 + waterNoise( vWater.xz / 17.0 + 3.9 ) ), abs( frontAcross - 2.0 ) ) ) * frontStretch;
		fl *= smoothstep( 0.42, 0.62, waterNoise( vWater.xz / 26.0 + 8.1 ) ) * ${ g( WEED.front[ 1 ] ) };
		if ( fl > weed ) {
			weed = fl;
			weedTone = waterNoise( vWater.xz / 0.7 + 2.2 );
		}
	}
`}
	weed = clamp( weed, 0.0, 1.0 ) * smoothstep( 0.3, 1.0, depth );
	// (the water boiling white where a school's driven bait up, in patches that come and go)
#ifndef WATER_PLAIN
	int boils = ${ BOIL_MAX } + int( min( waterSunColor.r, 0.0 ) );
	for ( int i = 0; i < boils; i ++ ) {
		if ( i >= waterBoilCount ) break;
		vec4 b = waterBoil[ i ];
		vec2 rp = vWaterX0 - b.xy;
		float r = length( rp );
		if ( r > b.z * 1.3 ) continue;
		float bp = smoothstep( 0.62, 0.8, waterNoise( rp / 3.5 + vec2( waterTime * 0.35, float( i ) * 7.3 ) ) );
		float churn = waterLace( rp * 1.3 + waterTime * 0.2, 0.55 );
		foam = max( foam, bp * churn * b.w * ( 1.0 - smoothstep( b.z * 0.6, b.z * 1.3, r ) ) );
	}
#endif
	// the body of the water: light scattered back up from inside it and off the sand under it, lit by the
	// sky and the sun whatever way the surface faces; milky in the surf (suspended sand and fine bubbles).
	// ((M15) The sand's light coming back up through the water, each colour fading as the water takes it
	// (e^-2Kd: the red first, then the green, the blue last: turquoise in the shallows, a bright blue over
	// sand tens of metres down), over the water's own: the shelf's, greener, and past the drop-off the open
	// ocean's, its bluest, the line between them wandering off the slope as the currents have it: WATER)
	float coastal = ( 1.0 - blueWater ) * ( 1.0 - smoothstep( ${ g( WATER.coast[ 0 ] ) }, ${ g( WATER.coast[ 1 ] ) }, length( vWater.xz - vec2( ${ g( LEE.x ) }, ${ g( LEE.z ) } ) ) ) );
	vec3 body = mix( ${ rgb( ...WATER.deep ) }, ${ rgb( ...WATER.shelf ) }, coastal );
	body += ( ${ rgb( ...WATER.sand ) } - body ) * exp( - ( vec3( ${ WATER.k.map( ( v ) => g( + v.toFixed( 4 ) ) ).join( ', ' ) } ) + coastal * vec3( ${ WATER.murk.map( g ).join( ', ' ) } ) ) * depth );
	body = mix( body, ${ rgb( 0.42, 0.72, 0.66 ) }, turbid * 0.55 );
	cover = max( cover, turbid * 0.75 );
	// light through the thin, clear face of a plunging wave and its crest: it glows turquoise
	float glow = clamp( vSurf.y, 0.0, 1.0 );
	body = mix( body, ${ rgb( 0.25, 0.85, 0.75 ) } * 1.35, glow * 0.7 );
#ifdef CLOUD_SHADOWS
	float cloudSh = cloudShadowXZ( vWater.xz ); // (high: under a cloud the sun's share of the light dims)
#else
	float cloudSh = 1.0;
#endif
	vec3 waterLight = waterSunColor * ( max( waterSunDir.y, 0.0 ) * 0.22 * cloudSh ) + waterSky * 0.55;
	// foam is a white surface on top: lit like the sand (the sun by its height in the sky, the sky's fill)
	vec3 foamLight = waterSunColor * ( max( waterSunDir.y, 0.0 ) * cloudSh ) + waterSky * 1.2 + 0.02;
	// ((M15) in a sea cave: lit as much as it sees of the sky over it, and by the sunlit sea's light coming in
	// under the water from the mouth (its glow: the turquoise of a sea cave's water); the foam by the sky's)
	vec2 caveL = vCaveL;
	waterLight *= max( caveL.x, caveL.y * 0.55 );
	foamLight *= max( caveL.x, caveL.y * 0.3 );
	vec3 lampSum = vec3( 0.0 );
#ifdef LOCAL_LIGHTS_WATER
	// lamps and searchlights on the sea (LocalLights): their light scattered back up from inside the
	// water, on the foam, and off the surface's roughness: a pool where a beam meets the sea
	{
		vec3 llP = - vViewPosition;
		float llPY = dot( llWorldY.xyz, llP ) + llWorldY.w;
		vec3 llN = normalize( ( viewMatrix * vec4( normalize( vWaterN ), 0.0 ) ).xyz ); // (the wave's face)
		int llMany = int( llInfo.x ); // ((M22) as LocalLights' loop: not told the most there can be)
		for ( int i = 0; i < llMany; i ++ ) {

			vec3 L;
			// (a beam makes a pool; a lamp's light on the water is mostly its glints)
			vec3 lc = llIncident( i, llP, llPY, L ) * ( llDir[ i ].w > - 1.0 ? 1.0 : 0.3 );
			float up = abs( dot( L, llN ) ); // (on the wave's face; or from below, under water)
			waterLight += lc * ( 0.3 + 0.7 * up );
			foamLight += lc * up;
			lampSum += lc * up;

		}
	}
#endif
	vec3 waterBody = mix( body * waterLight, ${ rgb( 0.93, 0.96, 0.96 ) } * foamLight, foam * 0.92 ) + lampSum * 0.06 * ( 1.0 - foam );
	// ((M15) the weed: a matte surface floating on it, lit as the foam is, its tips golden, wet and dark
	// beneath; nearly all of what's seen where it lies)
	vec3 weedC = mix( ${ rgb( ...WEED.dark ) }, ${ rgb( ...WEED.gold ) }, smoothstep( 0.0, 1.0, weedTone ) );
	waterBody = mix( waterBody, weedC * foamLight * 0.8, weed * 0.95 );
	foam = max( foam, weed * 0.85 );
	diffuseColor.rgb = vec3( 0.0 );
	diffuseColor.a = clamp( max( max( cover, glow * 0.6 ), foam ), 0.0, 1.0 ) * sheetEdge;
` )
				.replace( '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = mix( roughnessFactor * mix( 1.0, 0.35, seaD.z ) * mix( 1.0, 1.6, seaD.y ) * ( 1.0 - 0.6 * waterFrontSlick ) * ( 1.0 + 0.6 * smoothstep( 11.0, 20.0, seaDetailWindSpeed ) ), 0.85, foam );' )
				.replace( '#include <normal_fragment_maps>', /* glsl */`
	// short wind ripples and capillary waves on the waves near the camera (two drifting samples),
	// calmed by the foam
	vec3 wN = normalize( vWaterN );
	float rippleDist = length( oceanLodView - vWaterL );
	// ((M16) a blow's: rougher and seen further, for what the grid's too coarse to draw of a gale's short seas. Nothing
	// on a breezy day or under)
	float rippleBlow = smoothstep( 11.0, 20.0, seaDetailWindSpeed );
	float rippleK = ( 1.0 - smoothstep( 25.0, 140.0 + 360.0 * rippleBlow, rippleDist ) ) * ( 1.0 - foam ) * ( 1.0 - whaleMk.y ) * seaD.x * ( 1.0 + 0.8 * rippleBlow );
	vec2 rs = vec2( 0.0 );
	// ((M16) not read past where they've faded out, nearly all the sea's pixels at a low angle)
	if ( rippleDist < 140.0 + 360.0 * rippleBlow ) {
		vec2 r1 = texture2D( waterRipples, vWaterL.xz * ${ RIPPLE[ 0 ] } + waterRippleAt.xy + waterTime * vec2( 0.012, 0.03 ) ).xy * 2.0 - 1.0;
		vec2 r2 = texture2D( waterRipples, vWaterL.xz * ${ RIPPLE[ 1 ] } + waterRippleAt.zw + 0.3 - waterTime * vec2( 0.02, 0.008 ) ).xy * 2.0 - 1.0;
		rs = ( r1 * 0.6 + r2 * 0.4 ) * 0.32 * rippleK;
	}
#ifndef WATER_PLAIN
	// ((M16) and the sea's rough all the way out, on the waves the grid does draw: nothing on a breezy day or under)
	if ( rippleBlow > 0.0 ) {
		vec2 gs = ( waterRough( ${ roughDir( 0 ) }, vec2( ${ g( ROUGH[ 0 ].along ) }, ${ g( ROUGH[ 0 ].across ) } ), waterRoughAt.xy, waterTime * ${ g( ROUGH[ 0 ].speed / ROUGH[ 0 ].along ) } ) * ${ g( ROUGH_SLOPE ) }
			+ waterRough( ${ roughDir( 1 ) }, vec2( ${ g( ROUGH[ 1 ].along ) }, ${ g( ROUGH[ 1 ].across ) } ), waterRoughAt.zw, waterTime * ${ g( ROUGH[ 1 ].speed / ROUGH[ 1 ].along ) } ) * ${ g( ROUGH_SLOPE ) } )
			* rippleBlow * vWaterFade * vWaterWind * ( 1.0 - foam ) * ( 1.0 - whaleMk.y ) * seaD.x * smoothstep( 30.0, 250.0, rippleDist );
		// (steep where it's steep: a sea's crests are sharp and its troughs broad, a noise's slopes all of a size, an oily swell)
		gs *= 1.0 + 2.5 * dot( gs, gs ) / ( 0.02 + length( gs ) );
		rs += gs;
	}
	// (M9) the rings where the rain lands, near the camera; and the drops beat the wind's ripples down
	// ((M10) all over the sea: a downpour flattens them as far as you see; (M14) not under the pier, the
	// boathouse or a rock's overhang)
	if ( waterRain > 0.0 ) {
		// ((M16) and in a blow its rings are torn away as they start: no neat circles on a gale's sea)
		float rainN = clamp( waterRain * 1.5, 0.0, 1.0 ) * ( 1.0 - rippleBlow );
		float rainOver = ${ cover ? 'coverHeightAt( vWater.xz )' : '-1e4' };
		${ rocks ? 'rainOver = max( rainOver, rockUndersideAt( vWater.xz ) );' : '' }
		rainN *= step( rainOver, vWater.y + 0.1 );
		rs *= 1.0 - 0.35 * rainN;
		float rainD = length( oceanLodView - vWaterL );
		if ( rainD < 45.0 && rainN > 0.0 ) {
			float rainK = ( 1.0 - smoothstep( 12.0, 45.0, rainD ) ) * ( 1.0 - foam );
			rs = rs * ( 1.0 - 0.4 * rainN * rainK ) + ( waterRainRing( vWaterL.xz, waterRingAt.xy, waterRingCells.xy, ${ RING_CELL[ 0 ] }, 1.4, 0.0, rainN ) + waterRainRing( vWaterL.xz + 0.27, waterRingAt.zw, waterRingCells.zw, ${ RING_CELL[ 1 ] }, 1.1, 3.7, rainN ) * 0.8 ) * 0.5 * rainK;
		}
	}
#endif
	vec3 nP = normalize( wN + vec3( - rs.x, 0.0, - rs.y ) );
	// ((M15) along the front's slick, glassier water: the sky in it as in a mirror)
	nP = normalize( mix( nP, vec3( 0.0, 1.0, 0.0 ), ${ g( WATER.slick.flat ) } * waterFrontSlick ) );
	nP = gl_FrontFacing ? nP : - nP;
	normal = normalize( ( viewMatrix * vec4( nP, 0.0 ) ).xyz );` )
				// (M11) a wave's face tilted toward you at a grazing angle reflects a ray that points down: on a
				// real sea it meets the sky in the next wave's face, not the dark under the horizon (as the
				// flash's lobe takes it, below)
				.replace( '#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replace( REFLECT_RAY, REFLECT_RAY + '\n\t\t\treflectVec.y = abs( reflectVec.y );' ) )
				.replace( '#include <lights_fragment_maps>', LIGHTS_MAPS )
				.replace( '#include <lights_fragment_begin>', LIGHTS_BEGIN )
				.replace( '#include <lights_fragment_end>', /* glsl */`#include <lights_fragment_end>
	// (M11) from under water, the underside's faint fill, not the sky's mirror
	if ( ! gl_FrontFacing ) reflectedLight.indirectSpecular *= waterEnvUnder;
	// ((M15) in a sea cave: the sky in it as much as there's sky over it, the sun's glint where the sun gets in)
	reflectedLight.indirectSpecular *= sqrt( caveL.x );
	reflectedLight.directSpecular *= smoothstep( 0.05, 0.4, caveL.x );
	// ((M16) a blow's sky is a sheet of cloud: no sun on its rough water to throw a glare off a whole wave's face)
	reflectedLight.directSpecular *= 1.0 - 0.9 * smoothstep( 11.0, 20.0, seaDetailWindSpeed );` )
				.replace( '#include <opaque_fragment>', /* glsl */`
#ifdef WATER_REFRACT
	if ( gl_FrontFacing ) {
		// what's under the surface seen through it where the water's own colour leaves it visible,
		// bent by the waves and ripples (more where it's deeper)
		vec2 bend = ( viewMatrix * vec4( nP - vec3( 0.0, 1.0, 0.0 ), 0.0 ) ).xy * ( 0.08 * clamp( depth * 0.5, 0.0, 1.0 ) );
		vec4 seen = texture2D( waterRefract, gl_FragCoord.xy / waterRefractSize + bend );
		// ((v2.10.0) bent onto the sky, or where the seabed's too deep to be drawn: what's straight behind instead. The sky's bright
		// haze had flecked the shallows' far edge)
		if ( seen.a > ${ g( SEEN.plain ) } && seen.a < ${ g( ( SEEN.sky + 2 ) / 3 ) } ) seen = texture2D( waterRefract, gl_FragCoord.xy / waterRefractSize );
		// ((M16) a boat, by its height in the frame's alpha (SeenInWater): as much water as is in the way along the sight line, bent
		// down at the surface, not the seabed's depth under her. The bend's less too, so she meets the surface at her waterline)
		float seenDown = seen.a < ${ g( SEEN.plain ) } ? vWater.y - ( seen.a * ${ g( SEEN.span ) } - ${ g( SEEN.base ) } ) : - 1.0;
		// (not what's over the water: past her bow, the ripples' bend catching her above it)
		if ( seenDown > - 0.02 ) {
			seenDown = max( seenDown, 0.0 );
			vec3 seenEye = normalize( vWaterL - oceanLodView );
			float seenPath = seenDown / sqrt( max( 1.0 - ( 1.0 - seenEye.y * seenEye.y ) * 0.5625, 0.04 ) );
			vec4 seenNear = texture2D( waterRefract, gl_FragCoord.xy / waterRefractSize + bend * clamp( seenPath * 0.7, 0.0, 1.0 ) );
			if ( seenNear.a < ${ g( SEEN.plain ) } ) seen = seenNear;
			seen.rgb *= exp( - ( vec3( ${ WATER.k.map( ( v ) => g( + v.toFixed( 4 ) ) ).join( ', ' ) } ) + coastal * vec3( ${ WATER.murk.map( g ).join( ', ' ) } ) ) * seenPath );
			diffuseColor.a = clamp( max( max( 1.0 - exp( - ${ g( WATER_SCATTER ) } * seenPath ), glow * 0.6 ), foam ), 0.0, 1.0 ) * sheetEdge;
			waterBody = mix( body * waterLight, ${ rgb( 0.93, 0.96, 0.96 ) } * foamLight, foam * 0.92 ) + lampSum * 0.06 * ( 1.0 - foam );
			waterBody = mix( waterBody, weedC * foamLight * 0.8, weed * 0.95 );
		}
		vec3 behind = seen.rgb;
		gl_FragColor = vec4( waterBody * diffuseColor.a + totalSpecular * ( 1.0 - foam * 0.8 ) * sheetEdge + behind * ( 1.0 - diffuseColor.a ), 1.0 );
	} else
#endif
	// premultiplied: the water's own light by its opacity, reflections in full (less on foam)
	gl_FragColor = vec4( waterBody * diffuseColor.a + totalSpecular * ( 1.0 - foam * 0.8 ) * sheetEdge, diffuseColor.a );
	// (M10) lightning in the reflections: the panorama the sea reflects is made over seconds and never
	// has the flash, so its lobe about the strike (as the sky draws it) is added off the surface here
	if ( waterFlash.w > 0.0 && gl_FrontFacing ) {
		vec3 vd = normalize( vWaterL - oceanLodView ), rd = reflect( vd, nP );
		rd.y = abs( rd.y );
		float fres = 0.02 + 0.98 * pow( 1.0 - max( dot( - vd, nP ), 0.0 ), 5.0 );
		float lobe = exp( ( dot( normalize( rd ), waterFlash.xyz ) - 1.0 ) * waterFlashShape.x );
		gl_FragColor.rgb += ${ rgb( 0.82, 0.86, 1.0 ) } * waterFlash.w * ( 2.5 * lobe + 0.2 * ( 1.0 - waterFlashShape.z ) ) * fres * waterSkyExposure * ( 1.0 - foam * 0.8 ) * sheetEdge;
	}
#ifndef WATER_PLAIN
	// ((M20) The moon in the sea, from moonrise, at dusk too: the panorama the sea reflects has no disc in it. Its disc's light
	// off the facets tilted to send it to you, at the slopes it takes (Cox and Munk's glitter: its light times the facets'
	// slopes' density there, over 4 cos( the view's angle ) cos^4( the facet's tilt )), the drawn waves and ripples in the
	// normal it's tilted from and the rest of Cox and Munk's slopes in the density; the facets hidden behind the waves before
	// them taken out (Smith's); never more than a mirror sends of it, its disc's own brightness)
	if ( waterMoon.w > 0.0 && gl_FrontFacing ) {
		vec3 mv = normalize( oceanLodView - vWaterL ), mh = normalize( waterMoon.xyz + mv );
		vec3 mT = vec3( waterMoonSlope.z, 0.0, waterMoonSlope.w );
		mT = normalize( mT - nP * dot( mT, nP ) );
		vec3 mB = cross( nP, mT );
		float mc = max( dot( mh, nP ), 1e-3 );
		vec2 ms = vec2( dot( mh, mT ), dot( mh, mB ) ) / mc;
		float mp = exp( - 0.5 * ( ms.x * ms.x / waterMoonSlope.x + ms.y * ms.y / waterMoonSlope.y ) ) / ( 6.2832 * sqrt( waterMoonSlope.x * waterMoonSlope.y ) );
		float mvn = max( dot( mv, nP ), 0.0 ), mln = max( dot( waterMoon.xyz, nP ), 0.0 ), sg = sqrt( 0.5 * ( waterMoonSlope.x + waterMoonSlope.y ) );
		float mG = mvn > 0.0 && mln > 0.0 ? 1.0 / ( 1.0 + waterMoonLambda( mvn, sg ) + waterMoonLambda( mln, sg ) ) : 0.0;
		float mf = 0.02 + 0.98 * pow( 1.0 - max( dot( mv, mh ), 0.0 ), 5.0 );
		float mk = min( mp * mG / ( 4.0 * max( mvn, 0.02 ) * mc * mc * mc * mc ), waterMoon.w );
		vec3 mg = waterMoonLight.rgb * mf * mk;
		// ((M20) under high's bloom, its colour kept: MOON_CAP)
		mg *= min( 1.0, waterMoonCap / max( dot( mg, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-6 ) );
		gl_FragColor.rgb += mg * ( 1.0 - foam * 0.8 ) * sheetEdge;
	}
#endif` )
				.replace( '#include <premultiplied_alpha_fragment>', '' );
			shader.fragmentShader = shader.fragmentShader.replace( 'uniform float waterTime;', 'uniform float waterTime;\nuniform float waterSeaLevel_;\nuniform float waterEnvUnder;' );
			shader.uniforms.waterSeaLevel_ = G.seaLevel;

		};

		// ((v2.1.5) the plain sea: the same material, its shader with less in it, for the load and the frames until full())
		if ( plain ) {

			const p = this.plainMaterial = mat.clone();
			p.defines = { ...mat.defines, WATER_PLAIN: '' };
			p.uniformsGroups = mat.uniformsGroups;
			p.onBeforeCompile = mat.onBeforeCompile;
			p.forceSinglePass = true;

		}

		this.mesh = new THREE.Mesh( this.lod.geometry, this.plainMaterial || mat );
		this.mesh.name = 'Water';
		this.mesh.frustumCulled = false;
		this.mesh.renderOrder = 1;
		scene.add( this.mesh );
		if ( this.refract ) {

			// ((v2.10.0) the frame has several samples a pixel (PostChain), which a texture can't be copied from: they're averaged into it)
			const to = this._refractTarget = new THREE.WebGLRenderTarget( 1, 1, { type: THREE.HalfFloatType, depthBuffer: false } ); // (as the frame: PostChain)
			to.texture.name = 'Water.refract';
			uniforms.waterRefract.value = to.texture;
			this.mesh.onBeforeRender = ( renderer ) => {

				// (only from the post chain's buffer: never the screen's)
				const rt = renderer.getRenderTarget();
				if ( ! rt ) return;
				if ( to.width !== rt.width || to.height !== rt.height ) to.setSize( rt.width, rt.height );
				renderer.initRenderTarget( to );
				const gl = renderer.getContext(), state = renderer.state, w = rt.width, h = rt.height;
				const from = renderer.properties.get( rt ), drawn = from.__webglMultisampledFramebuffer || from.__webglFramebuffer;
				state.bindFramebuffer( gl.READ_FRAMEBUFFER, drawn );
				state.bindFramebuffer( gl.DRAW_FRAMEBUFFER, renderer.properties.get( to ).__webglFramebuffer );
				gl.blitFramebuffer( 0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST );
				state.bindFramebuffer( gl.READ_FRAMEBUFFER, null );
				state.bindFramebuffer( gl.DRAW_FRAMEBUFFER, drawn );
				uniforms.waterRefractSize.value.set( w, h );

			};

		}

	}

	// ((v2.1.5) the whole sea for the plain one it loaded with: its shader made already (App.fullSea))
	full() {

		if ( ! this.plainMaterial ) return;
		this.mesh.material = this.material;
		this.plainMaterial.dispose();
		this.plainMaterial = null;

	}

	// (M15) what's found out there (game/Finds.js' findsAbout): the weedlines nearest the camera, as many as
	// the tier draws, and the bait's boils, about the sea's origin (its origin as update() left it). Only those
	// nearer than `seen` (m: where the fog has the sea whole): every pixel of the sea looks at every one it's given,
	// and they were nearly half its cost in open water on a phone (step 20)
	setFinds( finds, camera, seen = Infinity ) {

		const F = this._finds, O = this.lod.origin, c = camera.position, near = F.near;
		near.length = 0;
		// ((M16) nor any wholly behind you: every pixel looks at each it's given)
		const f = camera.getWorldDirection ? camera.getWorldDirection( _look ) : _look.set( 0, 0, 0 ), down = - c.y * f.y;
		for ( const w of finds.weed ) {

			const reach = w.width * 2.5 + WEED.edge * 2;
			if ( ( w.x0 - c.x ) * f.x + ( w.z0 - c.z ) * f.z + down < - reach && ( w.x1 - c.x ) * f.x + ( w.z1 - c.z ) * f.z + down < - reach ) continue;
			const ex = w.x1 - w.x0, ez = w.z1 - w.z0, L2 = ex * ex + ez * ez || 1;
			const t = Math.min( 1, Math.max( 0, ( ( c.x - w.x0 ) * ex + ( c.z - w.z0 ) * ez ) / L2 ) );
			const d = Math.hypot( c.x - w.x0 - ex * t, c.z - w.z0 - ez * t );
			if ( d < seen + w.width ) near.push( { w, d } );

		}

		near.sort( ( a, b ) => a.d - b.d );
		const n = Math.min( near.length, F.max ), W = F.weed.value;
		for ( let i = 0; i < n; i ++ ) {

			const w = near[ i ].w;
			// (where it starts, which way it runs and how long it is: for each pixel not to work them out)
			const ex = w.x1 - w.x0, ez = w.z1 - w.z0, L = Math.hypot( ex, ez ), k = 1 / Math.max( L, 1e-3 );
			W[ 2 * i ].set( w.x0 - O.x, w.z0 - O.z, ex * k, ez * k );
			W[ 2 * i + 1 ].set( w.width, w.life, ( ( ( w.n % 997 ) + 997 ) % 997 ) * 0.731, L );

		}

		F.weedCount.value = n;
		const B = F.boil.value;
		let m = 0;
		for ( const b of finds.bait ) if ( m < B.length && Math.hypot( b.x - c.x, b.z - c.z ) < seen + b.r ) B[ m ++ ].set( b.x - O.x, b.z - O.z, b.r, b.life );
		F.boilCount.value = m;

	}

	update( camera ) {

		this.lod.update( camera );
		// ((M15) drawn where its origin is; the ripples' offsets for it, as their textures repeat)
		const O = this.lod.origin;
		this.mesh.position.copy( O );
		const fr = ( v ) => v - Math.floor( v );
		this.rippleAt.value.set( fr( O.x * RIPPLE[ 0 ] ), fr( O.z * RIPPLE[ 0 ] ), fr( O.x * RIPPLE[ 1 ] ), fr( O.z * RIPPLE[ 1 ] ) );
		// ((M16) a blow's rough water, the same in the wind's frame)
		const rwd = G.windDir.value;
		ROUGH.forEach( ( R, i ) => {

			const c = Math.cos( R.turn ), n = Math.sin( R.turn ), dx = c * rwd.x - n * rwd.y, dz = n * rwd.x + c * rwd.y;
			this.roughAt.value.setComponent( i * 2, fr( ( O.x * dx + O.z * dz ) / R.along ) );
			this.roughAt.value.setComponent( i * 2 + 1, fr( ( - O.x * dz + O.z * dx ) / R.across ) );

		} );
		const [ a, b ] = RING_CELL;
		this.ringAt.value.set( fr( O.x / a ) * a, fr( O.z / a ) * a, fr( O.x / b ) * b, fr( O.z / b ) * b );
		this.ringCells.value.set( Math.floor( O.x / a ), Math.floor( O.z / a ), Math.floor( O.x / b ), Math.floor( O.z / b ) );
		// (the whitecaps' crests and cells at it, and the foam's noises' keys; (M15) the spume drifting down the
		// wind as fast as it did, half the gusts' pace)
		this.marble.spume += 0.35 * G.windSpeed.value * G.dt.value;
		this.whitecaps.place( O.x, O.z );
		if ( this.wakes ) this.wakes.place( O ); // ((M17) the wakes' far arms, about it)
		foamKeys( O, this.marble, G.windDir.value, camera.position, this.keys );
		// (M11) the sky it reflects, as the scene's environment is (made once, refreshed in place); its
		// underside at the scene's fill
		const env = this.scene.environment;
		if ( this.material.envMap !== env ) this.material.envMap = env;
		if ( this.plainMaterial ) this.plainMaterial.envMap = env;
		this.envUnder.value = this.scene.environmentIntensity / REFLECT;
		// ((M20) the moon's glint's slopes, by the wind: MOON_SLOPE)
		const U = G.windSpeed.value, M = MOON_SLOPE;
		this.moonSlope.value.set( M.up * U * M.k + 1e-5, ( M.cross0 + M.cross * U ) * M.k + 1e-5, rwd.x, rwd.y );
		this.moonCap.value = Number.isFinite( this.bloomThreshold ) ? MOON_CAP.share * this.bloomThreshold : 1e4; // ((1e4: past any glint's
		// few thousand, and within a phone's half floats)

	}

}
