#!/usr/bin/env node
// (M16) pnpm test: the baked world's still what its sources make, every test/*.mjs in turn (a new test's just a new file
// there), and the assets' lock. Stops at the first that fails. (M22) Each test's Math.random is seeded (seeded-random.mjs), so
// one that fails fails again: TEST_SEED for another run of luck.

import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath( new URL( '..', import.meta.url ) );
const seeded = [ '--import', new URL( 'seeded-random.mjs', import.meta.url ).href ];
const tests = readdirSync( ROOT + 'test' ).filter( ( f ) => f.endsWith( '.mjs' ) ).sort().map( ( f ) => 'test/' + f );
for ( const args of [ [ 'tools/bake-terrain.mjs', '--check' ], ...tests.map( ( t ) => [ ...seeded, t ] ), [ 'tools/update-lock.mjs', '--check' ] ] ) {

	const r = spawnSync( process.execPath, args, { cwd: ROOT, stdio: 'inherit' } );
	if ( r.status !== 0 ) {

		console.error( `\nFailed: node ${ args.filter( ( a ) => ! seeded.includes( a ) ).join( ' ' ) }${ args[ 0 ] === '--import' ? ` (its luck: node --import ./tools/seeded-random.mjs ${ args.at( - 1 ) })` : '' }` );
		process.exit( r.status || 1 );

	}

}
