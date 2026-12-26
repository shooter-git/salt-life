// (M22) Any of the tools here in a browser whose shader compiler is as slow as a Windows laptop's: Direct3D's (FXC), on a first
// visit, on 16 threads with integrated graphics, fitted to its readings of v2.18.0 (docs/load-time.md). Loaded ahead of one, as
// on-gpu.mjs is, and after it:
//   node --import ./tools/on-gpu.mjs --import ./tools/slow-compiler.mjs <a tool or a script of your own>
// Each program linked takes a time by its fragment shader's length (some far more than their length: FAR), the ones on their way
// sharing CORES processors. Till it's up COMPLETION_STATUS_KHR says no, and whatever needs the program sooner (its link status, its
// logs, its uniforms and attributes, using it) holds the page, as there. The last LATE of it isn't told: the status says yes and
// the first use still waits, as Water's did for 4 s.
//   window.__slow   { jobs: [ { name, v, f, at, took, done } ], held: [ { name, by, at, ms } ] }: every program, and every hold over 20 ms
//   SLOW_CPU        the page's own thread this many times slower (4: the laptop's load here; workers aren't slowed)
//   SLOW_CORES      other than 6.1
//   SLOW_NONE=1     only the watching: nothing's slower
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export function slowCompiler( { cores, late, far, none } ) {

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
	const wait = ( program, by ) => {

		const job = program && of.get( program );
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
		const took = none ? 0 : 2823 * Math.pow( f.length / 1e5, 1.95 ) * ( kind ? far[ kind ] : 1 );
		advance( at );
		const job = { name, v: v.length, f: f.length, at: Math.round( at ), took: Math.round( took ), left: Math.max( took, 0.01 ) };
		of.set( p, job );
		jobs.push( job );
		running.push( job );
		return real.linkProgram.call( this, p );

	} );
	wrap( 'getProgramParameter', function ( p, k ) {

		const job = of.get( p );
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

		wait( p, name );
		return real[ name ].call( this, p, ...rest );

	} );

}

// how many times its length's worth each of these took there. (~: text in the shader, for one with no name)
export const FAR = { Water: 3.93, 'SkyCloudsPano': 33.2, 'SkyCloudsTrace': 33.2, 'veg-leaf-atlas-bake': 55, FishProp: 3.18, FishPropFins: 3.27, Fish: 2.87, 'veg-plant-leaf': 2.89, avatar: 6.5 };

const SPACES = process.env.ALL_THE_SPACES || fileURLToPath( new URL( '../../all-the-spaces', import.meta.url ) );
const { chromium } = await import( join( SPACES, 'node_modules/playwright/index.mjs' ) );
const launch = chromium.launch.bind( chromium );
chromium.launch = async ( options ) => {

	const browser = await launch( options ), newContext = browser.newContext.bind( browser );
	const prepare = async ( context ) => {

		await context.addInitScript( slowCompiler, { cores: Number( process.env.SLOW_CORES ) || 6.1, late: 0.09, far: FAR, none: !! process.env.SLOW_NONE } );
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
