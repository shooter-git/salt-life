// (M22) The lobster boat's sounder in its bottom mode (world/boat/BottomScan.js, game/BottomMode.js): a column a step of her track, zoomed
// to the relief there is, where the ground changed; and over a few hundred places, the ground it shows is the one the prompt to set
// a trap reads and Traps.bottomAt gives, the reef's edge, grass, sand and hard bottom among them.
import { BOTTOMS, bottomAt } from '../src/game/Traps.js';
import { GROUNDS } from '../src/game/Crab.js';
import { BottomLog, GROUND, SCAN, changes, drawBottom, frame, groundSaid } from '../src/world/boat/BottomScan.js';
import { BottomMode } from '../src/game/BottomMode.js';
import { TrapWork } from '../src/game/TrapWork.js';
import { GameState } from '../src/game/GameState.js';
import { WORLD } from '../src/world/WorldLayout.js';
import { SEABED } from '../src/world/terrain/SeabedModel.js';
import { feet } from '../src/game/Units.js';
import { HullLines } from '../src/world/boat/HullLines.js';
import { Matrix4, Vector3 } from '../src/engine/index.js';

let failed = 0;
const ok = ( c, label ) => {

	console.log( `${ c ? 'ok  ' : 'FAIL' } ${ label }` );
	if ( ! c ) failed ++;

};

ok( Object.keys( GROUND ).sort().join() === Object.keys( BOTTOMS ).concat( Object.keys( GROUNDS ).map( ( k ) => 'crab-' + k ) ).sort().join(), 'every ground a trap or a crab pot can be set on has its look' );
ok( GROUND.edge.hard > GROUND.shelf.hard && GROUND.hard.hard > GROUND.sand.hard && GROUND.sand.hard > GROUND.mud.hard && GROUND.edge.thick > GROUND.sand.thick && GROUND.sand.rough === 0 && GROUND.grass.over === 'fuzz' && GROUND.coral.over === 'jag', 'hard returns bright and thick, sand smooth, grass fuzzy, coral jagged' );

// ---- the log: by the distance she's run
const log = new BottomLog();
let looks = 0;
const look = ( id, depth = 10 ) => () => ( looks ++, { id, depth } );
for ( let i = 0; i <= 300; i ++ ) log.run( i * 0.1, 0, look( i < 150 ? 'sand' : 'edge' ) );
ok( log.columns.length === 21 && looks === 21, `30 m run in 300 frames: ${ log.columns.length } columns, ${ looks } looks at the bottom` );
for ( let i = 0; i < 50; i ++ ) log.run( 30, 0, look( 'mud' ) );
ok( log.columns.length === 21, 'none while she lies there: the edge she crossed stays on the screen' );
log.run( 30 + SCAN.step * 4.2, 0, look( 'edge' ) );
ok( log.columns.length === 25, 'a slow frame at speed lays as many as she ran: it keeps its scale' );
const C = changes( log.columns );
ok( C.length === 2 && C[ 0 ].id === 'sand' && C[ 1 ].id === 'edge' && C[ 1 ].i === C[ 0 ].long, 'and where the ground changed' );
for ( let i = 0; i < 400; i ++ ) log.run( 100 + i * 2, 0, look( 'hard' ) );
ok( log.columns.length === SCAN.columns && log.columns.at( - 1 ).n > SCAN.columns, `no more than ${ SCAN.columns } kept (${ feet( SCAN.columns * SCAN.step ) })` );
log.run( 5000, 0, look( 'sand' ) );
ok( log.columns.length === 1, 'put somewhere else, a new picture' );

// ---- a ledge on a flat bottom stands up
const flat = Array.from( { length: 100 }, ( _, i ) => ( { n: i, id: 'hard', depth: i < 50 ? 20 : 19.4 } ) ), [ a, b ] = frame( flat );
ok( a > 15 && b < 25 && 0.6 / ( b - a ) > 0.1, `a 2 ft ledge at 66 ft is ${ ( 60 / ( b - a ) ).toFixed( 0 ) }% of the picture (${ ( 60 / 25 ).toFixed( 0 ) }% on one from the surface down)` );
const wall = frame( [ { depth: 5 }, { depth: 36 } ] );
ok( wall[ 0 ] === 0 && wall[ 1 ] > 36, 'and a steep one\'s all in it' );
ok( frame( [] ).every( Number.isFinite ), 'nothing yet, no nonsense' );

// ---- the same ground as a set trap's, over many places: TrapWork's own lookup, on a made-up sea floor round the real reef
const said = [], ctx = new Proxy( { measureText: ( t ) => ( { width: t.length * 7 } ), createLinearGradient: () => ( { addColorStop() {} } ), fillText: ( t ) => said.push( t ) }, { get: ( o, k ) => o[ k ] ?? ( () => {} ), set: () => true } );
const st = new GameState( null );
st.upgrades.traps = 3;
st.upgrades.trapPermit = 1;
st.boat = 'lobster';
const res = 512, texel = 4, origin = - 1024, sand = new Uint8Array( res * res ), grass = new Uint8Array( res * res );
for ( let j = 0; j < res; j ++ ) for ( let i = 0; i < res; i ++ ) {

	const x = origin + i * texel, z = origin + j * texel;
	sand[ j * res + i ] = Math.sin( x * 0.031 ) > 0.3 ? 255 : 0;
	grass[ j * res + i ] = Math.sin( z * 0.023 + 1 ) > 0.4 ? 230 : 20;

}

const at = ( M, x, z ) => M[ Math.floor( ( z - origin ) / texel ) * res + Math.floor( ( x - origin ) / texel ) ] || 0;
const input = { hit: ( k ) => k === input.key }, group = { matrixWorld: new Matrix4() }, boat = { id: 'lobster', lines: new HullLines(), group, colliders: [] };
const app = { _started: true, boat, input, boatCtl: { speed: 0, moored: false, position: new Vector3() }, player: { mode: 'deck', riding: false, prompt: null, deckPos: new Vector3() }, terrainData: { res, texel, origin, seagrass: grass, heightAt: ( x, z ) => - 9 - 4 * Math.sin( x * 0.01 ) }, ui: { ui: {} } };
const toasts = [], game = { app, state: st, rod: {}, net: {}, tradeDay: 1, toast: ( t ) => toasts.push( t ), keyName: ( k ) => k, quietKeys: () => true, windReefAt: () => 0, sandAt: ( x, z ) => at( sand, x, z ) / 255, habitatAtPoint: ( x, z ) => ( { creek: x > 850 ? 1 : 0 } ) };
const w = game.traps = new TrapWork( game ), B = game.bottom = new BottomMode( game );
w._fit();
app.player.deckPos.copy( w.at.stand );
B.toggle();
const seen = {}, R = WORLD.reef;
let n = 0, wrong = 0, words = 0;
const place = ( x, z ) => {

	w._frame ++;
	group.matrixWorld.makeTranslation( x, 0, z );
	app.player.prompt = null;
	w._offer( 8, null );
	B.log.clear();
	B.update();
	said.length = 0;
	drawBottom( ctx, [ 0, 0, 492, 334 ], B.log, B.now );
	const p = w.rail(), depth = w.depthAt( p.x, p.z );
	const truth = bottomAt( { reefDist: Math.hypot( p.x - R.center.x, p.z - R.center.z ) - R.radius, patch: Math.hypot( p.x - SEABED.bank.x, p.z - SEABED.bank.z ) < SEABED.bank.a + 1500 ? 0.8 : 0, sand: at( sand, p.x, p.z ) / 255, grass: at( grass, p.x, p.z ) / 255, creek: p.x > 850 ? 1 : 0, onMap: Math.abs( p.x ) < 1024 && Math.abs( p.z ) < 1024 } );
	n ++;
	seen[ truth ] = ( seen[ truth ] || 0 ) + 1;
	if ( B.now.id !== truth || B.log.columns.at( - 1 ).id !== truth || ! said.some( ( t ) => t.toLowerCase() === BOTTOMS[ truth ].name ) || ! said.includes( BOTTOMS[ truth ].say ) || ! said.includes( feet( depth ) ) ) wrong ++;
	const t = app.player.prompt.text;
	if ( truth === 'coral' ? /Live coral/.test( t ) : t.includes( `${ feet( depth ) }, ${ groundSaid( truth ) }` ) || /fairway/.test( t ) ) words ++;

};

for ( let i = 0; i < 400; i ++ ) place( ( i * 397 ) % 2300 - 1150, ( i * 733 ) % 1000 - 100 );
// (round the reef, across its edge both ways)
for ( let i = 0; i < 240; i ++ ) place( R.center.x + Math.cos( i ) * ( R.radius - 20 + i % 80 ), R.center.z + Math.sin( i ) * ( R.radius - 20 + i % 80 ) );
ok( wrong === 0 && words === n && n === 640 && [ 'edge', 'coral', 'sand', 'grass', 'hard', 'shelf', 'mud' ].every( ( id ) => seen[ id ] > 5 ), `${ n } places: what the screen shows, its newest column and the prompt to set a trap are all bottomAt's (${ JSON.stringify( seen ) }; ${ wrong } wrong, ${ n - words } prompts otherwise)` );

// ---- the key, and who has it
input.key = 'KeyU';
B.update();
ok( ! B.on && B.reading === null && B.offer === 'Bottom mode' && /depth/.test( toasts.at( - 1 ) ), 'U turns it back to the depth' );
B.update();
ok( B.on && B.reading === B && B.offer === 'Depth mode', 'and to the bottom again' );
input.key = null;
app.player.mode = 'walk';
B.update();
ok( B.offer === null && B.reading === null && B.now === null, 'ashore, there\'s none' );
app.player.mode = 'boat';
app.boat = { ...boat, id: 'console' };
w._fit();
B.update();
ok( B.offer === null && w.under() === null, 'nor on a boat with no hauler' );

process.exit( failed ? 1 : 0 );
