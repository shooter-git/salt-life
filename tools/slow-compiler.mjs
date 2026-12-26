// (M22) Any of the tools here in a browser whose shader compiler is as slow as a Windows laptop's: Direct3D's (FXC), on a first
// visit, on 16 threads with integrated graphics, fitted to its readings of v2.18.0 (docs/load-time.md). Loaded ahead of one, as
// on-gpu.mjs is, and after it:
//   node --import ./tools/on-gpu.mjs --import ./tools/slow-compiler.mjs <a tool or a script of your own>
// Each program linked takes a time by its fragment shader's length (some far more than their length: FAR), the ones on their way
// sharing CORES processors. Till it's up COMPLETION_STATUS_KHR says no, and whatever needs the program sooner (its link status, its
// logs, its uniforms and attributes, using it) holds the page, as there. The last LATE of it isn't told: the status says yes and
// the first use still waits, as Water's did for 4 s.
// A program with less in it than it had there, for the same length, takes that much less: LESS, by how many operations are left once
// everything's inlined and the loops of a known length unrolled. An estimate; nothing here has been timed on Direct3D.
//
// What froze that laptop for 16 s, two seconds after it opened, isn't known. Two ways it may be:
//   (as it comes)   a program first drawn into several textures at once, and the clouds' two marches, are made over again by that
//                   draw, for as long again, by the graphics process's one thread: whatever's asked of it waits, and the next frame. It's what fits: the clouds were first drawn then, one takes 17 s, and the load itself,
//                   with a dozen long programs on their way, wasn't held at all
//   SLOW_HOLD=1     from ready on, while a program over HOLD ms is being made, every call that returns something waits, and so does
//                   the next frame
//   window.__slow   { jobs: [ { name, v, f, at, took, done } ], held: [ { name, by, at, ms } ] }: every program, and every hold over 20 ms
//   SLOW_CPU        the page's own thread this many times slower (4: the laptop's load here; workers aren't slowed)
//   SLOW_CORES      other than 6.1
//   SLOW_LENGTH=1   LESS left out: by its length alone
//   SLOW_NONE=1     only the watching: nothing's slower
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export function slowCompiler( { cores, late, far, less, none, hold } ) {

	const P = WebGL2RenderingContext.prototype, DONE = 0x91B1, jobs = [], held = [], running = [];
	let last = 0;
	window.__slow = { jobs, held };
	const texts = new WeakMap(), of = new WeakMap(), attached = new WeakMap(), real = {};
	const now = () => performance.now();
	// (every job on its way gets an equal share of the processors, at most one)
	const advance = ( to ) => {

		while ( running.length && last < to ) {

			const rate = Math.min( 1, cores / running.length ), next = Math.min( ...running.map( ( j ) => j.left ) ) / rate, dt = Math.min( next, to - last );
			last += dt;
			for ( let k = running.length - 1; k >= 0; k -- ) {

				running[ k ].left -= dt * rate;
				if ( running[ k ].left <= 1e-6 ) {

					running[ k ].done = last;
					running.splice( k, 1 );

				}

			}

		}

		last = to;

	};
	let open = false; // (from ready on)
	const mark = performance.mark.bind( performance );
	performance.mark = ( name, ...rest ) => {

		if ( name === 'load: ready' ) open = true;
		return mark( name, ...rest );

	};
	const long = () => {

		if ( ! hold || ! open ) return null;
		advance( now() );
		return running.find( ( j ) => j.took > hold );

	};
	let busy = 0, who = '';
	const held_ = ( by ) => {

		if ( now() < busy ) {

			const from = now();
			while ( now() < busy );
			held.push( { name: who, by: `its first draw (${ by })`, at: Math.round( from ), ms: Math.round( now() - from ) } );

		}

		const job = long(), from = now();
		if ( ! job ) return;
		while ( long() );
		held.push( { name: job.name, by, at: Math.round( from ), ms: Math.round( now() - from ) } );

	};
	const frame = window.requestAnimationFrame.bind( window );
	window.requestAnimationFrame = ( f ) => frame( ( t ) => {

		const from = now(), job = long(), drawing = from < busy;
		if ( ! job && ! drawing ) return f( t );
		const look = () => {

			if ( long() || now() < busy ) return void setTimeout( look, 20 );
			held.push( { name: job ? job.name : who, by: 'the frame', at: Math.round( from ), ms: Math.round( now() - from ) } );
			f( now() );

		};
		look();

	} );
	const wait = ( program, by ) => {

		const job = program && of.get( program );
		held_( by );
		if ( ! job || job.used ) return;
		job.used = true;
		const from = now();
		for ( advance( from ); job.done === undefined; advance( now() ) );
		if ( now() - from > 20 ) held.push( { name: job.name, by, at: Math.round( from ), ms: Math.round( now() - from ) } );

	};
	const wrap = ( name, f ) => {

		real[ name ] = P[ name ];
		P[ name ] = f;

	};
	wrap( 'shaderSource', function ( s, t ) {

		texts.set( s, t );
		return real.shaderSource.call( this, s, t );

	} );
	wrap( 'attachShader', function ( p, s ) {

		attached.set( p, [ ...( attached.get( p ) || [] ), texts.get( s ) || '' ] );
		return real.attachShader.call( this, p, s );

	} );
	wrap( 'linkProgram', function ( p ) {

		const [ v = '', f = '' ] = attached.get( p ) || [], named = /#define SHADER_NAME (.+)/.exec( f );
		const name = named ? named[ 1 ].trim() : '?', at = now();
		const kind = Object.keys( far ).find( ( k ) => name === k || k[ 0 ] === '~' && f.includes( k.slice( 1 ) ) );
		let took = none ? 0 : 2823 * Math.pow( f.length / 1e5, 1.95 ) * ( kind ? far[ kind ] : 1 );
		for ( const [ who, text, k ] of less ) if ( ( who === '*' ? ! kind : who === name ) && f.includes( text ) ) took *= k;
		advance( at );
		const job = { name, v: v.length, f: f.length, at: Math.round( at ), took: Math.round( took ), left: Math.max( took, 0.01 ) };
		of.set( p, job );
		jobs.push( job );
		running.push( job );
		return real.linkProgram.call( this, p );

	} );
	wrap( 'getProgramParameter', function ( p, k ) {

		const job = of.get( p );
		held_( 'getProgramParameter' );
		if ( job && ! job.used ) {

			if ( k !== DONE ) wait( p, 'getProgramParameter' );
			else {

				advance( now() );
				if ( job.done === undefined && job.left > job.took * late ) return false;

			}

		}

		return real.getProgramParameter.call( this, p, k );

	} );
	for ( const name of [ 'getProgramInfoLog', 'getUniformLocation', 'getActiveUniform', 'getActiveAttrib', 'getAttribLocation', 'getUniformBlockIndex', 'useProgram' ] ) wrap( name, function ( p, ...rest ) {

		if ( name === 'useProgram' ) current = p && of.get( p );
		wait( p, name );
		return real[ name ].call( this, p, ...rest );

	} );
	for ( const name of [ 'readPixels', 'getError', 'clientWaitSync', 'getQueryParameter', 'getParameter', 'getBufferSubData' ] ) wrap( name, function ( ...args ) {

		held_( name );
		return real[ name ].apply( this, args );

	} );
	// a first draw that has the program made over again
	let current = null, bound = null;
	const outputs = new WeakMap();
	wrap( 'bindFramebuffer', function ( t, b ) {

		if ( t !== this.READ_FRAMEBUFFER ) bound = b;
		return real.bindFramebuffer.call( this, t, b );

	} );
	wrap( 'drawBuffers', function ( list ) {

		if ( bound ) outputs.set( bound, list.filter( ( x ) => x !== this.NONE ).length );
		return real.drawBuffers.call( this, list );

	} );
	for ( const name of [ 'drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements' ] ) wrap( name, function ( ...args ) {

		const job = current;
		if ( job && ! job.drawn ) {

			job.drawn = Math.round( now() );
			if ( ! none && ( /^SkyClouds(Pano|Trace|March)$/.test( job.name ) || bound && outputs.get( bound ) > 1 ) ) {

				// (the graphics process's thread's: the page goes on till it next asks it something, or for a frame)
				busy = Math.max( now(), busy ) + job.took;
				who = job.name;

			}

		}

		return real[ name ].apply( this, args );

	} );

}

// how many times its length's worth each of these took there (`avatar`'s 18 s there was the freeze's, by the look of it, not its own)
export const FAR = { Water: 3.93, SkyCloudsPano: 33.2, SkyCloudsTrace: 33.2, SkyCloudsMarch: 33.2, 'veg-leaf-atlas-bake': 55, FishProp: 3.18, FishPropFins: 3.27, Fish: 2.87, 'veg-plant-leaf': 2.89 };
// [ whose ( *: any other's ), what's in it now, the share of what there was that's left ]
export const LESS = [
	[ 'SkyCloudsPano', 'scLightDepths', 0.36 ], [ 'SkyCloudsTrace', 'scLightDepths', 0.36 ], [ 'SkyCloudsMarch', 'scLightDepths', 0.36 ],
	[ 'veg-plant-leaf', 'int many = 3', 0.66 ],
	[ 'Water', 'define SHORE_ROUNDS', 0.6 ], [ 'Water', 'int boils', 0.55 ], [ 'Water', '#define WATER_PLAIN', 0.63 ],
	[ 'veg-leaf-atlas-bake', 'bool second', 0.06 ], [ 'FishProp', 'llCount', 0.76 ], [ 'FishPropFins', 'llCount', 0.76 ], [ 'Fish', 'llCount', 0.88 ], [ '*', 'llCount', 0.75 ],
];
const HOLD = 5000;

const SPACES = process.env.ALL_THE_SPACES || fileURLToPath( new URL( '../../all-the-spaces', import.meta.url ) );
const { chromium } = await import( join( SPACES, 'node_modules/playwright/index.mjs' ) );
const launch = chromium.launch.bind( chromium );
chromium.launch = async ( options ) => {

	const browser = await launch( options ), newContext = browser.newContext.bind( browser );
	const prepare = async ( context ) => {

		await context.addInitScript( slowCompiler, { cores: Number( process.env.SLOW_CORES ) || 6.1, late: 0.09, far: FAR, less: process.env.SLOW_LENGTH ? [] : LESS, none: !! process.env.SLOW_NONE, hold: process.env.SLOW_HOLD ? HOLD : 0 } );
		if ( Number( process.env.SLOW_CPU ) ) context.on( 'page', async ( page ) => {

			const session = await context.newCDPSession( page );
			await session.send( 'Emulation.setCPUThrottlingRate', { rate: Number( process.env.SLOW_CPU ) } );

		} );
		return context;

	};
	browser.newContext = async ( o ) => prepare( await newContext( o ) );
	browser.newPage = async ( o ) => ( await browser.newContext( o ) ).newPage();
	return browser;

};
