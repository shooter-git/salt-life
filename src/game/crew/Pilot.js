// (M22) A paid hand steering a boat along a way through the water (crew/SeaRoute.js) by her own controls: the lever and the wheel,
// as a player's hands are on them (BoatController.setInput). She's a real hull in a real sea the whole way: he can't put her
// anywhere, only steer. Pure: test/pilot.mjs drives the real boats with it under Node, in three weathers.
//
//   const p = new Pilot( 'lobster' )
//   p.go( route.points, { berth: { x, z, heading, lines? } | null, by: m (how near the end's there) } )
//   p.step( ctl, dt, { ease: 0..1 (the sea's: easeOf), most: m/s (the baits' speed, with lines out), near: [ { x, z, r, vx, vz } ],
//       wind: { x, z } (m/s, the way it blows) } )
//     -> p.th, p.st for setInput, and p.state: 'going' | 'there' | 'lost' (off the way: plan again) | 'stuck'
//     p.left: metres to go   p.slow: what he's slowed for ( 'swimmer' | 'boat' | null )
//   p.stop( ctl, dt, { still } ) -> whether she's stopped: way taken off her, astern (still: the engine left alone, someone in the water by it)
//
// How he drives (judgement, tried on the boats' own physics): no faster than a careful skipper in a boat someone else is paying for,
// well under each one's own cruise (Seaworthy's ABLE); less near anything, in a turn, and in a sea; the last of it at a walk. An
// engine in gear drives her faster than that (the lobster boat 2.1 m/s at idle, the sportfisher 3.8), so he goes in and out of gear,
// as you do in a harbour.

export const SKIPPER = {
	// cruise, slow (in a harbour), lane (alongside a pier): m/s. turn: the circle he turns her in, close to (m): a keel boat's own is
	// 21 m however slowly she goes, so there he backs and fills, as you do with one screw: a burst ahead with the wheel hard over,
	// its wash on the rudder, then astern to take the way off, and again (the lobster boat round in 10 m so, in 20 s; measured).
	// kick: that burst. backs: how much wheel he uses going astern (0: a single screw, straight back). screws: two engines, which turn
	// her going either way. swings: outboards, swung themselves: they turn her only in gear, the other way astern. brake:
	// m/s a second he counts on losing. lay, leave (m/s): past this wind he won't lay her alongside, or take her off a berth (tried from all
	// about the bay: the lobster boat 16 times in 16 in a gale; the sportfisher, high and light on her keel, 5 in it, 16 in 22 knots)
	lobster: { cruise: 6.2, slow: 2.6, lane: 1.5, turn: 11, kick: 0.55, backs: 0, screws: false, brake: 0.35, lay: 21, leave: 15 },
	console: { cruise: 9.5, slow: 2.4, lane: 1.4, turn: 9, kick: 0.5, backs: 1, screws: false, swings: true, brake: 0.35, lay: 12, leave: 12 },
	sportfisher: { cruise: 10, slow: 3, lane: 1.4, turn: 11, kick: 0.45, backs: 1, screws: true, brake: 0.3, lay: 13, leave: 13 },
	// ((M22) the crab boat: 16 m on one screw, heavy, slow to turn and slow to stop. gently, ahead: brought back on to the way in a harbour
	// by a little less than the others, going by where she'll be further on, or she swings past it and back; slack: and not waved off for being a little to one side, her lines will do the rest: test/pilot.mjs)
	crabber: { cruise: 4.7, slow: 2.4, lane: 1.3, turn: 14, kick: 0.6, backs: 0, screws: false, brake: 0.2, lay: 10, leave: 10, gently: 0.45, ahead: 5, slack: 2 },
};
export const PILOT = {
	lead: 0.9, back: 0.44, soon: 0.9, // close to: s ahead along the way he steers by, and how hard he brings her back onto it
	kp: 4.6, ki: 0.2, kd: 1.5, // the wheel: for a heading off by this much (rad), for how long it's been (the wind on her house), against how fast she's swinging
	drift: 0.0032, // and how fast he learns what the wind's doing to her (rad a second, for each metre she's off the way)
	idle: 0.12, // the lever in gear, no more
	fill: [ 0.6, 0.35 ], carry: 1.2, off0: [ 1, 0.4 ], way: [ - 0.3, 0.6 ], // backing and filling: from this far off her heading (rad) till this near it, and between these speeds (m/s)
	wind: [ 7, 20 ], hard: 0.9, // m/s: a wind he works her harder in, from and to, and by how much
	set: 0.03, creep: 1.6, // turned on the spot: of the wind's speed, how fast it sets her; and how far she works ahead for each radian (m)
	off: [ 14, 45 ], // m off the way before he'd sooner find another: near things, and out in the open
	stuck: 28, headway: 5, // s without getting this much nearer (m): she's making no way
	catch: 4, catchYaw: 0.5, catchSpeed: 1.1, // m, rad and m/s: near enough her berth, and lying near enough as she lies there, for her lines
	lines: 6, // m: or with her lines to say (berth.lines( x, z, yaw ): Berths.lieAt), within this of it and stopped, they'll take her in
	last: 11, // m of it straight, as she'll lie
	wave: [ 13, 6, 1.7, 0.5 ], // that far from it to that near it (m), this far off the way in (m) or off her heading (rad): he comes out and in again
	swimmer: 14, boat: 26, // m kept off someone in the water, and off a boat
};

const clamp = ( x, a, b ) => ( x < a ? a : x > b ? b : x );
const turnTo = ( a ) => Math.atan2( Math.sin( a ), Math.cos( a ) );
const mix = ( a, b, t ) => a + ( b - a ) * clamp( t, 0, 1 );

// her shape as the way through's worked out for her (SeaRoute's `boat`), from her handling's outline and how he handles her
export function shapeOf( id, handling, draught ) {

	const P = handling.outline, S = SKIPPER[ id ] || SKIPPER.lobster;
	return { draught, half: Math.max( ...P.map( ( p ) => Math.abs( p[ 0 ] ) ) ) + 0.05, bow: Math.max( ...P.map( ( p ) => p[ 2 ] ) ), stern: Math.min( ...P.map( ( p ) => p[ 2 ] ) ), R: S.turn, backs: S.backs };

}

// what a sea takes off his speed: all of it in a sea she makes nothing of, down to 45% at the most she can stand (strain:
// Seaworthy.strainOf, 0 easy and 1 too much), and a bit before that from the half of what's easy for her
export const easeOf = ( strain, Hs = 0, easy = 2 ) => clamp( 1 - 0.18 * clamp( ( Hs / easy - 0.5 ) * 2, 0, 1 ) - 0.37 * clamp( strain, 0, 1 ), 0.45, 1 );

// how fast he'd go with this much clear water about her (m)
export const paceOf = ( S, wide ) => ( wide >= 70 ? S.cruise : wide >= 28 ? mix( 4, S.cruise, ( wide - 28 ) / 42 ) : wide >= 10 ? mix( S.slow, 4, ( wide - 10 ) / 18 ) : mix( S.lane, S.slow, ( wide - 2 ) / 6 ) );

export class Pilot {

	constructor( boat = 'lobster' ) {

		this.skipper = SKIPPER[ boat ] || SKIPPER.lobster;
		this.th = 0;
		this.st = 0;
		this.state = 'idle';
		this.left = 0;
		this.slow = null;
		this._lever = 0;
		this._lee = 0;
		this._blow = 0;
		this._fill = false; // (turning her on the spot, and on the ahead half of it)
		this._ahead = true;

	}

	go( points, { berth = null, by = 8 } = {} ) {

		// (the way in legs, each all ahead or all astern; with how far along it each point is)
		this.legs = [];
		let leg = null;
		for ( let i = 1; i < points.length; i ++ ) {

			const back = !! points[ i ].back, a = points[ i - 2 ], b = points[ i - 1 ], c = points[ i ];
			// (turned on the spot where the way says, and at any sharp bend with little room about it)
			const turn = !! b.turn || ( !! a && b.wide < 45 && Math.abs( turnTo( Math.atan2( c.x - b.x, c.z - b.z ) - Math.atan2( b.x - a.x, b.z - a.z ) ) ) > 0.7 );
			if ( ! leg || leg.back !== back || turn ) this.legs.push( leg = { back, turn, P: [ points[ i - 1 ] ] } );
			leg.P.push( points[ i ] );

		}

		if ( ! this.legs.length ) this.legs.push( { back: false, P: [ points[ 0 ], points[ 0 ] ] } );
		this._measure();
		this.berth = berth;
		this.by = by;
		this.n = 0; // the leg, the piece of it, and how far along it she is
		this.i = 1;
		this.s = 0;
		this.state = 'going';
		this.left = this.legs[ 0 ].long + this.after[ 0 ];
		this._best = this.left;
		this._since = 0;
		this._lee = 0;
		this._helm = 0;
		this._lever = 0;
		this.slow = null;
		this._turned = false;
		this._fill = false;

	}

	// how far along each leg its points are, and what's after it
	_measure() {

		for ( const L of this.legs ) {

			L.S = [ 0 ];
			for ( let i = 1; i < L.P.length; i ++ ) L.S.push( L.S[ i - 1 ] + Math.hypot( L.P[ i ].x - L.P[ i - 1 ].x, L.P[ i ].z - L.P[ i - 1 ].z ) );
			L.long = L.S[ L.S.length - 1 ];

		}

		this.after = this.legs.map( ( L, i ) => this.legs.slice( i + 1 ).reduce( ( m, q ) => m + q.long, 0 ) );

	}

	// she's set downwind while she's turned on the spot (about PILOT.set of the wind's speed, half a minute for half a circle): so he
	// brings her up to it that much to windward
	_upwind( L, wind ) {

		L.set = true;
		const N = this.legs[ this.legs.indexOf( L ) + 1 ], n = L.P.length - 1;
		if ( ! N || ! N.turn || n < 1 ) return;
		const a = L.P[ n - 1 ], b = L.P[ n ], c = N.P[ 1 ], was = Math.atan2( b.x - a.x, b.z - a.z ) + ( L.back ? Math.PI : 0 ), bend = turnTo( Math.atan2( c.x - b.x, c.z - b.z ) + ( N.back ? Math.PI : 0 ) - was );
		// (and she works ahead a little as she comes round: the way she's facing half way)
		const m = PILOT.set * ( 4 + 6.5 * Math.abs( bend ) ), on = PILOT.creep * Math.abs( bend ) * ( 1 + this._blow ), mid = was + bend / 2, x = wind.x * m + Math.sin( mid ) * on, z = wind.z * m + Math.cos( mid ) * on;
		const k = Math.min( 1, Math.min( 7 + this._blow * 4, b.wide * ( 0.6 + this._blow * 0.4 ) ) / ( Math.hypot( x, z ) || 1 ) );
		L.P[ n ] = { ...b, x: b.x - x * k, z: b.z - z * k };
		this._measure();

	}

	// a point `s` metres along a leg
	_along( L, s, out ) {

		let i = this.i;
		while ( i < L.P.length - 1 && L.S[ i ] < s ) i ++;
		while ( i > 1 && L.S[ i - 1 ] > s ) i --;
		const a = L.P[ i - 1 ], b = L.P[ i ], d = L.S[ i ] - L.S[ i - 1 ] || 1e-6, t = clamp( ( s - L.S[ i - 1 ] ) / d, 0, 1 );
		out.x = a.x + ( b.x - a.x ) * t;
		out.z = a.z + ( b.z - a.z ) * t;
		out.wide = b.wide;
		out.way = Math.atan2( b.x - a.x, b.z - a.z );
		return out;

	}

	// which way it's going there (rad), the bends of it eased: from each piece's heading at its middle to the next's
	_way( L, s ) {

		let i = this.i;
		while ( i < L.P.length - 1 && L.S[ i ] < s ) i ++;
		while ( i > 1 && L.S[ i - 1 ] > s ) i --;
		const at = ( k ) => Math.atan2( L.P[ k ].x - L.P[ k - 1 ].x, L.P[ k ].z - L.P[ k - 1 ].z ), h = at( i ), half = Math.min( 5, ( L.S[ i ] - L.S[ i - 1 ] ) / 2 ) || 1e-6;
		if ( i < L.P.length - 1 && L.S[ i ] - s < half ) return h + turnTo( at( i + 1 ) - h ) * 0.5 * clamp( 1 - ( L.S[ i ] - s ) / half, 0, 1 );
		if ( i > 1 && s - L.S[ i - 1 ] < half ) return h + turnTo( at( i - 1 ) - h ) * 0.5 * clamp( 1 - ( s - L.S[ i - 1 ] ) / half, 0, 1 );
		return h;

	}

	step( b, dt, { ease = 1, most = Infinity, near = null, wind = null } = {} ) {

		// (in a wind he works her harder: faster in, bigger bursts, or it has her: blow, 0 to 1 at a gale)
		const blow = this._blow = wind ? clamp( ( Math.hypot( wind.x, wind.z ) - PILOT.wind[ 0 ] ) / ( PILOT.wind[ 1 ] - PILOT.wind[ 0 ] ), 0, 1 ) : 0, hard = 1 + blow * PILOT.hard;
		const S = this.skipper, x = b.position.x, z = b.position.z, yaw = b.getYaw(), fast = Math.hypot( b.velocity.x, b.velocity.z ), swing = b.angular.y;
		// (her way over the ground, ahead of her)
		const u = b.velocity.x * Math.sin( yaw ) + b.velocity.z * Math.cos( yaw );
		if ( this.state !== 'going' ) return this.state;

		// ---- where she is along the way: the nearest of it from where she was
		let L = this.legs[ this.n ], best = Infinity, off = 0;
		for ( let i = this.i; i < L.P.length && ( i === this.i || L.S[ i - 1 ] < this.s + 30 + fast * 4 ); i ++ ) {

			const a = L.P[ i - 1 ], c = L.P[ i ], dx = c.x - a.x, dz = c.z - a.z, d = Math.hypot( dx, dz ) || 1e-6, t = clamp( ( ( x - a.x ) * dx + ( z - a.z ) * dz ) / ( d * d ), 0, 1 ), m = Math.hypot( x - a.x - dx * t, z - a.z - dz * t );
			if ( m < best - 1e-6 ) {

				best = m;
				off = ( ( x - a.x ) * dz - ( z - a.z ) * dx ) / d; // (+: to port of it)
				this._at = i;
				this._s = L.S[ i - 1 ] + d * t;

			}

		}

		this.off = off;
		if ( this._s > this.s ) {

			this.s = this._s;
			this.i = this._at;

		}

		if ( wind && ! L.set ) this._upwind( L, wind );
		let toGo = L.long - this.s;
		this.left = toGo + this.after[ this.n ];
		const last = this.n === this.legs.length - 1;

		// ---- there?
		const B = this.berth;
		if ( B ) {

			const d = Math.hypot( x - B.x, z - B.z );
			if ( B.lines ? B.lines( x, z, yaw ) && d < PILOT.lines : d < PILOT.catch && Math.abs( turnTo( yaw - B.heading ) ) < PILOT.catchYaw ) {

				if ( fast < PILOT.catchSpeed * ( 1 + blow * 0.4 ) ) return this._end( 'there' );
				// (near enough: only the way to come off her)
				this.left = 0;
				this.stop( b, dt, { to: 0.3 } );
				return this.state;

			}

		} else if ( last && ( toGo < this.by || Math.hypot( x - L.P[ L.P.length - 1 ].x, z - L.P[ L.P.length - 1 ].z ) < this.by ) ) {

			this.left = 0;
			if ( this.stop( b, dt ) ) return this._end( 'there' );
			return this.state;

		}

		// ---- the next leg, when she's at the end of this one and has the way off her
		if ( ! last && toGo < 1.2 ) {

			if ( ! this.stop( b, dt, { to: 0.35 } ) ) return this.state;
			this.n ++;
			this.i = 1;
			this.s = 0;
			this._lever = 0;
			this._turned = ! this.legs[ this.n ].turn;
			this._since = 0;
			L = this.legs[ this.n ];
			toGo = L.long;

		}

		// ---- turned on the spot, before she sets off on it
		if ( ! this._turned && ( L.turn || blow < 0.4 ) ) {

			// (at where it leads, from where she is by now: for a berth, at the last straight of the way in)
			if ( this.berth && last && ! L.aim ) L.aim = { ...this._along( L, Math.max( L.long * 0.5, L.long - PILOT.last ), _a ) };
			const q = L.aim || L.P[ Math.min( L.P.length - 1, 1 ) ], way = Math.atan2( q.x - x, q.z - z ) + ( L.back ? Math.PI : 0 ), e = turnTo( way - yaw );
			// (setting off in the open, only if it's well behind her, and roughly)
			const [ from, to ] = L.turn ? PILOT.fill : PILOT.off0;
			// (and in a wind, astern, it blows her head off again: the last of it going ahead)
			if ( Math.abs( e - swing * PILOT.carry * Math.max( 0, 1 - blow * 3 ) ) > ( this._fill ? to : from ) + blow * 0.65 ) {

				this._since += dt * 0.4;
				if ( this._since > PILOT.stuck ) return this._end( 'stuck' );
				this._spin( b, u, e, swing );
				return this.state;

			}

			this._turned = true;
			this._fill = false;
			this._helm = 0;
			// (the wind's set her off a little as she came round: on from where she is)
			L.P = L.aim ? [ { x, z, wide: L.P[ 0 ].wide }, L.aim, L.P[ L.P.length - 1 ] ] : [ { ...L.P[ 0 ], x, z }, ...L.P.slice( 1 ) ];
			this._measure();
			this.s = 0;
			this.i = 1;
			return this.state;

		}

		// ---- making way? (not while he's holding off for someone, or her engine isn't running)
		if ( this.left < this._best - PILOT.headway ) {

			this._best = this.left;
			this._since = 0;

		} else if ( ! this.slow && b.engineOn ) this._since += dt;
		if ( this._since > PILOT.stuck ) return this._end( 'stuck' );
		// (she's got past the end of it, or been set well off it)
		const here = this._along( L, this.s, _a );
		if ( best > ( here.wide < 30 ? PILOT.off[ 0 ] : PILOT.off[ 1 ] ) ) return this._end( 'lost' );
		if ( last && toGo < 0.3 ) return this._end( 'lost' );

		// ---- not lined up for her berth, and nearly on it: out of it, and in again
		if ( B && last && ! L.back && toGo < PILOT.wave[ 0 ] && toGo > PILOT.wave[ 1 ] ) {

			const way = this._way( L, this.s ), soon = off + ( b.velocity.x * Math.cos( way ) - b.velocity.z * Math.sin( way ) );
			if ( Math.abs( soon ) > PILOT.wave[ 2 ] * ( S.slack ?? 1 ) * hard || Math.abs( turnTo( yaw - this._way( L, this.s + 2 ) ) ) > PILOT.wave[ 3 ] ) return this._end( 'lost' );

		}

		// ---- where he's heading her. Out in the open, for a point some way on along it, further the faster she's going; close to
		// anything, along the way itself as it bends, and back onto it by how far off it she is
		const to = this._along( L, this.s, _b ), close = clamp( ( 26 - here.wide ) / 10, 0, 1 );
		let want = 0, turn = 0;
		if ( close < 1 ) {

			const reach = Math.max( 5.5, Math.min( 34, 4 + here.wide * 0.6 ) ) + Math.abs( u ) * mix( 1, 4, ( here.wide - 8 ) / 45 ), over = this.s + reach - L.long;
			this._along( L, this.s + reach, to );
			// (past the end of it, on in the same direction: she'd swing about a point she's on)
			if ( over > 0 ) {

				to.x += Math.sin( to.way ) * over;
				to.z += Math.cos( to.way ) * over;

			}

			want = Math.atan2( to.x - x, to.z - z );

		}

		if ( close > 0 ) {

			const lead = this.s + Math.abs( u ) * PILOT.lead, along = this._way( L, this.s );
			// (by where she'll be in a moment, as she's going across it)
			const soon = off + ( b.velocity.x * Math.cos( along ) - b.velocity.z * Math.sin( along ) ) * PILOT.soon * ( S.ahead ?? 1 ), way = this._way( L, lead ) - clamp( Math.atan( soon * PILOT.back * ( S.gently ?? 1 ) / ( 0.8 + Math.abs( u ) ) ), - 0.6, 0.6 ), bend = turnTo( this._way( L, lead + 3 ) - this._way( L, lead - 3 ) ) / 6;
			want = close < 1 ? want + turnTo( way - want ) * close : way;
			turn = bend * close;

		}

		let v = paceOf( S, Math.min( here.wide, to.wide ) );
		v = Math.min( S.cruise * ease, v > 4 ? v * ease : Math.min( 4, v * hard ) );
		if ( close > 0.5 && Math.abs( off ) > 2.5 ) v = Math.min( v, S.lane * hard );
		// (and what the wind sets her off by, learnt as she goes: off to port of the way, to starboard a little more)
		want += this._lee;
		if ( L.back ) want += Math.PI;
		const err = turnTo( want - yaw );
		// (on a straight of it alone: a bend's own lag isn't the wind)
		const straight = Math.abs( turn ) < 0.012 && Math.abs( swing ) < 0.06 + blow * 0.1 && Math.abs( err ) < 0.3 + blow * 0.3 && ! L.back;
		this._lee = clamp( this._lee * ( 1 - dt / 60 ) - ( straight ? clamp( off, - 4 - blow * 12, 4 + blow * 12 ) * PILOT.drift * dt : 0 ), - 0.3 - blow * 0.4, 0.3 + blow * 0.4 );

		// ---- how fast: less for a turn coming, for the end of it, for the baits, and for anyone about
		const on = this._along( L, this.s + 12 + Math.abs( u ) * 4, _c ), bend = Math.max( Math.abs( turnTo( on.way - here.way ) ), Math.abs( err ) );
		v = Math.min( v, mix( S.cruise, S.slow, ( bend - 0.25 ) / 0.6 ) );
		if ( Math.abs( err ) > 1.2 ) v = Math.min( v, S.slow * 0.8 );
		v = Math.min( v, most, Math.max( S.lane * 0.7, Math.sqrt( 2 * S.brake * 0.5 * hard * Math.max( 0, toGo - ( last && ! B ? this.by * 0.5 : 0 ) ) ) ) );
		if ( B && last ) v = Math.min( v, mix( S.lane * 0.65, S.slow, ( toGo - 5 ) / 28 ) * hard );
		let aim = err;
		this.slow = null;
		if ( near && near.length ) {

			const c = this._clear( near, x, z, yaw, u );
			if ( c ) {

				this.slow = c.kind;
				v = Math.min( v, c.v );
				aim = clamp( err + c.turn, - 1.2, 1.2 );

			}

		}

		if ( L.back ) v = - Math.min( v, S.slow * 0.7 );
		this._drive( b, dt, u, v, aim, swing, turn );
		return this.state;

	}

	// the lever and the wheel for a speed ahead ( v, < 0 astern ), a heading off by `err`, and the way bending by `turn` (rad a metre)
	_drive( b, dt, u, v, err, swing, turn = 0 ) {

		const S = this.skipper, astern = v < 0;
		// the wheel. Astern, water comes at the rudder from behind and an outboard pulls the stern to it: the other way, but on two
		// engines, one each way, the same
		this._helm = clamp( this._helm * ( 1 - dt / 25 ) + ( Math.abs( err ) < 0.5 && ! astern ? err * PILOT.ki * dt : 0 ), - 0.6, 0.6 );
		let st = clamp( err * PILOT.kp + this._helm + turn * 14 - ( swing - turn * u ) * PILOT.kd, - 1, 1 );
		if ( ( astern || u < - 0.4 ) && ! S.screws && ! S.swings ) st = - st;
		if ( astern && ! S.backs ) st *= 0.5;
		// the lever: what it's found holds her at this speed, more or less of it by how far off that she is
		const s = astern ? - 1 : 1, off = Math.abs( v ) - u * s;
		this._lever = clamp( this._lever + off * dt * ( off > 0 ? 0.045 : 0.1 ), 0, 0.9 );
		let th = clamp( this._lever + off * 0.11, 0, 0.9 );
		if ( th < PILOT.idle ) {

			// (slower than she goes in gear: in and out of it)
			this._geared = off > ( this._geared ? - 0.05 : 0.2 );
			th = this._geared && v !== 0 ? PILOT.idle : 0;

		}

		// (too fast by a good deal: astern on her)
		if ( off < ( Math.abs( v ) < 3 ? - 0.35 - Math.max( 0, this._blow - 0.3 ) * 3 : - 0.7 - Math.abs( v ) * 0.25 ) ) {

			th = - clamp( ( - off - 0.1 ) * 0.5, 0.15, 0.5 + this._blow * 0.35 );
			this._lever = Math.min( this._lever, 0.15 );

		} else if ( ! S.screws && ! astern && v > 0 && v < 4 && off > - 0.1 - Math.max( 0, this._blow - 0.3 ) * 3.5 && Math.abs( st ) > 0.5 ) th = Math.max( th, S.kick * 0.65 * ( 1 + this._blow * 0.5 ) ); // (a burst ahead, for her rudder to turn her by)

		if ( S.swings ) {

			if ( th === 0 && Math.abs( st ) > 0.35 && off > - 0.3 * Math.max( 1, v * v ) ) th = 0.14;
			if ( th * s < 0 ) st = - st;

		}

		// (her engine to be cranked, stopped: the lever opened for it, as you do)
		if ( ! b.engineOn ) th = Math.max( th, 0.4 );
		this.th = th * s;
		this.st = st;

	}

	// round on the spot, backing and filling: a burst ahead with the wheel hard over, astern to take the way off, and again
	_spin( b, u, e, swing ) {

		const S = this.skipper;
		if ( ! this._fill ) this._ahead = u < 0.5;
		this._fill = true;
		this._ahead = this._ahead ? u < PILOT.way[ 1 ] * ( 1 + this._blow * 2 ) : u < PILOT.way[ 0 ];
		const st = clamp( ( e - swing * 1.3 ) * 2.5, - 1, 1 );
		this.th = this._ahead ? Math.min( 0.95, S.kick * ( 1 + this._blow * 0.7 ) ) : - 0.45 - this._blow * 0.25;
		this.st = this._ahead || S.screws ? st : S.swings ? - st : 0;
		if ( ! b.engineOn ) this.th = 0.4;

	}

	// who's in the way: someone in the water, or another boat, coming to within PILOT's of her in the next few seconds
	// -> { kind, v: no faster than, turn (rad) }, or null
	_clear( near, x, z, yaw, u ) {

		let worst = null;
		const sin = Math.sin( yaw ), cos = Math.cos( yaw );
		for ( const n of near ) {

			const keep = ( n.swimmer ? PILOT.swimmer : PILOT.boat ) + ( n.r || 0 ), dx = n.x - x, dz = n.z - z, ahead = dx * sin + dz * cos, port = dx * cos - dz * sin;
			const vx = ( n.vx || 0 ) - u * sin, vz = ( n.vz || 0 ) - u * cos, d = Math.hypot( dx, dz );
			if ( d > keep + 90 || ahead < - 4 ) continue;
			// (when they're nearest, as they're both going)
			const t = clamp( - ( dx * vx + dz * vz ) / ( vx * vx + vz * vz + 1e-6 ), 0, 16 ), cx = dx + vx * t, cz = dz + vz * t, miss = Math.hypot( cx, cz );
			if ( miss > keep || ( t <= 0 && d > keep ) ) continue;
			const room = Math.max( 0, d - keep * 0.7 ), v = room < 3 ? 0 : Math.min( 3, 0.5 + room * 0.09 );
			// (past it the side it isn't: it's to port of where she's heading, so to starboard)
			const turn = ( port > 0 ? - 1 : 1 ) * 0.7 * clamp( 1 - ( Math.abs( port ) - 4 ) / keep, 0.2, 1 );
			if ( ! worst || v < worst.v ) worst = { kind: n.swimmer ? 'swimmer' : 'boat', v, turn };

		}

		return worst;

	}

	// the way off her: astern till she's all but stopped, then out of gear. still: not in gear at all (someone's in the water by her)
	stop( b, dt, { to = 0.45, still = false } = {} ) {

		const yaw = b.getYaw(), u = b.velocity.x * Math.sin( yaw ) + b.velocity.z * Math.cos( yaw );
		this._lever = 0;
		this.st = 0;
		this.th = 0;
		if ( Math.abs( u ) <= to ) return true;
		if ( ! still && b.engineOn ) this.th = - Math.sign( u ) * clamp( 0.1 + Math.abs( u ) * 0.2, 0.2, 0.55 );
		return false;

	}

	_end( state ) {

		this.state = state;
		this.th = 0;
		this.st = 0;
		return state;

	}

}

const _a = { x: 0, z: 0, wide: 0, way: 0 }, _b = { x: 0, z: 0, wide: 0, way: 0 }, _c = { x: 0, z: 0, wide: 0, way: 0 };
