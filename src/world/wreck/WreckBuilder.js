import * as THREE from '../../engine/index.js';

// (M22) What the wreck's built with (moved here from world/Wreck.js, M15's, for the debris about her: WreckDebris.js): a builder
// of plates, boxes, tubes, rings and letters, each vertex saying what it is for the shader (KIND) and its place on the plating;
// her paint; the noise she's dented by.

export const KIND = { HULL: 0, DECK: 1, PLATE: 2, SOLID: 3, PAINT: 4, GLOW: 5 }; // (M22: her name's letters; the glow sticks)
// what's left of its paint: black topsides, red-brown below its old waterline, the house once white; its steel
export const PAINT = { bottom: 0x4a2318, side: 0x231d1a, house: 0x8a7d6a, deck: 0x4a3a2c, steel: 0x4a3426, letters: 0xd8d0bc };

const _col = new THREE.Color();

export const hash = ( i, j ) => {

	const h = Math.sin( i * 127.1 + j * 311.7 ) * 43758.5453;
	return h - Math.floor( h );

};
export const noise2 = ( x, y ) => {

	const i = Math.floor( x ), j = Math.floor( y ), fx = x - i, fy = y - j, u = fx * fx * ( 3 - 2 * fx ), v = fy * fy * ( 3 - 2 * fy );
	const a = hash( i, j ), b = hash( i + 1, j ), c = hash( i, j + 1 ), d = hash( i + 1, j + 1 );
	return ( a + ( b - a ) * u ) * ( 1 - v ) + ( c + ( d - c ) * u ) * v;

};

// ---- a geometry builder: shared-vertex grids (smooth) and loose faces; each vertex its colour, uv (m) and
// meta ( kind, a value for the shader )
export class Builder {

	constructor() {

		this.p = [];
		this.c = [];
		this.uv = [];
		this.m = [];
		this.i = [];

	}

	vert( p, col, uv, meta ) {

		this.p.push( p[ 0 ], p[ 1 ], p[ 2 ] );
		const k = typeof col === 'number' ? _col.set( col ) : col;
		this.c.push( k.r, k.g, k.b );
		this.uv.push( uv[ 0 ], uv[ 1 ] );
		this.m.push( meta[ 0 ], meta[ 1 ], meta[ 2 ] || 0 );
		return this.p.length / 3 - 1;

	}

	// a grid of points: rows[ r ][ c ] = { p, col, uv, meta }; skip( r, c ): leave its quad out
	grid( rows, skip = null ) {

		const ids = rows.map( ( row ) => row.map( ( q ) => this.vert( q.p, q.col, q.uv, q.meta ) ) );
		for ( let r = 0; r < rows.length - 1; r ++ ) for ( let c = 0; c < rows[ r ].length - 1; c ++ ) {

			if ( skip && skip( r, c ) ) continue;
			const a = ids[ r ][ c ], b = ids[ r ][ c + 1 ], d = ids[ r + 1 ][ c ], e = ids[ r + 1 ][ c + 1 ];
			this.i.push( a, d, e, a, e, b );

		}

	}

	// a box ( centre, half sizes, turned by rot: Euler x y z ), solid steel
	box( cx, cy, cz, hx, hy, hz, col, kind = KIND.SOLID, rot = [ 0, 0, 0 ] ) {

		const e = new THREE.Euler( rot[ 0 ], rot[ 1 ], rot[ 2 ] ), v = new THREE.Vector3();
		const at = ( sx, sy, sz ) => {

			v.set( sx * hx, sy * hy, sz * hz ).applyEuler( e );
			return [ cx + v.x, cy + v.y, cz + v.z ];

		};

		const faces = [
			[ [ - 1, 1, - 1 ], [ - 1, 1, 1 ], [ 1, 1, 1 ], [ 1, 1, - 1 ] ], [ [ - 1, - 1, - 1 ], [ 1, - 1, - 1 ], [ 1, - 1, 1 ], [ - 1, - 1, 1 ] ],
			[ [ 1, - 1, - 1 ], [ 1, 1, - 1 ], [ 1, 1, 1 ], [ 1, - 1, 1 ] ], [ [ - 1, - 1, - 1 ], [ - 1, - 1, 1 ], [ - 1, 1, 1 ], [ - 1, 1, - 1 ] ],
			[ [ - 1, - 1, - 1 ], [ - 1, 1, - 1 ], [ 1, 1, - 1 ], [ 1, - 1, - 1 ] ], [ [ - 1, - 1, 1 ], [ 1, - 1, 1 ], [ 1, 1, 1 ], [ - 1, 1, 1 ] ],
		];
		for ( const f of faces ) {

			const ids = f.map( ( s ) => this.vert( at( ...s ), col, [ cx + s[ 0 ] * hx + s[ 2 ] * hz, cy + s[ 1 ] * hy ], [ kind, 0 ] ) );
			this.i.push( ids[ 0 ], ids[ 1 ], ids[ 2 ], ids[ 0 ], ids[ 2 ], ids[ 3 ] );

		}

	}

	// a tube along points [ [ x, y, z ], … ], radius r, n sides, solid steel
	tube( pts, r, col, n = 6 ) {

		const rows = [], up = new THREE.Vector3( 0, 1, 0 );
		for ( let k = 0; k < pts.length; k ++ ) {

			const a = new THREE.Vector3( ...pts[ Math.max( 0, k - 1 ) ] ), b = new THREE.Vector3( ...pts[ Math.min( pts.length - 1, k + 1 ) ] );
			const t = b.sub( a ).normalize(), s = new THREE.Vector3().crossVectors( t, Math.abs( t.y ) > 0.9 ? new THREE.Vector3( 1, 0, 0 ) : up ).normalize(), q = new THREE.Vector3().crossVectors( s, t );
			const row = [];
			for ( let j = 0; j <= n; j ++ ) {

				const ang = j / n * Math.PI * 2, o = s.clone().multiplyScalar( Math.cos( ang ) * r ).addScaledVector( q, Math.sin( ang ) * r );
				row.push( { p: [ pts[ k ][ 0 ] + o.x, pts[ k ][ 1 ] + o.y, pts[ k ][ 2 ] + o.z ], col, uv: [ k * 0.5, j / n ], meta: [ KIND.SOLID, 0 ] } );

			}

			rows.push( row );

		}

		this.grid( rows );

	}

	// a flat plate: corner o, sides a and b (vectors), nu x nv cells; kind PLATE (holed); skip( i, j )
	plate( o, a, b, nu, nv, col, skip = null, kind = KIND.PLATE ) {

		const la = Math.hypot( ...a ), lb = Math.hypot( ...b ), rows = [];
		for ( let j = 0; j <= nv; j ++ ) {

			const row = [];
			for ( let i = 0; i <= nu; i ++ ) {

				const s = i / nu, t = j / nv;
				row.push( { p: [ o[ 0 ] + a[ 0 ] * s + b[ 0 ] * t, o[ 1 ] + a[ 1 ] * s + b[ 1 ] * t, o[ 2 ] + a[ 2 ] * s + b[ 2 ] * t ], col, uv: [ s * la + o[ 0 ] + o[ 2 ], t * lb + o[ 1 ] ], meta: [ kind, lb * ( 1 - t ) ] } );

			}

			rows.push( row );

		}

		this.grid( rows, skip ? ( r, c ) => skip( c, r ) : null );

	}

	geometry() {

		const g = new THREE.BufferGeometry();
		g.setAttribute( 'position', new THREE.Float32BufferAttribute( this.p, 3 ) );
		g.setAttribute( 'color', new THREE.Float32BufferAttribute( this.c, 3 ) );
		g.setAttribute( 'uv', new THREE.Float32BufferAttribute( this.uv, 2 ) );
		g.setAttribute( 'aMeta', new THREE.Float32BufferAttribute( this.m, 3 ) );
		g.setIndex( this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute( this.i, 1 ) : new THREE.Uint16BufferAttribute( this.i, 1 ) );
		return g;

	}

	// ((M22) and more shapes, for the parts) a ring: centre c, its plane's axes u and v (unit), radius R, its bar r thick, n round, m
	// its bar's sides; long: stretched this much along u, for a link of chain
	ring( c, u, v, R, r, col, { n = 12, m = 5, kind = KIND.SOLID, long = 1 } = {} ) {

		const w = [ u[ 1 ] * v[ 2 ] - u[ 2 ] * v[ 1 ], u[ 2 ] * v[ 0 ] - u[ 0 ] * v[ 2 ], u[ 0 ] * v[ 1 ] - u[ 1 ] * v[ 0 ] ], rows = [];
		for ( let i = 0; i <= n; i ++ ) {

			const a = i / n * Math.PI * 2, ca = Math.cos( a ), sa = Math.sin( a ), row = [];
			for ( let j = 0; j <= m; j ++ ) {

				const b = j / m * Math.PI * 2, q = R + Math.cos( b ) * r, h = Math.sin( b ) * r, lu = ca * q * long, lv = sa * q;
				row.push( { p: [ 0, 1, 2 ].map( ( k ) => c[ k ] + u[ k ] * lu + v[ k ] * lv + w[ k ] * h ), col, uv: [ a * R, b * r ], meta: [ kind, 0 ] } );

			}

			rows.push( row );

		}

		this.grid( rows );

	}

	// a round plate: centre c, axes u and v, radius R, n round, in rings
	disc( c, u, v, R, col, { n = 16, rings = 2, kind = KIND.PLATE, skip = null } = {} ) {

		const rows = [];
		for ( let i = 0; i <= rings; i ++ ) rows.push( Array.from( { length: n + 1 }, ( _, j ) => {

			const a = j / n * Math.PI * 2, x = Math.cos( a ) * R * i / rings, y = Math.sin( a ) * R * i / rings;
			return { p: [ 0, 1, 2 ].map( ( k ) => c[ k ] + u[ k ] * x + v[ k ] * y ), col, uv: [ x + 3, y + 5 ], meta: [ kind, 1 ] };

		} ) );
		this.grid( rows, skip );

	}

	// everything made since `from` ( vertices so far ) taken to where f puts it: [ x, y, z ] -> [ x, y, z ]
	move( from, f ) {

		const P = this.p;
		for ( let i = from * 3; i < P.length; i += 3 ) {

			const q = f( P[ i ], P[ i + 1 ], P[ i + 2 ] );
			P[ i ] = q[ 0 ];
			P[ i + 1 ] = q[ 1 ];
			P[ i + 2 ] = q[ 2 ];

		}

	}

	get count() {

		return this.p.length / 3;

	}

}

// letters in weld bead and paint, as strokes ( [ x0, y0, x1, y1, … ] in a cell 0.7 wide and 1 high ): the ones in her name
const STROKES = {
	M: [ [ 0, 0, 0, 1, 0.35, 0.4, 0.7, 1, 0.7, 0 ] ], A: [ [ 0, 0, 0.35, 1, 0.7, 0 ], [ 0.14, 0.38, 0.56, 0.38 ] ], R: [ [ 0, 0, 0, 1, 0.5, 1, 0.65, 0.78, 0.5, 0.5, 0, 0.5 ], [ 0.35, 0.5, 0.7, 0 ] ], Y: [ [ 0, 1, 0.35, 0.5, 0.7, 1 ], [ 0.35, 0.5, 0.35, 0 ] ],
	J: [ [ 0.6, 1, 0.6, 0.2, 0.42, 0, 0.16, 0, 0, 0.2 ] ], O: [ [ 0.16, 0, 0, 0.2, 0, 0.8, 0.16, 1, 0.54, 1, 0.7, 0.8, 0.7, 0.2, 0.54, 0, 0.16, 0 ] ], S: [ [ 0.66, 0.86, 0.5, 1, 0.16, 1, 0.02, 0.8, 0.16, 0.54, 0.54, 0.46, 0.68, 0.22, 0.52, 0, 0.16, 0, 0.02, 0.16 ] ], E: [ [ 0.66, 1, 0, 1, 0, 0, 0.66, 0 ], [ 0, 0.52, 0.5, 0.52 ] ],
	P: [ [ 0, 0, 0, 1, 0.5, 1, 0.66, 0.78, 0.5, 0.5, 0, 0.5 ] ], H: [ [ 0, 0, 0, 1 ], [ 0.7, 0, 0.7, 1 ], [ 0, 0.5, 0.7, 0.5 ] ],
};

// a word, `size` m high, each stroke a flat bar, on a surface: at( u, v ) -> [ point, out (unit) ] for u m along it and v m up
export function lettering( b, word, size, at, col, bar = 0.05 ) {

	let u0 = 0;
	for ( const ch of word ) {

		for ( const line of STROKES[ ch ] || [] ) for ( let k = 0; k + 3 < line.length; k += 2 ) {

			const [ x0, y0, x1, y1 ] = [ line[ k ], line[ k + 1 ], line[ k + 2 ], line[ k + 3 ] ].map( ( q ) => q * size ), l = Math.hypot( x1 - x0, y1 - y0 ) || 1, nx = - ( y1 - y0 ) / l * bar, ny = ( x1 - x0 ) / l * bar;
			const ex = ( x1 - x0 ) / l * bar * 0.6, ey = ( y1 - y0 ) / l * bar * 0.6;
			const quad = [ [ x0 - ex + nx, y0 - ey + ny ], [ x0 - ex - nx, y0 - ey - ny ], [ x1 + ex - nx, y1 + ey - ny ], [ x1 + ex + nx, y1 + ey + ny ] ].map( ( [ x, y ] ) => {

				const [ p, o ] = at( u0 + x, y );
				return b.vert( [ 0, 1, 2 ].map( ( c ) => p[ c ] + o[ c ] * 0.035 ), col, [ u0 + x, y ], [ KIND.PAINT, 0 ] );

			} );
			b.i.push( quad[ 0 ], quad[ 1 ], quad[ 2 ], quad[ 0 ], quad[ 2 ], quad[ 3 ] );

		}

		u0 += size * ( ch === ' ' ? 0.6 : 0.95 );

	}

}

// a stockless anchor hung (or lying) at c, `size` to 1 for 1.6 m of shank; f: { along, up, out }: its flukes along `along`, its
// shank up `up`, its flat toward `out`
export function anchor( b, c, f, size = 1 ) {

	const at = ( a, u, o ) => [ 0, 1, 2 ].map( ( k ) => c[ k ] + ( f.along[ k ] * a + f.up[ k ] * u + f.out[ k ] * o ) * size );
	b.tube( [ at( 0, - 0.5, 0 ), at( 0, 0.4, 0 ), at( 0, 1.1, 0 ) ], 0.1 * size, PAINT.steel, 6 );
	b.ring( at( 0, 1.24, 0 ), f.along, f.up, 0.15 * size, 0.045 * size, PAINT.steel, { n: 8, m: 4 } );
	b.tube( [ at( - 0.62, - 0.52, 0.02 ), at( 0, - 0.6, 0 ), at( 0.62, - 0.52, 0.02 ) ], 0.16 * size, PAINT.steel, 6 );
	for ( const s of [ - 1, 1 ] ) {

		// (a fluke: a thick palm tapering to its point, turned out a little)
		const rows = [];
		for ( let j = 0; j <= 4; j ++ ) {

			const t = j / 4, w = 0.2 * ( 1 - t * t ) + 0.012, th = 0.075 * ( 1 - t * 0.8 );
			rows.push( [ [ - w, - th ], [ w, - th ], [ w, th ], [ - w, th ], [ - w, - th ] ].map( ( [ a, o ] ) => ( { p: at( s * 0.45 + a, - 0.5 + 1.05 * t, o + 0.24 * t ), col: PAINT.steel, uv: [ a, t ], meta: [ KIND.SOLID, 0 ] } ) ) );

		}

		b.grid( rows );

	}

}

// stud-link chain along points, each link square to the last, every `gap` m (a big ship's: links 0.4 m)
export function chain( b, pts, { link = 0.4, gap = 0.29, skip = null } = {} ) {

	let left = 0, n = 0, walked = 0;
	const t = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(), p = new THREE.Vector3(), a = new THREE.Vector3(), z = new THREE.Vector3();
	for ( let k = 0; k + 1 < pts.length; k ++ ) {

		a.set( ...pts[ k ] );
		z.set( ...pts[ k + 1 ] );
		const l = a.distanceTo( z );
		t.subVectors( z, a ).normalize();
		side.set( - t.z, 0, t.x );
		if ( side.lengthSq() < 1e-4 ) side.set( 1, 0, 0 );
		side.normalize();
		up.crossVectors( side, t );
		for ( let d = left; d < l; d += gap ) {

			p.copy( a ).addScaledVector( t, d );
			n ++;
			if ( skip && skip( walked + d ) ) continue;
			const v = n % 2 ? side : up;
			b.ring( p.toArray(), t.toArray(), v.toArray(), link * 0.29, link * 0.085, PAINT.steel, { n: 8, m: 3, long: 1.35 } );

		}

		left = gap - ( ( l - left ) % gap );
		walked += l;

	}

}

// g's points each taken by f to the world, its normals made there
export function toWorldGeometry( g, f ) {

	const P = g.attributes.position.array;
	for ( let i = 0; i < P.length; i += 3 ) {

		const [ x, y, z ] = f( P[ i ], P[ i + 1 ], P[ i + 2 ] );
		P[ i ] = x;
		P[ i + 1 ] = y;
		P[ i + 2 ] = z;

	}

	g.computeVertexNormals();
	// ((M22) a vertex only slivers meet at (the stem, where the two sides close) has no normal: up, not none)
	const N = g.attributes.normal.array;
	for ( let i = 0; i < N.length; i += 3 ) if ( N[ i ] * N[ i ] + N[ i + 1 ] * N[ i + 1 ] + N[ i + 2 ] * N[ i + 2 ] < 0.5 ) {

		N[ i ] = N[ i + 2 ] = 0;
		N[ i + 1 ] = 1;

	}

	g.computeBoundingSphere();
	return g;

}
