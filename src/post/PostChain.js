import * as THREE from '../engine/index.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SunShafts } from './SunShafts.js';

// The post chain on laptops (high tier): the scene in half float, shafts of light toward the sun
// (SunShafts), a soft bloom (the sun's glint on the sea, lit windows and lanterns at night) and SMAA,
// then tone mapping and sRGB output. Tidewater's own chain (GTAO, TAAU, motion blur, auto exposure,
// lens flare) needed its WebGPU engine; phones keep drawing straight to the screen.
//
// (v2.10.0) The world is drawn into a buffer of its own with several samples a pixel (`frame`; `samples`: post/Smoothing.js). It had one: the canvas's
// anti-aliasing never reached it, as only the chain's last pass is drawn to the canvas, so a laptop's rails, rods, rigging and
// palms were rougher than a phone's, with SMAA alone to smooth them. SMAA still follows, for what's jagged inside a surface
// (the sea's glints, the shaders' own edges). Everything after the world is drawn over whole screens, one sample a pixel and
// no depth, and the chain is run here rather than by three's EffectComposer, whose two buffers are alike (both would be
// multisampled, with depths of their own) and trade places from frame to frame.


// a pass's shader reading the frame, with the shafts' light added to what it read (`to`)
function withRays( material, read, to, more = '' ) {

	if ( ! material.fragmentShader.includes( read ) ) throw new Error( 'PostChain: three\'s ' + material.name + ' has changed' );
	material.fragmentShader = material.fragmentShader
		.replace( 'uniform sampler2D tDiffuse;', 'uniform sampler2D tDiffuse;\nuniform sampler2D tRays;\nuniform float raysOn;' )
		.replace( read, `${ read }\n\t${ to }.rgb += texture2D( tRays, vUv ).rgb * raysOn;${ more }` );

}

// UnrealBloomPass without its last step: its light is left in `texture`, for the output pass to add as it reads the frame (the
// same sum, without drawing over the whole frame once more to blend it in); and the shafts' added to the frame as it's read
class Bloom extends UnrealBloomPass {

	constructor( size, strength, radius, threshold, rays ) {

		super( size, strength, radius, threshold );
		const m = this.materialHighPassFilter;
		m.uniforms.tRays = rays.texture;
		m.uniforms.raysOn = rays.on;
		withRays( m, 'vec4 texel = texture2D( tDiffuse, vUv );', 'texel' );

	}

	get texture() {

		return this.renderTargetsHorizontal[ 0 ].texture;

	}

	draw( renderer, source ) {

		const quad = this._fsQuad, to = ( target, material ) => {

			quad.material = material;
			renderer.setRenderTarget( target );
			quad.render( renderer );

		};

		this.highPassUniforms[ 'tDiffuse' ].value = source;
		this.highPassUniforms[ 'luminosityThreshold' ].value = this.threshold;
		to( this.renderTargetBright, this.materialHighPassFilter );
		let from = this.renderTargetBright;
		for ( let i = 0; i < this.nMips; i ++ ) {

			const blur = this.separableBlurMaterials[ i ], U = blur.uniforms;
			U[ 'colorTexture' ].value = from.texture;
			U[ 'direction' ].value = UnrealBloomPass.BlurDirectionX;
			to( this.renderTargetsHorizontal[ i ], blur );
			U[ 'colorTexture' ].value = this.renderTargetsHorizontal[ i ].texture;
			U[ 'direction' ].value = UnrealBloomPass.BlurDirectionY;
			to( this.renderTargetsVertical[ i ], blur );
			from = this.renderTargetsVertical[ i ];

		}

		const U = this.compositeMaterial.uniforms;
		U[ 'bloomStrength' ].value = this.strength;
		U[ 'bloomRadius' ].value = this.radius;
		U[ 'bloomTintColors' ].value = this.bloomTintColors;
		to( this.renderTargetsHorizontal[ 0 ], this.compositeMaterial );

	}

}

export class PostChain {

	constructor( renderer, scene, camera, { samples = 4 } = {} ) {

		this.renderer = renderer;
		this.scene = scene;
		this.camera = camera;
		const size = this._size = renderer.getDrawingBufferSize( new THREE.Vector2() );
		// the world, as it's drawn; the shafts' light, at half its size; and the picture, tone mapped, for SMAA to smooth onto the canvas
		this.frame = new THREE.WebGLRenderTarget( size.x, size.y, { type: THREE.HalfFloatType, samples, resolveDepthBuffer: false } );
		this.rays = new THREE.WebGLRenderTarget( half( size.x ), half( size.y ), { type: THREE.HalfFloatType, depthBuffer: false } );
		this.picture = new THREE.WebGLRenderTarget( size.x, size.y, { depthBuffer: false } );
		this.frame.texture.name = 'PostChain.frame';
		this.rays.texture.name = 'PostChain.rays';
		this.picture.texture.name = 'PostChain.picture';
		// shafts of light toward the sun (SunShafts), before the bloom
		this.shafts = new SunShafts();
		this.shafts.pass.renderToScreen = false;
		const rays = this._rays = { texture: { value: this.rays.texture }, on: { value: 0 } };
		this.bloom = new Bloom( size.clone(), 0.18, 0.55, 0.92, rays );
		// ((v2.2.3) its alpha 1: the boats' height is left in the frame's alpha for the sea (SeenInWater), read by now, and the canvas
		// has an alpha channel, so the page behind it showed through. SMAA after it carries the 1 to the canvas; (v2.10.0) and the
		// shafts' light and the bloom's added as the frame's read)
		const output = this.output = new OutputPass(), M = output.material;
		withRays( M, 'gl_FragColor = texture2D( tDiffuse, vUv );', 'gl_FragColor', '\n\tgl_FragColor.rgb += texture2D( tBloom, vUv ).rgb;' );
		const fs = M.fragmentShader, end = fs.lastIndexOf( '}' );
		M.fragmentShader = ( fs.slice( 0, end ) + '\tgl_FragColor.a = 1.0;\n' + fs.slice( end ) ).replace( 'uniform sampler2D tRays;', 'uniform sampler2D tRays;\nuniform sampler2D tBloom;' );
		M.uniforms.tRays = rays.texture;
		M.uniforms.raysOn = rays.on;
		M.uniforms.tBloom = { value: this.bloom.texture };
		output.renderToScreen = false;
		this.smaa = new SMAAPass();
		this.smaa.setSize( size.x, size.y );
		this.smaa.renderToScreen = true;
		for ( const pass of [ this.shafts.pass, output, this.smaa ] ) pass.clear = false; // (each covers the whole of what it draws to; SMAA's below)

	}

	// (M22) the passes' programs asked for now, made in the background while the island is: at the first frame each was asked for
	// and waited on in turn. (But the output pass's, which three writes as it first draws)
	ask() {

		const r = this.renderer, was = r.getRenderTarget(), camera = new THREE.OrthographicCamera(), quad = new THREE.BufferGeometry();
		for ( const [ name, n ] of [ [ 'position', 3 ], [ 'uv', 2 ] ] ) quad.setAttribute( name, new THREE.BufferAttribute( new Float32Array( 3 * n ), n ) );
		const ask = ( target, ...materials ) => {

			r.setRenderTarget( target );
			for ( const m of materials ) if ( m ) r.compile( new THREE.Mesh( quad, m ), camera );

		};

		const B = this.bloom, S = this.smaa;
		ask( this.rays, this.shafts.pass.material, B.materialHighPassFilter, ...B.separableBlurMaterials, B.compositeMaterial, S._materialEdges, S._materialWeights );
		ask( null, S._materialBlend );
		r.setRenderTarget( was );

	}

	// how many samples a pixel the world's drawn with (0: one)
	get samples() {

		return this.frame.samples;

	}

	set samples( n ) {

		if ( n === this.frame.samples ) return;
		this.frame.samples = n;
		this.frame.dispose(); // (made again, so, by the next frame)

	}

	render() {

		const r = this.renderer, size = r.getDrawingBufferSize( _size );
		// follow the stage's resizes (rotation, dynamic resolution)
		if ( ! size.equals( this._size ) ) {

			this._size.copy( size );
			this.frame.setSize( size.x, size.y );
			this.rays.setSize( half( size.x ), half( size.y ) );
			this.picture.setSize( size.x, size.y );
			this.bloom.setSize( size.x, size.y );
			this.smaa.setSize( size.x, size.y );

		}

		this.shafts.update( this.camera, size.x, size.y );
		r.setRenderTarget( this.frame );
		r.render( this.scene, this.camera );
		const autoClear = r.autoClear, shafts = this.shafts.pass;
		r.autoClear = false;
		this._rays.on.value = shafts.enabled ? 1 : 0;
		if ( shafts.enabled ) shafts.render( r, this.rays, this.frame );
		this.bloom.draw( r, this.frame.texture );
		this.output.render( r, this.picture, this.frame );
		r.autoClear = autoClear;
		this.smaa.clear = true; // (its edges' pass leaves out the pixels with none)
		this.smaa.render( r, null, this.picture );
		r.setRenderTarget( null );

	}

	dispose() {

		for ( const x of [ this.frame, this.rays, this.picture, this.shafts.pass, this.bloom, this.output, this.smaa ] ) x.dispose();

	}

}

const _size = new THREE.Vector2();
const half = ( n ) => Math.max( 1, Math.round( n / 2 ) );
