// (M22) The islanders' gestures, packed small (gestures.sh):
//   node gestures.mjs <baked.glb> <name=clip> ...   those clips of a baked character, as JSON: each bone's turns fifteen times a second
//     (and where its hips are), what doesn't move once
//   node gestures.mjs --pack <out.glb> <json> ...   them all in one glTF: the bones by name and nothing drawn, its turns in 16 bits
import { readFileSync, writeFileSync } from 'node:fs';
const args = process.argv.slice( 2 ), HZ = 15;
if ( args[ 0 ] !== '--pack' ) {

	const file = readFileSync( args[ 0 ] ), n = file.readUInt32LE( 12 ), J = JSON.parse( file.subarray( 20, 20 + n ) ), bin = file.subarray( 28 + n );
	const read = ( i ) => {

		const a = J.accessors[ i ], v = J.bufferViews[ a.bufferView ], k = { SCALAR: 1, VEC3: 3, VEC4: 4 }[ a.type ], at = ( v.byteOffset || 0 ) + ( a.byteOffset || 0 );
		return { k, d: new Float32Array( bin.buffer.slice( bin.byteOffset + at, bin.byteOffset + at + a.count * k * 4 ) ) };

	};
	const out = [];
	for ( const want of args.slice( 1 ) ) {

		const [ name, clip ] = want.split( '=' ), A = J.animations.find( ( x ) => x.name === clip ), T = [];
		if ( ! A ) throw new Error( `${ clip } isn't in ${ args[ 0 ] }` );
		let t0 = Infinity, t1 = 0;
		for ( const s of A.samplers ) { const d = read( s.input ).d; t0 = Math.min( t0, d[ 0 ] ); t1 = Math.max( t1, d[ d.length - 1 ] ); }
		const count = Math.max( 2, Math.round( ( t1 - t0 ) * HZ ) + 1 );
		for ( const c of A.channels ) {

			const node = J.nodes[ c.target.node ].name, turn = c.target.path === 'rotation';
			if ( ! turn && ! ( c.target.path === 'translation' && /Pelvis$/.test( node ) ) ) continue;
			const S = A.samplers[ c.sampler ], time = read( S.input ).d, { k, d } = read( S.output ), keys = [];
			for ( let i = 0; i < count; i ++ ) {

				const t = t0 + ( t1 - t0 ) * i / ( count - 1 );
				let j = 0;
				while ( j < time.length - 2 && time[ j + 1 ] < t ) j ++;
				const f = time.length < 2 ? 0 : Math.min( 1, Math.max( 0, ( t - time[ j ] ) / ( time[ j + 1 ] - time[ j ] ) ) ), a = d.subarray( j * k, j * k + k ), b = time.length < 2 ? a : d.subarray( j * k + k, j * k + 2 * k );
				const sign = turn && a.reduce( ( q, v, e ) => q + v * b[ e ], 0 ) < 0 ? - 1 : 1, v = Array.from( a, ( x, e ) => x + ( b[ e ] * sign - x ) * f ), len = turn ? Math.hypot( ...v ) : 1;
				keys.push( v.map( ( x ) => + ( x / len ).toFixed( 5 ) ) );

			}

			const still = keys.every( ( q ) => q.every( ( v, e ) => Math.abs( v - keys[ 0 ][ e ] ) < 0.002 ) );
			T.push( { node, turn, keys: still ? [ keys[ 0 ] ] : keys } );

		}

		out.push( { name, s: + ( t1 - t0 ).toFixed( 3 ), count, T } );

	}

	console.log( JSON.stringify( out ) );

} else {

	const clips = args.slice( 2 ).flatMap( ( f ) => JSON.parse( readFileSync( f, 'utf8' ) ) ), nodes = [], chunks = [], views = [], accessors = [];
	let size = 0;
	const put = ( arr, type, count, extra = {} ) => {

		const b = Buffer.from( arr.buffer, arr.byteOffset, arr.byteLength );
		views.push( { buffer: 0, byteOffset: size, byteLength: b.length } );
		chunks.push( b, Buffer.alloc( ( 4 - b.length % 4 ) % 4 ) );
		size += Math.ceil( b.length / 4 ) * 4;
		accessors.push( { bufferView: views.length - 1, componentType: arr instanceof Int16Array ? 5122 : 5126, count, type, ...extra } );
		return accessors.length - 1;

	};
	const nodeOf = ( name ) => { let i = nodes.findIndex( ( x ) => x.name === name ); if ( i < 0 ) i = nodes.push( { name } ) - 1; return i; };
	const animations = clips.map( ( c ) => {

		const all = put( Float32Array.from( { length: c.count }, ( _, i ) => c.s * i / ( c.count - 1 ) ), 'SCALAR', c.count, { min: [ 0 ], max: [ c.s ] } ), one = put( Float32Array.from( [ 0 ] ), 'SCALAR', 1, { min: [ 0 ], max: [ 0 ] } );
		const samplers = [], channels = [];
		for ( const t of c.T ) {

			const flat = t.keys.flat(), output = t.turn ? put( Int16Array.from( flat, ( v ) => Math.round( v * 32767 ) ), 'VEC4', t.keys.length, { normalized: true } ) : put( Float32Array.from( flat ), 'VEC3', t.keys.length );
			samplers.push( { input: t.keys.length > 1 ? all : one, output } );
			channels.push( { sampler: samplers.length - 1, target: { node: nodeOf( t.node ), path: t.turn ? 'rotation' : 'translation' } } );

		}

		return { name: c.name, samplers, channels };

	} );
	const json = Buffer.from( JSON.stringify( { asset: { version: '2.0', generator: 'Salt Life tools/characters/gestures.mjs' }, scene: 0, scenes: [ { nodes: nodes.map( ( _, i ) => i ) } ], nodes, animations, accessors, bufferViews: views, buffers: [ { byteLength: size } ] } ) );
	const pad = Buffer.concat( [ json, Buffer.alloc( ( 4 - json.length % 4 ) % 4, 32 ) ] ), head = Buffer.alloc( 20 ), mid = Buffer.alloc( 8 );
	head.write( 'glTF', 0 );
	head.writeUInt32LE( 2, 4 );
	head.writeUInt32LE( 28 + pad.length + size, 8 );
	head.writeUInt32LE( pad.length, 12 );
	head.write( 'JSON', 16 );
	mid.writeUInt32LE( size, 0 );
	mid.write( 'BIN\0', 4 );
	writeFileSync( args[ 1 ], Buffer.concat( [ head, pad, mid, ...chunks ] ) );
	console.error( `${ args[ 1 ] }: ${ clips.map( ( c ) => `${ c.name } ${ c.s } s` ).join( ', ' ) }; ${ ( ( 28 + pad.length + size ) / 1024 ).toFixed( 0 ) } KB` );

}
