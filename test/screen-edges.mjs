// Plain-node test of the screen's edges (an iPhone's clock, notch and home indicator): All the Spaces gives them as
// --portal-safe-top, -right, -bottom and -left, and env( safe-area-inset-* ) is 0 in its frame, so an allowance written with
// env() does nothing there (as they all did). The one env() left is Safari's strip, for the game on its own.
//
//   node test/screen-edges.mjs

import { readdirSync, readFileSync } from 'node:fs';

let failed = 0;
const ok = ( c, s ) => {

	console.log( ( c ? 'ok   ' : 'FAIL ' ) + s );
	if ( ! c ) failed ++;

};

const root = new URL( '../src/', import.meta.url );
const src = Object.fromEntries( readdirSync( root, { recursive: true } ).filter( ( f ) => /\.(js|css)$/.test( f ) ).map( ( f ) => [ f, readFileSync( new URL( f, root ), 'utf8' ) ] ) );
const envs = Object.entries( src ).flatMap( ( [ f, s ] ) => s.split( '\n' ).filter( ( l ) => /env\(\s*safe-area-inset-\w+/.test( l ) ).map( ( l ) => `${ f }: ${ l.trim() }` ) );
ok( envs.length === 1 && /^style\.css: height: env\(/.test( envs[ 0 ] ), `env( safe-area-inset-* ) only on Safari's strip${ envs.length === 1 ? '' : ': ' + envs.join( ' | ' ) }` );
ok( /if \( ! alone \) document\.querySelector\( '\.status-band' \)\.remove\(\)/.test( src[ 'main.js' ] ), 'and the strip\'s taken out inside the app, where the picture goes up there' );
ok( /underStatusBar: true/.test( src[ 'main.js' ] ), 'the app\'s asked for the whole screen' );
ok( /onViewport\( measure \)/.test( src[ 'game/GameHUD.js' ] ), 'the purse is measured again when the app says the edges have moved' );

console.log( failed ? `${ failed } failed` : 'all passed' );
process.exit( failed ? 1 : 0 );
