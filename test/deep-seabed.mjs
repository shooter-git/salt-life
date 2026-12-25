// (v2.10.0) The seabed too deep to be seen from above isn't drawn (Terrain.update): what's left out is under the sea's opaque depth
// (WaterSurface's SEA_OPAQUE) in its waves' deepest troughs, on any tide and in a hurricane; nothing's left out that could be seen, and
// a diver still sees all there was.   node test/deep-seabed.mjs
import { PerspectiveCamera, Vector3 } from '../src/engine/index.js';
import { G } from '../src/core/Globals.js';
import { CDLOD } from '../src/core/CDLOD.js';
import { Terrain } from '../src/world/Terrain.js';
import { SEA_OPAQUE } from '../src/ocean/WaterSurface.js';
import { Waves } from '../src/ocean/Waves.js';

let bad = 0;
const check = ( ok, what ) => { if ( ! ok ) bad ++; console.log( `${ ok ? 'ok  ' : 'FAIL' } ${ what }` ); };

// a beach running down to 60 m, sloping toward +x
const heightAt = ( x ) => Math.max( - 60, 4 - x * 0.05 );
const lod = new CDLOD( { gridSize: 12, leafSize: 8, levels: 9, follow: 512, reach: 2, below: - 40, rangeFactor: 2, prefix: 'terrainLod', heightBounds: ( x0, z0, x1 ) => [ heightAt( x1 ), heightAt( x0 ) ] } );
const stub = { lod, mesh: { position: new Vector3() }, gustOffset: { x: 0, y: 0 }, blow: {} };
const camera = new PerspectiveCamera( 60, 16 / 9, 0.1, 12000 );
camera.position.set( 60, 3, 0 );
camera.lookAt( 400, 0, 0 );
camera.updateMatrixWorld();
const nodes = ( troughs ) => {

	Terrain.prototype.update.call( stub, camera, troughs );
	return Array.from( { length: lod.count }, ( _, i ) => ( { x: lod.nodeArray[ i * 4 ] + lod.origin.x, z: lod.nodeArray[ i * 4 + 1 ] + lod.origin.z, size: lod.nodeArray[ i * 4 + 2 ] } ) );

};
const key = ( n ) => `${ n.x },${ n.z },${ n.size }`;

const waves = new Waves( { tier: 'high' } );
for ( const [ name, sea, swell, wind ] of [ [ 'a fair day', 0, 1, 1 ], [ 'a spring low', - 0.6, 1, 1 ], [ 'a hurricane on its surge', 2.5, 4, 5 ] ] ) {

	G.seaLevel.value = sea;
	const reach = waves.reachOf( swell, wind );
	const all = nodes( null ), from = nodes( reach ), kept = new Set( from.map( key ) );
	const left = all.filter( ( n ) => ! kept.has( key( n ) ) );
	const top = Math.max( - Infinity, ...left.map( ( n ) => heightAt( n.x ) ) );
	check( from.every( ( n ) => heightAt( n.x ) >= lod.below ), `${ name }: none drawn that's all too deep` );
	check( ! left.length || sea - reach - top > SEA_OPAQUE, `${ name }: what's left out has over ${ SEA_OPAQUE } m of water over it in the deepest trough (${ left.length } of ${ all.length } nodes, the highest ${ ( sea - top ).toFixed( 1 ) } m down, troughs ${ reach.toFixed( 1 ) } m)` );
	if ( name === 'a fair day' ) check( left.length > all.length / 3, `${ name }: that's a good part of them` );

}
G.seaLevel.value = 0;
nodes( null );
check( lod.below === - 40, 'from under the sea, or near its surface: all a diver sees, as before' );
nodes( 100 );
check( lod.below === - 40, 'and never deeper than that' );
process.exit( bad ? 1 : 0 );
