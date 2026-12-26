import * as THREE from '../../../engine/index.js';
import { BoatMaterials, withAux, extend } from '../BoatMaterials.js';
import { CB } from './CrabberLines.js';

// (M22) Her materials: the lobster boat's, worn as a boat that's worked every week is. The wear's in the shaders, by where it is on her:
// rust weeping from her scuppers, her hawse and her chainplates, the paint rubbed to primer where the pots come up her side, weed and
// scum at her waterline, her white house chalked and streaked, her deck worn through to the grey down the middle of it, her steel rusted
// at the welds. aux.z on the gelcoat and the fittings says which: WEAR.
export const WEAR = { none: 0, house: 1, deck: 2, steel: 1, mat: 3 };

const linear = ( hex ) => new THREE.Color().setHex( hex );
const vec3 = ( c ) => `vec3( ${ c.r.toFixed( 5 ) }, ${ c.g.toFixed( 5 ) }, ${ c.b.toFixed( 5 ) } )`;
export const TOPSIDES = 0x9fbfb2; // as she comes: a sea green, faded
// where her scuppers are, along her (m): SCUPPER.from, every SCUPPER.gap, as far as her house
export const SCUPPER = { from: - 6.9, gap: 1.35, n: 7, y: CB.deck + 0.05 };

const NOISE = /* glsl */`
float cbHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float cbNoise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( cbHash( i ), cbHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( cbHash( i + vec2( 0.0, 1.0 ) ), cbHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
`;
const RUST = vec3( linear( 0x7a3a16 ) );

export class CrabberMaterials extends BoatMaterials {

	constructor( lines ) {

		super( lines );
		this.topsides = { value: linear( TOPSIDES ) };
		this.hull.onBeforeCompile = this._hullCompile();
		this._weathered();
		for ( const k of [ 'hull', 'gelcoat', 'fittings' ] ) this[ k ].customProgramCacheKey = () => 'crabber-' + k;

	}

	createHull() {

		const m = new THREE.MeshStandardMaterial( { roughness: 0.45, metalness: 0 } );
		m.name = 'boatHull';
		m.vertexColors = true;
		return m;

	}

	_hullCompile() {

		const m = this.hull, topsides = this.topsides;
		m.onBeforeCompile = () => {};
		withAux( m, { roughness: false, fragment: /* glsl */`
	float boot = vLocal.y - smoothstep( 2.0, 7.5, vLocal.z ) * 0.12;
	float aa = fwidth( boot ) + 1e-4;
	float overBottom = smoothstep( - aa, aa, boot - 0.06 ), overStripe = smoothstep( - aa, aa, boot - 0.2 );
	float n1 = cbNoise( vLocal.zy * vec2( 1.7, 3.0 ) ), n2 = cbNoise( vLocal.zy * vec2( 14.0, 2.2 ) + 7.0 ), n3 = cbNoise( vLocal.zy * 38.0 );
	// her paint, chalked in patches and touched up here and there
	vec3 paint = cbTopsides * ( 0.93 + 0.1 * n1 ) + 0.02 * n3;
	paint = mix( paint, cbTopsides * 1.08, step( 0.8, cbHash( floor( vLocal.zy * vec2( 0.9, 2.3 ) ) ) ) * 0.35 );
	// down from each scupper, a run of rust and dirt
	float at = vLocal.z - ${ SCUPPER.from.toFixed( 3 ) }, i = floor( at / ${ SCUPPER.gap.toFixed( 3 ) } + 0.5 ), off = at - i * ${ SCUPPER.gap.toFixed( 3 ) };
	float on = step( - 0.5, i ) * step( i, ${ ( SCUPPER.n - 0.5 ).toFixed( 1 ) } ) * step( vLocal.y, ${ SCUPPER.y.toFixed( 3 ) } );
	float drop = ${ SCUPPER.y.toFixed( 3 ) } - vLocal.y;
	float run = exp( - pow( ( off + 0.03 * sin( drop * 9.0 + i ) ) / ( 0.05 + drop * 0.09 ), 2.0 ) ) * on * ( 0.45 + 0.55 * n2 ) * ( 0.6 + 0.4 * cbHash( vec2( i, 3.0 ) ) );
	paint = mix( paint, ${ RUST }, clamp( run, 0.0, 1.0 ) * 0.62 );
	// from under her rail's bolts, thin streaks; and from her hawse at the bow
	float streak = smoothstep( 0.74, 1.0, cbNoise( vec2( vLocal.z * 5.5, 1.0 ) ) ) * n2 * smoothstep( 0.9, 0.0, abs( vLocal.y - 1.25 - smoothstep( 1.0, 8.0, vLocal.z ) * 1.2 ) );
	float hawse = exp( - pow( ( vLocal.z - 7.05 + ( 2.25 - vLocal.y ) * 0.3 ) / 0.1, 2.0 ) ) * smoothstep( 2.3, 2.15, vLocal.y ) * smoothstep( 0.1, 1.6, vLocal.y );
	paint = mix( paint, ${ RUST }, clamp( streak * 0.4 + hawse * 0.6 * n2, 0.0, 1.0 ) );
	// where the pots come up her starboard side, rubbed to the primer
	float rub = step( vLocal.x, 0.0 ) * smoothstep( 1.6, 0.5, abs( vLocal.z + 0.45 ) ) * smoothstep( 0.15, 0.5, vLocal.y );
	float scrape = smoothstep( 0.6, 0.72, cbNoise( vLocal.zy * vec2( 16.0, 1.6 ) + 3.0 ) + 0.18 * rub ) * rub;
	paint = mix( paint, mix( ${ vec3( linear( 0x9a9a92 ) ) }, ${ vec3( linear( 0x6d4a3a ) ) }, n3 ), scrape * 0.75 );
	// the scum line
	paint = mix( paint, ${ vec3( linear( 0x5b6248 ) ) }, smoothstep( 0.42, 0.2, boot + 0.12 * n2 ) * 0.5 );
	vec3 c = mix( ${ vec3( linear( 0x6b2418 ) ) } * ( 0.8 + 0.35 * n1 ), ${ vec3( linear( 0x1d2b33 ) ) }, overBottom );
	c = mix( c, ${ vec3( linear( 0x56603c ) ) }, ( 1.0 - overBottom ) * smoothstep( - 0.35, 0.05, vLocal.y ) * n2 * 0.7 );
	diffuseColor.rgb = mix( c, paint, overStripe );
	float hullRough = mix( 0.85, 0.42 + 0.3 * n1 + 0.2 * clamp( run + scrape, 0.0, 1.0 ), overBottom );
` } );
		return extend( m, ( shader ) => {

			shader.uniforms.cbTopsides = topsides;
			shader.fragmentShader = shader.fragmentShader
				.replace( '#include <common>', '#include <common>\nuniform vec3 cbTopsides;\n' + NOISE )
				.replace( '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = hullRough;' );

		} ).onBeforeCompile;

	}

	_weathered() {

		extend( this.gelcoat, ( shader ) => {

			shader.fragmentShader = shader.fragmentShader
				.replace( '#include <common>', '#include <common>\n' + NOISE )
				.replace( '#include <color_fragment>', /* glsl */`#include <color_fragment>
	if ( vAux.z > 0.5 && vAux.z < 1.5 ) {

		// her house: chalked white, grime run down from every edge, rust at its foot and under what's bolted to it
		float along = vLocal.x * 0.7 + vLocal.z;
		float g1 = cbNoise( vec2( along * 9.0, vLocal.y * 1.1 ) ), g2 = cbNoise( vec2( along * 2.1, vLocal.y * 1.7 ) + 5.0 );
		diffuseColor.rgb *= 0.9 + 0.1 * g2;
		diffuseColor.rgb = mix( diffuseColor.rgb, ${ vec3( linear( 0x8a8068 ) ) }, smoothstep( 0.55, 0.95, g1 ) * 0.3 );
		diffuseColor.rgb = mix( diffuseColor.rgb, ${ RUST }, smoothstep( 0.8, 0.97, cbNoise( vec2( along * 5.0, vLocal.y * 0.5 ) + 9.0 ) ) * smoothstep( 0.2, 0.8, g1 ) * 0.45 );

	} else if ( vAux.z > 1.5 && vAux.z < 2.5 ) {

		// her deck: grey non-skid, worn pale down the middle where the pots are slid, wet dark at the edges, and stained
		float d1 = cbNoise( vLocal.xz * 1.4 ), d2 = cbNoise( vLocal.xz * vec2( 9.0, 1.3 ) + 2.0 ), d3 = cbHash( floor( vLocal.xz * 260.0 ) );
		float path = exp( - pow( vLocal.x / 0.75, 2.0 ) ) * smoothstep( 0.35, 0.8, d2 );
		diffuseColor.rgb *= 0.8 + 0.25 * d1 + 0.08 * d3;
		diffuseColor.rgb = mix( diffuseColor.rgb, ${ vec3( linear( 0xb9b7ab ) ) }, path * 0.28 );
		diffuseColor.rgb = mix( diffuseColor.rgb, ${ vec3( linear( 0x5b4334 ) ) }, smoothstep( 0.68, 0.9, cbNoise( vLocal.xz * 2.7 + 11.0 ) ) * 0.4 );

	} else if ( vAux.z > 2.5 ) {

		// rubber matting: a grid of holes
		vec2 h = fract( vLocal.xz / 0.055 ) - 0.5;
		diffuseColor.rgb *= smoothstep( 0.2, 0.3, length( h ) ) * 0.7 + 0.3;

	}
` );

		} );
		extend( this.fittings, ( shader ) => {

			shader.fragmentShader = shader.fragmentShader
				.replace( '#include <common>', '#include <common>\n' + NOISE )
				.replace( '#include <color_fragment>', /* glsl */`#include <color_fragment>
	float cbRust = 0.0;
	if ( vAux.z > 0.5 && vAux.z < 1.5 ) {

		// galvanised and painted steel, rusting through
		cbRust = smoothstep( 0.52, 0.86, cbNoise( vLocal.xy * 7.0 + vLocal.z * 5.0 ) * 0.7 + cbNoise( vLocal.zy * 23.0 + vLocal.x * 9.0 ) * 0.4 );
		diffuseColor.rgb = mix( diffuseColor.rgb, mix( ${ RUST }, ${ vec3( linear( 0x3c2012 ) ) }, cbNoise( vLocal.xz * 60.0 + vLocal.y * 40.0 ) ), cbRust * 0.85 );

	}
` )
				.replace( '#include <lights_physical_fragment>', '\troughnessFactor = mix( roughnessFactor, 0.85, cbRust );\n\tmetalnessFactor *= 1.0 - cbRust;\n#include <lights_physical_fragment>' );

		} );

	}

	setTopsides( hex ) {

		this.topsides.value.copy( linear( hex ?? TOPSIDES ) );

	}

}
