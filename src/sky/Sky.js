import * as THREE from '../engine/index.js';
import { G } from '../core/Globals.js';
import { Atmosphere, ATMOSPHERE_GLSL, SUN_ANGULAR_RADIUS, SUN_ILLUMINANCE, f } from './Atmosphere.js';
import { SkyProClouds, CLOUDS_GLSL, CB, CLOUD_MELT } from './SkyProClouds.js';
import { Environment } from './Environment.js';
import { moonSky, moonLight, phaseLight, FULL_HIGH, MOON as MOON_FIGURES } from './Moon.js';
import { SunLight } from 'three/addons/lights/SunLight.js';
import { SEEN } from '../materials/SeenInWater.js';

const col = ( c ) => `vec3( ${ f( c.r ) }, ${ f( c.g ) }, ${ f( c.b ) } )`;

// The sky and the light it gives: Tidewater's physically based atmosphere (Hillaire 2020 LUTs) with
// the sun disk, stars, moon and moonlit sky, composited with sky-pro's volumetric cumulus and
// Tidewater's cirrus veil; the sun or the moon as the key light, a hemisphere light for the sky's
// fill, and a prefiltered environment map of the sky for reflections. Tidewater's auto exposure is
// stood in for by an eye adaptation of the sky alone (`adaptation`: up to 6x at dusk and at night).
//
// The sky is drawn on a box around the camera at the far plane, after the opaque objects (only the
// pixels they leave are shaded). Its radiance is in Tidewater's units (the sun's illuminance is 11),
// which with Tidewater's exposure (0.55, ACES) gives its deep blue zenith and bright cumulus. The
// lights keep this game's own levels (`levels`): the atmosphere gives their colour and how they
// change over the day (the sun's transmittance, the sky's irradiance) on the CPU, without reading
// anything back from the GPU.
//
// GLSL of the sky (main view and environment variants):
//   vec3 skySunDisk( vec3 dir )        sun disk radiance (atmospheric transmittance included)
//   vec3 skyStars( vec3 dir )
//   vec4 skyMoon( vec3 dir )           (M17) the moon's disc: its light, and how much of the sky it hides
//   vec3 skyMoonSky( vec3 dir )        faint moonlit sky + aureole, (M17) and the moonless night's own
//   vec3 skyBackground( vec3 dir, float starK )   everything behind the clouds but the disks
//
// (M17) The moon (docs/m17/moon.md; Moon.js): where its phase puts it, lit to its phase from the sun's side (the
// Lommel-Seeliger law the moon's surface follows, flat to its limb at full, and its opposition surge), its seas
// darker, earthshine on the rest; and the night's light by it. The night's brightness is drawn as a dark-adapted eye
// sees it, as the cube root of the real light (Stevens' power law for brightness): the full moon high is the night as
// it always was here, a moonless night's 0.002 lux about a fifth as bright, its stars down to magnitude 6.5 and the
// Milky Way out, where under a full moon they're lost to 5.

const STAR_CELLS = 160; // cells per half cube face (one star candidate per cell, ~9 px at 25 px/deg)
const STAR_SIGMA = 0.1; // star PSF (cells, ~1 px)
const MW = new THREE.Vector3( 0.3, 0.2, 1 ).normalize(); // pole of the Milky Way band
// reflections spread point sources over rough water: only a trace of the stars survives
const STAR_REFLECTION = 0.08;

const _up = new THREE.Vector3( 0, 1, 0 );
// (M19) the stars and the Milky Way turn with the sky (stream CHECKS: docs/m19/checks.md; M17 left them still): about the celestial
// pole, at the island's latitude in the north, once a sidereal day, so a degree a day ahead of the sun. skyCelestial takes a
// direction in the world to the sky's own frame, where each star's place is fixed (the sky's azimuth undone first)
const SIDEREAL = 366.2422 / 365.2422, POLE_LAT = 24 * Math.PI / 180;
const _pole = new THREE.Vector3(), _m4 = new THREE.Matrix4(), _m4b = new THREE.Matrix4();
const _origin = new THREE.Vector3();
const _anchor = new THREE.Vector3(), _fwd = new THREE.Vector3(), _u = new THREE.Vector3(), _v = new THREE.Vector3();
const _c = new THREE.Color();
const _tint = new THREE.Color();
const MOON = new THREE.Color( 0.55, 0.65, 1.0 );
const FOG_DISTANCE = { low: [ 250, 1600 ], mid: [ 400, 3000 ], high: [ 600, 5000 ] };
// (Salt Life) under a grey sky (overcast 1) the sun's direct light falls to this share of a clear day's;
// on high the clouds' shadow map already dims it where they are, so less is taken off here
const UNDER_CLOUD = { low: 0.3, mid: 0.3, high: 0.7 };
// (M13) the depth of a hurricane's rain and spray looked up through to its cloud (m: its base is low)
const MURK_DEPTH = 300;
// the environment: cube size, s between refreshes for the drifting clouds (low: when the sun moves)
const ENV = { low: { size: 64, interval: 60 }, mid: { size: 128, interval: 10 }, high: { size: 128, interval: 4 } };
// Tidewater's night (its units): the moon's light on the clouds and the night sky's ambient, the
// moonlit sky at the horizon (skyMoonSky)
const NIGHT_LIGHT = new THREE.Color( 0.6, 0.7, 1.0 );
// ((M17) the moonlit sky's colour (skyMoonSky's, its horizon's MOON_SKY with the aureole), at the full moon high; and a
// moonless night's own, starlight and airglow, greyer (the dark-adapted eye sees little colour in it))
const MOONLIT = new THREE.Color( 0.005, 0.0068, 0.0105 );
const MOON_SKY = MOONLIT.clone().multiplyScalar( 2.2 );
const NIGHT_GLOW = new THREE.Color( 0.0058, 0.0066, 0.0082 );
// (M17) the night's light at the full moon high (Moon.FULL_HIGH): the moon's (the key) square to it, and all of it on
// level ground with the sky's fill (as this game's night always was: 0.25 at 60 degrees up, and levels.sky's 0.65)
const KEY_FULL = 0.25;
const TOTAL_FULL = KEY_FULL * Math.sin( Math.PI / 3 ) + 0.25 * 0.65;
// (M17) the moon's disc: its highlands' brightness, by day as the full moon really is against the day's sky (the sky's
// units: the full moon's 0.31 lux above the air over its disc, its seas darker), at night as the photographs of it show
// it, its highlands near white and its seas plain; and its seas' albedo, of the highlands' (0.05 to 0.10 against 0.11 to
// 0.18: the darkest seas a third of the brightest highlands; as dark as the photographs show them, through the tone
// mapping's shoulder)
const MOON_RADIANCE = 0.5, MOON_NIGHT = 0.22;
const MARE = 0.3;
// ((M20) the disc's albedo on average, as skyMoon draws it: its seas, MARE of the highlands', 31% of the near side
// (derived), for its light in the sea: WaterSurface's glint)
const MOON_ALBEDO = 1 - ( 1 - MARE ) * 0.31;
// its seas, as they lie on its near side (selenographic latitude, longitude east, radius: degrees, a degree 30.3 km;
// after the IAU's centres and diameters, the big irregular ones as several, laid over the full moon's photograph), their
// edges broken in the shader
const MARIA = [
	[ 45, - 45, 12 ], [ 35, - 58, 14 ], [ 20, - 60, 15 ], [ 5, - 55, 14 ], [ - 5, - 45, 10 ], [ 54, - 46, 8 ], // Procellarum, Roris
	[ 33, - 16, 19 ], [ 45, - 32, 6 ], // Imbrium, Iridum
	[ 56, - 25, 7 ], [ 58, - 5, 6 ], [ 56, 18, 6 ], [ 55, 35, 5 ], // Frigoris
	[ 28, 17.5, 11.5 ], // Serenitatis
	[ 8.5, 31.4, 14 ], [ 15, 22, 7 ], // Tranquillitatis
	[ 13, 4, 4.5 ], [ 2, 2, 4 ], [ 11, - 9, 5 ], // Vaporum, Sinus Medii, Sinus Aestuum
	[ 8, - 31, 8 ], [ - 10, - 23, 6 ], [ - 21, - 16, 11 ], // Insularum, Cognitum, Nubium
	[ - 24, - 39, 6.5 ], // Humorum
	[ 17, 59, 9 ], // Crisium
	[ - 2, 52, 8 ], [ - 12, 50, 7.5 ], // Fecunditatis
	[ - 15, 35, 5.5 ], // Nectaris
	[ - 45, 85, 8 ], // Australe, on the limb
];
const MARIA_GLSL = MARIA.map( ( [ la, lo, r ] ) => {

	const a = la * Math.PI / 180, o = lo * Math.PI / 180;
	// (each a little past its outline: the noise takes its edge in)
	return `vec4( ${ f( Math.cos( a ) * Math.sin( o ) ) }, ${ f( Math.sin( a ) ) }, ${ f( Math.cos( a ) * Math.cos( o ) ) }, ${ f( Math.cos( r * 1.15 * Math.PI / 180 ) ) } )`;

} ).join( ', ' );
// Tycho, the bright young crater whose rays light the southern highlands at full
const TYCHO = ( () => {

	const a = - 43.3 * Math.PI / 180, o = - 11.4 * Math.PI / 180;
	return [ Math.cos( a ) * Math.sin( o ), Math.sin( a ), Math.cos( a ) * Math.cos( o ) ].map( f ).join( ', ' );

} )();
// (M17) the night sky's brightness and the faintest stars seen in it: a natural starlit night's (21.4 to 21.9 mag /
// arcsec^2: Hänel et al. 2018), the naked eye's limiting magnitude by it (Crumey 2014, as Hänel et al. give it, F 1.4:
// 6.5 dark, 5.1 under a full moon), the Milky Way out where the sky's as dark as this (seen at about 19.8 in a partial
// eclipse's: Project Nightflight; its bulge 20.5 to 21.0: Roach and Gordon 1973)
const DARK_SKY = 21.7;
const limitingMag = ( sb ) => 0.426 * sb - 2.365 - 2.5 * Math.log10( 1.4 );
const MILKY_WAY = [ 19.8, 21.3 ];
// (M9) a flash's radiance on the clouds (the sky's units), and the light it throws on the island (of the
// sky fill's level: a strike a few km off lights the land about as a dull day does)
const FLASH = 0.5;
const FLASH_FILL = 5;
const FLASH_LIGHT = new THREE.Color( 0.8, 0.85, 1.0 );
// (M12) a storm on the horizon lights the island from its side (flashLight), as much as its lit cloud does
// as the sky draws it: its brightness over the sky it covers (as wide as its glow, up to this share of its
// top on average, this much of that filled, lumpy as it is), against the sky's own over the whole dome
// (the horizon's brightness, this much of it on average)
const TOWER_BODY = 0.7;
const TOWER_FILL = 0.8;
const SKY_MEAN = 0.7;
const _flashSky = new THREE.Color();
// (M9) of the sun's light rain's deck takes, the share it scatters down as the sky's light
const DECK_DIFFUSE = 0.5;
// (M11) the showers' curtains in the distance (setCurtains): how many are drawn at most (by tier: the
// nearest), how thick a shaft is (per m through it at full rain), how high it reaches ((M14) the cloud's
// base: each shower's own cloud towers over it, from there; the shaft fades into it over the last `CURTAIN_FADE`
// of the way), how far beyond its edge one comes in (m: you're in the rain nearer), how far off it goes (m,
// faded over the last stretch: (M14) as far as its tower's seen), and how far a shaft leans with the wind
// (m across for each m down, at a gale's wind)
const CURTAINS = { low: 6, mid: 12, high: 12 };
const CURTAIN_MAX = 12;
const CURTAIN_DENSITY = 5e-4;
const CURTAIN_FADE = 0.3;
const CURTAIN_NEAR = [ 2000, 5000 ];
const CURTAIN_FAR = [ 30000, 40000 ];
const CURTAIN_LEAN = 0.35;

// (v2.10.0) the frame's alpha the dome leaves: on high the sea tells the sky in its copy of the frame by it (SeenInWater); 1 below,
// where the frame's the canvas and its alpha shows the page
const SEEN_AT = 'SKY_SEEN';

const SKY_VERTEX = /* glsl */`
varying vec3 vSkyDir;
void main() {
	vSkyDir = position;
	// a direction at infinity: the camera's rotation only, at the far plane
	vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 );
	gl_Position = vec4( p.xy, p.w * 0.999999, p.w );
}
`;

const SKY_FRAGMENT = ATMOSPHERE_GLSL + CLOUDS_GLSL + /* glsl */`
uniform vec3 skyMoonDir;
uniform vec3 skyMoonNorth; // (M17) its north pole's way on the sky
uniform vec4 skyMoonFace; // (M17) its highlands' light where the sun's square on them, its earthshine, its radius (rad)
uniform vec4 skyNightLight; // (M17) the moonlit sky's level, the moonless night's, the Milky Way's, the faintest stars' magnitude + 1
uniform float skySunDiskIntensity;
uniform float skyStarIntensity;
uniform mat3 skyCelestial; // (M19) the world's directions to the turning sky's
uniform float skyNight;
uniform float skyUnderwater;
uniform vec3 skyFogColor;
uniform vec4 skyGrey; // (Salt Life) the horizon under a grey sky: ( its radiance, how much )
uniform float skyMurk; // (M13) how much of the sky's lost in a hurricane's rain and spray (0..1)
uniform vec4 skyFlash; // (M9) lightning: ( toward the strike, how bright )
uniform vec4 skyFlashShape; // (M12) its glow's tightness, its storm's top (tan), how far a storm of its own
uniform vec4 skyFlash2; // (M14) the next brightest flash, at the same time: as skyFlash
uniform vec4 skyFlashShape2; // (M14) and its shape
uniform vec3 skyFlashColor;
uniform float skyTime;
uniform float skyExposure;
uniform vec4 skyCurtains[ ${ CURTAIN_MAX } ]; // (M11) the showers' curtains: ( x, z from the camera, radius (m), strength )
uniform int skyCurtainCount;
uniform vec4 skyCurtainInfo; // ( how high the shafts reach (m), the camera's height (m), the shafts' lean (x, z) )
varying vec3 vSkyDir;

float skySmooth( float e0, float e1, float x ) {
	// smoothstep for either order of the edges (GLSL's is undefined for e0 >= e1)
	float t = clamp( ( x - e0 ) / ( e1 - e0 ), 0.0, 1.0 );
	return t * t * ( 3.0 - 2.0 * t );
}

// hash without sine (D. Hoskins): keeps full precision for large integer coordinates
float skyHash13( vec3 p ) {
	vec3 p3 = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) );
	p3 += dot( p3, p3.yzx + 33.33 );
	return fract( ( p3.x + p3.y ) * p3.z );
}

// Sun disk radiance along dir (already includes atmospheric transmittance).
vec3 skySunDisk( vec3 dir ) {
	float cosA = dot( dir, atmoSunDir ); // the real sun (the key light is the moon at night)
	float ang = acos( clamp( cosA, -1.0, 1.0 ) );
	float r = ang / ${ f( SUN_ANGULAR_RADIUS ) };
	float mask = skySmooth( 1.0, 0.9, r );
	float mu = sqrt( max( 1.0 - r * r, 0.0 ) );
	float limb = 1.0 - 0.6 * ( 1.0 - mu );
	vec3 T = atmosphereTransmittanceToSpace( dir );
	// physically the disk radiance is E / solid angle (~1.6e5); clamp for fp16 targets
	return T * mask * limb * 2500.0 * skySunDiskIntensity * smoothstep( -0.02, 0.0, dir.y );
}

// Stars: one candidate per cell of a cube-face grid, jittered inside it, with a power law
// magnitude distribution (few bright stars, many faint ones), denser along the Milky Way. They
// come out after civil twilight: the brightest first, the faintest once the sky is fully dark.
vec3 skyStars( vec3 dir ) {
	// ((M19) on the turning sky: its stars where they are tonight, the horizon's light and the twinkle by where you look)
	vec3 cd = skyCelestial * dir;
	// cube face coordinates
	vec3 a = abs( cd );
	bool onX = a.x > a.y && a.x > a.z;
	bool onY = a.y > a.z;
	float face = onX ? sign( cd.x ) + 2.0 : ( onY ? sign( cd.y ) + 5.0 : sign( cd.z ) + 8.0 );
	vec2 uv = ( onX ? cd.yz / a.x : ( onY ? cd.xz / a.y : cd.xy / a.z ) ) * ${ f( STAR_CELLS ) };
	vec3 cell = vec3( floor( uv ), face );
	float h = skyHash13( cell );
	float bx = dot( cd, vec3( ${ f( MW.x ) }, ${ f( MW.y ) }, ${ f( MW.z ) } ) ) * 4.0;
	float band = exp( - bx * bx );
	// the cell holds a star with probability P (higher along the Milky Way); an independent
	// uniform u ranks its brightness: N( < m ) ~ 10^( m / 2 ), brightest about magnitude -1
	bool has = h < band * 0.035 + 0.025;
	float uc = max( skyHash13( cell + 7.7 ), 2e-4 );
	float m = log2( uc ) * 0.602 + 6.5;
	// limiting magnitude: -1 when the sun is 6 deg below the horizon, 6.5 below 16 deg ((M17) on a moonless night; under a
	// full moon about 5)
	float dark = 1.0 - smoothstep( -0.28, -0.1, atmoSunDir.y );
	float vis = smoothstep( m - 0.6, m + 0.6, dark * skyNightLight.w - 1.0 ) * ( has ? 1.0 : 0.0 );
	// angular distance to the star (isotropic whatever the cube face distortion), in cells
	vec2 sp = ( floor( uv ) + vec2( skyHash13( cell + 3.1 ), skyHash13( cell + 5.7 ) ) * 0.4 + 0.3 ) / ${ f( STAR_CELLS ) };
	vec3 sdir = normalize( onX ? vec3( sign( cd.x ), sp ) : ( onY ? vec3( sp.x, sign( cd.y ), sp.y ) : vec3( sp, sign( cd.z ) ) ) );
	float d = length( cd - sdir ) * ${ f( STAR_CELLS ) };
	// flux relative to a magnitude 6.5 star; bright stars look bigger (glare), not just clipped
	float flux = pow( uc, -0.8 );
	float size = log2( flux ) * 0.08 + 1.0;
	float psf = exp( d * d / ( size * size ) * ${ f( - 0.5 / ( STAR_SIGMA * STAR_SIGMA ) ) } ) / ( size * size );
	// subtle scintillation, stronger low in the sky
	float tw = sin( skyTime * ( skyHash13( cell + 13.3 ) * 9.0 + 5.0 ) + h * 60.0 ) * mix( 0.18, 0.06, clamp( dir.y * 2.0, 0.0, 1.0 ) ) + 1.0;
	vec3 col = mix( vec3( 1.0, 0.8, 0.6 ), vec3( 0.75, 0.85, 1.0 ), skyHash13( cell + 17.0 ) ) * 0.5 + 0.5;
	vec3 star = col * ( psf * flux * vis * tw * 0.0075 );
	// diffuse glow of the Milky Way ((M17) lost in a moonlit sky)
	vec3 glow = vec3( 0.55, 0.6, 0.75 ) * ( band * dark * 0.0035 * skyNightLight.z );
	// atmospheric extinction toward the horizon
	return ( star + glow ) * skyStarIntensity * smoothstep( 0.0, 0.2, dir.y );
}

// Faint blue-grey moonlit sky (a little brighter toward the horizon) and the moon's aureole.
// Physically dim: about the level of the night ambient light. ((M17) As bright as the moon's light makes it, and with
// none, the night's own, starlight and airglow, a little brighter toward the horizon too)
vec3 skyMoonSky( vec3 dir ) {
	float cosA = dot( dir, skyMoonDir );
	float ang = acos( clamp( cosA, -1.0, 1.0 ) );
	float aureole = exp( ang * -14.0 ) * 2.4 + exp( ang * -2.5 ) * 0.9;
	float grad = mix( 1.7, 1.0, clamp( dir.y * 3.0, 0.0, 1.0 ) );
	return ( ${ col( MOONLIT ) } * ( grad + aureole ) * skyNightLight.x + ${ col( NIGHT_GLOW ) } * grad * skyNightLight.y ) * skyNight;
}

// Everything behind the clouds except the sun and moon disks. The night terms are only
// evaluated at night.
vec3 skyBackground( vec3 dir, float starK ) {
	vec3 L = atmosphereSkyLuminance( dir );
	if ( skyStarIntensity > 0.001 ) {
		L += skyMoonSky( dir ) + skyStars( dir ) * starK;
	}
	return L;
}

#ifndef SKY_ENVIRONMENT
// (M11) the showers' curtains in the distance: each a shaft of rain from the sea up into the haze under
// the cloud, leaning with the wind (lower down, carried further), in streaks drifting down. Seen along
// dir: the light through them (the sky behind, a veil darker; silver toward the sun), and how much they
// hide
float skyCurtainNoise( vec2 p ) {
	vec2 i = floor( p ), t = fract( p );
	t = t * t * ( 3.0 - 2.0 * t );
	float a = skyHash13( vec3( i, 3.0 ) ), b = skyHash13( vec3( i + vec2( 1.0, 0.0 ), 3.0 ) );
	float c = skyHash13( vec3( i + vec2( 0.0, 1.0 ), 3.0 ) ), d = skyHash13( vec3( i + vec2( 1.0, 1.0 ), 3.0 ) );
	return mix( mix( a, b, t.x ), mix( c, d, t.x ), t.y );
}

// (M17) The moon's disc along dir: its light (through the air, as the sun's), and how much of the sky behind it it hides
// (the stars). On its sphere, s: east (toward Mare Crisium, the sky's west), north, toward us. Lit by the sun's side to
// the Lommel-Seeliger law (2 mu0 / ( mu0 + mu ): flat to the limb at full, darkening to the terminator), its seas
// darker and their edges broken, Tycho bright; the earthshine even over it all. A loop over the seas (GLSL inlines every
// call: one place, not one a sea). ((M17) SKY_NO_MOON: none, the dome's program while loading on a device that draws on
// its CPU: Sky's holdMoon)
#ifdef SKY_NO_MOON
vec4 skyMoon( vec3 dir ) { return vec4( 0.0 ); }
#else
const vec4 SKY_MARIA[ ${ MARIA.length } ] = vec4[]( ${ MARIA_GLSL } );
vec4 skyMoon( vec3 dir ) {
	vec3 east = cross( skyMoonDir, skyMoonNorth );
	vec2 q = vec2( dot( dir, east ), dot( dir, skyMoonNorth ) ) / skyMoonFace.z;
	float r = length( q ), aa = fwidth( r ) + 0.01;
	if ( r > 1.0 + aa || dot( dir, skyMoonDir ) < 0.0 ) return vec4( 0.0 );
	float z = sqrt( max( 1.0 - r * r, 0.0 ) );
	vec3 s = vec3( q, z );
	float mu0 = dot( east * q.x + skyMoonNorth * q.y - skyMoonDir * z, atmoSunDir );
	// (and its craters' and mountains' shadows near the terminator, its edge ragged with them)
	float lit = mu0 > 0.0 ? 2.0 * mu0 / ( mu0 + z + 1e-3 ) : 0.0;
	lit *= smoothstep( 0.0, 0.22, mu0 + ( skyCurtainNoise( q * 23.0 + 7.0 ) - 0.5 ) * 0.08 );
	// (the seas as one field, each 1 at its middle and 0 at its edge, added: where they overlap they run together, as the
	// seas do; their edges broken inward by the noise, never past their outlines)
	float field = 0.0;
	for ( int i = 0; i < ${ MARIA.length }; i ++ ) {
		vec4 m = SKY_MARIA[ i ];
		field += max( ( dot( s, m.xyz ) - m.w ) / ( 1.0 - m.w ), 0.0 );
	}
	float wob = skyCurtainNoise( q * 3.1 + 17.0 ) * 0.25 + skyCurtainNoise( q * 7.3 + 5.0 ) * 0.4 + skyCurtainNoise( q * 16.0 + 41.0 ) * 0.35;
	float sea = smoothstep( 0.06, 0.22, field - wob * 0.65 * smoothstep( 0.0, 0.7, field ) );
	// (each sea's own darker and lighter lava; the highlands' craters, finer)
	sea *= 0.75 + 0.45 * skyCurtainNoise( q * 6.3 + 29.0 );
	float albedo = ( 1.0 - ${ f( 1 - MARE ) } * min( sea, 1.0 ) ) * ( 0.9 + 0.2 * skyCurtainNoise( q * 19.0 ) );
	albedo += 0.5 * smoothstep( 0.9994, 0.99995, dot( s, vec3( ${ TYCHO } ) ) );
	float mask = 1.0 - smoothstep( 1.0 - aa, 1.0 + aa, r );
	vec3 L = vec3( 1.0, 0.97, 0.92 ) * albedo * ( lit * skyMoonFace.x + skyMoonFace.y ) * atmosphereTransmittanceToSpace( dir );
	mask *= smoothstep( -0.01, 0.01, dir.y );
	return vec4( L * mask, mask );
}
#endif

vec4 skyCurtain( vec3 dir, vec3 behind ) {
	float hl = length( dir.xz );
	float top = skyCurtainInfo.x, camY = skyCurtainInfo.y;
	// (none overhead, or above their tops as near as one can be)
	if ( skyCurtainCount == 0 || hl < 0.05 || camY + ${ f( CURTAIN_NEAR[ 0 ] ) } * dir.y / hl > top ) return vec4( 0.0 );
	vec2 d2 = dir.xz / hl;
	float tanE = dir.y / hl, tau = 0.0;
	for ( int i = 0; i < ${ CURTAIN_MAX }; i ++ ) {
		if ( i >= skyCurtainCount ) break;
		vec4 c = skyCurtains[ i ];
		// (where the ray passes it, and how high it is there)
		float s = dot( c.xy, d2 );
		if ( s <= 0.0 ) continue;
		float y = camY + s * tanE;
		if ( y > top ) continue;
		vec2 axis = c.xy + skyCurtainInfo.zw * ( top - max( y, 0.0 ) );
		float b = d2.x * axis.y - d2.y * axis.x;
		float q = b / c.z;
		if ( abs( q ) >= 1.0 ) continue;
		// (as far as the ray goes through it, nearly as thick at its edge as its middle: an edge that shows)
		vec2 fall = vec2( b + float( i ) * 2281.0, y + skyTime * 9.0 );
		float streak = 0.35 + 0.4 * skyCurtainNoise( fall * vec2( 0.012, 0.0009 ) ) + 0.25 * skyCurtainNoise( fall * vec2( 0.04, 0.002 ) + 7.3 );
		float up = 1.0 - smoothstep( top * ${ f( 1 - CURTAIN_FADE ) }, top, y );
		tau += c.w * ( 1.0 - 0.5 * q * q ) * streak * up * 2.0 * c.z * sqrt( 1.0 - q * q );
	}
	float a = 1.0 - exp( - tau * ${ f( CURTAIN_DENSITY ) } );
	float toSun = pow( max( dot( dir, atmoSunDir ), 0.0 ), 6.0 );
	vec3 horizon = atmosphereSkyLuminance( normalize( vec3( d2.x, 0.06, d2.y ) ) );
	return vec4( behind * 0.4 + horizon * toSun * 1.2, a );
}
#endif

#ifndef SKY_ENVIRONMENT
// (M9) a flash of lightning seen along dir (F: toward it, how bright; S: (M12) its glow's tightness, its
// storm's top (tan), how far a storm of its own), through the clouds c: the light it adds
vec3 skyFlashLight( vec3 dir, vec4 c, vec4 F, vec4 S ) {
	vec3 add = vec3( 0.0 );
	float lobe = exp( ( dot( dir, F.xyz ) - 1.0 ) * S.x );
	float murk = max( skyGrey.a * ( 1.0 - smoothstep( 0.0, 0.3, dir.y ) ), skyMurk );
	float far = S.z;
	add += skyFlashColor * F.w * ( 1.0 - far ) * ( ( 1.0 - c.a ) * ( 2.5 * lobe + 0.2 ) + murk * ( 0.6 * lobe + 0.1 ) );
	// ((M12) a storm on the horizon: its own cloud lit from inside, about the strike, from the horizon up
	// to its top, a lumpy tower highest at its middle; and the haze about it, faintly. Behind whatever
	// cloud's between)
	if ( far > 0.0 ) {
		float hl = max( length( dir.xz ), 1e-3 ), rise = dir.y / hl;
		vec2 fd = normalize( F.xz + vec2( 1e-6, 0.0 ) ), dh = dir.xz / hl;
		float cosA = dot( dh, fd ), az = exp( ( cosA - 1.0 ) * S.x );
		// (across it in its half-widths, up it as a share of its top)
		float u = ( dh.x * fd.y - dh.y * fd.x ) * sqrt( S.x * 0.5 ), v = rise / S.y;
		float lumps = skyCurtainNoise( vec2( u * 2.2 + 7.0, v * 5.0 ) ) * 0.6 + skyCurtainNoise( vec2( u * 5.1 + 3.0, v * 11.0 ) ) * 0.4;
		float top = 0.45 + 0.5 * exp( - u * u * 0.7 ) + 0.18 * ( lumps - 0.5 );
		float body = smoothstep( - 0.004, 0.004, rise ) * ( 1.0 - smoothstep( top - 0.2, top, v ) ) * ( 0.55 + 0.9 * lumps );
		float haze = exp( ( cosA - 1.0 ) * S.x * 0.12 ) * ( 1.0 - smoothstep( 0.0, S.y * 1.6, rise ) ) * step( - 0.02, rise );
		// ((M14) nearer than the clouds melt into the sky its own tower is drawn (c.a: what the cloud lets
		// through): that's what's lit, in its own shape)
		float drawn = 1.0 - smoothstep( ${ f( CLOUD_MELT[ 0 ] ) }, ${ f( CLOUD_MELT[ 1 ] ) }, ${ f( CB.top ) } / max( S.y, 1e-4 ) );
		float lit = mix( body, smoothstep( - 0.004, 0.004, rise ) * ( 1.0 - smoothstep( 0.9, 1.2, v ) ), drawn );
		add += skyFlashColor * F.w * far * ( 2.5 * az * lit * mix( 0.35 + 0.65 * c.a, 1.0 - c.a, drawn ) + 0.15 * haze * ( 0.35 + 0.65 * c.a ) );
	}
	return add;
}
#endif

void main() {
	vec3 dir = normalize( vSkyDir );
#ifndef SKY_ENVIRONMENT
	// (v2.10.0) well under the horizon it's never seen: the sea's over it, or, under water, it's the fog's colour. The seabed too deep
	// to be seen isn't drawn (Terrain's SEEN_DOWN), so that's half the screen out at sea: no clouds, stars or air worked out for it
	if ( dir.y < - 0.12 ) {
		gl_FragColor = vec4( skyFogColor, ${ SEEN_AT } );
		return;
	}
#endif
#ifdef SKY_ENVIRONMENT
	// reflections: no sun or moon disk (the key light is lit directly), only a trace of the stars,
	// the panorama's clouds
	vec3 base = skyBackground( dir, ${ f( STAR_REFLECTION ) } );
	vec4 c = cloudsSample( dir );
	vec3 L = base * c.a + c.rgb;
#else
	// the main view: the view clouds, the sun's disc behind them with cloudsSunTransmittance (no sun
	// through the cut-off remainder of thick cloud) ((M17) the moon by day too, and hiding the stars behind it)
	vec4 moon = skyMoon( dir );
	vec3 base = skyBackground( dir, 1.0 - moon.a ) + moon.rgb;
	vec3 sun = skySunDisk( dir );
	vec4 c = cloudsSampleView( dir );
	vec3 L = base * c.a + sun * cloudsSunTransmittance( c.a ) + c.rgb;
	// (M11) the showers' curtains, under the cloud's base, in front of the cloud beyond them
	vec4 curtain = skyCurtain( dir, L );
	L = mix( L, curtain.rgb, curtain.a );
#endif
	// (Salt Life) under a grey sky the horizon greys, as the fog does (Sky.update): they meet in one grey
	// ((M13) and in a hurricane's rain and spray it's all that grey: the murk between you and the cloud)
	L = mix( L, skyGrey.rgb, max( skyGrey.a * ( 1.0 - smoothstep( 0.0, 0.3, dir.y ) ), skyMurk ) );
#ifndef SKY_ENVIRONMENT
	// (M9) lightning: the cloud lit from inside about the strike, brightest where it's thickest, and the
	// rain's murk to the horizon with it (the reflections' panorama isn't: it's made over seconds); ((M14) the
	// brightest flash and the next, each where it is, as bright as it is: two at once in a line of storms)
	if ( skyFlash.w > 0.0 ) L += skyFlashLight( dir, c, skyFlash, skyFlashShape );
	if ( skyFlash2.w > 0.0 ) L += skyFlashLight( dir, c, skyFlash2, skyFlashShape2 );
#endif
	gl_FragColor = vec4( L * skyExposure, 1.0 );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
#ifndef SKY_ENVIRONMENT
	// (as three's fog, after the tone mapping)
	gl_FragColor.rgb = mix( gl_FragColor.rgb, skyFogColor, skyUnderwater );
	// a triangular +-1/255 dither: the 8-bit sky gradients show no rings (Tidewater's post grain did
	// the same)
	vec3 q = vec3( floor( gl_FragCoord.xy ), 0.0 );
	gl_FragColor.rgb += ( skyHash13( q ) + skyHash13( q + vec3( 0.0, 0.0, 1.0 ) ) - 1.0 ) / 255.0;
	gl_FragColor.a = ${ SEEN_AT };
#endif
}
`;

export class Sky {

	// ((M17) holdMoon: the dome's first program without the moon's disc (SKY_NO_MOON), on a device that draws on its CPU,
	// where a program's build and first draw is load time: the disc made the dome's 0.37 s there against 0.28 without
	// it, a tenth of a second more before ready (docs/M17.md, Second wave merged). After the start App.prepareLate
	// compiles the whole one on moonDome, then shows it: showMoon)
	constructor( { scene, renderer, tier = 'low', holdMoon = false } ) {

		this.scene = scene;
		this.renderer = renderer;
		this.tier = FOG_DISTANCE[ tier ] ? tier : 'low';

		this.cloudsLater = ! holdMoon; // ((M22) with a graphics card: _compile)
		this.atmosphere = new Atmosphere( renderer );
		this.clouds = new SkyProClouds( renderer, this.atmosphere, this.tier );
		if ( holdMoon ) this.clouds.hurry = this.clouds.warmFrames / 8; // ((v2.18.2) on a CPU: a jump's new sky over eight frames)

		this.uniforms = {
			...this.atmosphere.uniforms,
			...this.clouds.sampleUniforms,
			skyMoonDir: { value: new THREE.Vector3( - 0.3, 0.5, 0.8 ).normalize() },
			skyMoonNorth: { value: new THREE.Vector3( 0, 1, 0 ) },
			skyMoonFace: { value: new THREE.Vector4( 0, 0, 0.0045, 0 ) },
			skyNightLight: { value: new THREE.Vector4( 1, 0, 0, limitingMag( DARK_SKY ) + 1 ) },
			skySunDiskIntensity: { value: 1 },
			skyStarIntensity: { value: 0 },
			skyCelestial: { value: new THREE.Matrix3() },
			skyNight: G.night,
			skyTime: G.time,
			skyExposure: G.skyExposure, // ((M10) shared: the sea's flash takes it too)
			// (Salt Life) under water the dome is the fog: the camera's far plane is just past the fog
			// there (App), so the dome shows where the sea floor would. skyFogColor: the fog's colour as
			// three hands it to its fog (in the space of the target drawn: the dome's onBeforeRender)
			skyUnderwater: G.cameraUnderwater,
			skyFogColor: { value: new THREE.Color() },
			skyGrey: { value: new THREE.Vector4() },
			skyMurk: { value: 0 },
			skyFlash: G.skyFlash, // ((M10) shared: the sea reflects the flash)
			skyFlashShape: G.skyFlashShape, // ((M12) and its shape, shared too)
			skyFlash2: { value: new THREE.Vector4() }, // ((M14) the next brightest, at the same time)
			skyFlashShape2: { value: new THREE.Vector4( 1, 0.5, 0, 0 ) },
			skyFlashColor: { value: new THREE.Color( 0.82, 0.86, 1.0 ) },
			// (M11) the showers' curtains in the distance (setCurtains)
			skyCurtains: { value: Array.from( { length: CURTAIN_MAX }, () => new THREE.Vector4() ) },
			skyCurtainCount: { value: 0 },
			skyCurtainInfo: { value: new THREE.Vector4() },
		};
		this._curtains = [];
		this.moonDir = this.uniforms.skyMoonDir.value;
		// ((M17) the island's day (App sets it with the hour): the moon's phase and place follow it; and what's worked
		// out from it each frame (Moon.js), and the night's light as it's drawn (night: Sky.update))
		this.day = 1;
		this.moon = { dir: [ 0, 0, 0 ], sun: [ 0, 0, 0 ], north: [ 0, 0, 0 ] };
		this.moonLight = {};
		this.night = { key: KEY_FULL, fill: 1, sky: 1, glow: 0, seen: 1, skySeen: 1, sb: DARK_SKY, lux: FULL_HIGH.ground };
		this._moonKey = new THREE.Vector3( 0, 1, 0 );
		this._moonLit = { sunTransmittance: new THREE.Color(), skyIrradiance: new THREE.Color(), horizon: new THREE.Color() };
		this._keyTint = new THREE.Color();
		this._nightHorizon = MOON_SKY.clone();
		this.sunDiskIntensity = this.uniforms.skySunDiskIntensity;
		this.starIntensity = this.uniforms.skyStarIntensity;

		const material = ( env, noMoon = false ) => new THREE.ShaderMaterial( {
			name: env ? 'SkyEnvironment' : 'Sky',
			vertexShader: SKY_VERTEX,
			fragmentShader: SKY_FRAGMENT,
			uniforms: this.uniforms,
			defines: env ? { SKY_ENVIRONMENT: '' } : { SKY_SEEN: this.tier === 'high' ? SEEN.sky.toFixed( 3 ) : '1.0', ...( noMoon ? { SKY_NO_MOON: '' } : {} ) },
			side: THREE.BackSide,
			depthWrite: false,
			depthTest: ! env,
		} );

		// the dome: drawn after the opaque objects (only the pixels they leave), before the water
		const dome = this.dome = new THREE.Mesh( new THREE.BoxGeometry( 1, 1, 1 ), material( false, holdMoon ) );
		dome.name = 'Sky';
		dome.frustumCulled = false;
		dome.renderOrder = 1e6;
		dome.onBeforeRender = ( r ) => this.fog.color.getRGB( this.uniforms.skyFogColor.value, r.getRenderTarget() === null ? r.outputColorSpace : THREE.ColorManagement.workingColorSpace );
		scene.add( dome );
		// ((M17) the whole dome, the moon's disc in it, while it's held: out of the scene, for App.prepareLate to compile)
		this.moonDome = holdMoon ? new THREE.Mesh( dome.geometry, material( false ) ) : null;
		this.moonShown = ! holdMoon;

		// (Salt Life) on high three's SunLight: two shadow maps fitted to the view, a sharp one near the
		// camera and a wider one beyond (App sets them up). Below, a directional light: on mid its one
		// shadow map ahead of the camera (shadowAhead; two maps drew the village's big merged meshes
		// twice, past mid's triangle budget), on low no shadows
		this.sun = tier === 'high' ? new SunLight( 0xffffff, 2 ) : new THREE.DirectionalLight( 0xffffff, 2 );
		this.shadowAhead = 0; // m
		this.sun.name = 'Sun';
		this.hemi = new THREE.HemisphereLight( 0x9cc4e4, 0x3a3326, 0.6 );
		// ((M12) a storm on the horizon's light, from its side: there from the start, dark, so no program's
		// made again when one flashes. Aimed level, as a hemisphere's light wraps round further than a
		// small source's: what faces up takes about half of what faces the storm)
		this.flashLight = new THREE.HemisphereLight( FLASH_LIGHT, 0x000000, 0 );
		this.flashLight.name = 'FlashLight';
		scene.add( this.sun, this.hemi, this.flashLight );
		if ( this.sun.target ) scene.add( this.sun.target );

		const [ near, far ] = FOG_DISTANCE[ this.tier ];
		this.fogNear = near;
		this.fogFar = far;
		this.fog = scene.fog = new THREE.Fog( 0x9fbcd0, near, far );

		// reflections: the sky with its clouds, prefiltered (PMREM), re-made when the sun moves and as
		// the clouds drift
		this.environment = new Environment( renderer, scene, material( true ), ENV[ this.tier ] );

		this.sunDir = new THREE.Vector3(); // true sun direction (the sky)
		// light levels: the key light, the sky's fill (hemisphere) and its reflections (environment)
		// (the sky's prefiltered map is bright and blue: as diffuse light it greys the sand, so it is a
		// small fill here; (M11) the sea reflects it in full, as a mirror: WaterSurface)
		this.levels = { sun: 3.2, sky: 0.25, env: 0.09 };
		// (Salt Life) the weather (WeatherDriver): how grey the sky is (0..1), and how far you see (x the
		// tier's fog distances). 0 and 1 are the island's clear day
		this.overcast = 0;
		this.visibility = 1;
		this.haze = 0; // (M13) a hurricane's rain and spray (1/m: App)
		// (M9) rain's deck over it (0..1): no sun through it at all; the sky's light the more for it
		this.storm = 0;
		// (M9) lightning (Lightning): how bright its flash is now (0: none; 1 a strike a few km off, in the
		// sky's units through FLASH), and toward it (a unit vector from the camera)
		this.flash = 0;
		this.flashDir = new THREE.Vector3( 0, 1, 0 );
		// ((M12) the light it throws on the island, as bright as `flash` for one a few km off, next to none
		// for one on the horizon; and the brightest's shape: G.skyFlashShape)
		this.flashFill = 0;
		this.flashShape = G.skyFlashShape.value;
		// ((M14) the next brightest flash at the same time, as flash, flashDir and flashShape are: 0 none)
		this.flash2 = 0;
		this.flashDir2 = new THREE.Vector3( 0, 1, 0 );
		this.flashShape2 = this.uniforms.skyFlashShape2.value;
		this._lit = { sunTransmittance: new THREE.Color(), skyIrradiance: new THREE.Color(), horizon: new THREE.Color() };
		this._noon = this.atmosphere.lighting( 1, { sunTransmittance: new THREE.Color(), skyIrradiance: new THREE.Color(), horizon: new THREE.Color() } );
		// the sky's irradiance (luminance) below which the eye adapts: the sun 15 degrees up
		this._adaptRef = luminance( this.atmosphere.lighting( 0.25 ).skyIrradiance );
		this._keyColor = new THREE.Color();
		this._nightSky = new THREE.Color();
		this._skyIrr = new THREE.Color();
		this._envVersion = - 1;
		this.stats = { passes: 0 };
		// eye adaptation of the sky (Tidewater metered the whole frame and raised its exposure up to 6x
		// at dusk and at night; here the sky's radiance, its reflections and the fog follow it)
		this.adaptation = 1;
		this._adaptSun = new THREE.Vector3();
		// sceneAdaptation: the whole scene's exposure follows the adaptation (App multiplies the
		// renderer's exposure by it, as Tidewater's auto exposure did), so the sky and the fog don't
		// apply it again themselves
		this.sceneAdaptation = false;

		// the passes' shaders compile in the background (the clouds wait for them: no hitch on first use)
		this._compile();

	}

	// (this.compiled: resolves once they're compiled)
	_compile() {

		const r = this.renderer;
		this.compiled = Promise.resolve();
		if ( ! r.compileAsync ) return;
		// ((M22) the clouds' with their own promise too (cloudsMade): two of them are long, and the load doesn't wait for them with a
		// graphics card: they fade in once they're there)
		const scene = new THREE.Scene(), clouds = new THREE.Scene();
		for ( const m of this.clouds.meshes ) clouds.add( m.clone() );
		for ( const m of [ this.atmosphere.skyViewPass.mesh, this.atmosphere.multiScatPass.mesh, this.atmosphere.transmittancePass.mesh ] ) scene.add( m.clone() );
		// compiled for a float target (the passes never draw to the screen)
		const old = r.getRenderTarget();
		r.setRenderTarget( this.atmosphere.skyViewLUT );
		const camera = new THREE.OrthographicCamera(), over = () => {

			this.clouds._compiling = false;

		};
		const drifting = r.compileAsync( clouds, camera ), done = r.compileAsync( scene, camera );
		r.setRenderTarget( old );
		this.clouds._compiling = true;
		this.cloudsMade = drifting.catch( () => {} );
		this.compiled = this.cloudsLater ? done.catch( () => {} ) : Promise.all( [ drifting, done ] ).then( over, over );

	}

	// (M22) the clouds let go, once their programs are made (cloudsMade): with a graphics card, as the load waits for the last of the
	// others. Each pass is drawn once first (prime)
	cloudsIn() {

		this.clouds.prime();
		this.clouds._compiling = false;

	}

	// hours: time of day; azimuth (degrees) turns the sun's daily path about the vertical
	update( hours, azimuth = 0, camera = null, dt = G.dt.value ) {

		const dir = sunDirectionFromTime( hours, 24, 6, this.sunDir ).applyAxisAngle( _up, THREE.MathUtils.degToRad( azimuth ) );
		// the sky is always scattered sunlight, even with the sun below the horizon (twilight)
		this.atmosphere.sunDir.value.copy( dir );

		// below the horizon the moon takes over as the key light
		const night = THREE.MathUtils.smoothstep( - dir.y, 0.02, 0.18 );
		G.night.value = night;
		this.starIntensity.value = night;
		// ((M17) the moon where its phase puts it on the island's day, and the night's light by it. Its light comes its
		// own way, from no lower than the horizon; under it, it gives none, and the light's way is straight down, so
		// nothing that reads it (a creature's shadow on the sand, say) draws a shadow from a moon that's set)
		const m = moonSky( ( Math.max( 1, Math.floor( this.day ) || 1 ) - 1 ) * 24 + hours, hours, azimuth, this.moon );
		this.moonDir.fromArray( m.dir );
		this.uniforms.skyMoonNorth.value.fromArray( m.north );
		// ((M19) the stars' sky turned to the hour and the day: the pole due north, POLE_LAT up; turned as the sun turns, a little
		// more each day)
		const turns = ( ( Math.max( 1, Math.floor( this.day ) || 1 ) - 1 ) * 24 + hours - 12 ) / 24 * SIDEREAL;
		_pole.set( 0, Math.sin( POLE_LAT ), - Math.cos( POLE_LAT ) );
		_m4.makeRotationAxis( _pole, ( turns - Math.floor( turns ) ) * Math.PI * 2 ).multiply( _m4b.makeRotationY( - THREE.MathUtils.degToRad( azimuth ) ) );
		this.uniforms.skyCelestial.value.setFromMatrix4( _m4 );
		this._nightLight( m, moonLight( m, this.moonLight ), night );
		const key = this._moonKey.copy( this.moonDir );
		if ( key.y < - 0.01 ) key.set( 0, 1, 0 );
		else if ( key.y < 0.02 ) {

			const h = Math.hypot( key.x, key.z ) || 1;
			key.set( key.x / h * 0.9998, 0.02, key.z / h * 0.9998 );

		}

		const sunUp = dir.y > - 0.07;
		const light = sunUp ? dir : key;
		G.sunDir.value.copy( light );

		// the atmosphere at sea level (CPU): the sun's transmittance, the sky's irradiance, the horizon
		const lit = this.atmosphere.lighting( dir.y, this._lit );
		const T = lit.sunTransmittance;

		// key light: the sun's transmitted light at this game's level (its colour from the atmosphere,
		// faded out as it sets), the moon at night
		const horizonFade = THREE.MathUtils.smoothstep( dir.y, - 0.03, 0.02 );
		const day = THREE.MathUtils.smoothstep( dir.y, - 0.04, 0.12 );
		// (the sun, or the moon, through a grey sky)
		const clouded = 1 - ( 1 - ( UNDER_CLOUD[ this.tier ] ?? UNDER_CLOUD.low ) ) * this.overcast, veiled = clouded * ( 1 - 0.8 * this.storm );
		// ((M9) the sun rain's deck takes, a share of it scattered down through the cloud as the sky's light)
		let deck = 0;
		if ( sunUp ) {

			const m = Math.max( T.r, T.g, T.b, 1e-6 );
			this.sun.color.setRGB( T.r / m, T.g / m, T.b / m );
			// (the square root: to the adapted eye a low sun reddens more than it dims; the full
			// transmittance left golden hour dull at this game's exposure)
			this.sun.intensity = this.levels.sun * Math.sqrt( m ) * horizonFade * veiled;
			deck = this.levels.sun * Math.sqrt( m ) * horizonFade * ( clouded - veiled ) * DECK_DIFFUSE;

		} else {

			// ((M17) as bright as the moon is now, and low down reddened by the air as the sun is)
			this.sun.color.copy( MOON ).multiply( this._keyTint );
			this.sun.intensity = this.night.key * night * veiled;

		}

		G.sunColor.value.copy( this.sun.color ).multiplyScalar( this.sun.intensity );
		// (a sun light shines from its position toward the origin; a directional light at its target: the
		// camera, or with shadows a point shadowAhead metres ahead of it, moved across the light in
		// whole texels of the shadow map so the shadows' edges hold still)
		if ( this.sun.isSunLight ) this.sun.position.copy( light );
		else {

			const anchor = _anchor.copy( camera ? camera.position : _origin );
			if ( camera && this.sun.castShadow ) {

				camera.getWorldDirection( _fwd ).setY( 0 );
				if ( _fwd.lengthSq() > 1e-6 ) anchor.addScaledVector( _fwd.normalize(), this.shadowAhead );
				const sc = this.sun.shadow.camera, texel = ( sc.right - sc.left ) / this.sun.shadow.mapSize.x;
				// (the shadow camera's own axes: three's lookAt from the light toward the target)
				_u.crossVectors( _up, light ).normalize();
				_v.crossVectors( light, _u );
				const a = Math.round( anchor.dot( _u ) / texel ) * texel, b = Math.round( anchor.dot( _v ) / texel ) * texel;
				const c = anchor.dot( light );
				anchor.copy( light ).multiplyScalar( c ).addScaledVector( _u, a ).addScaledVector( _v, b );

			}

			this.sun.position.copy( anchor ).addScaledVector( light, 200 );
			this.sun.target.position.copy( anchor );

		}

		// sky fill: the sky's irradiance (its colour a little desaturated, its level relative to noon's
		// at this game's level); a little blue at night; the ground bounces warm light back
		const irr = lit.skyIrradiance, noon = this._noon.skyIrradiance;
		const k = Math.min( 1.2, luminance( irr ) / luminance( noon ) );
		const il = Math.max( luminance( irr ), 1e-6 );
		// (a grey sky's light is greyer, and a little more of it: the cloud scatters the sun's light down,
		// and the eye's adaptation, which follows the clear sky, doesn't make up for the dimmer sun)
		_tint.setRGB( irr.r / il, irr.g / il, irr.b / il ).lerp( _c.setRGB( 1, 1, 1 ), 0.45 + 0.35 * this.overcast ).multiplyScalar( 0.68 );
		// (a floor: at dusk the adapted eye still sees the land by the sky's light)
		this.hemi.color.copy( _tint ).multiplyScalar( 0.32 + 0.68 * k ).lerp( MOON, night * 0.5 );
		// ((M17) at night as much as the night's light leaves after the moon's own: Sky._nightLight)
		const skyBase = this.levels.sky * ( 0.65 * ( 1 + ( this.night.fill - 1 ) * night ) + 0.35 * day );
		this.hemi.intensity = skyBase * ( 1 + 0.3 * this.overcast ) + deck;
		// ((M10) how much more of the sky's light there is under a grey sky and rain's deck: the
		// environment's level rises with it, below; 1 under a clear sky)
		const greyRise = this.hemi.intensity / Math.max( skyBase, 1e-6 );
		this.hemi.groundColor.setRGB( 0.32, 0.28, 0.2 ).multiplyScalar( 0.1 + 0.9 * day );
		// (M9) a flash of lightning lights the island from the sky, bluish white (more so at night, where the
		// eye's adapted to the dark: the scene's exposure, which follows the sky, does the rest). ((M12) As
		// far as it's the cloud overhead lit: a storm on the horizon's is flashLight's)
		const S = this.flashShape, storm = this.flash > 0 ? S.z : 0, skyLight = luminance( this.hemi.color ) * this.hemi.intensity;
		if ( this.flashFill > 0 && storm < 1 ) {

			const fl = this.flashFill * ( 1 - storm ) * FLASH_FILL / ( 1 + 3 * day ) * ( 1 - 0.5 * night );
			this.hemi.color.lerp( FLASH_LIGHT, Math.min( 1, fl / ( 1 + fl ) ) );
			this.hemi.intensity += this.levels.sky * fl;

		}

		G.skyIrradiance.value.copy( this.hemi.color ).multiplyScalar( this.hemi.intensity );
		// ((M12) a storm on the horizon: its lit cloud's brightness as the sky draws it (FLASH, its tower's
		// 2.5) over the sky it covers, against the sky's own over the dome, of the sky's light here; from its
		// side, level)
		if ( storm > 0 ) {

			const sky = Math.max( luminance( _flashSky.copy( this._nightHorizon ).multiplyScalar( night ).add( lit.horizon ) ) * SKY_MEAN, 1e-6 );
			const omega = Math.sqrt( 2 * Math.PI / S.x ) * Math.atan( TOWER_BODY * Math.min( 2, S.y ) ) * TOWER_FILL;
			const share = this.flash * FLASH * 2.5 * omega * storm / ( Math.PI * sky );
			this.flashLight.intensity = skyLight * share / luminance( FLASH_LIGHT );
			const f = this.flashDir, h = Math.hypot( f.x, f.z ) || 1;
			this.flashLight.position.set( f.x / h, 0, f.z / h );
			G.skyIrradiance.value.add( _flashSky.copy( FLASH_LIGHT ).multiplyScalar( this.flashLight.intensity * 0.5 ) );

		} else this.flashLight.intensity = 0;

		// eye adaptation: the sky's exposure rises as its irradiance falls below that of a sun 15 degrees
		// up (at most 6x, as Tidewater's auto exposure), at Tidewater's rates (1/s)
		// ((M9) and under a grey sky, as a camera would: the clear sky's irradiance is more than the cloud lets down)
		const target = THREE.MathUtils.clamp( Math.pow( this._adaptRef / Math.max( luminance( irr ) * ( 1 - 0.55 * this.overcast ) + 0.004 * night, 1e-5 ), 0.6 ), 1, 6 );
		const jump = this._adaptSun.dot( dir ) < 0.9986; // a time of day jump (> 3 degrees): no adaptation
		this._adaptSun.copy( dir );
		this.adaptation = jump ? target : this.adaptation + ( target - this.adaptation ) * ( 1 - Math.exp( - dt * ( target > this.adaptation ? 1.6 : 1.1 ) ) );
		const skyAdapt = this.sceneAdaptation ? 1 : this.adaptation;
		this.uniforms.skyExposure.value = skyAdapt;
		// ((M20) The moon in the sea (WaterSurface's glint), from moonrise: the light it's lit by, and 1 / its disc's solid angle,
		// the most a mirror sends of it (its disc's own brightness). By night the moon's light as the key light has it (as bright
		// as the night's drawn, the sea's glint as the night's light on everything else); in the dusk, its disc's light, all of
		// it, as the sky draws it against the day's sky (its albedo's mean, its lit part, its earthshine, through the air at its
		// height, at the sky's exposure); between, as the night comes on. Under a grey sky's veil, and its greyed horizon. And
		// whether it's the key light, whose own glint on the sea it takes the place of: stream SEA, docs/m20/sea.md)
		{

			const up = this.moonDir.y, show = THREE.MathUtils.smoothstep( up, - 0.01, 0.01 ) * veiled * ( 1 - 0.85 * this.overcast * ( 1 - THREE.MathUtils.smoothstep( up, 0, 0.3 ) ) );
			const F = this.uniforms.skyMoonFace.value, omega = Math.PI * F.z * F.z, T = this._moonLit.sunTransmittance;
			const disc = MOON_ALBEDO * ( this.moon.lit * F.x + F.y ) * omega * skyAdapt * ( 1 - night ) * show, key = this.night.key * night * show;
			_c.copy( MOON ).multiply( this._keyTint ).multiplyScalar( key );
			G.moonLight.value.set( T.r * disc + _c.r, 0.97 * T.g * disc + _c.g, 0.92 * T.b * disc + _c.b, sunUp ? 0 : 1 );
			G.moonGlint.value.set( this.moonDir.x, this.moonDir.y, this.moonDir.z, show > 0 ? 1 / omega : 0 );

		}


		// the horizon haze the fog fades into: the atmosphere's horizon (Tidewater's units, those of the
		// sky behind the island) and the moonlit sky's at night. (Salt Life) Under a grey sky, a grey of
		// its brightness, a little dimmer the greyer it is; the sky's dome takes the same toward its horizon
		_c.copy( this._nightHorizon ).multiplyScalar( night ).add( lit.horizon );
		const grey = this.uniforms.skyGrey.value, gl = luminance( _c ) * ( 1 - 0.35 * this.overcast );
		grey.set( 0.93 * gl, 0.96 * gl, gl, 0.85 * this.overcast );
		// ((M13) the murk overhead: the haze through the air up to a hurricane's cloud, MURK_DEPTH m of it)
		this.uniforms.skyMurk.value = this.haze > 0 ? 1 - Math.exp( - this.haze * MURK_DEPTH ) : 0;
		_c.lerp( _tint.setRGB( grey.x, grey.y, grey.z ), grey.w ).multiplyScalar( skyAdapt );
		// (M9: the murk lit by a flash)
		if ( this.flashFill > 0 ) _c.lerp( _tint.copy( FLASH_LIGHT ).multiplyScalar( luminance( _c ) * 1.8 + 0.01 * this.flashFill ), Math.min( 0.3, this.flashFill * 0.12 ) );
		this.fog.color.copy( _c );
		G.horizonColor.value.copy( _c );
		const F = this.uniforms.skyFlash.value;
		F.set( this.flashDir.x, this.flashDir.y, this.flashDir.z, this.flash * FLASH );
		this.uniforms.skyFlash2.value.set( this.flashDir2.x, this.flashDir2.y, this.flashDir2.z, this.flash2 * FLASH );
		if ( this.scene.background && this.scene.background.isColor ) this.scene.background.copy( _c );

		this.scene.environmentIntensity = this.levels.env * ( 0.6 + 0.4 * day ) * greyRise;
		// (Salt Life) how far you see: the tier's fog distances, nearer in rain and murk (App takes them
		// into the scene's fog above water)
		// ((M13) and in a hurricane's rain and spray, as far as their haze lets you, in metres on every tier:
		// about 3 / its extinction)
		const [ near, far ] = FOG_DISTANCE[ this.tier ], seen = this.haze > 0 ? 3 / this.haze : Infinity;
		this.fogNear = Math.min( near * this.visibility, seen * 0.05 );
		this.fogFar = Math.min( far * this.visibility, seen );

		// ---- the GPU side: sky view LUT, clouds, environment
		const cameraY = camera ? camera.position.y : 2;
		this.atmosphere.update( cameraY );
		// the clouds' key light at night and the night sky's ambient: Tidewater's (its units)
		// ((M17) the moon's as bright as it is now, and the night sky's as bright as it's drawn)
		this._keyColor.copy( NIGHT_LIGHT ).multiply( this._keyTint ).multiplyScalar( sunUp ? 0 : 0.12 * night * this.night.key / KEY_FULL );
		this._nightSky.copy( NIGHT_LIGHT ).multiplyScalar( 0.012 * this.night.skySeen );
		this._skyIrr.copy( this._nightSky ).multiplyScalar( night ).add( lit.skyIrradiance );
		if ( camera ) this.clouds.update( dt, camera, this._keyColor, this._nightSky, night, this._skyIrr, jump );
		// the environment is re-made once the clouds have faded in, and with every new panorama. ((v2.18.2) After a time of day jump,
		// all of it in one frame, with the clouds' new panorama: the eye's adapted to the new hour at once (above), so till it was
		// remade the sea gave back the hour before's sky at the new one's exposure: noon's at dawn white, night's at noon near black)
		const version = this.clouds.fade.value === 1 ? this.clouds.panoVersion : - 1;
		const soon = version !== this._envVersion;
		this._envVersion = version;
		this.environment.update( dt, dir, soon, jump || this.clouds.renewed );
		this.stats.passes = this.atmosphere.passes + this.clouds.passes + this.environment.passes;

	}

	// (M17) the night's light by the moon m, its light at sea level ml (Moon.js: lux), the night's share nightK. Drawn as a
	// dark-adapted eye sees it: its brightness as the cube root of the real light (Stevens' power law), the full moon high
	// (Moon.FULL_HIGH) the night as this game always drew it. So the light's split as it really is between the moon's own
	// (the key, square to it) and the rest (the sky's fill), with a gain on both that makes their sum seen so, the fill
	// taking what's left of the full moon's share of the fill (it was this game's choice to lift the night's shadows). The
	// sky the same way: the moonlit sky and the night's own glow; the faintest stars and the Milky Way by its brightness.
	// The disc by day as bright as the moon is against the day's sky; at night as the eye sees it, the cube root again
	_nightLight( m, ml, nightK ) {

		const N = this.night, F = FULL_HIGH, U = this.uniforms, up = Math.max( 0, m.dir[ 1 ] );
		N.lux = ml.ground;
		N.seen = Math.cbrt( ml.ground / F.ground );
		const gain = N.seen * F.ground / ml.ground;
		N.key = KEY_FULL * ml.direct / F.direct * gain;
		N.fill = ( TOTAL_FULL * N.seen - N.key * up ) / ( 0.25 * 0.65 );
		// (the key's colour: the air's on its light at its height, as the sun's)
		const T = this.atmosphere.lighting( Math.max( m.dir[ 1 ], 0.02 ), this._moonLit ).sunTransmittance, tm = Math.max( T.r, T.g, T.b, 1e-6 );
		this._keyTint.setRGB( T.r / tm, T.g / tm, T.b / tm );
		// the sky
		const sky = ml.sky + ml.glow, ref = F.sky + MOON_FIGURES.glow;
		N.skySeen = Math.cbrt( sky / ref );
		const g = N.skySeen * ref / sky;
		N.sky = ml.sky / ref * g;
		N.glow = ml.glow / ref * g;
		this._nightHorizon.copy( MOON_SKY ).multiplyScalar( N.sky ).add( _c.copy( NIGHT_GLOW ).multiplyScalar( 1.7 * N.glow ) );
		const sb = DARK_SKY - 2.5 * Math.log10( sky / ml.glow );
		N.sb = sb;
		U.skyNightLight.value.set( N.sky, N.glow, THREE.MathUtils.smoothstep( sb, MILKY_WAY[ 0 ], MILKY_WAY[ 1 ] ), limitingMag( sb ) + 1 );
		// its disc: its surface's brightness by its phase angle, apart from what its shading (Lommel-Seeliger) gives (a
		// crescent's a tenth of the full moon's). By day as it is. At night as the photographs and the eye have it: a
		// crescent's near white too, so by the fifth root (the cube root left it a dull grey beside them); its earthshine
		// by the cube root, as the night's brightness, which draws a crescent's as the photographs show it, a dim grey
		// disc; and seen only on a crescent, past which the lit part's glare hides it (to the naked eye it's a crescent's)
		const k = phaseLight( m.alpha ) / Math.max( lsPhase( m.alpha ), 0.02 );
		const glare = 1 - THREE.MathUtils.smoothstep( m.lit, 0.15, 0.4 );
		U.skyMoonFace.value.set(
			THREE.MathUtils.lerp( MOON_RADIANCE * k, MOON_NIGHT * Math.pow( k, 0.2 ), nightK ),
			THREE.MathUtils.lerp( MOON_RADIANCE * m.earthshine, MOON_NIGHT * Math.cbrt( m.earthshine ) * glare, nightK ),
			m.radius, 0 );

	}

	// (M11) the showers about the island (Weather.showers: { r, rain, x, z }, x and z from the island's
	// middle: (M12) each down its own track), as curtains in the distance: the nearest of them from 2 km
	// beyond their edge (full from 5), out to 40 km ((M14) as far as their towers are seen; faded at both
	// ends), as they're seen from `at` (the camera). Up to the cloud's base, leaning with the wind
	setCurtains( cells, at ) {

		const U = this.uniforms, list = U.skyCurtains.value, near = this._curtains;
		near.length = 0;
		for ( const c of cells ) {

			const x = c.x - at.x, z = c.z - at.z;
			const d = Math.hypot( x, z );
			const w = Math.min( 1, c.rain * 1.6 ) * THREE.MathUtils.smoothstep( d - c.r, CURTAIN_NEAR[ 0 ], CURTAIN_NEAR[ 1 ] ) * ( 1 - THREE.MathUtils.smoothstep( d, CURTAIN_FAR[ 0 ], CURTAIN_FAR[ 1 ] ) );
			if ( w > 0.01 ) near.push( { x, z, r: c.r, w, d } );

		}

		near.sort( ( a, b ) => a.d - b.d );
		const n = Math.min( near.length, CURTAINS[ this.tier ] );
		for ( let i = 0; i < n; i ++ ) list[ i ].set( near[ i ].x, near[ i ].z, near[ i ].r, near[ i ].w );
		U.skyCurtainCount.value = n;
		const lean = CURTAIN_LEAN * Math.min( 1, G.windSpeed.value / 20 );
		U.skyCurtainInfo.value.set( this.clouds.base, at.y, G.windDir.value.x * lean, G.windDir.value.y * lean );

	}

	// ((M17) the moon's disc in: the dome given the whole program, compiled on moonDome (App.prepareLate), the held one let go)
	showMoon() {

		if ( ! this.moonDome ) return;
		const held = this.dome.material;
		this.dome.material = this.moonDome.material;
		held.dispose();
		this.moonDome = null;
		this.moonShown = true;

	}

	dispose() {

		this.environment.dispose();
		this.clouds.dispose();
		this.atmosphere.dispose();
		this.dome.geometry.dispose();
		this.dome.material.dispose();
		if ( this.moonDome ) this.moonDome.material.dispose();

	}

}

function luminance( c ) {

	return c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;

}

// (M17) a Lommel-Seeliger sphere's light by its phase angle (degrees), of its full: 1 - sin( a/2 ) tan( a/2 ) ln cot( a/4 )
export function lsPhase( alpha ) {

	const a = Math.min( Math.abs( alpha ), 179.9 ) * Math.PI / 180;
	if ( a < 1e-6 ) return 1;
	return Math.max( 0, 1 - Math.sin( a / 2 ) * Math.tan( a / 2 ) * Math.log( 1 / Math.tan( a / 4 ) ) );

}

// Simple solar position model. Returns direction toward the sun (world: +x east, -z north, +y up).
export function sunDirectionFromTime( hours, latitudeDeg = 24, declinationDeg = 6, out = new THREE.Vector3() ) {

	const phi = THREE.MathUtils.degToRad( latitudeDeg );
	const dec = THREE.MathUtils.degToRad( declinationDeg );
	const H = THREE.MathUtils.degToRad( ( hours - 12 ) * 15 );
	const east = - Math.cos( dec ) * Math.sin( H );
	const north = Math.cos( phi ) * Math.sin( dec ) - Math.sin( phi ) * Math.cos( dec ) * Math.cos( H );
	const up = Math.sin( phi ) * Math.sin( dec ) + Math.cos( phi ) * Math.cos( dec ) * Math.cos( H );
	return out.set( east, up, - north ).normalize();

}

export { SUN_ILLUMINANCE };
