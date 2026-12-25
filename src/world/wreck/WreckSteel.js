import { holeAt } from './WreckHoles.js';

// (M22) The wreck's steel as it's drawn, for what meets it: the triangles Wreck.js draws, in a tree of boxes, with the
// shader's own test for the holes in her plating (WreckHoles.js). What stops a spear and what the sights see past
// (game/Speargun.js, Game.sights) and what a diver swims into (Player). Pure (no three.js). Packed in the reef's worker with
// the windward reef's layout (packSteel, ReefLayout.placeWreck) and let go with it, so it's held only near the reef.
//   packSteel( [ { position, index, uv, meta (kind, value, open) } ] ) -> plain typed arrays, to post and to give to
//   s = new WreckSteel( packed )
//   s.hit( a, b )            the share of the way from a to b where it first meets steel (0 .. 1), or Infinity; s.at then has
//                            what it met: { kind, nx, ny, nz } (the normal toward a)
//   s.push( p, r )           p ({ x, y, z }) moved out until it's r clear of the steel; true if it was in the way
//   s.clear( x, y, z, r )    is there no steel within r of it?

const LEAF = 4;

export function packSteel( parts ) {

	let nv = 0, nt = 0;
	for ( const g of parts ) {

		nv += g.position.length / 3;
		nt += g.index.length / 3;

	}

	const P = new Float32Array( nv * 3 ), M = new Float32Array( nv * 5 ), raw = new Uint32Array( nt * 3 );
	let v0 = 0, t0 = 0;
	for ( const g of parts ) {

		P.set( g.position, v0 * 3 );
		for ( let i = 0, n = g.position.length / 3; i < n; i ++ ) {

			const k = ( v0 + i ) * 5;
			M[ k ] = g.uv[ i * 2 ];
			M[ k + 1 ] = g.uv[ i * 2 + 1 ];
			for ( let c = 0; c < 3; c ++ ) M[ k + 2 + c ] = g.meta[ i * 3 + c ];

		}

		for ( let i = 0; i < g.index.length; i ++ ) raw[ t0 * 3 + i ] = g.index[ i ] + v0;
		v0 += g.position.length / 3;
		t0 += g.index.length / 3;

	}

	// a box tree, split at the middle of its longest side; its nodes depth first: [ min, max ], and [ the first triangle and
	// how many ] or [ the right child, 0 ] (the left's the next node)
	const order = new Uint32Array( nt ), C = new Float32Array( nt * 3 );
	for ( let t = 0; t < nt; t ++ ) {

		order[ t ] = t;
		for ( let c = 0; c < 3; c ++ ) C[ t * 3 + c ] = ( P[ raw[ t * 3 ] * 3 + c ] + P[ raw[ t * 3 + 1 ] * 3 + c ] + P[ raw[ t * 3 + 2 ] * 3 + c ] ) / 3;

	}

	const boxes = [], links = [];
	const build = ( lo, hi ) => {

		const node = links.length / 2, b = [ Infinity, Infinity, Infinity, - Infinity, - Infinity, - Infinity ], m = [ Infinity, Infinity, Infinity, - Infinity, - Infinity, - Infinity ];
		for ( let k = lo; k < hi; k ++ ) for ( let c = 0; c < 3; c ++ ) {

			const t = order[ k ], q = C[ t * 3 + c ];
			if ( q < m[ c ] ) m[ c ] = q;
			if ( q > m[ c + 3 ] ) m[ c + 3 ] = q;
			for ( let j = 0; j < 3; j ++ ) {

				const p = P[ raw[ t * 3 + j ] * 3 + c ];
				if ( p < b[ c ] ) b[ c ] = p;
				if ( p > b[ c + 3 ] ) b[ c + 3 ] = p;

			}

		}

		boxes.push( ...b );
		links.push( lo, hi - lo );
		if ( hi - lo <= LEAF ) return;
		const ex = m[ 3 ] - m[ 0 ], ey = m[ 4 ] - m[ 1 ], ez = m[ 5 ] - m[ 2 ], c = ex > ey && ex > ez ? 0 : ey > ez ? 1 : 2;
		if ( m[ c + 3 ] - m[ c ] < 1e-6 ) return;
		const mid = ( m[ c ] + m[ c + 3 ] ) / 2;
		let k = lo, e = hi;
		while ( k < e ) if ( C[ order[ k ] * 3 + c ] < mid ) k ++;
		else {

			const q = order[ k ];
			order[ k ] = order[ -- e ];
			order[ e ] = q;

		}

		if ( k === lo || k === hi ) return;
		build( lo, k );
		links[ node * 2 ] = links.length / 2;
		links[ node * 2 + 1 ] = 0;
		build( k, hi );

	};
	build( 0, nt );
	const I = nv > 65535 ? new Uint32Array( nt * 3 ) : new Uint16Array( nt * 3 );
	for ( let k = 0; k < nt; k ++ ) for ( let j = 0; j < 3; j ++ ) I[ k * 3 + j ] = raw[ order[ k ] * 3 + j ];
	return { P, M, I, boxes: Float32Array.from( boxes ), links: Uint32Array.from( links ) };

}

export class WreckSteel {

	constructor( { P, M, I, boxes, links } ) {

		Object.assign( this, { P, M, I, boxes, links } );
		// (the boxes rounded to 32 bits, a hair in at the worst: let out by one)
		for ( let i = 0; i < boxes.length; i ++ ) boxes[ i ] += i % 6 < 3 ? - 1e-4 : 1e-4;
		this.at = { kind: 0, nx: 0, ny: 1, nz: 0 };
		this._stack = new Uint32Array( 128 );

	}

	// is triangle t (its first index) a hole where its corners' shares are 1 - u - v, u, v?
	holed( t, u, v, y ) {

		const M = this.M, I = this.I, a = I[ t ] * 5, b = I[ t + 1 ] * 5, c = I[ t + 2 ] * 5, w = 1 - u - v;
		const kind = M[ a + 2 ];
		if ( kind > 2.5 ) return false;
		return holeAt( M[ a ] * w + M[ b ] * u + M[ c ] * v, M[ a + 1 ] * w + M[ b + 1 ] * u + M[ c + 1 ] * v, kind, M[ a + 3 ] * w + M[ b + 3 ] * u + M[ c + 3 ] * v, M[ a + 4 ] * w + M[ b + 4 ] * u + M[ c + 4 ] * v, y ) > 0.5;

	}

	hit( a, b ) {

		const { P, I, boxes: B, links: N, _stack: S } = this;
		const ox = a.x, oy = a.y, oz = a.z, dx = b.x - ox, dy = b.y - oy, dz = b.z - oz;
		const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz;
		let best = Infinity, top = 1, found = - 1;
		S[ 0 ] = 0;
		while ( top ) {

			const n = S[ -- top ], k = n * 6;
			let lo = 0, hi = Math.min( 1, best );
			// (slab by slab; a segment square to one is in it or it isn't)
			if ( dx === 0 ) {

				if ( ox < B[ k ] || ox > B[ k + 3 ] ) continue;

			} else {

				const p = ( B[ k ] - ox ) * ix, q = ( B[ k + 3 ] - ox ) * ix;
				lo = Math.max( lo, Math.min( p, q ) );
				hi = Math.min( hi, Math.max( p, q ) );

			}

			if ( dy === 0 ) {

				if ( oy < B[ k + 1 ] || oy > B[ k + 4 ] ) continue;

			} else {

				const p = ( B[ k + 1 ] - oy ) * iy, q = ( B[ k + 4 ] - oy ) * iy;
				lo = Math.max( lo, Math.min( p, q ) );
				hi = Math.min( hi, Math.max( p, q ) );

			}

			if ( dz === 0 ) {

				if ( oz < B[ k + 2 ] || oz > B[ k + 5 ] ) continue;

			} else {

				const p = ( B[ k + 2 ] - oz ) * iz, q = ( B[ k + 5 ] - oz ) * iz;
				lo = Math.max( lo, Math.min( p, q ) );
				hi = Math.min( hi, Math.max( p, q ) );

			}

			if ( lo > hi ) continue;
			const count = N[ n * 2 + 1 ];
			if ( ! count ) {

				S[ top ++ ] = N[ n * 2 ];
				S[ top ++ ] = n + 1;
				continue;

			}

			for ( let t = N[ n * 2 ] * 3, e = t + count * 3; t < e; t += 3 ) {

				// (Moller and Trumbore's; both sides: the plating's seen from either)
				const p0 = I[ t ] * 3, p1 = I[ t + 1 ] * 3, p2 = I[ t + 2 ] * 3;
				const e1x = P[ p1 ] - P[ p0 ], e1y = P[ p1 + 1 ] - P[ p0 + 1 ], e1z = P[ p1 + 2 ] - P[ p0 + 2 ];
				const e2x = P[ p2 ] - P[ p0 ], e2y = P[ p2 + 1 ] - P[ p0 + 1 ], e2z = P[ p2 + 2 ] - P[ p0 + 2 ];
				const hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x;
				const det = e1x * hx + e1y * hy + e1z * hz;
				if ( det === 0 ) continue;
				const f = 1 / det, sx = ox - P[ p0 ], sy = oy - P[ p0 + 1 ], sz = oz - P[ p0 + 2 ];
				const u = f * ( sx * hx + sy * hy + sz * hz );
				if ( u < - 1e-7 || u > 1 + 1e-7 ) continue;
				const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x;
				const v = f * ( dx * qx + dy * qy + dz * qz );
				if ( v < - 1e-7 || u + v > 1 + 1e-7 ) continue;
				const s = f * ( e2x * qx + e2y * qy + e2z * qz );
				if ( s < 0 || s > 1 || s >= best || this.holed( t, u, v, oy + dy * s ) ) continue;
				best = s;
				found = t;

			}

		}

		if ( found >= 0 ) {

			const p0 = I[ found ] * 3, p1 = I[ found + 1 ] * 3, p2 = I[ found + 2 ] * 3, A = this.at;
			const e1x = P[ p1 ] - P[ p0 ], e1y = P[ p1 + 1 ] - P[ p0 + 1 ], e1z = P[ p1 + 2 ] - P[ p0 + 2 ];
			const e2x = P[ p2 ] - P[ p0 ], e2y = P[ p2 + 1 ] - P[ p0 + 1 ], e2z = P[ p2 + 2 ] - P[ p0 + 2 ];
			let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
			const l = Math.hypot( nx, ny, nz ) || 1, s = nx * dx + ny * dy + nz * dz > 0 ? - 1 / l : 1 / l;
			nx *= s;
			ny *= s;
			nz *= s;
			A.kind = this.M[ I[ found ] * 5 + 2 ];
			A.nx = nx;
			A.ny = ny;
			A.nz = nz;

		}

		return best;

	}

	// the nearest steel to ( x, y, z ) within r, into out ({ d, x, y, z }): its distance and the point of it, or null
	nearest( x, y, z, r, out ) {

		const { P, I, boxes: B, links: N, _stack: S } = this;
		let best = r * r, got = false, top = 1;
		S[ 0 ] = 0;
		while ( top ) {

			const n = S[ -- top ], k = n * 6;
			const bx = Math.max( B[ k ] - x, 0, x - B[ k + 3 ] ), by = Math.max( B[ k + 1 ] - y, 0, y - B[ k + 4 ] ), bz = Math.max( B[ k + 2 ] - z, 0, z - B[ k + 5 ] );
			if ( bx * bx + by * by + bz * bz >= best ) continue;
			const count = N[ n * 2 + 1 ];
			if ( ! count ) {

				S[ top ++ ] = N[ n * 2 ];
				S[ top ++ ] = n + 1;
				continue;

			}

			for ( let t = N[ n * 2 ] * 3, e = t + count * 3; t < e; t += 3 ) {

				closest( P, I[ t ] * 3, I[ t + 1 ] * 3, I[ t + 2 ] * 3, x, y, z );
				const px = _c[ 0 ] - x, py = _c[ 1 ] - y, pz = _c[ 2 ] - z, d2 = px * px + py * py + pz * pz;
				if ( d2 >= best || this.holed( t, _c[ 3 ], _c[ 4 ], _c[ 1 ] ) ) continue;
				best = d2;
				got = true;
				out.x = _c[ 0 ];
				out.y = _c[ 1 ];
				out.z = _c[ 2 ];

			}

		}

		if ( ! got ) return null;
		out.d = Math.sqrt( best );
		return out;

	}

	clear( x, y, z, r ) {

		return ! this.nearest( x, y, z, r, _n );

	}

	push( p, r ) {

		let hit = false;
		for ( let k = 0; k < 6; k ++ ) {

			const n = this.nearest( p.x, p.y, p.z, r, _n );
			if ( ! n || n.d < 1e-6 ) break;
			const s = ( r + 0.002 - n.d ) / n.d;
			p.x += ( p.x - n.x ) * s;
			p.y += ( p.y - n.y ) * s;
			p.z += ( p.z - n.z ) * s;
			hit = true;

		}

		return hit;

	}

}

const _n = { d: 0, x: 0, y: 0, z: 0 };
const _c = [ 0, 0, 0, 0, 0 ];

// the point of a triangle (its corners at a, b, c in P) nearest to ( x, y, z ), into _c: [ x, y, z, its share of b, of c ]
// (Ericson's, Real-Time Collision Detection, 5.1.5)
function closest( P, a, b, c, x, y, z ) {

	const ax = P[ a ], ay = P[ a + 1 ], az = P[ a + 2 ], abx = P[ b ] - ax, aby = P[ b + 1 ] - ay, abz = P[ b + 2 ] - az, acx = P[ c ] - ax, acy = P[ c + 1 ] - ay, acz = P[ c + 2 ] - az;
	const apx = x - ax, apy = y - ay, apz = z - az;
	const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
	let u = 0, v = 0;
	if ( d1 > 0 || d2 > 0 ) {

		const bpx = x - P[ b ], bpy = y - P[ b + 1 ], bpz = z - P[ b + 2 ];
		const d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
		const cpx = x - P[ c ], cpy = y - P[ c + 1 ], cpz = z - P[ c + 2 ];
		const d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
		const vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4;
		if ( d3 >= 0 && d4 <= d3 ) u = 1;
		else if ( vc <= 0 && d1 >= 0 && d3 <= 0 ) u = d1 / ( d1 - d3 );
		else if ( d6 >= 0 && d5 <= d6 ) v = 1;
		else if ( vb <= 0 && d2 >= 0 && d6 <= 0 ) v = d2 / ( d2 - d6 );
		else if ( va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0 ) {

			v = ( d4 - d3 ) / ( ( d4 - d3 ) + ( d5 - d6 ) );
			u = 1 - v;

		} else {

			const s = 1 / ( va + vb + vc );
			u = vb * s;
			v = vc * s;

		}

	}

	_c[ 0 ] = ax + abx * u + acx * v;
	_c[ 1 ] = ay + aby * u + acy * v;
	_c[ 2 ] = az + abz * u + acz * v;
	_c[ 3 ] = u;
	_c[ 4 ] = v;

}
