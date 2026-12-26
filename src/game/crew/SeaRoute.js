import { SEABED } from '../../world/terrain/SeabedModel.js';

// (M22) A way through the water for a boat under orders (docs/m22/orders.md): from where she is to where she's going, over
// water deep enough for her at the lowest tide she'll meet, clear of the land, the reefs, the wreck, the pier and whatever's
// moored about it. Pure (no three.js), so test/pilot.mjs works it under Node; crew/Pilot.js steers it.
//
// Two grids of the island's waters, and one of the bank's, the only shoal water out past them (the seabed's map scanned: nothing
// else in its 32 km comes within 25 m of the surface):
//   - the island's, 8 m cells over its 2 km square: the highest ground in each (seaChart, made once), against her draught;
//   - the bank's, 64 m cells over its 8 km;
//   - and close to, about a berth or anywhere tight, a window of 2 m cells with her own shape and turning circle in it: each
//     step a short arc she can steer, tried against her hull's three circles (tight, below). Out of a berth ahead or astern, and
//     into one the way her berth has her lie.
// The search is Dijkstra's from where she is, stopping once it's there. Everything that takes any time is a generator, run a
// couple of milliseconds a frame (`run`), so the slowest phone doesn't hitch: `plan` is about 60 ms in all on a laptop.
//
//   const chart = seaChart( terrain, reefs )                              (its first `plan` fills it in)
//   const job = plan( { chart, boat, from: { x, z, yaw }, to, water, solids } )      job.next().value / run( job, ms ) -> done?
//     boat   { draught, half (her half beam), bow, stern (m ahead and abaft of her middle), R (m: the circle she's turned in, close to), backs }
//     to     { x, z }                                    a place: as near as she can lie within `near` m ( room: m of clear water
//                                                        wanted all round her there, near: m, if not ROUTE's)
//            { x, z, heading, berth: true, lane }        a berth, and the way in and out of it if it has one ( [ [ x, z ], … ] )
//            { out: metres }                             offshore: the shortest way to deep open water, then on straight out
//     water  { low: the sea's lowest while she's on her way (m), swell: m more under her for the sea that's running }
//     solids { boxes, cylinders } (Colliders'), and round ones besides: [ { x, z, r } ]
//   -> { ok: true, points: [ { x, z, wide (m of clear water either side), back (true: astern to it), turn (true: turned there, on the
//        spot, onto the way on) } ], metres }
//      { ok: false, why: a WHY, depth (m at low water, for WHY.shallow) }

export const ROUTE = {
	cell: 8, // m: the island's grid
	bank: { cell: 64, half: 4096 }, // and the bank's
	fine: 2, window: 76, // m: close to, a cell and how far about
	keel: 0.35, // m under her keel at the least, at low water (judgement: a bit over a foot, as a careful skipper keeps on sand)
	reef: 1.5, // and this much more over a reef: its coral stands up off the ground the map has
	off: 12, // m clear of anything, at the least, on the coarse grid; and she'd rather have
	soft: 70, //   this much: nearer costs more
	deep: 25, coast: 260, // open water for heading offshore: this deep (m), this far off anything shoal
	bins: 24, step: 4.2, spot: 2.5, // close to: headings, each arc's length and how near two places are the same (m)
	back: 2.2, swing: 14, // what a metre astern costs against one ahead, and a radian turned on the spot (m)
	lane: 18, // m of it straight, or nearly, at the end of the way in to a berth
	stand: 1, // m off it he aims to bring her in
	gap: 0.45, wide: 1.3, // m off her side at the least at a berth, and once she's clear of it
	near: 60, // m: a mark she can't lie on, this near it will do
};

// why there's no way (CrewOrders has the words)
export const WHY = { land: 'land', shallow: 'shallow', shut: 'shut', berth: 'berth', here: 'here', far: 'far' };

const clamp = ( x, a, b ) => ( x < a ? a : x > b ? b : x );
const TAU = Math.PI * 2;
const turnTo = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) );

// ---- a grid: x0, z0 its corner, `cell` m, n across; top: the highest ground in each cell (m)
class Grid {

	constructor( x0, z0, cell, n ) {

		Object.assign( this, { x0, z0, cell, n, ext: cell * n } );
		this.top = new Float32Array( n * n );

	}

	in( x, z ) {

		return x >= this.x0 && z >= this.z0 && x < this.x0 + this.ext && z < this.z0 + this.ext;

	}

	at( x, z ) {

		const i = Math.floor( ( x - this.x0 ) / this.cell ), j = Math.floor( ( z - this.z0 ) / this.cell );
		return i < 0 || j < 0 || i >= this.n || j >= this.n ? - 1 : j * this.n + i;

	}

	x( k ) {

		return this.x0 + ( k % this.n + 0.5 ) * this.cell;

	}

	z( k ) {

		return this.z0 + ( Math.floor( k / this.n ) + 0.5 ) * this.cell;

	}

}

// ---- the two charts of the ground, kept with the terrain they're of
const CHARTS = new WeakMap();
// (reefs: [ { x, z, r } ], where coral stands up off the ground the map has)
export function seaChart( terrain, reefs = [] ) {

	let c = CHARTS.get( terrain );
	if ( ! c ) CHARTS.set( terrain, c = { terrain, reefs, island: null, bank: null } );
	return c;

}

// the island's: from the terrain's own 8 m tiles where it has them (TerrainData.buildMinMax), else its heights read through
function* chartIsland( chart ) {

	if ( chart.island ) return chart.island;
	const T = chart.terrain, ext = T.res * T.texel, n = Math.round( ext / ROUTE.cell ), g = new Grid( T.origin, T.origin, ROUTE.cell, n );
	if ( T.mmMax && Math.abs( T.mmTile * T.texel - ROUTE.cell ) < 1e-6 && T.mmN === n ) g.top.set( T.mmMax );
	else {

		const k = Math.round( ROUTE.cell / T.texel ), H = T.heights;
		for ( let j = 0; j < n; j ++ ) {

			for ( let i = 0; i < n; i ++ ) {

				let top = - Infinity;
				for ( let b = 0; b < k; b ++ ) for ( let a = 0; a < k; a ++ ) {

					const h = H[ ( j * k + b ) * T.res + i * k + a ];
					if ( h > top ) top = h;

				}

				g.top[ j * n + i ] = top;

			}

			if ( j % 8 === 7 ) yield;

		}

	}

	return chart.island = g;

}

function* chartBank( chart ) {

	if ( chart.bank ) return chart.bank;
	const { cell, half } = ROUTE.bank, n = 2 * half / cell, T = chart.terrain, B = SEABED.bank, g = new Grid( B.x - half, B.z - half, cell, n ), s = cell / 3;
	for ( let j = 0; j < n; j ++ ) {

		for ( let i = 0; i < n; i ++ ) {

			let top = - Infinity;
			for ( let b = 0; b < 3; b ++ ) for ( let a = 0; a < 3; a ++ ) top = Math.max( top, T.heightAt( g.x0 + i * cell + ( a + 0.5 ) * s, g.z0 + j * cell + ( b + 0.5 ) * s ) );
			g.top[ j * n + i ] = top;

		}

		if ( j % 4 === 3 ) yield;

	}

	return chart.bank = g;

}

// ---- how near something solid is to a point (m; < 0 in it), of those that stand in the water she floats in
const SPAN = [ - 1.5, 4 ]; // m about the sea: what of a pier, a pile or a wreck she'd meet
export function solidsNear( solids, x, z, r, sea = 0 ) {

	const out = [];
	for ( const b of solids.boxes || [] ) {

		if ( ! b.solid ) continue; // (a ladder's rungs, a boat of yours that's put away)
		if ( b.bottom > sea + SPAN[ 1 ] || b.top < sea + SPAN[ 0 ] ) continue;
		if ( Math.hypot( b.center.x - x, b.center.z - z ) < r + b.radius ) out.push( { x: b.center.x, z: b.center.z, hx: b.half.x, hz: b.half.z, cos: b.cos, sin: b.sin, box: true } );

	}

	for ( const c of solids.cylinders || [] ) if ( c.yMin < sea + SPAN[ 1 ] && c.yMax > sea + SPAN[ 0 ] && Math.hypot( c.x - x, c.z - z ) < r + c.radius ) out.push( { x: c.x, z: c.z, r: c.radius } );
	for ( const c of solids.round || [] ) if ( Math.hypot( c.x - x, c.z - z ) < r + c.r ) out.push( { x: c.x, z: c.z, r: c.r } );
	return out;

}

function offSolid( s, x, z ) {

	const dx = x - s.x, dz = z - s.z;
	if ( ! s.box ) return Math.hypot( dx, dz ) - s.r;
	const lx = Math.abs( dx * s.cos - dz * s.sin ) - s.hx, lz = Math.abs( dx * s.sin + dz * s.cos ) - s.hz;
	return Math.hypot( Math.max( lx, 0 ), Math.max( lz, 0 ) ) + Math.min( Math.max( lx, lz ), 0 );

}

// ---- how clear of trouble each cell of a grid is (m), for a boat that wants the ground under `under`: too shoal, or solid, 0
const underAt = ( chart, x, z, under ) => {

	for ( const r of chart.reefs ) if ( Math.hypot( x - r.x, z - r.z ) < r.r ) return under - ROUTE.reef;
	return under;

};

function* clearance( chart, grid, under, solids ) {

	const { n, cell, top } = grid, D = new Float32Array( n * n ).fill( 1e6 );
	for ( let k = 0; k < D.length; k ++ ) {

		if ( top[ k ] > under - ROUTE.reef && top[ k ] > underAt( chart, grid.x( k ), grid.z( k ), under ) ) D[ k ] = 0;
		if ( k % 4096 === 4095 ) yield;

	}

	for ( const s of solids ) {

		const r = s.box ? Math.hypot( s.hx, s.hz ) : s.r;
		const i0 = Math.max( 0, Math.floor( ( s.x - r - grid.x0 ) / cell ) ), i1 = Math.min( n - 1, Math.floor( ( s.x + r - grid.x0 ) / cell ) );
		const j0 = Math.max( 0, Math.floor( ( s.z - r - grid.z0 ) / cell ) ), j1 = Math.min( n - 1, Math.floor( ( s.z + r - grid.z0 ) / cell ) );
		for ( let j = j0; j <= j1; j ++ ) for ( let i = i0; i <= i1; i ++ ) if ( offSolid( s, grid.x0 + ( i + 0.5 ) * cell, grid.z0 + ( j + 0.5 ) * cell ) < cell * 0.6 ) D[ j * n + i ] = 0;

	}

	yield;
	// (out from them, there and back over the grid: a chamfer's distance, within a few hundredths of the true one)
	const a = cell, b = cell * Math.SQRT2;
	for ( let j = 0; j < n; j ++ ) {

		for ( let i = 0; i < n; i ++ ) {

			const k = j * n + i;
			let d = D[ k ];
			if ( i > 0 ) d = Math.min( d, D[ k - 1 ] + a );
			if ( j > 0 ) {

				d = Math.min( d, D[ k - n ] + a );
				if ( i > 0 ) d = Math.min( d, D[ k - n - 1 ] + b );
				if ( i < n - 1 ) d = Math.min( d, D[ k - n + 1 ] + b );

			}

			D[ k ] = d;

		}

		if ( j % 16 === 15 ) yield;

	}

	for ( let j = n - 1; j >= 0; j -- ) {

		for ( let i = n - 1; i >= 0; i -- ) {

			const k = j * n + i;
			let d = D[ k ];
			if ( i < n - 1 ) d = Math.min( d, D[ k + 1 ] + a );
			if ( j < n - 1 ) {

				d = Math.min( d, D[ k + n ] + a );
				if ( i < n - 1 ) d = Math.min( d, D[ k + n + 1 ] + b );
				if ( i > 0 ) d = Math.min( d, D[ k + n - 1 ] + b );

			}

			D[ k ] = d;

		}

		if ( j % 16 === 0 ) yield;

	}

	return D;

}

// what a metre costs with `clear` m of water about it: near trouble, more
const dear = ( clear, soft = ROUTE.soft ) => {

	const t = 1 - Math.min( 1, clear / soft );
	return 1 + 3 * t * t;

};

// ---- a heap of ( cost, index ), lowest first
class Heap {

	constructor() {

		this.f = [];
		this.k = [];

	}

	get size() {

		return this.f.length;

	}

	push( f, k ) {

		const F = this.f, K = this.k;
		let i = F.length;
		F.push( f );
		K.push( k );
		while ( i > 0 ) {

			const p = ( i - 1 ) >> 1;
			if ( F[ p ] <= f ) break;
			F[ i ] = F[ p ];
			K[ i ] = K[ p ];
			i = p;

		}

		F[ i ] = f;
		K[ i ] = k;

	}

	pop() {

		const F = this.f, K = this.k, top = K[ 0 ];
		this.top = F[ 0 ];
		const f = F.pop(), k = K.pop(), n = F.length;
		if ( n ) {

			let i = 0;
			for ( ;; ) {

				let c = 2 * i + 1;
				if ( c >= n ) break;
				if ( c + 1 < n && F[ c + 1 ] < F[ c ] ) c ++;
				if ( F[ c ] >= f ) break;
				F[ i ] = F[ c ];
				K[ i ] = K[ c ];
				i = c;

			}

			F[ i ] = f;
			K[ i ] = k;

		}

		return top;

	}

}

// ---- over a grid from its `seeds` ( [ k, cost ] ), cheapest first, until `done( k, cost )` says so
// -> { k: where it stopped (-1: nowhere left to go), from: each cell's last, g }
const NEXT = [ [ 1, 0 ], [ - 1, 0 ], [ 0, 1 ], [ 0, - 1 ], [ 1, 1 ], [ 1, - 1 ], [ - 1, 1 ], [ - 1, - 1 ] ];
function* flood( grid, clear, seeds, done, off = ROUTE.off ) {

	const { n, cell } = grid, g = new Float32Array( n * n ).fill( Infinity ), from = new Int32Array( n * n ).fill( - 1 ), shut = new Uint8Array( n * n ), H = new Heap();
	for ( const [ k, c ] of seeds ) if ( c < g[ k ] ) {

		g[ k ] = c;
		H.push( c, k );

	}

	let pops = 0;
	while ( H.size ) {

		const k = H.pop();
		if ( shut[ k ] ) continue;
		shut[ k ] = 1;
		if ( done( k, g[ k ], from ) ) return { k, from, g };
		if ( ++ pops % 256 === 0 ) yield;
		const i = k % n, j = ( k - i ) / n;
		for ( const [ a, b ] of NEXT ) {

			const u = i + a, v = j + b;
			if ( u < 0 || v < 0 || u >= n || v >= n ) continue;
			const m = v * n + u;
			// (out from somewhere tighter than she'd go, to anywhere that's no tighter)
			if ( shut[ m ] || ( clear[ m ] < off && clear[ m ] <= clear[ k ] ) ) continue;
			const c = g[ k ] + cell * ( a && b ? Math.SQRT2 : 1 ) * dear( clear[ m ] );
			if ( c < g[ m ] ) {

				g[ m ] = c;
				from[ m ] = k;
				H.push( c, m );

			}

		}

	}

	return { k: - 1, from, g };

}

// a run of cells as points, pulled straight wherever that costs no more
function pulled( grid, clear, cells ) {

	const P = cells.map( ( q ) => ( { x: grid.x( q ), z: grid.z( q ), wide: clear[ q ] } ) ), run = [ 0 ];
	for ( let i = 1; i < P.length; i ++ ) run.push( run[ i - 1 ] + Math.hypot( P[ i ].x - P[ i - 1 ].x, P[ i ].z - P[ i - 1 ].z ) * dear( P[ i ].wide ) );
	// (straight from a to b: what it costs, and the tightest of it)
	const straight = ( a, b ) => {

		const d = Math.hypot( b.x - a.x, b.z - a.z ), m = Math.max( 1, Math.ceil( d / ( grid.cell * 0.5 ) ) );
		let c = 0, wide = Infinity;
		for ( let i = 1; i <= m; i ++ ) {

			const q = grid.at( a.x + ( b.x - a.x ) * i / m, a.z + ( b.z - a.z ) * i / m ), w = q < 0 ? 1e6 : clear[ q ];
			if ( w < Math.min( ROUTE.off, a.wide, b.wide ) ) return null;
			c += d / m * dear( w );
			wide = Math.min( wide, w );

		}

		return { c, wide };

	};

	const out = P.length ? [ P[ 0 ] ] : [];
	let i = 0;
	while ( i < P.length - 1 ) {

		let to = i + 1, wide = Math.min( P[ i ].wide, P[ i + 1 ].wide );
		// (doubling on, then back: as far as it's no dearer)
		for ( let hop = 2; i + hop < P.length + hop; hop *= 2 ) {

			const j = Math.min( P.length - 1, i + hop ), s = straight( P[ i ], P[ j ] );
			if ( ! s || s.c > ( run[ j ] - run[ i ] ) * 1.01 + 0.5 ) break;
			to = j;
			wide = s.wide;
			if ( j === P.length - 1 ) break;

		}

		for ( let hop = to - i; hop >= 1; hop = hop >> 1 ) {

			const j = Math.min( P.length - 1, to + hop ), s = j > to ? straight( P[ i ], P[ j ] ) : null;
			if ( s && s.c <= ( run[ j ] - run[ i ] ) * 1.01 + 0.5 ) {

				to = j;
				wide = s.wide;

			}

		}

		out.push( { x: P[ to ].x, z: P[ to ].z, wide } );
		i = to;

	}

	return out;

}

// ---- close to: her own shape and her turning circle, about a point. A window of ground and solids
function* windowAt( chart, x, z, under, solids, sea ) {

	const { fine, window: half } = ROUTE, n = Math.round( 2 * half / fine ), g = new Grid( x - half, z - half, fine, n ), T = chart.terrain, near = solidsNear( solids, x, z, half * 1.5, sea );
	for ( let j = 0; j < n; j ++ ) {

		for ( let i = 0; i < n; i ++ ) {

			const px = g.x0 + ( i + 0.5 ) * fine, pz = g.z0 + ( j + 0.5 ) * fine;
			g.top[ j * n + i ] = Math.max( T.heightAt( px, pz ), T.heightAt( px - 0.8, pz ), T.heightAt( px + 0.8, pz ), T.heightAt( px, pz - 0.8 ), T.heightAt( px, pz + 0.8 ) );

		}

		if ( j % 4 === 3 ) yield;

	}

	const shoal = yield* clearance( chart, g, under, [] );
	const D = new Float32Array( n * n );
	for ( let k = 0; k < D.length; k ++ ) {

		let d = shoal[ k ];
		const px = g.x( k ), pz = g.z( k );
		for ( const s of near ) d = Math.min( d, offSolid( s, px, pz ) );
		D[ k ] = d;
		if ( k % 64 === 63 ) yield;

	}

	g.clear = D;
	return g;

}

// (between its cells' middles)
function clearAt( g, x, z ) {

	const u = clamp( ( x - g.x0 ) / g.cell - 0.5, 0, g.n - 1.001 ), v = clamp( ( z - g.z0 ) / g.cell - 0.5, 0, g.n - 1.001 );
	const i = Math.floor( u ), j = Math.floor( v ), a = u - i, b = v - j, k = j * g.n + i, D = g.clear;
	return ( D[ k ] * ( 1 - a ) + D[ k + 1 ] * a ) * ( 1 - b ) + ( D[ k + g.n ] * ( 1 - a ) + D[ k + g.n + 1 ] * a ) * b;

}

// how clear her sides are, lying at ( x, z ) heading `yaw`: her bow, her middle and her stern, each a circle of her half beam
export function hullClear( g, boat, x, z, yaw ) {

	const s = Math.sin( yaw ), c = Math.cos( yaw );
	let least = Infinity;
	for ( const at of [ boat.bow - boat.half, ( boat.bow + boat.stern ) / 2, boat.stern + boat.half ] ) least = Math.min( least, clearAt( g, x + s * at, z + c * at ) );
	return least - boat.half;

}

// From a pose out to open water, by short arcs she can steer (inward: the same run backwards, into the pose, so what comes back
// is the way in). A*: togo( x, z ) what's left from there at the least, on( x, z, yaw ) -> { k, cost } to go on from there over the
// island's grid (its cell, all that's left, and the turn onto it), or null. lane: a way she's given, cheaper near it
// -> { k, points: [ { x, z, yaw, back, wide } ] (from the pose) }, or null
const STEER = [ 0, 0.5, - 0.5, 1, - 1 ];
function* tight( g, boat, pose, { inward = false, astern = true, lane = null, togo, on, most = 40000 } ) {

	const { bins, step, spot } = ROUTE, cells = Math.ceil( 2 * ROUTE.window / spot ), shut = new Uint8Array( cells * cells * bins ), nodes = [], H = new Heap();
	const key = ( x, z, yaw ) => {

		const i = Math.floor( ( x - g.x0 ) / spot ), j = Math.floor( ( z - g.z0 ) / spot ), b = ( ( Math.round( yaw / TAU * bins ) % bins ) + bins ) % bins;
		return i < 0 || j < 0 || i >= cells || j >= cells ? - 1 : ( j * cells + i ) * bins + b;

	};

	// (as near the pier as she lies to it, there; further off with each metre she's from it)
	const at0 = hullClear( g, boat, pose.x, pose.z, pose.yaw ), tightest = Math.min( ROUTE.gap, at0 - 0.05 ), least = ( d ) => Math.min( ROUTE.wide, tightest + Math.max( 0, d - 5 ) * 0.07 );
	const offLane = ( x, z ) => {

		if ( ! lane || lane.length < 2 ) return 1;
		let d = Infinity;
		for ( let i = 1; i < lane.length; i ++ ) {

			const [ ax, az ] = lane[ i - 1 ], [ bx, bz ] = lane[ i ], dx = bx - ax, dz = bz - az, t = clamp( ( ( x - ax ) * dx + ( z - az ) * dz ) / ( dx * dx + dz * dz || 1 ), 0, 1 );
			d = Math.min( d, Math.hypot( x - ax - dx * t, z - az - dz * t ) );

		}

		return d < 5 ? 0.6 : 1;

	};

	nodes.push( { x: pose.x, z: pose.z, yaw: pose.yaw, g: 0, from: - 1, back: false, st: 0, wide: at0 } );
	H.push( 0, 0 );
	let pops = 0, best = null, bound = Infinity;
	while ( H.size && pops < most ) {

		const k = H.pop(), q = nodes[ k ], id = key( q.x, q.z, q.yaw );
		if ( H.top >= bound ) break;
		if ( id < 0 || shut[ id ] ) continue;
		shut[ id ] = 1;
		if ( ++ pops % 48 === 0 ) yield;
		const near = Math.hypot( q.x - pose.x, q.z - pose.z );
		if ( ! q.back && near > 16 ) {

			const e = on( q.x, q.z, q.yaw );
			if ( e && q.g + e.cost < bound ) {

				bound = q.g + e.cost;
				best = { k: e.k, node: k };

			}

		}

		for ( const back of astern ? [ false, true ] : [ false ] ) for ( const st of STEER ) {

			// (a single screw going astern steers poorly: straight back)
			if ( back && Math.abs( st ) > ( boat.backs ?? 0 ) ) continue;
			if ( st && inward && near < 6 ) continue;
			const way = ( back ? - 1 : 1 ) * ( inward ? - 1 : 1 ), ds = step * way, dyaw = st * ds / boat.R, mid = q.yaw + dyaw / 2;
			const x = q.x + Math.sin( mid ) * ds, z = q.z + Math.cos( mid ) * ds, yaw = q.yaw + dyaw, id2 = key( x, z, yaw );
			if ( id2 < 0 || shut[ id2 ] ) continue;
			const wide = Math.min( hullClear( g, boat, x, z, yaw ), hullClear( g, boat, ( q.x + x ) / 2, ( q.z + z ) / 2, mid ) );
			if ( wide < least( Math.hypot( x - pose.x, z - pose.z ) ) ) continue;
			const h = togo( x, z );
			if ( h === Infinity ) continue;
			const c = q.g + step * ( back ? ROUTE.back : 1 ) * dear( wide, 16 ) * offLane( x, z ) + Math.abs( st - q.st ) * 0.8 + Math.abs( st ) * 0.4 + ( back !== q.back ? 14 : 0 );
			nodes.push( { x, z, yaw, g: c, from: k, back, st, wide } );
			H.push( c + h, nodes.length - 1 );

		}

	}

	if ( ! best ) return null;
	const points = [];
	for ( let m = best.node; m >= 0; m = nodes[ m ].from ) points.push( nodes[ m ] );
	return { k: best.k, points: points.reverse(), cost: bound, pops };

}

// how far she'd have to turn (rad) from lying `yaw` in a cell to go the way a flood does from there ( s 1; coming by it, - 1 )
function swung( isle, F, k, yaw, s ) {

	let q = k;
	for ( let i = 0; i < 4 && F.from[ q ] >= 0; i ++ ) q = F.from[ q ];
	return q === k ? 0 : Math.abs( turnTo( Math.atan2( ( isle.x( q ) - isle.x( k ) ) * s, ( isle.z( q ) - isle.z( k ) ) * s ) - yaw ) );

}

// what the tight search asks of the way on: F, a flood over the island's grid out from where she's bound (or, coming in, from where
// she's come from). togo from the window's own flood, on from that; on, F's cost and the turn onto the way it goes
function* joins( isle, clear, F, win, boat, inward ) {

	const seeds = [], { n } = win;
	for ( let k = 0; k < n * n; k ++ ) {

		const q = isle.at( win.x( k ), win.z( k ) );
		if ( q >= 0 && clear[ q ] >= ROUTE.off && F.g[ q ] < Infinity ) seeds.push( [ k, F.g[ q ] ] );

	}

	yield;
	const W = yield* flood( win, win.clear, seeds, () => false, boat.half + 0.3 );
	return {
		togo: ( x, z ) => {

			const k = win.at( x, z );
			return k < 0 ? Infinity : W.g[ k ];

		},
		on: ( x, z, yaw ) => {

			const k = isle.at( x, z );
			if ( k < 0 || clear[ k ] < ROUTE.off || F.g[ k ] === Infinity ) return null;
			let q = k;
			for ( let i = 0; i < 4 && F.from[ q ] >= 0; i ++ ) q = F.from[ q ];
			// (q: a little further on; coming in, a little before)
			const s = inward ? - 1 : 1, way = q === k ? yaw : Math.atan2( ( isle.x( q ) - x ) * s, ( isle.z( q ) - z ) * s ), a = Math.abs( turnTo( way - yaw ) );
			return { k, cost: F.g[ k ] + boat.R * a * a * 1.6 };

		},
	};

}

// Straight out from a pose, ahead or astern, till there's room to turn her round (or by the way she's given, `lane`): how a boat's
// taken off a berth and brought into one, turned on the spot out where there's water for it and run in straight. Then on to the
// nearest of the island's cells the flood F goes over. -> the best of them: { k: that cell, back, points (from the pose), lane: whether it's by that way }, or null.
// inward: she'll come the other way, so ahead over what's astern of her there
const LEAN = [ 0, 0.1, - 0.1, 0.2, - 0.2, 0.3, - 0.3 ];
function straights( g, boat, pose, isle, clear, F, { lane = null, inward = false, ways = [ false, true ] } = {} ) {

	const at0 = hullClear( g, boat, pose.x, pose.z, pose.yaw ), tightest = Math.min( ROUTE.gap, at0 - 0.05 ), room = boat.bow + 2, near = Math.ceil( 30 / ROUTE.cell );
	let best = null, least = Infinity;
	// (on from the end of it: the turn there, a straight run to a cell, and what the flood has from it)
	const end = ( points, back, yaw, cost, given = false ) => {

		const p = points[ points.length - 1 ], k0 = isle.at( p.x, p.z ), astern = back !== inward, facing = yaw;
		if ( k0 < 0 ) return;
		const n = isle.n, i0 = k0 % n, j0 = ( k0 - i0 ) / n;
		for ( let j = Math.max( 0, j0 - near ); j <= Math.min( n - 1, j0 + near ); j ++ ) for ( let i = Math.max( 0, i0 - near ); i <= Math.min( n - 1, i0 + near ); i ++ ) {

			const k = j * n + i;
			if ( clear[ k ] < ROUTE.off || F.g[ k ] === Infinity ) continue;
			const dx = isle.x( k ) - p.x, dz = isle.z( k ) - p.z, d = Math.hypot( dx, dz );
			if ( d > 34 ) continue;
			const way = d < 3 ? facing : Math.atan2( inward ? - dx : dx, inward ? - dz : dz ), c = cost * ( astern ? ROUTE.back : 1 ) + d + F.g[ k ] + ( Math.abs( turnTo( way - facing ) ) + swung( isle, F, k, way, inward ? - 1 : 1 ) * 0.4 ) * ROUTE.swing;
			if ( c >= least ) continue;
			let free = true;
			for ( let m = 1; m < d / 2 && free; m ++ ) free = clearAt( g, p.x + dx * m * 2 / d, p.z + dz * m * 2 / d ) > boat.half + 2.5;
			if ( ! free ) continue;
			least = c;
			best = { k, back, points, lane: given };

		}

	};

	// (room to turn her where she lies)
	if ( ! inward && clearAt( g, pose.x, pose.z ) > room ) end( [ { x: pose.x, z: pose.z, wide: at0 } ], false, pose.yaw, 0 );
	for ( const back of ways ) {

		const s = back ? - 1 : 1;
		if ( lane && lane.length ) {

			// (the way she's given, if it sets off the way she's lying, or right astern of her)
			const P = [ pose, ...lane.map( ( [ x, z ] ) => ( { x, z } ) ) ].filter( ( p, i ) => i === 0 || Math.hypot( p.x - pose.x, p.z - pose.z ) > 3 );
			if ( P.length > 1 && Math.cos( Math.atan2( P[ 1 ].x - pose.x, P[ 1 ].z - pose.z ) - pose.yaw ) * s > 0.6 ) {

				let long = 0;
				const points = [ { x: pose.x, z: pose.z, wide: 1 } ];
				for ( let i = 1; i < P.length; i ++ ) {

					long += Math.hypot( P[ i ].x - P[ i - 1 ].x, P[ i ].z - P[ i - 1 ].z );
					points.push( { x: P[ i ].x, z: P[ i ].z, wide: Math.max( 1, clearAt( g, P[ i ].x, P[ i ].z ) - boat.half ), back } );

				}

				const n = P.length - 1;
				end( points, back, Math.atan2( P[ n ].x - P[ n - 1 ].x, P[ n ].z - P[ n - 1 ].z ) + ( back ? Math.PI : 0 ), long * 0.6, true );

			}

		}

		// (coming in, a bit across the way she'll lie if there's more room to turn her out there: her lines straighten her)
		for ( const lean of inward ? LEAN : [ 0 ] ) {

			const points = [ { x: pose.x, z: pose.z, wide: Math.max( 0, at0 ) } ];
			let x = pose.x, z = pose.z, yaw = pose.yaw;
			for ( let d = 2; d <= ROUTE.window * 0.8; d += 2 ) {

				// (the last of it straight, as she'll lie)
				if ( d > 10 ) yaw = pose.yaw + lean;
				x += Math.sin( yaw ) * 2 * s;
				z += Math.cos( yaw ) * 2 * s;
				const wide = hullClear( g, boat, x, z, yaw );
				if ( wide < Math.min( ROUTE.wide * 0.7, tightest + Math.max( 0, d - 14 ) * 0.05 ) ) break;
				points.push( { x, z, wide, back } );
				if ( d < ROUTE.lane ) continue;
				const about = clearAt( g, x, z );
				if ( about > room ) end( [ ...points ], back, yaw, d + ( inward ? Math.max( 0, 60 - d ) * 2.5 + Math.max( 0, room + 12 - about ) * 3 + Math.abs( lean ) * 20 : 0 ) );

			}

		}

	}

	return best;

}

// ---- which of a square's edges a point past it sees: every cell there open to it, by how far
function rim( grid, clear, p ) {

	const { n, x0, z0, ext } = grid, out = [], see = ( k ) => {

		if ( clear[ k ] >= ROUTE.off ) out.push( [ k, Math.hypot( grid.x( k ) - p.x, grid.z( k ) - p.z ) ] );

	};

	for ( let i = 0; i < n; i ++ ) {

		if ( p.x < x0 ) see( i * n );
		if ( p.x >= x0 + ext ) see( i * n + n - 1 );
		if ( p.z < z0 ) see( i );
		if ( p.z >= z0 + ext ) see( ( n - 1 ) * n + i );

	}

	return out;

}

// is it clear straight across a grid from a to b? (outside it, always)
function openTo( grid, clear, a, b, off = ROUTE.off * 2 ) {

	// (only the part of it over the grid)
	let t0 = 0, t1 = 1;
	const dx = b.x - a.x, dz = b.z - a.z;
	for ( const [ p, d, lo, hi ] of [ [ a.x, dx, grid.x0, grid.x0 + grid.ext ], [ a.z, dz, grid.z0, grid.z0 + grid.ext ] ] ) {

		if ( Math.abs( d ) < 1e-9 ) {

			if ( p < lo || p >= hi ) return true;
			continue;

		}

		const u = ( lo - p ) / d, v = ( hi - p ) / d;
		t0 = Math.max( t0, Math.min( u, v ) );
		t1 = Math.min( t1, Math.max( u, v ) );

	}

	if ( t0 >= t1 ) return true;
	const m = Math.max( 1, Math.ceil( Math.hypot( dx, dz ) * ( t1 - t0 ) / ( grid.cell * 0.5 ) ) );
	for ( let i = 0; i <= m; i ++ ) {

		const t = t0 + ( t1 - t0 ) * i / m, k = grid.at( a.x + dx * t, a.z + dz * t );
		if ( k >= 0 && clear[ k ] < off ) return false;

	}

	return true;

}

// ---- the whole of it
export function* plan( { chart, boat, from, to, water = {}, solids = {}, about = null } ) {

	const low = water.low ?? 0, under = low - boat.draught - ROUTE.keel - ( water.swell || 0 ), T = chart.terrain;
	const isle = yield* chartIsland( chart );
	const near = solidsNear( solids, isle.x0 + isle.ext / 2, isle.z0 + isle.ext / 2, isle.ext, low );
	yield;
	const clear = yield* clearance( chart, isle, under, near );
	const inside = ( p ) => isle.in( p.x, p.z );
	const wide = ( p ) => {

		const k = isle.at( p.x, p.z );
		return k < 0 ? 1e6 : clear[ k ];

	};

	// a place she can't lie: ashore, or too shoal at low water; said at once
	if ( to.x !== undefined && ! to.berth && ! to.room ) {

		const h = T.heightAt( to.x, to.z );
		if ( h > low - 0.2 ) return { ok: false, why: WHY.land };
		if ( h > underAt( chart, to.x, to.z, under ) ) return { ok: false, why: WHY.shallow, depth: low - h };

	}

	const metresOf = ( P ) => P.reduce( ( m, p, i ) => m + ( i ? Math.hypot( p.x - P[ i - 1 ].x, p.z - P[ i - 1 ].z ) : 0 ), 0 );
	const finish = ( points ) => {

		// (points on top of each other, gone)
		const P = points.filter( ( p, i ) => i === 0 || Math.hypot( p.x - points[ i - 1 ].x, p.z - points[ i - 1 ].z ) > 0.5 );
		return { ok: true, points: P, metres: metresOf( P ) };

	};

	const arcs = ( e ) => e.points.map( ( p ) => ( { x: p.x, z: p.z, wide: Math.max( 0, p.wide ), back: !! p.back, turn: !! p.turn } ) );
	const here = inside( from ), berth = !! to.berth, off = to.out !== undefined, goal = off ? null : { x: to.x, z: to.z }, there = ! off && inside( goal );
	const crosses = here || there || ( ! off && ! openTo( isle, clear, from, goal ) );
	let points = null;
	if ( crosses ) {

		// ---- over the island's grid, worked from where she's bound back to where she is
		const seeds = [];
		let at = - 1;
		if ( off ) for ( let k = 0; k < clear.length; k ++ ) {

			// (or over the grid's rim, the deep a little way past it all round)
			const i = k % isle.n, j = ( k - i ) / isle.n, edge = i === 0 || j === 0 || i === isle.n - 1 || j === isle.n - 1;
			if ( clear[ k ] >= ROUTE.coast && isle.top[ k ] < low - ROUTE.deep ) seeds.push( [ k, 0 ] );
			else if ( edge && clear[ k ] >= ROUTE.off * 3 ) seeds.push( [ k, 240 ] );

		} else if ( ! there ) seeds.push( ...rim( isle, clear, goal ) );
		else {

			// (as near the place as there's room for her, within ROUTE.near of it; a berth, the open water about it)
			const kg = isle.at( goal.x, goal.z ), reach = berth ? ROUTE.window - 8 : to.near ?? ROUTE.near, room = berth ? ROUTE.off : to.room ?? ROUTE.off;
			if ( ! berth && clear[ kg ] >= room ) seeds.push( [ at = kg, 0 ] );
			else {

				let bd = Infinity;
				for ( let k = 0; k < clear.length; k ++ ) if ( clear[ k ] >= room ) {

					const d = Math.hypot( isle.x( k ) - goal.x, isle.z( k ) - goal.z );
					if ( d >= reach ) continue;
					if ( berth ) seeds.push( [ k, d * 1.5 ] );
					else if ( d < bd ) {

						bd = d;
						seeds[ 0 ] = [ k, 0 ];

					}

				}

			}

			if ( ! seeds.length ) return { ok: false, why: berth ? WHY.berth : WHY.shut };

		}

		yield;
		// (as far as where she is, and a bit past it all round: the ways out from there weighed. From outside, whichever of the rim's
		// cells it's nearest by)
		const doors = here ? null : new Map( rim( isle, clear, from ) );
		let bound = Infinity, door = - 1;
		const F = yield* flood( isle, clear, seeds, ( k, g ) => {

			if ( g > bound ) return true;
			if ( doors ) {

				const d = doors.get( k );
				if ( d !== undefined && g + d < bound ) {

					bound = g + d;
					door = k;

				}

			} else if ( bound === Infinity && Math.hypot( isle.x( k ) - from.x, isle.z( k ) - from.z ) < 24 ) bound = g + 260;
			return false;

		} );
		const way = ( F2, k ) => {

			const out = [];
			for ( let q = k; q >= 0; q = F2.from[ q ] ) out.push( q );
			return out;

		};

		let start = door, lead = null;
		if ( here ) {

			// ---- out from where she is: close to anything, by arcs from the way she's lying; else straight on from there
			start = isle.at( from.x, from.z );
			if ( clear[ start ] < ROUTE.soft * 0.6 ) {

				const win = yield* windowAt( chart, from.x, from.z, under, solids, low );
				// (straight out till there's room, and turned there onto the way on; else round by arcs)
				lead = straights( win, boat, from, isle, clear, F, { lane: from.lane } );
				if ( ! lead ) lead = yield* tight( win, boat, from, yield* joins( isle, clear, F, win, boat, false ) );
				if ( lead ) start = lead.k;
				else if ( clear[ start ] <= 0 ) {

					// (hard by something and lying awkwardly, but afloat: for the nearest open water, as best he can)
					let at = - 1, bd = 30;
					if ( T.heightAt( from.x, from.z ) < low - boat.draught ) for ( let k = 0; k < clear.length; k ++ ) if ( F.g[ k ] < Infinity ) {

						const d = Math.hypot( isle.x( k ) - from.x, isle.z( k ) - from.z );
						if ( d < bd ) {

							bd = d;
							at = k;

						}

					}

					if ( at < 0 ) return { ok: false, why: WHY.here };
					start = at;

				}


			}

		}

		if ( start < 0 || F.g[ start ] === Infinity ) return { ok: false, why: WHY.shut };
		if ( lead ) lead.points[ lead.points.length - 1 ].turn = true;
		const first = lead ? arcs( lead ) : [ { x: from.x, z: from.z, wide: here ? wide( from ) : 1e6 } ];
		if ( ! berth ) {

			const P = pulled( isle, clear, way( F, start ) );
			points = [ ...first, ...( here && ! lead ? P.slice( 1 ) : P ) ];
			if ( at >= 0 ) points.push( { x: goal.x, z: goal.z, wide: clear[ at ] } );

		} else {

			// ---- in to a berth: from where she'll be coming from, over the grid to about it, then by arcs into it as she'll lie
			let edge = Infinity;
			const S = yield* flood( isle, clear, [ [ start, 0 ] ], ( k, g ) => {

				if ( edge === Infinity && Math.hypot( isle.x( k ) - goal.x, isle.z( k ) - goal.z ) < ROUTE.window ) edge = g + 300;
				return g > edge;

			} );
			const win = yield* windowAt( chart, to.x, to.z, under, solids, low ), pose = { x: to.x, z: to.z, yaw: to.heading };
			// (ahead into it; astern only if there's no way ahead, and never on one screw: she doesn't steer)
			const q = straights( win, boat, pose, isle, clear, S, { lane: to.lane, inward: true, ways: [ true ] } ) || ( boat.backs ? straights( win, boat, pose, isle, clear, S, { lane: to.lane, inward: true, ways: [ false ] } ) : null );
			// (coming in, she goes ahead over what she'd go astern over going out)
			let e = q && { k: q.k, points: q.points.map( ( p ) => ( { ...p, back: ! q.back } ) ) };
			if ( ! e ) {

				const J = yield* joins( isle, clear, S, win, boat, true );
				e = ( yield* tight( win, boat, pose, { inward: true, astern: false, ...J } ) ) || ( yield* tight( win, boat, pose, { inward: true, ...J } ) );

			}

			if ( ! e ) return { ok: false, why: WHY.berth };
			const tail = arcs( e ).reverse();
			// (its `back` was the arc that led to each going outward: coming in, it's the arc that leaves it)
			for ( let i = tail.length - 1; i > 0; i -- ) tail[ i ].back = tail[ i - 1 ].back;
			tail[ 0 ].back = false;
			tail[ 0 ].turn = true;
			// (in a little off whatever she lies against: her lines bring her the rest of the way)
			const nx = Math.cos( to.heading ), nz = - Math.sin( to.heading ), a = hullClear( win, boat, to.x + nx, to.z + nz, to.heading ), b = hullClear( win, boat, to.x - nx, to.z - nz, to.heading ), side = Math.abs( a - b ) > 0.3 ? Math.sign( a - b ) * ROUTE.stand : 0;
			if ( q ) {

				// (the last of it straight, as she'll lie: all but its ends and where that begins let go)
				if ( ! q.lane ) tail.splice( 1, tail.length - 7 );
				if ( ! q.lane ) tail.splice( 2, tail.length - 3 );
				for ( const p of tail.slice( - 2 ) ) {

					p.x += nx * side;
					p.z += nz * side;

				}

			}

			const P = pulled( isle, clear, way( S, e.k ).reverse() );
			points = [ ...first, ...( here && ! lead && P.length > 1 ? P.slice( 1 ) : P ), ...tail ];

		}

	} else points = [ { x: from.x, z: from.z, wide: 1e6 } ];

	// ---- offshore: from the nearest deep open water, on straight out from the island
	if ( off ) {

		const D = points[ points.length - 1 ], so = metresOf( points );
		// (short of the deep, she stops on the way there)
		if ( so >= to.out ) {

			let left = to.out;
			const P = [ points[ 0 ] ];
			for ( let i = 1; i < points.length; i ++ ) {

				const a = points[ i - 1 ], b = points[ i ], d = Math.hypot( b.x - a.x, b.z - a.z );
				if ( d >= left ) {

					P.push( { ...b, x: a.x + ( b.x - a.x ) * left / d, z: a.z + ( b.z - a.z ) * left / d } );
					break;

				}

				left -= d;
				P.push( b );

			}

			return finish( P );

		}

		const C = SEABED.centre, bear = Math.atan2( D.x - C.x, D.z - C.z ), bank = yield* chartBank( chart ), shoals = yield* clearance( chart, bank, under, [] ), m = to.out - so;
		for ( let i = 0; i < 25; i ++ ) {

			const a = bear + ( i % 2 ? 1 : - 1 ) * Math.ceil( i / 2 ) * Math.PI / 18, end = { x: D.x + Math.sin( a ) * m, z: D.z + Math.cos( a ) * m, wide: 1e6 };
			if ( openTo( isle, clear, D, end ) && openTo( bank, shoals, D, end, bank.cell ) && T.heightAt( end.x, end.z ) < under - 4 ) return finish( [ ...points, end ] );

		}

		return { ok: false, why: WHY.shut };

	}

	if ( ! there ) points.push( { x: goal.x, z: goal.z, wide: 1e6 } );
	// ---- and round the bank's shoals, on any leg of it that crosses them
	if ( ! here || ! there ) {

		const bank = yield* chartBank( chart ), shoals = yield* clearance( chart, bank, under, [] ), off = bank.cell;
		if ( bank.in( goal.x, goal.z ) && shoals[ bank.at( goal.x, goal.z ) ] <= 0 ) return { ok: false, why: WHY.shallow, depth: low - bank.top[ bank.at( goal.x, goal.z ) ] };
		for ( let i = 1; i < points.length; i ++ ) {

			const a = points[ i - 1 ], b = points[ i ];
			if ( openTo( bank, shoals, a, b, off ) ) continue;
			const seeds = bank.in( a.x, a.z ) ? [ [ bank.at( a.x, a.z ), 0 ] ] : rim( bank, shoals, a );
			let k = - 1, F;
			if ( bank.in( b.x, b.z ) ) {

				const kb = bank.at( b.x, b.z );
				F = yield* flood( bank, shoals, seeds, ( q ) => q === kb, off * 0.9 );
				k = F.k;

			} else {

				const exits = new Map( rim( bank, shoals, b ) );
				let bound = Infinity;
				F = yield* flood( bank, shoals, seeds, ( q, g ) => {

					if ( g > bound ) return true;
					const d = exits.get( q );
					if ( d !== undefined && g + d < bound ) {

						bound = g + d;
						k = q;

					}

					return false;

				}, off * 0.9 );

			}

			if ( k < 0 ) return { ok: false, why: WHY.shut };
			const cells = [];
			for ( let q = k; q >= 0; q = F.from[ q ] ) cells.push( q );
			const way = pulled( bank, shoals, cells.reverse() ).map( ( p ) => ( { ...p, wide: Math.max( p.wide, 200 ) } ) );
			points.splice( i, 0, ...way );
			i += way.length;

		}

	}

	return finish( points );

}

// run a plan a few milliseconds at a time: -> whether it's done, job.result then what it found
export function run( job, ms = 2, now = () => performance.now() ) {

	const t = now();
	do {

		const r = job.next();
		if ( r.done ) {

			job.result = r.value;
			return true;

		}

	} while ( now() - t < ms );
	return false;

}
