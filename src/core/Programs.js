// (M22) Which programs are made, and when it's safe to use one, with a graphics card. Its driver makes them in the background and
// says when it has (KHR_parallel_shader_compile); used any sooner, one holds the page till it's made, twenty seconds of it for the
// longest on a Windows laptop's first visit. Three's own compileAsync isn't enough to go by: it looks at the program each
// material's drawing with now, so that of a material drawn elsewhere meanwhile, in another light, is taken for the one asked for;
// and a program can say it's made a little before it is.
//
//   const P = new Programs( renderer );   (renderer.compile told of: whatever's compiled is noted, and when)
//   P.of( root, ... )     the programs its materials have, as a Set (straight after compiling it: those it'll be drawn with)
//   P.made( programs )    are they all, and long enough ago to use?
//   P.ready( programs )   a promise of that; once the game's started ( P.started ) with each one's first use after
//   P.use( programs )     their first use: their uniforms and attributes looked up

const GRACE = 0.12; // of the time one took, after it says it's made, before it's used in play
const LOOK = 20; // ms between looks

export class Programs {

	constructor( renderer ) {

		this.renderer = renderer;
		this.started = false;
		this.paused = false; // (nothing asked of the driver for now: App's first draw of the clouds)
		this._asked = new WeakMap(); // program -> [ when it was asked for, when it said it was made ]
		this._turn = null;
		const compile = renderer.compile;
		renderer.compile = ( ...args ) => {

			const materials = compile.apply( renderer, args );
			this.note();
			return materials;

		};
		renderer.compileAsync = async ( root, camera, into = null ) => {

			// (in play one after another: several long ones at once are what a laptop's frames stopped for, as far as is known)
			const before = this._turn;
			let done;
			this._turn = new Promise( ( resolve ) => done = resolve );
			if ( this.started ) await before;
			try {

				renderer.compile( root, camera, into );
				await this.ready( this.of( root ) );
				return root;

			} finally {

				done();

			}

		};

	}

	note() {

		const now = performance.now();
		for ( const p of this.renderer.info.programs ) if ( ! this._asked.has( p ) ) this._asked.set( p, [ now, 0 ] );

	}

	of( ...roots ) {

		const out = new Set(), P = this.renderer.properties;
		for ( const root of roots.flat() ) root.traverse( ( o ) => {

			for ( const m of [ o.material ].flat() ) if ( m && P.get( m ).programs ) for ( const p of P.get( m ).programs.values() ) out.add( p );

		} );
		return out;

	}

	made( programs ) {

		const now = performance.now();
		let all = true;
		for ( const p of programs ) {

			if ( p.program === undefined ) continue; // (done with, and gone)
			if ( ! p.isReady() ) return false;
			const t = this._asked.get( p );
			// (each one's own while, from when it's first seen to be made; none for one that's been used)
			if ( ! t || t[ 1 ] === - 1 ) continue;
			if ( ! t[ 1 ] ) t[ 1 ] = now;
			if ( this.started && now - t[ 1 ] < GRACE * ( t[ 1 ] - t[ 0 ] ) ) all = false;

		}

		return all;

	}

	ready( programs ) {

		return new Promise( ( resolve ) => {

			const look = () => {

				if ( this.paused || ! this.made( programs ) ) return void setTimeout( look, LOOK );
				if ( this.started ) this.use( programs );
				resolve();

			};

			look();

		} );

	}

	use( programs ) {

		for ( const p of programs ) if ( p.program !== undefined ) {

			p.getUniforms();
			p.getAttributes();
			const t = this._asked.get( p );
			if ( t ) t[ 1 ] = - 1;

		}

	}

}
