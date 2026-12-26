import * as THREE from '../engine/index.js';
import { G } from '../core/Globals.js';

// (M22) A puff in the water where a shaft strikes: silt off the bottom, rust and flakes off steel, pale chips and dust off rock,
// a few scales off a fish it glances from. Soft round clouds that spread, slow and hang a second or two, lit as the specks about
// them are (MarineSnow) and by your light at night. One draw, only while there's one in the water; its program made after the
// start (App.prepareLate).
//   const p = new Puffs(); scene.add( p.mesh )
//   p.at( what, point, away )   what: 'sand' | 'steel' | 'rock' | 'pile' | 'scale'; away: the way it's thrown (unit)
//   p.update( dt, camera, underwater, torch )

const MAX = 48;
// colour, how many, size (m: from, to), thrown (m/s), life (s), opacity, sinks (m/s)
const KINDS = {
	sand: { col: 0xf0e4c8, n: 9, size: [ 0.1, 0.62 ], v: 0.6, life: 2.6, a: 0.6, sink: 0.03 },
	steel: { col: 0xffb27a, n: 10, size: [ 0.08, 0.42 ], v: 0.7, life: 2, a: 0.72, sink: 0.06 },
	rock: { col: 0xfaf4e6, n: 9, size: [ 0.08, 0.46 ], v: 0.6, life: 1.9, a: 0.6, sink: 0.05 },
	pile: { col: 0xb8a078, n: 6, size: [ 0.04, 0.26 ], v: 0.5, life: 1.5, a: 0.55, sink: 0.05 },
	scale: { col: 0xffffff, n: 10, size: [ 0.014, 0.022 ], v: 0.6, life: 1.8, a: 1, sink: 0.12 },
};

const VERTEX = /* glsl */`
#include <fog_pars_vertex>
attribute vec4 aAt; // where it began, when
attribute vec4 aGo; // its way, m/s; how long it lasts
attribute vec4 aLook; // size at the start, at the end; opacity; how fast it sinks
attribute vec3 aCol;
uniform float puffTime;
varying vec2 vUv;
varying vec3 vCol;
varying float vA;
varying float vY;
varying float vSeed;
void main() {
	float t = puffTime - aAt.w, k = clamp( t / aGo.w, 0.0, 1.0 );
	// (thrown out and stopped by the water within a hand's breadth or two)
	vec3 p = aAt.xyz + aGo.xyz * ( 1.0 - exp( - 4.0 * t ) ) / 4.0 - vec3( 0.0, aLook.w * t, 0.0 );
	float size = mix( aLook.x, aLook.y, 1.0 - exp( - 3.0 * k ) );
	vec4 mvPosition = viewMatrix * vec4( p, 1.0 );
	mvPosition.xy += position.xy * size * ( t < 0.0 || t > aGo.w ? 0.0 : 1.0 );
	vUv = uv - 0.5;
	vCol = aCol;
	vA = aLook.z * smoothstep( 0.0, 0.05, k ) * pow( 1.0 - k, 1.4 );
	vY = p.y;
	vSeed = aAt.w * 7.0 + aGo.x * 31.0;
	gl_Position = projectionMatrix * mvPosition;
	#include <fog_vertex>
}
`;

const FRAGMENT = /* glsl */`
#include <fog_pars_fragment>
uniform vec3 puffSun, puffSky, puffAbsorption, puffScattering, puffTorch;
uniform float puffSea;
varying vec2 vUv;
varying vec3 vCol;
varying float vA;
varying float vY;
varying float vSeed;
void main() {
	float r = length( vUv ) * 2.0;
	// (a ragged edge: no two alike)
	float a = atan( vUv.y, vUv.x );
	r += 0.14 * sin( a * 3.0 + vSeed ) + 0.09 * sin( a * 5.0 - vSeed * 1.7 );
	float d = vA * smoothstep( 1.0, 0.15, r );
	if ( d < 0.004 ) discard;
	vec3 light = ( puffSun * 0.2 + puffSky * 1.8 ) * exp( - ( puffAbsorption + puffScattering ) * max( 0.0, puffSea - vY ) ) + puffTorch;
	// (and by the water about it: a cloud of silt's the lighter patch in it, whatever it's of)
	gl_FragColor = vec4( vCol * ( light + fogColor * 1.7 ), d );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}
`;

const _c = new THREE.Color();

export class Puffs {

	constructor() {

		const plane = new THREE.PlaneGeometry( 1, 1 ), geo = this.geo = new THREE.InstancedBufferGeometry();
		geo.index = plane.index;
		geo.setAttribute( 'position', plane.getAttribute( 'position' ) );
		geo.setAttribute( 'uv', plane.getAttribute( 'uv' ) );
		this.attrs = {};
		for ( const [ k, n ] of [ [ 'aAt', 4 ], [ 'aGo', 4 ], [ 'aLook', 4 ], [ 'aCol', 3 ] ] ) {

			const a = this.attrs[ k ] = new THREE.InstancedBufferAttribute( new Float32Array( MAX * n ), n );
			a.setUsage( THREE.DynamicDrawUsage );
			geo.setAttribute( k, a );

		}

		for ( let i = 0; i < MAX; i ++ ) this.attrs.aAt.array[ i * 4 + 3 ] = - 100;
		geo.instanceCount = MAX;
		geo.boundingSphere = new THREE.Sphere( new THREE.Vector3(), 1e5 );
		this.time = 0;
		this.until = 0;
		this.next = 0;
		this.uniforms = {
			...THREE.UniformsUtils.clone( THREE.UniformsLib.fog ),
			puffTime: { value: 0 }, puffTorch: { value: new THREE.Vector3() }, puffSea: G.seaLevel,
			puffSun: G.sunColor, puffSky: G.skyIrradiance, puffAbsorption: G.waterAbsorption, puffScattering: G.waterScattering,
		};
		this.material = new THREE.ShaderMaterial( { name: 'Puffs', uniforms: this.uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, fog: true, transparent: true, depthWrite: false } );
		this.mesh = new THREE.Mesh( geo, this.material );
		this.mesh.name = 'Puffs';
		this.mesh.frustumCulled = false;
		this.mesh.matrixAutoUpdate = false;
		this.mesh.visible = false;
		this.last = new THREE.Vector3();

	}

	at( what, p, away ) {

		const K = KINDS[ what ] || KINDS.rock, { aAt, aGo, aLook, aCol } = this.attrs;
		_c.set( K.col );
		for ( let k = 0; k < K.n; k ++ ) {

			const i = this.next;
			this.next = ( i + 1 ) % MAX;
			const r = () => Math.random() - 0.5, s = 0.7 + Math.random() * 0.6, v = K.v * ( 0.5 + Math.random() );
			aAt.array.set( [ p.x + away.x * 0.08 + r() * 0.06, p.y + away.y * 0.08 + r() * 0.06, p.z + away.z * 0.08 + r() * 0.06, this.time + Math.random() * 0.06 ], i * 4 );
			aGo.array.set( [ ( away.x + r() * 1.3 ) * v, ( away.y + r() * 1.1 + 0.15 ) * v, ( away.z + r() * 1.3 ) * v, K.life * s ], i * 4 );
			aLook.array.set( [ K.size[ 0 ] * s, K.size[ 1 ] * s, K.a * ( 0.6 + Math.random() * 0.4 ), K.sink * s ], i * 4 );
			const g = 0.8 + Math.random() * 0.4;
			aCol.array.set( [ _c.r * g, _c.g * g, _c.b * g ], i * 3 );

		}

		for ( const a of Object.values( this.attrs ) ) a.needsUpdate = true;
		this.last.copy( p );
		this.until = this.time + K.life * 1.4;

	}

	update( dt, camera, underwater, torch = null ) {

		this.time += dt;
		this.mesh.visible = underwater && this.time < this.until;
		if ( ! this.mesh.visible ) return;
		this.uniforms.puffTime.value = this.time;
		const T = this.uniforms.puffTorch.value.set( 0, 0, 0 );
		if ( torch && torch.on ) {

			// (your light on it, as on the specks: MarineSnow)
			const d = this.last.distanceTo( torch.position ), a = G.waterAbsorption.value, s = G.waterScattering.value;
			const k = torch.intensity * ( 0.08 + 0.92 * THREE.MathUtils.smoothstep( G.night.value, 0, 0.6 ) ) / ( d * d + 0.4 ) * 0.3;
			T.set( torch.color.r * k * Math.exp( - ( a.x + s.x ) * d ), torch.color.g * k * Math.exp( - ( a.y + s.y ) * d ), torch.color.b * k * Math.exp( - ( a.z + s.z ) * d ) );

		}

	}

}
