// (M22) A rod's line follows its blank (docs/m22/rod.md): with a fish on, a line was seen going on past the bend to where the
// straight rod's tip would have been. For every rod with every reel it's drawn with, at several bends and directions:
//   - the strand from the reel through the guides, bent as the shader bends it, is at each guide's ring, and between them no
//     further off the blank than its guides hold it;
//   - the line in the air leaves at the last guide: in your hands, in another player's (together/TheirRod.js) and in a holder.
//   node test/rod-line.mjs
import { Group, PerspectiveCamera, Scene, Vector3 } from '../src/engine/index.js';
import { FishingRod, bowRod, createRodMaterial, fitRodMesh } from '../src/game/FishingRod.js';
import { gearModel } from '../src/game/rigs/GearModels.js';
import { HolderRods } from '../src/game/rigs/HolderRods.js';
import { PART } from '../src/game/rigs/RodParts.js';
import { theirRod } from '../src/together/TheirRod.js';
import { bendPoint } from '../src/game/rigs/RodBend.js';
import { curveOf } from '../src/game/rigs/RodMotion.js';

let fails = 0;
const ok = ( c, msg ) => {

	if ( ! c ) fails ++;
	console.log( c ? 'ok  ' : 'FAIL', msg );

};

// every rod and the reels it's drawn with (GearModels' modelOf: any of the light reels and the big ones on the first four)
const PAIRS = [ [ 0, 0 ], [ 0, 1 ], [ 0, 2 ], [ 1, 0 ], [ 1, 1 ], [ 1, 2 ], [ 1, 3 ], [ 2, 0 ], [ 2, 1 ], [ 2, 2 ], [ 2, 4 ], [ 3, 1 ], [ 3, 3 ], [ 3, 4 ], [ 3, 6 ], [ 4, 5 ], [ 5, 7 ], [ 6, 8 ], [ 7, 9 ] ];
const NAMES = [ 'hand-me-down', 'graphite', 'surf', 'stand-up', 'chair', 'fly 8', 'fly 10', 'fly 12' ];
const BENDS = [ 0, 0.06, 0.2, 0.41 ], DIRS = [ [ 0, - 1 ], [ 0, 1 ], [ 0.6, - 0.8 ], [ - 1, 0 ] ];

// a point of the mesh as the graphics card draws it, from the uniforms it's given
const drawn = ( U, x, y, z ) => bendPoint( new Vector3( x, y, z ), U.rodFit.value, U.rodBend.value, U.rodShape.value );

// ---- the strand, against the guides
{

	let worst = 0, at = '';
	for ( const [ r, e ] of PAIRS ) {

		const m = gearModel( r, e ), G = m.geometry, P = G.attributes.position, A = G.attributes.aux, mat = createRodMaterial();
		fitRodMesh( { material: mat }, { rod: r, reel: e, line: 0 } );
		const strand = [];
		for ( let i = 0; i < P.count; i ++ ) if ( Math.round( A.getW( i ) ) === PART.line ) strand.push( [ P.getX( i ), P.getY( i ), P.getZ( i ) ] );
		ok( strand.length > 20 && m.fit.guides.length > 4, `${ NAMES[ r ] } with reel ${ e }: its line runs through ${ m.fit.guides.length } guides` );
		for ( const b of BENDS ) for ( const [ dx, dz ] of DIRS ) {

			const tip = bowRod( mat, m.fit, { x: dx, z: dz }, b, curveOf( r, b ), new Vector3() ), U = mat.uniforms;
			for ( const g of m.fit.guides ) {

				// (the strand's nearest points to this guide, bent, and the guide, bent)
				const to = drawn( U, g.x, g.y, g.z );
				let near = Infinity;
				for ( const s of strand ) if ( Math.abs( s[ 1 ] - g.y ) < 0.02 ) near = Math.min( near, drawn( U, ...s ).distanceTo( to ) );
				if ( near > worst ) worst = near, at = `${ NAMES[ r ] }, bend ${ b }`;

			}

			const last = m.fit.guides[ m.fit.guides.length - 1 ], off = drawn( U, last.x, last.y, last.z ).distanceTo( tip );
			if ( off > worst ) worst = off, at = `${ NAMES[ r ] }'s tip, bend ${ b }`;

		}

	}

	ok( worst < 0.004, `at every guide, at every bend, the line's within ${ ( worst * 1000 ).toFixed( 1 ) } mm of it (${ at })` );

}

// ---- between the guides: no further off the blank's own curve than its guides hold it
{

	let worst = 0, at = '';
	for ( const [ r, e ] of PAIRS ) {

		const m = gearModel( r, e ), mat = createRodMaterial(), g = m.fit.guides, U = mat.uniforms;
		fitRodMesh( { material: mat }, { rod: r, reel: e, line: 0 } );
		bowRod( mat, m.fit, { x: 0, z: m.fit.top ? 1 : - 1 }, 0.41, curveOf( r, 0.41 ), new Vector3() );
		for ( let i = 1; i < g.length; i ++ ) {

			const a = drawn( U, g[ i - 1 ].x, g[ i - 1 ].y, g[ i - 1 ].z ), b = drawn( U, g[ i ].x, g[ i ].y, g[ i ].z ), hold = Math.max( Math.abs( g[ i ].z ), Math.abs( g[ i - 1 ].z ) );
			for ( let k = 1; k < 8; k ++ ) {

				const y = g[ i - 1 ].y + ( g[ i ].y - g[ i - 1 ].y ) * k / 8, on = a.clone().lerp( b, k / 8 );
				let d = Infinity;
				for ( let j = - 6; j <= 6; j ++ ) d = Math.min( d, drawn( U, 0, y + j * 0.01, 0 ).distanceTo( on ) );
				if ( d - hold > worst ) worst = d - hold, at = `${ NAMES[ r ] } with reel ${ e }, guides ${ i } to ${ i + 1 }`;

			}

		}

	}

	ok( worst < 0.03, `between its guides, with the most fish on, it's never more than ${ ( worst * 1000 ).toFixed( 0 ) } mm further off the blank than they hold it (${ at || 'nowhere' })` );

}

// ---- in your hands, in another player's, in a holder: the line in the air starts at the rod's last guide
const lastGuide = ( mesh, M ) => {

	const g = mesh.userData.model.fit.guides, l = g[ g.length - 1 ], U = mesh.material.uniforms;
	return drawn( U, l.x, l.y, l.z ).applyMatrix4( M );

};
{

	const cpu = new Float32Array( 32 );
	for ( let i = 0; i < 8; i ++ ) cpu[ i * 4 + 3 ] = - 6;
	const camera = new PerspectiveCamera( 60, 1.6, 0.1, 500 );
	camera.position.set( 0, 2, 0 );
	camera.lookAt( 0, 2, 10 );
	camera.updateMatrixWorld( true );
	const scene = new Scene(), rod = new FishingRod( { scene, camera, query: { allocate: () => 0, setPoint() {}, cpuValid: true, cpu }, terrain: { heightAt: () => - 6 } } );
	const T = rod.tackle(), figure = new Group(), H = new HolderRods( scene ), tip = new Vector3();
	figure.updateMatrixWorld( true );
	const o = { tackle: T, avatar: { hand: ( out ) => out.set( - 0.25, 1.1, 0.35 ) } };
	let mine = 0, theirs = 0, held = 0, gap = 0;
	for ( const [ r, e ] of PAIRS ) for ( const tension of [ 0.15, 0.6, 1 ] ) for ( const side of [ - 6, 0, 7 ] ) {

		const gear = { rod: r, reel: e, line: r >= 5 ? 6 : 2 };
		rod.setGear( { castM: 22, reelSpeed: 1, model: gear } );
		rod.equip( true );
		rod.setState( 'floating' );
		rod.setRig( r >= 5 ? 'fly' : 'float' );
		rod.bobber.set( side, 0, 14 );
		rod.hook();
		for ( let i = 0; i < 90; i ++ ) rod.update( 1 / 60, { visible: true, fight: { tension, surge: 0.3, distance: 14 } } );
		rod.rodMesh.userData.model = rod.model;
		mine = Math.max( mine, lastGuide( rod.rodMesh, rod.rodMesh.matrix ).distanceTo( rod.lineMat.uniforms.lineA.value ) );
		const c = { rod: 5, bobber: new Vector3( side, 0, 14 ), tension, fp: null, fl: null, fw: r >= 5 ? 8 : 0, gear, pos: figure.position };
		for ( let i = 0; i < 90; i ++ ) theirRod( o, c, figure, 1 / 60, { scene, on: true } );
		const A = T.line.material.uniforms.lineA.value;
		theirs = Math.max( theirs, lastGuide( T.rod, T.rod.matrix ).distanceTo( A ) );
		gap = Math.max( gap, new Vector3( 0, T.rod.userData.model.fit.L, 0 ).applyMatrix4( T.rod.matrix ).distanceTo( A ) );
		H.begin();
		H.rod( gear, new Vector3( 1, 1.2, - 4 ), new Vector3( 0.4, 0.75, - 0.5 ).normalize(), new Vector3( side, 0, - 40 ), tension * 0.26, 1, 30, 1 / 60, tip );
		H.end();
		held = Math.max( held, lastGuide( H.meshes[ 0 ], H.meshes[ 0 ].matrix ).distanceTo( tip ) );

	}

	const mm = ( v ) => `${ ( v * 1000 ).toFixed( 1 ) } mm`;
	ok( mine < 0.003, `in your hands the line leaves the last guide (within ${ mm( mine ) })` );
	ok( theirs < 0.003, `in another player's too (within ${ mm( theirs ) }): it left where a straight rod's tip would be, up to ${ gap.toFixed( 2 ) } m off` );
	ok( held < 0.003, `and in a holder (within ${ mm( held ) })` );

}

console.log( fails ? `${ fails } FAILED` : 'all passed' );
process.exit( fails ? 1 : 0 );
