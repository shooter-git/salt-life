import { toWorld, offHull } from './WreckPlan.js';

// (M22) How the wreck's own fish live about her, pure (no three.js). Each group has a way of its own (ROUTES): a loop round her
// and through her, by her break, her hatch and the openings in her sides, that's clear of her steel all the way (test/wreck-fish.mjs
// swims every one against it), so a fish on it is never through a plate. On it they
//   - hold alongside her, heads to the current: the tide's, setting in over the reef on the flood and out on the ebb;
//   - go round now and then, strung out, to the next place they hold;
//   - and when a diver's on them too fast or too near (the speeds and distances every fish has: Fish.js' WARY and SPOOKED), go to
//     cover inside her, the way that isn't past the diver, and stay till it's been quiet a while. A slow stalker gets in reach.
// FishSchools lays them out on it (startRoute) and steps them (stepRoute); everything else of a fish is Fish.js'.
//   ROUTES[ name ] = { piece, pts: [ [ x, y, z, room ], … ] (ship frame, a closed loop; room: m clear about it), holds, covers: which
//     points they hold at and hide at }

export const ROUTES = {
	// in by the break, through the hold and out by the port opening
	hold: { piece: 'stern', holds: [ 0 ], covers: [ 6 ], pts: [
		[ 12.4, 2.3, - 5.6, 0.75 ], [ 15.4, 1.6, - 5.6, 0.55 ], [ 18.8, 1.3, - 5.4, 0.45 ], [ 20, 1.2, - 3.2, 0.42 ], [ 18, 1.4, - 0.7, 0.6 ], [ 15.6, 1.5, 0.5, 0.7 ], [ 12.8, 1.5, 1.2, 0.7 ], [ 11.3, 1.8, 0.2, 0.7 ], [ 11.8, 2.2, - 1.8, 0.6 ], [ 12.6, 2.4, - 3.8, 0.5 ],
	] },
	// in by the port opening, up through her hatch and over the rail
	hatch: { piece: 'stern', holds: [ 0 ], covers: [ 4 ], pts: [
		[ 9.8, 2.6, - 5.4, 0.6 ], [ 11.8, 2.4, - 5.2, 0.6 ], [ 12.6, 2.35, - 3.8, 0.45 ], [ 12.8, 1.9, - 1.6, 0.6 ], [ 13.2, 1.5, 0.8, 0.6 ], [ 12.4, 2.6, 0.9, 0.6 ], [ 12, 4, 0, 0.6 ], [ 11, 4.9, - 1.4, 0.35 ], [ 9.9, 5.2, - 3.6, 0.2 ], [ 9.4, 4.6, - 5.2, 0.3 ], [ 9.4, 3.4, - 5.7, 0.5 ],
	] },
	// right through her engine room and round her stern
	engine: { piece: 'stern', holds: [ 0, 8 ], covers: [ 3 ], pts: [
		[ 4.4, 2.8, - 5.2, 0.7 ], [ 6.4, 2.7, - 4.8, 0.5 ], [ 7, 2.65, - 3.7, 0.4 ], [ 7.2, 2.3, - 1.2, 0.6 ], [ 7.2, 2.75, 1, 0.5 ], [ 7.2, 2.95, 3.7, 0.4 ], [ 6.8, 3.2, 5.2, 0.6 ], [ 5, 3.4, 5.8, 0.7 ], [ 2.6, 3.4, 5.6, 0.7 ], [ - 0.6, 3.4, 4.4, 0.7 ], [ - 2.9, 3.2, 1, 0.8 ], [ - 2.6, 3, - 2.4, 0.8 ], [ 0.6, 2.9, - 5, 0.8 ],
	] },
	// the goliath's: from under her counter, along her port side to the mouth of the break, and into the hold to hide
	deep: { piece: 'stern', holds: [ 0 ], covers: [ 9 ], pts: [
		[ - 0.4, 1.6, - 3.9, 0.8 ], [ 2.8, 1.6, - 4.5, 0.65 ], [ 6.4, 2.2, - 5.3, 0.7 ], [ 11, 1.8, - 5.8, 0.8 ], [ 15.6, 1.4, - 5.8, 0.6 ], [ 18.6, 1.35, - 5.2, 0.5 ], [ 19.6, 1.3, - 2.8, 0.5 ], [ 18.2, 1.3, - 0.9, 0.6 ], [ 15.6, 1.4, 0.4, 0.8 ], [ 13.2, 1.5, 1.2, 0.85 ], [ 11.4, 1.6, 0.3, 0.85 ], [ 12.6, 1.6, - 1.1, 0.85 ], [ 15.4, 1.5, - 1.3, 0.8 ], [ 18, 1.4, - 1.3, 0.55 ], [ 20, 1.3, - 3, 0.45 ], [ 18.6, 1.2, - 5.8, 0.45 ], [ 13.4, 2, - 6.9, 0.8 ], [ 8, 2.7, - 6.6, 0.8 ], [ 3.6, 2.9, - 6, 0.8 ], [ 0.6, 2.7, - 6.2, 0.8 ], [ - 1.6, 2.1, - 5.2, 0.8 ],
	] },
	// all round the stern piece, by the gap between the two; to hide, in among the torn ribs there
	round: { piece: 'stern', holds: [ 0, 5 ], covers: [ 10 ], pts: [
		[ 3, 3.2, - 7.4, 0.9 ], [ - 1.6, 3, - 5.6, 0.9 ], [ - 3.6, 3.2, 0, 0.9 ], [ - 0.6, 3.6, 5.2, 0.9 ], [ 5, 3.6, 6.6, 0.9 ], [ 11, 3.4, 6.4, 0.9 ], [ 15.8, 2.6, 6.2, 0.8 ], [ 18.4, 3, 6.2, 0.45 ], [ 20.2, 3.2, 4.6, 0.3 ], [ 20, 2, 2.2, 0.42 ], [ 19.5, 1.4, - 0.2, 0.42 ], [ 20, 1.2, - 3.2, 0.42 ], [ 18.8, 1.2, - 5.6, 0.45 ], [ 15, 1.9, - 7, 0.6 ], [ 9, 2.8, - 8, 0.9 ],
	] },
	// through the bow piece, side to side, by its two openings, and round by the gap
	bow: { piece: 'bow', holds: [ 0, 6 ], covers: [ 3 ], pts: [
		[ 20.6, 2, - 5.4, 0.6 ], [ 21.2, 2, - 3.9, 0.45 ], [ 21.6, 1.6, - 1.8, 0.5 ], [ 22.8, 1.2, 0.2, 0.5 ], [ 22.6, 1.15, 2, 0.4 ], [ 22.4, 1.25, 3.8, 0.33 ], [ 21.6, 0.2, 5.4, 0.5 ], [ 18.6, 0, 5.3, 0.6 ], [ 15.2, 0, 5.4, 0.5 ], [ 14.25, 0.4, 3.6, 0.26 ], [ 14, 1, 0.4, 0.45 ], [ 13.9, 1.4, - 3, 0.4 ], [ 15.4, 1.9, - 5, 0.4 ], [ 17.4, 2.5, - 5.4, 0.4 ],
	] },
};

const STEP = 0.2; // m between the samples of a route
const N = 7; // what each sample holds: its point, its way, its room
const ROUND = [ 22, 40 ], QUIET = 9; // s they hold in one place; s with nobody near before they come out again
const made = {};

// a route sampled every STEP in the world, smooth through its points: { S (N a sample), n, length, at: each point's place along it }
export function routeOf( name ) {

	if ( made[ name ] ) return made[ name ];
	const R = ROUTES[ name ], P = R.pts.map( ( [ x, y, z, r ] ) => [ ...toWorld( R.piece, x, y, z ), r ] ), k = P.length, fine = [], at = [];
	let length = 0, last = null;
	for ( let i = 0; i < k; i ++ ) {

		const [ a, b, c, d ] = [ P[ ( i + k - 1 ) % k ], P[ i ], P[ ( i + 1 ) % k ], P[ ( i + 2 ) % k ] ];
		at.push( length );
		for ( let t = 0; t < 24; t ++ ) {

			// (a Hermite with the ends' ways cut by how far the next is: no loops where the points come close)
			const u = t / 24, L = Math.hypot( c[ 0 ] - b[ 0 ], c[ 1 ] - b[ 1 ], c[ 2 ] - b[ 2 ] ), l0 = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ], b[ 2 ] - a[ 2 ] ), l2 = Math.hypot( d[ 0 ] - c[ 0 ], d[ 1 ] - c[ 1 ], d[ 2 ] - c[ 2 ] );
			const q = [ 0, 1, 2, 3 ].map( ( j ) => {

				const m0 = ( c[ j ] - a[ j ] ) / ( l0 + L ) * L, m1 = ( d[ j ] - b[ j ] ) / ( L + l2 ) * L, u2 = u * u, u3 = u2 * u;
				return ( 2 * u3 - 3 * u2 + 1 ) * b[ j ] + ( u3 - 2 * u2 + u ) * m0 + ( 3 * u2 - 2 * u3 ) * c[ j ] + ( u3 - u2 ) * m1;

			} );
			q[ 3 ] = b[ 3 ] + ( c[ 3 ] - b[ 3 ] ) * u;
			if ( last ) length += Math.hypot( q[ 0 ] - last[ 0 ], q[ 1 ] - last[ 1 ], q[ 2 ] - last[ 2 ] );
			if ( t === 0 ) at[ i ] = length;
			fine.push( [ length, ...q ] );
			last = q;

		}

	}

	length += Math.hypot( fine[ 0 ][ 1 ] - last[ 0 ], fine[ 0 ][ 2 ] - last[ 1 ], fine[ 0 ][ 3 ] - last[ 2 ] );
	fine.push( [ length, ...fine[ 0 ].slice( 1 ) ] );
	const n = Math.round( length / STEP ), S = new Float32Array( n * N );
	for ( let i = 0, j = 0; i < n; i ++ ) {

		const s = i / n * length;
		while ( fine[ j + 1 ][ 0 ] < s ) j ++;
		const u = ( s - fine[ j ][ 0 ] ) / ( fine[ j + 1 ][ 0 ] - fine[ j ][ 0 ] || 1 );
		for ( let c = 0; c < 3; c ++ ) S[ i * N + c ] = fine[ j ][ c + 1 ] + ( fine[ j + 1 ][ c + 1 ] - fine[ j ][ c + 1 ] ) * u;
		S[ i * N + 6 ] = fine[ j ][ 4 ] + ( fine[ j + 1 ][ 4 ] - fine[ j ][ 4 ] ) * u;

	}

	for ( let i = 0; i < n; i ++ ) {

		const a = ( i + n - 1 ) % n * N, b = ( i + 1 ) % n * N, d = [ 0, 1, 2 ].map( ( c ) => S[ b + c ] - S[ a + c ] ), l = Math.hypot( ...d ) || 1;
		for ( let c = 0; c < 3; c ++ ) S[ i * N + 3 + c ] = d[ c ] / l;

	}

	return made[ name ] = { S, n, length, at };

}

const wrap = ( s, L ) => ( ( s % L ) + L ) % L;
// how far on from a to b, the short way round (+ or -)
const apart = ( a, b, L ) => {

	const d = wrap( b - a, L );
	return d > L / 2 ? d - L : d;

};

// the route at s, into out: [ x, y, z, its way ( 3 ), room ]
export function routeAt( R, s, out ) {

	const f = wrap( s, R.length ) / R.length * R.n, i = Math.floor( f ) % R.n, j = ( i + 1 ) % R.n, u = f - Math.floor( f );
	for ( let c = 0; c < N; c ++ ) out[ c ] = R.S[ i * N + c ] + ( R.S[ j * N + c ] - R.S[ i * N + c ] ) * u;
	return out;

}

const _p = new Float32Array( N ), _off = [ 0, 0, 0 ];

// put group g of the fish F (FishSchools) on its route (g.route: a name), holding
export function startRoute( F, g ) {

	const name = g.route, R = routeOf( name ), D = ROUTES[ name ];
	const W = g.way = { R, holds: D.holds.map( ( k ) => R.at[ k ] ), covers: D.covers.map( ( k ) => R.at[ k ] ), state: 'hold', to: 0, s: 0, dir: 1, t: 0, quiet: 0, cover: 0 };
	W.s = W.holds[ 0 ];
	W.t = ROUND[ 0 ] * ( 0.3 + g.rng() );
	for ( let k = 0; k < g.count; k ++ ) {

		const i = g.offset + k, q = i * 8;
		// (its place among them: along the route, and out from it, less than its room)
		F.aux[ q ] = W.s + slot( F, g, k );
		F.aux[ q + 1 ] = 0;
		F.aux[ q + 2 ] = 0; // (1: off it, making its way back)
		place( F, g, k, _p );
		F.pos.set( [ _p[ 0 ], _p[ 1 ], _p[ 2 ] ], i * 3 );
		F.prev.set( [ _p[ 0 ], _p[ 1 ], _p[ 2 ] ], i * 3 );
		F.vel.set( [ _p[ 3 ] * 0.05, 0, _p[ 5 ] * 0.05 ], i * 3 );
		F.head.set( [ _p[ 3 ], _p[ 4 ], _p[ 5 ] ], i * 3 );

	}

	routeAt( R, W.s, _p );
	g.home.set( _p[ 0 ], _p[ 1 ], _p[ 2 ] );
	g.center.copy( g.home );
	g.goal.copy( g.home );

}

// how far along the route from the middle of its group fish k keeps: about half its length apart
function slot( F, g, k ) {

	return ( k - ( g.count - 1 ) / 2 ) * ( g.count > 1 ? Math.min( 0.6, F.size[ g.offset + k ] * 0.7 ) : 0 );

}

// where fish k is on the route now, into out (routeAt's): out from its middle by its own place, drifting a little
function place( F, g, k, out ) {

	const i = g.offset + k, L = F.size[ i ], s = F.seed[ i ], t = F.time;
	routeAt( g.way.R, F.aux[ i * 8 ], out );
	const free = Math.max( 0, out[ 6 ] - L * 0.24 ), a = ( s * 6.283 + Math.sin( t * 0.11 + s * 40 ) * 0.6 ), r = g.count > 1 ? free * ( 0.35 + 0.6 * ( ( s * 7.3 ) % 1 ) ) : free * 0.35;
	const lx = out[ 5 ], lz = - out[ 3 ], l = Math.hypot( lx, lz ) || 1, u = Math.cos( a ) * r, v = Math.sin( a ) * r * 0.8 + Math.sin( t * 0.7 + s * 20 ) * Math.min( 0.04, free * 0.2 );
	out[ 0 ] += lx / l * u;
	out[ 1 ] += v;
	out[ 2 ] += lz / l * u;
	return out;

}

// a step of dt s; player: the diver's eye ({ x, y, z }) or null; flee: how far off this kind notices them now (m); flood: is the tide
// setting in? ; fright (s): what a fright leaves them warier for
export function stepRoute( F, g, dt, player, { flee, flood, fright } ) {

	const W = g.way, R = W.R, sp = g.sp, P = F.pos, V = F.vel, X = F.aux;
	// ---- the diver: how near to the nearest of them
	let near = Infinity;
	if ( player ) for ( let k = 0; k < g.count; k ++ ) {

		const i = g.offset + k;
		if ( F.held[ i ] ) continue;
		near = Math.min( near, Math.hypot( P[ i * 3 ] - player.x, P[ i * 3 + 1 ] - player.y, P[ i * 3 + 2 ] - player.z ) );

	}

	const scared = g.alarm > 0 || near < flee;
	if ( scared && near < flee ) {

		if ( W.state !== 'cover' && F.diver.speed > 1 ) g.spooked = fright;
		g.alarm = Math.max( g.alarm, 1.5 );

	}

	W.quiet = scared || near < flee * 1.6 ? 0 : W.quiet + dt;
	if ( scared && ( W.state !== 'cover' || W.there && near < flee * 0.6 ) ) {

		// off to cover: the way round that takes them from the diver sooner, unless it's much the farther. One found out in it goes
		// out by the other side and round to it again
		const c = W.covers.reduce( ( a, b ) => Math.abs( apart( W.s, b, R.length ) ) < Math.abs( apart( W.s, a, R.length ) ) ? b : a );
		const on = wrap( c - W.s, R.length ), back = R.length - on, away = ( d ) => {

			routeAt( R, W.s + d * 1.6, _p );
			return player ? Math.hypot( _p[ 0 ] - player.x, _p[ 1 ] - player.y, _p[ 2 ] - player.z ) : 0;

		};
		const found = W.state === 'cover';
		W.dir = away( 1 ) + ( found ? 0 : - on * 0.12 ) > away( - 1 ) + ( found ? 0 : - back * 0.12 ) ? 1 : - 1;
		W.left = found ? R.length : W.dir > 0 ? on : back;
		W.state = 'cover';
		W.there = false;

	}

	// ---- the group's place along the route, and its pace
	const L = F.size[ g.offset ], cruise = sp.cruise * L;
	let pace = 0;
	if ( W.state === 'hold' ) {

		if ( ( W.t -= dt ) <= 0 && g.spooked <= 0 && near > flee * 1.8 ) {

			W.state = 'round';
			W.to = ( W.to + 1 ) % W.holds.length;
			if ( g.rng() < 0.35 ) W.dir = - W.dir;
			const d = wrap( ( W.holds[ W.to ] - W.s ) * W.dir, R.length );
			W.left = d < 0.5 ? R.length : d;

		}

	} else if ( W.state === 'round' ) pace = Math.max( 0.42, Math.min( 0.75, cruise * 1.1 ) );
	else if ( ! W.there ) pace = Math.min( sp.burst * L * 0.55, 3.2 );
	else if ( W.quiet > QUIET && g.spooked < fright * 0.55 ) {

		// (come out again, to the nearest place they hold, no faster than they need)
		W.to = W.holds.reduce( ( a, h, k ) => Math.abs( apart( W.s, h, R.length ) ) < Math.abs( apart( W.s, W.holds[ a ], R.length ) ) ? k : a, 0 );
		const d = apart( W.s, W.holds[ W.to ], R.length );
		W.dir = d < 0 ? - 1 : 1;
		W.left = Math.abs( d );
		W.state = 'round';

	}

	if ( pace > 0 ) {

		const d = Math.min( W.left, pace * dt );
		W.s = wrap( W.s + W.dir * d, R.length );
		if ( ( W.left -= d ) <= 1e-4 ) {

			if ( W.state === 'cover' ) W.there = true;
			else {

				W.state = 'hold';
				W.t = ROUND[ 0 ] + g.rng() * ( ROUND[ 1 ] - ROUND[ 0 ] );

			}

		}

	}

	// ---- each fish, along it to its place among them
	const bunch = W.state === 'cover' ? 0.55 : 1, top = Math.max( pace * 1.5, cruise, 0.35 );
	for ( let k = 0; k < g.count; k ++ ) {

		const i = g.offset + k, i3 = i * 3, q = i * 8;
		if ( F.held[ i ] ) continue;

		F.panic[ i ] = Math.max( 0, F.panic[ i ] - dt * 0.5 );
		const raid = F.raids.size ? F.raids.get( i ) : undefined;
		if ( raid || X[ q + 2 ] ) {

			stray( F, g, i, raid, dt, player );
			continue;

		}

		if ( W.state === 'cover' && ! W.there ) F.panic[ i ] = Math.max( F.panic[ i ], 0.5 );
		const want = apart( X[ q ], W.s + slot( F, g, k ) * bunch, R.length ), v = Math.max( - top, Math.min( top, want * 2.2 ) );
		X[ q + 1 ] += ( v - X[ q + 1 ] ) * ( 1 - Math.exp( - dt * 4 ) );
		X[ q ] = wrap( X[ q ] + X[ q + 1 ] * dt, R.length );
		place( F, g, k, _p );
		// (let go somewhere else, off a shaft: it's its own way back)
		if ( Math.hypot( _p[ 0 ] - P[ i3 ], _p[ 1 ] - P[ i3 + 1 ], _p[ 2 ] - P[ i3 + 2 ] ) > 1.5 ) {

			stray( F, g, i, undefined, dt, player );
			continue;

		}

		const go = Math.abs( X[ q + 1 ] );
		// (swimming where it goes; held in place, swimming up into the current, along the way it lies nearest to: V is what its tail
		// and its heading go by)
		let sign = X[ q + 1 ] < 0 ? - 1 : 1, speed = go;
		if ( go < 0.12 ) {

			sign = W.state === 'cover' ? ( F.seed[ i ] > 0.5 ? 1 : - 1 ) : upCurrent( _p, flood );
			speed = 0.1 + 0.12 * L;

		}

		for ( let c = 0; c < 3; c ++ ) {

			P[ i3 + c ] = _p[ c ];
			V[ i3 + c ] = _p[ 3 + c ] * sign * speed;

		}

	}

	if ( ! ( g.radius > 0 ) ) g.radius = 2;

}

// is it on along the route, or back, that's up into the current there? The flood sets in over the reef, so they look out to sea
const [ SEA_X, , SEA_Z ] = ( ( a, b ) => a.map( ( v, k ) => v - b[ k ] ) )( toWorld( 'bow', 17, 0, 0 ), toWorld( 'bow', 40, 0, 0 ) );
const upCurrent = ( p, flood ) => ( p[ 3 ] * SEA_X + p[ 5 ] * SEA_Z ) * ( flood ? 1 : - 1 ) < 0 ? - 1 : 1;

// off its route: a thief after someone's fish (Fish.js' raid), or one that's torn off a shaft, making its way back to where the
// group holds, round her and not through her
function stray( F, g, i, raid, dt, player ) {

	const P = F.pos, V = F.vel, i3 = i * 3, L = F.size[ i ], W = g.way, sp = g.sp;
	let to, v;
	if ( raid && ! raid.got ) {

		to = [ raid.x, raid.y, raid.z ];
		v = sp.burst * L * 0.6;
		if ( Math.hypot( to[ 0 ] - P[ i3 ], to[ 1 ] - P[ i3 + 1 ], to[ 2 ] - P[ i3 + 2 ] ) < L * 0.4 + 0.2 ) raid.got = true;

	} else {

		if ( raid && ( raid.off -= dt ) <= 0 ) F.raids.delete( i );
		routeAt( W.R, W.holds[ 0 ], _p );
		to = [ _p[ 0 ], _p[ 1 ], _p[ 2 ] ];
		v = Math.max( 0.5, Math.min( 2.4, sp.burst * L * 0.4 ) );
		F.aux[ i * 8 + 2 ] = 1;

	}

	const d = [ 0, 1, 2 ].map( ( c ) => to[ c ] - P[ i3 + c ] ), l = Math.hypot( ...d ) || 1, k = 1 - Math.exp( - dt * 3 );
	for ( let c = 0; c < 3; c ++ ) V[ i3 + c ] += ( d[ c ] / l * v - V[ i3 + c ] ) * k;
	const x = P[ i3 ] + V[ i3 ] * dt, z = P[ i3 + 2 ] + V[ i3 + 2 ] * dt, y = Math.max( F.terrain.heightAt( x, z ) + 0.25, P[ i3 + 1 ] + V[ i3 + 1 ] * dt );
	if ( offHull( x, y, z, 0.3 + L * 0.2, _off ) ) P.set( _off, i3 );
	else P.set( [ x, y, z ], i3 );
	if ( ! raid && l < 0.6 ) {

		F.aux[ i * 8 ] = W.holds[ 0 ];
		F.aux[ i * 8 + 1 ] = F.aux[ i * 8 + 2 ] = 0;

	}

}
