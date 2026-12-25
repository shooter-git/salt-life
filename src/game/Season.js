// (M22) The island's year (docs/m22/seasons.md): 28 days, four seasons of seven, day 1 the first of winter, as the sky's date for it is
// 15 January (IslandClock.TIDE_EPOCH). A real year of the island's days would be some 180 hours of play. Each season stands for its three
// months, winter January to March, and what the sources give by the month goes onto the days in proportion: a month's 2 1/3 of them.
// From the island's time alone (Weather.islandTime's T: island hours since day 1 began), as the weather and the tide are, so everyone in
// a room has the same season and nothing's sent. The moon and the tide keep their own real periods: they don't come round with the year.
// Two things follow it: what the law closes (CLOSED), and how often each kind bites (RUNS: bySeason, in Bites.pickSpecies). A season makes a
// kind commoner or scarcer, never impossible, and over a whole year each bites just as often as it always did.
// Pure (no three.js): test/season.mjs.
//   yearDay( T ) -> 1..28     tradeYearDay( day ) -> the same, for a trading day (Orders.tradeDay)
//   seasonAt( T ) -> { id, name, day (of it, 1..7), of (7), yearDay, month (0..11), monthName, next (its name), left (days to it) }
//   seasonWeight( species, yd ) -> how many times its usual weight it has on that day of the year (1 for a kind with nothing found)
//   bySeason( w, ids, yd ): the kinds' weights at a spot made that day's (Bites.pickSpecies)
//   runState( species, yd ) -> 'run' | 'few' | ''     runText( species ) -> 'November to February' ('' for one the same all year)
//   closedOn( species, yd ) -> closed by law then     closedSaid( species, yd ) -> { until: 'day 17', days } | null
//   lobsterBack( cm, berried, yd, minCm ) -> 'closed' | 'short' | 'berried' | null     shutSaid( yd )     runningOn( yd, n ) -> [ species ]
//   seasonNews( T ) -> [ lines ]: what opens or closes within the next days, and what's running
//   firstDaySaid( T ) -> the note for a season's first day, or null

export const YEAR = 28; // island days
export const SEASON_DAYS = 7;
export const SEASONS = [ { id: 'winter', name: 'Winter' }, { id: 'spring', name: 'Spring' }, { id: 'summer', name: 'Summer' }, { id: 'autumn', name: 'Autumn' } ];
export const MONTHS = [ 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December' ];
const PER_DAY = 12 / YEAR; // months a day

const mod = ( a, n ) => ( ( a % n ) + n ) % n;
export const yearDay = ( T ) => mod( Math.floor( T / 24 ), YEAR ) + 1;
export const tradeYearDay = ( day ) => mod( Math.floor( day ) - 1, YEAR ) + 1;
// the month a day of the year stands for (the one its middle's in), 0 January
export const monthOf = ( yd ) => Math.floor( ( yd - 0.5 ) * PER_DAY );

export function seasonAt( T ) {

	const yd = yearDay( T ), i = Math.floor( ( yd - 1 ) / SEASON_DAYS ), day = ( yd - 1 ) % SEASON_DAYS + 1, month = monthOf( yd );
	return { id: SEASONS[ i ].id, name: SEASONS[ i ].name, day, of: SEASON_DAYS, yearDay: yd, month, monthName: MONTHS[ month ], next: SEASONS[ ( i + 1 ) % 4 ].name, left: SEASON_DAYS + 1 - day };

}

// ---- the law
// Closed by the Bahamas' own seasons, as [ the first month shut, the first month open again ] (1 January): the crawfish, 1 April to 31 July
// (docs/m19/sources-boats-bait.md, section 10). The Nassau grouper's, 1 December to 28 February, is inside the game's: it's let go all year
// (FishTable's protected). The stone crab's, 1 June to 15 October, is for a kind the game hasn't got; the golden crab, the conch and every
// other kind in the table have none that was found (docs/m22/seasons.md)
export const CLOSED = { lobster: [ 4, 8 ] };
// (onto whole days, each end to the nearest midnight: shut from the first of day 8 to the end of day 16)
const dayStart = ( month ) => Math.round( ( month - 1 ) / PER_DAY ) + 1;
export const CLOSED_DAYS = Object.fromEntries( Object.entries( CLOSED ).map( ( [ k, [ a, b ] ] ) => [ k, [ dayStart( a ), dayStart( b ) - 1 ] ] ) );
export function closedOn( species, yd ) {

	const c = CLOSED_DAYS[ species ];
	return !! c && yd >= c[ 0 ] && yd <= c[ 1 ];

}

// shut now: how many days until it opens (null: it isn't)
export const opensIn = ( species, yd ) => ( closedOn( species, yd ) ? CLOSED_DAYS[ species ][ 1 ] + 1 - yd : null );
export const inDays = ( n ) => ( n <= 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${ n } days` );

// why a lobster in the hand goes back, or null: every one in the closed season, whatever its size ('closed'), else a short one
// ('short': under minCm on the gauge) or one with eggs ('berried'). For the diver's net and the trap alike
export const lobsterBack = ( cm, berried, yd, minCm ) => ( closedOn( 'lobster', yd ) ? 'closed' : cm < minCm ? 'short' : berried ? 'berried' : null );
// and as it's said beside a trap or a den while it's shut ('' when it isn't)
export function shutSaid( yd ) {

	const n = opensIn( 'lobster', yd );
	return n ? `crawfish closed, opens ${ inDays( n ) }: they all go back` : '';

}

// ---- when each kind runs
// By month (1 January): `best` its run, `fair` the shoulders of it, `off` how scarce it is the rest of the year, of its usual weight. What
// its best months get follows from those, so that the year's mean is 1 whatever they are. How big the swing is is judgement: about a third
// to three times (`off` 0.35 to 0.5), 0.7 where the sources are thin or differ; the bluefin's a true run. The months' sources:
// docs/m22/seasons.md. A kind that isn't here is the same all year: nothing was found for it, or the sources contradict each other
export const RUNS = {
	wahoo: { best: [ 11, 12, 1, 2 ], fair: [ 10, 3 ], off: 0.35 },
	blueMarlin: { best: [ 5, 6, 7 ], fair: [ 4, 8 ], off: 0.4 },
	whiteMarlin: { best: [ 4, 5 ], fair: [ 3, 6 ], off: 0.5 },
	sailfish: { best: [ 12, 1, 2, 3 ], fair: [ 11, 4 ], off: 0.4 },
	mahi: { best: [ 5, 6, 7 ], fair: [ 4, 8, 9 ], off: 0.4 },
	yellowfin: { best: [ 5, 6, 7 ], fair: [ 3, 4, 8 ], off: 0.4 },
	tuna: { best: [ 5, 6, 7, 8 ], fair: [ 4, 9 ], off: 0.45 },
	bluefin: { best: [ 5, 6 ], fair: [ 4, 7 ], off: 0.1 },
	swordfish: { best: [ 5, 6, 7, 8, 9 ], fair: [ 4, 10, 11 ], off: 0.7 },
	tarpon: { best: [ 4, 5, 6, 7 ], fair: [ 3, 8 ], off: 0.4 },
	permit: { best: [ 3, 4, 5, 6 ], fair: [ 2, 7 ], off: 0.7 },
	bonefish: { best: [ 10, 11, 12, 1, 2, 3, 4, 5 ], fair: [], off: 0.7 },
	muttonSnapper: { best: [ 5, 6 ], fair: [ 4, 7 ], off: 0.6 },
	graySnapper: { best: [ 6, 7, 8 ], fair: [ 5, 9 ], off: 0.6 },
	cuberaSnapper: { best: [ 6, 7 ], fair: [ 5, 8 ], off: 0.5 },
	redSnapper: { best: [ 6, 7, 8 ], fair: [ 5, 9 ], off: 0.7 },
	yellowtail: { best: [ 4, 5, 6, 7, 8, 9 ], fair: [], off: 0.7 },
	blackGrouper: { best: [ 1, 2, 3 ], fair: [ 12, 4 ], off: 0.6 },
	grouper: { best: [ 12, 1, 2 ], fair: [], off: 0.7 },
	goliathGrouper: { best: [ 8, 9 ], fair: [ 7, 10 ], off: 0.6 },
	wrasse: { best: [ 12, 1, 2, 3, 4 ], fair: [ 11, 5 ], off: 0.7 },
	mullet: { best: [ 9, 10, 11 ], fair: [ 12 ], off: 0.5 },
	whiteMullet: { best: [ 3, 4, 5 ], fair: [], off: 0.7 },
	pompano: { best: [ 3, 4, 10, 11 ], fair: [ 5, 12 ], off: 0.5 },
	snook: { best: [ 9, 10, 11, 12 ], fair: [], off: 0.6 },
	trout: { best: [ 4, 5, 6, 7 ], fair: [], off: 0.7 },
};

// each kind's twelve months' weights, their mean 1
export function monthWeights( run ) {

	const a = run.best.length / 12, b = run.fair.length / 12, c = 1 - a - b;
	// (the shoulders halfway between: a p + b ( p + off ) / 2 + c off = 1)
	const p = ( 1 - c * run.off - b * run.off / 2 ) / ( a + b / 2 );
	return MONTHS.map( ( m, i ) => ( run.best.includes( i + 1 ) ? p : run.fair.includes( i + 1 ) ? ( p + run.off ) / 2 : run.off ) );

}

// and its 28 days': each the mean of the months it covers, so the year's mean stays 1
const WEIGHTS = {};
for ( const k in RUNS ) {

	const m = monthWeights( RUNS[ k ] ), w = [];
	for ( let d = 0; d < YEAR; d ++ ) {

		const from = d * PER_DAY, to = ( d + 1 ) * PER_DAY, i = Math.floor( from ), over = Math.max( 0, to - ( i + 1 ) );
		w.push( ( m[ i ] * ( to - from - over ) + ( over > 1e-9 ? m[ i + 1 ] * over : 0 ) ) / PER_DAY );

	}

	WEIGHTS[ k ] = w;

}

export const seasonWeight = ( species, yd ) => ( WEIGHTS[ species ] ? WEIGHTS[ species ][ mod( Math.floor( yd ) - 1, YEAR ) ] : 1 );

// The weights the kinds have at a spot and an hour, `w` (the year's, one for each of `ids`), made that day's, in place; their sum's kept.
// Each kind's share of the bites isn't its weight but its weight among the others': the wahoo runs when little else does, so its weight
// alone would bring it nearly half as many again over a year, and the mahi, all at their best together, fewer. So each has a factor of
// its own, the same all year, found by a few passes, that brings its share over the 28 days back to what it is with no seasons: at every
// spot, hour, way of fishing and bait, and nobody's fishing is better or worse for the year. (For each bite rolled: a few hundredths of a millisecond)
const PASSES = 5;
const NONE = new Float64Array( YEAR ).fill( 1 );
const RUN_DAYS = Object.fromEntries( Object.entries( WEIGHTS ).map( ( [ k, w ] ) => [ k, Float64Array.from( w ) ] ) );
const _at = [], _run = [], _by = new Float64Array( 128 ), _mean = new Float64Array( 128 ), _sum = new Float64Array( YEAR );
export function bySeason( w, ids, yd ) {

	let n = 0, total = 0, runs = false;
	for ( let i = 0; i < w.length; i ++ ) if ( w[ i ] > 0 ) {

		const run = RUN_DAYS[ ids[ i ] ];
		_at[ n ] = i;
		_run[ n ] = run || NONE;
		_by[ n ++ ] = w[ i ];
		total += w[ i ];
		if ( run ) runs = true;

	}

	if ( ! runs ) return w;
	const on = mod( Math.floor( yd ) - 1, YEAR );
	const sums = () => {

		_sum.fill( 0 );
		for ( let j = 0; j < n; j ++ ) for ( let d = 0, b = _by[ j ], r = _run[ j ]; d < YEAR; d ++ ) _sum[ d ] += b * r[ d ];

	};
	for ( let pass = 0; pass < PASSES; pass ++ ) {

		sums();
		for ( let j = 0; j < n; j ++ ) {

			// (its share over the year as it stands, against its share with no seasons)
			let m = 0;
			for ( let d = 0, r = _run[ j ]; d < YEAR; d ++ ) m += r[ d ] / _sum[ d ];
			_mean[ j ] = _by[ j ] * m / YEAR;

		}

		for ( let j = 0; j < n; j ++ ) _by[ j ] *= w[ _at[ j ] ] / total / _mean[ j ];

	}

	sums();
	for ( let j = 0; j < n; j ++ ) w[ _at[ j ] ] = _by[ j ] * _run[ j ][ on ] * total / _sum[ on ];
	return w;

}

// in its run, scarce, or neither
export function runState( species, yd ) {

	const r = RUNS[ species ];
	if ( ! r ) return '';
	const w = WEIGHTS[ species ], x = w[ mod( Math.floor( yd ) - 1, YEAR ) ], top = Math.max( ...w );
	return x >= ( top + 1 ) / 2 ? 'run' : x < 0.85 ? 'few' : '';

}

// when it runs, as it's told: 'November to February', 'March to April and October to November'
export function runText( species ) {

	const r = RUNS[ species ];
	if ( ! r ) return '';
	const on = MONTHS.map( ( m, i ) => r.best.includes( i + 1 ) ), out = [];
	for ( let i = 0; i < 12; i ++ ) if ( on[ i ] && ! on[ ( i + 11 ) % 12 ] ) {

		let j = i;
		while ( on[ ( j + 1 ) % 12 ] && j < i + 11 ) j ++;
		out.push( j === i ? MONTHS[ i ] : `${ MONTHS[ i ] } to ${ MONTHS[ j % 12 ] }` );

	}

	return out.join( ' and ' );

}

// the days of the year it runs on, as [ [ from, to ] ] (runState's 'run'; one over the year's end wraps: from > to)
export function runDays( species ) {

	const out = [];
	if ( ! RUNS[ species ] ) return out;
	const on = ( d ) => runState( species, d ) === 'run';
	for ( let d = 1; d <= YEAR; d ++ ) if ( on( d ) && ! on( mod( d - 2, YEAR ) + 1 ) ) {

		let e = d;
		while ( on( e % YEAR + 1 ) && e < d + YEAR ) e ++;
		out.push( [ d, mod( e - 1, YEAR ) + 1 ] );

	}

	return out;

}

// and as the life list says it: 'runs in November to February, now' or ', in 9 days'; one shut: its closed season
export function runSaid( species, yd ) {

	if ( CLOSED_DAYS[ species ] ) {

		const n = opensIn( species, yd );
		return `closed April to July${ n ? `, opens ${ inDays( n ) }` : '' }`;

	}

	const days = runDays( species );
	if ( ! days.length ) return '';
	const wait = Math.min( ...days.map( ( [ a ] ) => mod( a - yd, YEAR ) ) );
	return `best ${ runText( species ) }, ${ runState( species, yd ) === 'run' ? 'now' : inDays( wait ) }`;

}

// the kinds running on a day of the year, the most at their best first
export const runningOn = ( yd, n = 4 ) => Object.keys( RUNS ).filter( ( k ) => runState( k, yd ) === 'run' ).sort( ( a, b ) => seasonWeight( b, yd ) - seasonWeight( a, yd ) ).slice( 0, n );

// ---- what's said of it
// what opens or closes within `ahead` days, and what's shut now: a line or two for the clock's panel and Joe's slate
export function seasonNews( T, ahead = 3 ) {

	const yd = yearDay( T ), out = [];
	for ( const k in CLOSED_DAYS ) {

		const [ a, b ] = CLOSED_DAYS[ k ], n = opensIn( k, yd );
		if ( n ) out.push( { species: k, shut: true, days: n, text: `Crawfish closed · opens ${ inDays( n ) }` } );
		else if ( mod( a - yd, YEAR ) <= ahead ) out.push( { species: k, shut: false, days: mod( a - yd, YEAR ), text: `Crawfish closes ${ inDays( mod( a - yd, YEAR ) ) }` } );
		else if ( yd === b + 1 ) out.push( { species: k, shut: false, days: 0, text: 'Crawfish open from today' } );

	}

	return out;

}

// the note as each season comes in, on its first day
const FIRST = {
	winter: 'wahoo on the drop-off and sailfish after every front, bonefish on the flats, black grouper on the reef\'s edge',
	spring: 'white marlin and the first bluefin on the drop-off, tarpon in the creek, mutton snapper by the reef. Crawfish is closed until the third day of summer',
	summer: 'blue marlin and mahi in the blue, blackfin at first light, mangrove snapper after dark. Crawfish opens on the third day',
	autumn: 'mullet running along the shore with the snook behind them, pompano in the surf, and the wahoo on their way',
};
export function firstDaySaid( T ) {

	const s = seasonAt( T );
	return s.day === 1 ? `${ s.name } on the island: ${ FIRST[ s.id ] }` : null;

}
