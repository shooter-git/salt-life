import {
	Scene, PerspectiveCamera, OrthographicCamera, Matrix4, Quaternion, Vector2, Vector3, Mesh, BufferGeometry, Float32BufferAttribute,
	ShaderMaterial, DirectionalLight, HemisphereLight, FramebufferTexture, LinearFilter, PMREMGenerator,
	WebGLRenderTarget, HalfFloatType, NoToneMapping, CustomBlending, OneFactor, OneMinusSrcAlphaFactor, Color,
} from '../engine/index.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FishProps } from '../world/village/FishProps.js';
import { seedOf } from '../world/fish/LegendLooks.js';
import { FISH, fishLengthCm } from './FishTable.js';
import { holdLocalLights } from '../materials/LocalLights.js';
import { holdCloudShadows } from '../materials/CloudShadows.js';

// The catch card's studio portrait of the fish: the real game model (world/fish, baked by the
// village's FishProps like the fish on ice and on the line), side-on and horizontal (nose left, as in
// a field guide), in its own light.
//
// Tidewater drew it with its WebGPU engine into the card's own canvas. Here it is drawn into the game's
// canvas, inside the card's stage (a scissored viewport), with no second WebGL context and no
// read-back: when the card opens, the world's last frame is copied to a texture on the GPU, and while
// the card is up that frame, blurred and dimmed, and the fish are all that's drawn (cheaper than the
// world). The card's DOM above has no backdrop blur of its own then (GameHUD: .is-gl).
//
//   const fp = new FishPortrait( materials, { lite } );  fp.compile( renderer, environment )  (with the load's shaders)
//   fp.attach( canvas )     the card's stage canvas: the fish is drawn over its box; detach() stops it
//   fp.show( species, kg )  start the card's animation (slide in, tail flick, slow turn)
//   fp.update( dt );  if ( fp.active ) fp.render( renderer, drawWorld )  (App, in place of the world)

// model frame (nose +z, back +y, left flank +x) -> nose toward -x (left on screen), back up, left
// flank toward +z (the camera). FishProps applies a pose after the frame: 'side', undone here.
const PORTRAIT = new Matrix4().makeBasis( new Vector3( 0, 0, 1 ), new Vector3( 0, 1, 0 ), new Vector3( - 1, 0, 0 ) );
const SIDE = new Matrix4().makeBasis( new Vector3( 0, 1, 0 ), new Vector3( 0, 0, 1 ), new Vector3( 1, 0, 0 ) );
const FRAME = PORTRAIT.clone().multiply( SIDE.clone().invert() );
const CURLS = [ - 0.8, - 0.4, 0, 0.4, 0.8 ]; // the tail flick, baked (FishProps bends the body as it builds)
const VFOV = 16; // degrees: a long lens, little perspective distortion
const EXPOSURE = 1.15;
const STUDIO_ENV = 0.35; // the room's light (above the low tier), and the fill light with it
const STUDIO_FILL = 0.3;
const FADE_IN = 0.42; // s: the world dims and blurs as the card comes up
// (Salt Life) a spiny lobster: turned to show its back, framed for its antennae (they reach most of a
// body length ahead of it: its share of the stage, and moved this far toward its tail, of its length)
const LOBSTER_VIEW = { roll: 0.8, fill: 0.42, x: 0.42 };
// (M22) a golden crab: facing away over the top of the card, its back tipped to be seen; its legs reach well past its shell's width
// (tall, y: its claws reach further up than its legs do down, and it's half as high as it's wide, so on a wide, low stage it's fitted by its
// height, and sits lower: they were cut off)
const CRAB_VIEW = { roll: 0, fill: 0.42, tall: 0.92, x: 0, y: - 0.11, turn: new Quaternion().setFromAxisAngle( new Vector3( 1, 0, 0 ), 0.95 ).multiply( new Quaternion().setFromAxisAngle( new Vector3( 0, 1, 0 ), - Math.PI / 2 ) ) };

const _q = new Quaternion(), _q2 = new Quaternion(), _a = new Vector3(), _size = new Vector2(), _clear = new Color();

// the world's frame behind the card: blurred (a golden-angle disc of samples), a little desaturated
// and darkened toward the edges (Tidewater's scrim: rgba(10, 22, 34, 0.55) in the middle to
// rgba(4, 9, 15, 0.86) at the edges, over a 10 px blur)
const BACKDROP = {
	vertexShader: /* glsl */`
		varying vec2 vUv;
		void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4( position.xy, 0.0, 1.0 ); }`,
	fragmentShader: /* glsl */`
		uniform sampler2D frame;
		uniform vec2 texel;
		uniform float radius; // px
		uniform float fade; // 0 the frame as it was .. 1 dimmed and blurred
		varying vec2 vUv;
		void main() {
			vec3 sum = texture2D( frame, vUv ).rgb;
			float r = radius * fade;
			for ( int i = 1; i < 16; i ++ ) {
				float f = float( i );
				float a = f * 2.39996;
				sum += texture2D( frame, vUv + vec2( cos( a ), sin( a ) ) * sqrt( f / 15.0 ) * r * texel ).rgb;
			}
			vec3 c = sum / 16.0;
			c = mix( c, vec3( dot( c, vec3( 0.299, 0.587, 0.114 ) ) ), 0.2 * fade );
			float k = smoothstep( 0.0, 1.0, length( ( vUv - 0.5 ) / vec2( 0.7, 0.6 ) ) );
			vec4 scrim = mix( vec4( 10.0, 22.0, 34.0, 0.55 * 255.0 ), vec4( 4.0, 9.0, 15.0, 0.86 * 255.0 ), k ) / 255.0;
			gl_FragColor = vec4( mix( c, scrim.rgb, scrim.a * fade ), 1.0 );
		}`,
};

// (v2.10.0) the fish from its own buffer, over the backdrop: tone mapped here, its edges by how much of each pixel it covers
const OVER = {
	vertexShader: BACKDROP.vertexShader,
	fragmentShader: /* glsl */`
		uniform sampler2D fish;
		varying vec2 vUv;
		void main() {
			vec4 c = texture2D( fish, vUv );
			if ( c.a < 0.004 ) discard;
			gl_FragColor = vec4( c.rgb / c.a, 1.0 );
			#include <tonemapping_fragment>
			#include <colorspace_fragment>
			gl_FragColor *= c.a;
		}`,
};
const SAMPLES = 4;

export class FishPortrait {

	// materials: the fish's and their fins' (CatchDisplay's: the swimming fish's skin,
	// fish/FishMaterial.js); lite: the low tier's (and no studio of its own: the world's sky); smooth ((v2.10.0) on high, whose
	// canvas isn't anti-aliased: App): the fish drawn into a buffer of its own that is
	constructor( materials, { lite = false, smooth = false } = {} ) {

		this.materials = materials;
		this.lite = lite;
		this.target = smooth ? new WebGLRenderTarget( 1, 1, { type: HalfFloatType, samples: SAMPLES, resolveDepthBuffer: false } ) : null;
		this.scene = new Scene();
		this.camera = new PerspectiveCamera( VFOV, 2.4, 0.05, 50 );
		// the studio: a warm key light from the upper front left, a cool rim behind, a soft fill; above
		// the low tier also a room around them (compile: three's RoomEnvironment), its bright panels
		// mirrored in the wet skin and the silver
		const key = new DirectionalLight( 0xfff1e0, 3.0 );
		key.position.set( - 0.45, 0.78, 0.55 );
		const rim = new DirectionalLight( 0xcfe2ff, 1.4 );
		rim.position.set( 0.6, 0.35, - 0.75 );
		this.fill = new HemisphereLight( 0xe4ecf0, 0x403a34, 0.9 );
		this.scene.add( key, rim, this.fill );
		this.studio = null; // the room's PMREM
		this.offstage = null; // ((M22) App.offstage: a mesh not drawn till its programs are made)
		this.meshes = {}; // species -> one mesh per curl

		const quad = new BufferGeometry();
		quad.setAttribute( 'position', new Float32BufferAttribute( [ - 1, - 1, 0, 3, - 1, 0, - 1, 3, 0 ], 3 ) );
		this.backdrop = new Mesh( quad, new ShaderMaterial( {
			...BACKDROP, depthTest: false, depthWrite: false, toneMapped: false,
			uniforms: { frame: { value: null }, texel: { value: new Vector2() }, radius: { value: 14 }, fade: { value: 0 } },
		} ) );
		this.backdrop.frustumCulled = false;
		this.backScene = new Scene();
		this.backScene.add( this.backdrop );
		this.backCamera = new OrthographicCamera();
		if ( this.target ) {

			this.over = new Mesh( quad, new ShaderMaterial( {
				...OVER, depthTest: false, depthWrite: false, uniforms: { fish: { value: this.target.texture } },
				transparent: true, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
			} ) );
			this.over.frustumCulled = false;
			this.overScene = new Scene();
			this.overScene.add( this.over );

		}

		this.stage = null; // the card's stage element: where the fish is drawn
		this.live = false; // drawing for a card
		this.species = null;
		this.kg = 0;
		this.t = 0;
		this.frame = null; // FramebufferTexture: the world's last frame (while a card is up)
		this._capture = false;
		this._drawn = false; // the card's first frame drawn: a copy after it is for a new size

	}

	get active() {

		return this.live && this.species !== null;

	}

	_drawStudio( renderer, room ) {

		const pmrem = new PMREMGenerator( renderer );
		this.studio = pmrem.fromScene( room, 0.04 );
		room.dispose();
		pmrem.dispose();

	}

	// (M22) the room's light made as the game loads, its programs asked for first, with a graphics card: drawn at once after the start,
	// each held the page till it was made. (As PMREMGenerator draws it: into half floats, no tone mapping) -> what draws it
	askForStudio( renderer, programs ) {

		if ( this.lite ) return () => {};
		const room = new RoomEnvironment(), into = new WebGLRenderTarget( 1, 1, { type: HalfFloatType } );
		const was = renderer.getRenderTarget(), tone = renderer.toneMapping;
		renderer.toneMapping = NoToneMapping;
		renderer.setRenderTarget( into );
		renderer.compile( room, this.camera );
		renderer.setRenderTarget( was );
		renderer.toneMapping = tone;
		into.dispose();
		const asked = programs.of( room );
		return () => programs.ready( asked ).then( () => this._drawStudio( renderer, room ) );

	}

	// with the load's shaders: the fish materials in this light, and the backdrop (stand-in fish: any
	// geometry gives the same programs; hidden, never drawn). environment: the world's, for the low tier's studio
	compile( renderer, environment = null ) {

		const g = new BufferGeometry();
		g.setAttribute( 'position', new Float32BufferAttribute( [ 0, 0, 0, 0.1, 0, 0, 0, 0.1, 0 ], 3 ) );
		g.setAttribute( 'normal', new Float32BufferAttribute( [ 0, 0, 1, 0, 0, 1, 0, 0, 1 ], 3 ) );
		// ((M17) hidden: three compiles what's hidden too, and a card up while this runs, in the first second or so after the
		// start, drew them in its scene)
		// ((M22) with a graphics card each species has a skin of its own, asked for as one's hooked: readyFor)
		const stand = this.offstage ? [] : this.materials.map( ( m ) => Object.assign( new Mesh( g, m ), { visible: false } ) );
		const frame = new FramebufferTexture( 1, 1 );
		if ( this.lite ) this.scene.environment = environment;
		else {

			if ( ! this.studio ) this._drawStudio( renderer, new RoomEnvironment() );
			this.scene.environment = this.studio.texture;
			this.scene.environmentIntensity = STUDIO_ENV;
			this.fill.intensity = STUDIO_FILL;

		}

		if ( stand.length ) this.scene.add( ...stand );
		this.backdrop.material.uniforms.frame.value = frame;
		// (a program's made for what it's drawn into)
		const into = renderer.getRenderTarget();
		if ( this.target ) renderer.setRenderTarget( this.target );
		const fish = renderer.compileAsync( this.scene, this.camera );
		renderer.setRenderTarget( into );
		const done = Promise.all( [ fish, renderer.compileAsync( this.backScene, this.backCamera ), this.target ? renderer.compileAsync( this.overScene, this.backCamera ) : null ] );
		return done.finally( () => {

			this.scene.remove( ...stand );
			g.dispose();
			frame.dispose();
			this.backdrop.material.uniforms.frame.value = null;

		} );

	}

	// the card's stage canvas (GameHUD): the fish is drawn over its box, in the game's canvas
	attach( canvas ) {

		if ( ! canvas || ! canvas.parentElement ) return false;
		this.stage = canvas.parentElement;
		this.live = true;
		return true;

	}

	// ((M22) legend: as its kind's legend looks, world/fish/LegendLooks.js)
	show( species, kg, legend = false ) {

		if ( ! FISH[ species ] ) return;
		this.species = species;
		this.legend = legend;
		this.kg = kg;
		this.t = 0;
		this._capture = true;
		this._drawn = false;

	}

	detach() {

		this.live = false;
		this.species = null;
		this.stage = null;
		for ( const list of Object.values( this.meshes ) ) for ( const m of list ) m.visible = false;
		// (the copied frame is the size of the screen: only kept while a card is up)
		if ( this.frame ) this.frame.dispose();
		if ( this.target ) this.target.dispose();
		this.frame = null;
		this.backdrop.material.uniforms.frame.value = null;

	}

	update( dt ) {

		if ( this.active ) this.t += dt;

	}

	// (no catalogue thumbnails in Salt Life)
	thumbnail() {

		return Promise.resolve( null );

	}

	thumbUrl() {

		return null;

	}

	// the species' fish, baked at unit length in each curl, the first time it is caught
	_meshes( species, legend = false ) {

		const key = legend ? species + '*' : species;
		let list = this.meshes[ key ];
		if ( list ) return list;
		list = this.meshes[ key ] = CURLS.map( ( curl ) => {

			const fp = new FishProps();
			fp.add( 'whole', FISH[ species ].model, FRAME, 'side', 1, { curl, wet: 1, seed: legend ? seedOf( species ) : 0.37, legend } );
			fp.build( { lod: 0, skinned: true, lite: this.lite } );
			const mesh = fp.fishMesh;
			mesh.castShadow = mesh.receiveShadow = false;
			mesh.frustumCulled = false;
			mesh.visible = false;
			this.scene.add( mesh );
			if ( this.offstage ) this.offstage( mesh, this.scene, this.camera, this.target );
			return mesh;

		} );
		return list;

	}

	_frame( renderer ) {

		renderer.getDrawingBufferSize( _size );
		const w = Math.max( 1, _size.x ), h = Math.max( 1, _size.y );
		if ( ! this.frame || this.frame.image.width !== w || this.frame.image.height !== h ) {

			if ( this.frame ) this.frame.dispose();
			this.frame = new FramebufferTexture( w, h );
			this.frame.minFilter = this.frame.magFilter = LinearFilter;
			this._capture = true;

		}

		return this.frame;

	}

	// the card animation (Tidewater's): the fish slides in from the left with a tail flick and
	// settles, then turns slowly
	_pose( t ) {

		const ease = ( x ) => 1 - Math.pow( 1 - Math.min( 1, Math.max( 0, x ) ), 3 );
		const inT = ease( t / 0.7 );
		const settle = Math.exp( - Math.max( 0, t - 0.55 ) * 4 ) * Math.sin( Math.max( 0, t - 0.55 ) * 9 );
		return {
			x: - ( 1 - inT ) * 1.6 + settle * 0.05,
			y: ( 1 - inT ) * 0.25,
			yaw: - ( 1 - inT ) * 0.9 + Math.sin( t * 0.55 ) * 0.2 * inT,
			roll: ( 1 - inT ) * 0.5 + Math.sin( t * 0.4 + 1 ) * 0.05,
			pitch: ( 1 - inT ) * - 0.3 + Math.sin( t * 0.7 ) * 0.03,
			curl: Math.sin( t * 13 ) * 0.9 * Math.exp( - t * 1.6 ) * ( t < 0.1 ? t * 10 : 1 ),
		};

	}

	// (M22) a fish is on: its likeness made, and its skin's programs asked for, for the card if it's landed
	readyFor( species, legend = false ) {

		if ( this.offstage && FISH[ species ] ) this._meshes( species, legend );

	}

	// in place of the world's frame while the card is up. drawWorld() draws the world: the frame the
	// card opens on is copied from it (and again if the canvas changes size). (Salt Life: that frame
	// shows the world alone, the card from the next: the world and the fish in one frame were more
	// triangles than a low-powered device's budget)
	render( renderer, drawWorld ) {

		const frame = this._frame( renderer );
		if ( this._capture ) {

			drawWorld();
			renderer.setRenderTarget( null );
			renderer.copyFramebufferToTexture( frame );
			this._capture = false;
			// (copied again for a new size with the card up: that frame blurred and dimmed at once, as the
			// card has it, or the world shows bare for a frame, a flash; the fish is back from the next)
			if ( this._drawn ) this._backdrop( renderer, frame );
			this._drawn = true;
			return;

		}

		const autoClear = renderer.autoClear, exposure = renderer.toneMappingExposure;
		this._backdrop( renderer, frame );

		// the fish, in the stage's box
		const box = this.stage && this.stage.getBoundingClientRect();
		const cv = renderer.domElement.getBoundingClientRect();
		if ( box && box.width > 1 && box.height > 1 ) {

			const list = this._meshes( this.species, this.legend );
			const p = this._pose( this.t );
			const pick = Math.round( ( Math.max( - 0.8, Math.min( 0.8, p.curl ) ) + 0.8 ) / 0.4 );
			const L = fishLengthCm( this.species, this.kg ) / 100;
			const lob = { lobster: LOBSTER_VIEW, goldenCrab: CRAB_VIEW }[ FISH[ this.species ].model ];
			list.forEach( ( m, i ) => {

				m.visible = i === pick;
				if ( i !== pick ) return;
				_q.setFromAxisAngle( _a.set( 0, 1, 0 ), p.yaw );
				_q.multiply( _q2.setFromAxisAngle( _a.set( 0, 0, 1 ), p.pitch ) );
				_q.multiply( _q2.setFromAxisAngle( _a.set( 1, 0, 0 ), p.roll + ( lob ? lob.roll : 0 ) ) );
				if ( lob && lob.turn ) _q.multiply( lob.turn );
				m.quaternion.copy( _q );
				m.position.set( ( p.x + ( lob ? lob.x : 0 ) ) * L, ( p.y + ( lob && lob.y || 0 ) ) * L, 0 );
				m.scale.setScalar( L );

			} );

			this._aim( L, box.width / box.height, lob ? Math.min( lob.fill, ( lob.tall || Infinity ) * box.height / box.width ) : undefined );
			const x = box.left - cv.left, y = cv.bottom - box.bottom, T = this.target;
			if ( T ) {

				const k = renderer.getPixelRatio(), w = Math.max( 1, Math.round( box.width * k ) ), h = Math.max( 1, Math.round( box.height * k ) );
				if ( T.width !== w || T.height !== h ) T.setSize( w, h );
				const alpha = renderer.getClearAlpha();
				renderer.getClearColor( _clear );
				renderer.setClearColor( 0x000000, 0 );
				renderer.setRenderTarget( T );
				renderer.clear();
				holdLocalLights( () => holdCloudShadows( () => renderer.render( this.scene, this.camera ) ) );
				renderer.setRenderTarget( null );
				renderer.setClearColor( _clear, alpha );

			}

			renderer.setViewport( x, y, box.width, box.height );
			renderer.setScissor( x, y, box.width, box.height );
			renderer.setScissorTest( true );
			renderer.autoClear = false;
			renderer.clearDepth();
			renderer.toneMappingExposure = EXPOSURE * ( renderer.toneK || 1 ); // ((M20) at the curve's own: App's TONE)
			// (the fish's material also takes the island's lamps at night: not in the studio)
			if ( T ) renderer.render( this.overScene, this.backCamera );
			else holdLocalLights( () => holdCloudShadows( () => renderer.render( this.scene, this.camera ) ) );
			renderer.setScissorTest( false );
			renderer.setViewport( 0, 0, cv.width, cv.height );

		}

		renderer.autoClear = autoClear;
		renderer.toneMappingExposure = exposure;

	}

	// the world behind the card, blurred and dimmed, over the whole canvas
	_backdrop( renderer, frame ) {

		const u = this.backdrop.material.uniforms;
		u.frame.value = frame;
		u.texel.value.set( 1 / frame.image.width, 1 / frame.image.height );
		u.radius.value = 14 * renderer.getPixelRatio();
		u.fade.value = Math.min( 1, this.t / FADE_IN );
		const autoClear = renderer.autoClear;
		renderer.autoClear = true;
		renderer.render( this.backScene, this.backCamera );
		renderer.autoClear = autoClear;

	}

	// the camera: the fish's body length fills `fill` of the stage's width, seen a touch from above
	_aim( L, aspect, fill = 0.8 ) {

		const cam = this.camera;
		cam.aspect = aspect;
		const tanH = Math.tan( VFOV * Math.PI / 360 ) * aspect;
		const dist = ( L * 1.08 / fill ) / 2 / tanH;
		cam.near = Math.max( 0.02, dist - L * 2 );
		cam.far = dist + L * 4;
		cam.updateProjectionMatrix();
		cam.position.set( 0, dist * 0.06, dist );
		cam.lookAt( 0, 0, 0 );
		cam.updateMatrixWorld();

	}

}
