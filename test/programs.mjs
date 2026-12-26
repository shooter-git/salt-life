// (M22) which programs are made, and when one's safe to use (core/Programs.js), with a renderer that isn't one

import { Programs } from '../src/core/Programs.js';

let fails = 0;
const ok = ( c, m ) => {

	console.log( `${ c ? 'ok  ' : 'FAIL' } ${ m }` );
	if ( ! c ) fails ++;

};

const start = performance.now(), wait = ( ms ) => new Promise( ( r ) => setTimeout( r, ms ) );
const used = [];
const program = ( name, takes ) => {

	const from = performance.now();
	return { name, program: {}, isReady: () => performance.now() - from > takes, getUniforms: () => used.push( [ name, performance.now() - from ] ), getAttributes() {} };

};
// a "root" is a list of [ name, ms ]: its materials, each with the one program
const materials = new Map();
const renderer = { info: { programs: [] }, properties: { get: ( m ) => materials.get( m ) || {} }, compile( root ) {

	for ( const o of root.list ) if ( ! materials.has( o.material ) ) {

		const p = program( o.name, o.takes );
		renderer.info.programs.push( p );
		materials.set( o.material, { programs: new Map( [ [ o.name, p ] ] ) } );

	}

} };
const root = ( ...list ) => ( { list: list.map( ( [ name, takes ] ) => ( { name, takes, material: { name } } ) ), traverse( f ) {

	this.list.forEach( f );

} } );
const P = new Programs( renderer );

const world = root( ...Array.from( { length: 60 }, ( _, i ) => [ `w${ i }`, 100 + i ] ) );
renderer.compile( world );
ok( ! P.made( P.of( world ) ), 'not made as they are asked for' );
await P.ready( P.of( world ) );
ok( performance.now() - start < 600 && used.length === 0, 'made, and not used, while loading' );
P.started = true;
await wait( 300 );
const t = performance.now();
await P.ready( P.of( world ) );
ok( performance.now() - t < 200 && used.length === 60, `sixty made already are used at once after the start, not each after a wait of its own (${ Math.round( performance.now() - t ) } ms)` );

used.length = 0;
const one = root( [ 'long', 500 ] ), two = root( [ 'short', 50 ] );
await Promise.all( [ renderer.compileAsync( one ), renderer.compileAsync( two ) ] );
ok( used[ 0 ][ 0 ] === 'long' && used[ 0 ][ 1 ] >= 550, `in play one's used a while after it says it's made (${ Math.round( used[ 0 ][ 1 ] ) } ms for 500)` );
ok( used[ 1 ][ 0 ] === 'short' && used.length === 2, 'and the next is asked for after it' );
for ( const p of renderer.info.programs ) if ( p.name === 'long' ) p.program = undefined;
ok( P.made( P.of( one ) ), 'one that has gone is not waited for' );
if ( fails ) process.exit( 1 );
