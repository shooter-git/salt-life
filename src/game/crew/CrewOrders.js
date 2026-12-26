import { FT } from '../Units.js';
import { WHY } from './SeaRoute.js';

// (M22) What a paid hand can be told to do, and how an order goes (docs/m22/orders.md): the orders and the boats' hands as data, why one
// can't be given now, how far he'll take her offshore, and the order itself, from given to done. Pure (no three.js, no DOM), for
// test/crew-orders.mjs; crew/Hands.js gives it what's so in the game each frame and does what it says, crew/OrderPanel.js shows it.
// (Joe's wanted lists are game/Orders.js: another thing.)
//
//   HANDS[ boat ]      her hands: { stat, day (Gear's), name, orders (ids), looks (one a hand) }. A boat with more of them, or orders of
//                      her own, is another row here and in ORDERS
//   whyNot( id, now )  why it can't be given now, or null     mostOut( now ) -> { nm, why }: how far offshore, and what holds it there
//   const o = new CrewOrder( { id, …, to } )
//   o.step( dt, now ) -> what's to be said ( [ string ] )     o.state: 'finding' (a way worked out) | 'going' | 'held' | 'stopping' |
//                      'done' | 'failed' | 'off'              o.over: whether it's finished with
//   now (Hands.now)    the game as he finds it: mode ('deck' | 'helm' | 'gone': where you are), taken (a guest's name, at her helm), fish,
//                      hauling (a trap on the hauler), rail (any at her rail), moored, hauled, fuelL, perM (litres a metre), engine, flooding, strain (Seaworthy's, where she is),
//                      strainOut (in open water), wind, lay, warned (a hurricane), metresHome, edge (m to the far grounds' end), marks,
//                      buoy ({ m, port, … }: the nearest of yours), stowed, way (m/s), handed, stopped, plan (the way: null | SeaRoute's
//                      answer), pilot (its state), left (m)

const NM = 1852;
export const ORDERS = {
	retrieve: { name: 'Retrieve buoy', work: true, doing: 'Bringing your buoy in' },
	dock: { name: 'Return to dock', doing: 'Home to her berth' },
	offshore: { name: 'Head offshore', doing: 'Heading offshore' },
	marker: { name: 'Go to marker', doing: 'Making for' },
};
export const HANDS = {
	lobster: { stat: 'deckhand', day: 'deckhandDay', name: 'deckhand', orders: [ 'retrieve', 'dock', 'offshore', 'marker' ], looks: [ 'player-m1' ] },
	sportfisher: { stat: 'mate', day: 'mateDay', name: 'mate', orders: [ 'dock', 'offshore', 'marker' ], looks: [ 'player-m1' ] },
	// ((M22) one or two of them: game/CrabWork.js has them at their jobs, docs/m22/crab.md. `retrieve` is a string of pots)
	crabber: { stat: 'hands', day: 'handsDay', name: 'deckhand', orders: [ 'retrieve', 'dock', 'offshore', 'marker' ], looks: [ 'player-m1', 'player-m2' ] },
};
// her hands, as she's fitted (stats: Gear's), or null: none on that boat, or none hired
export const handsOf = ( boat, stats ) => ( HANDS[ boat ] && stats && stats[ HANDS[ boat ].stat ] ? HANDS[ boat ] : null );

// (judgement, but the fuel's, which is the mariner's rule of thirds as Chart.fuelFor has it: out, back, and as much again kept)
export const LIMIT = {
	least: 0.5, step: 0.5, most: 12, // nautical miles offshore
	thirds: 3, home: 1.1, // fuel for this many times there, heading out; and this much over what it takes, for anywhere else
	rough: 0.5, roughNm: 2, // in a sea this far to too much for her, no further out than this
	sea: 1, homeSea: 1.6, seaS: 10, // too much for her, for so many seconds: he stops her; running for home, it takes more
	stallS: 14, // s of an engine that won't start
	hold: 4, // s after a fish is off before he carries on
	flood: 0.6, // of the water it takes to reach her engine (Hull's floodL)
	reach: 14, near: 1.6, // m: how far he throws a hooked line to a buoy (the asked 12 to 15), and no nearer than this
	slow: 1.5, // m/s: how fast she can be going for it
	plans: 6, stuck: 2, // goes at finding a way, and at getting off again when she's stuck
};

const nm = ( m ) => ( m / NM ).toFixed( 1 );
export const leftSaid = ( m ) => ( m < 280 ? `${ Math.max( 0, Math.round( m / FT / 10 ) * 10 ) } ft` : `${ nm( m ) } NM` );
const upper = ( t ) => t.charAt( 0 ).toUpperCase() + t.slice( 1 );

// how far out he'll take her: the least of what the fuel, the sea and the far grounds' end allow, in half miles
export function mostOut( now ) {

	const out = [ { m: LIMIT.most * NM, why: 'as far as he\'ll take her on an order' } ];
	if ( now.perM > 0 ) out.push( { m: now.fuelL / ( now.perM * LIMIT.thirds ), why: 'a third of her fuel out, a third home, a third kept' } );
	if ( Number.isFinite( now.edge ) ) out.push( { m: now.edge, why: 'the far grounds end there: the open ocean past them\'s yours to take her into' } );
	if ( now.strainOut >= LIMIT.sea ) out.push( { m: 0, why: 'too much sea for her out there' } );
	else if ( now.strainOut >= LIMIT.rough ) out.push( { m: LIMIT.roughNm * NM, why: 'no further than that in this sea' } );
	const least = out.reduce( ( a, b ) => ( b.m < a.m ? b : a ) );
	return { nm: Math.max( 0, Math.floor( least.m / NM / LIMIT.step + 1e-6 ) * LIMIT.step ), why: least.why };

}

// why an order can't be given now, in a few plain words, or null. mark: the one picked (for its distance)
export function whyNot( id, now, mark = null ) {

	if ( now.hauled ) return 'She\'s hauled out';
	if ( now.handed ) return `${ now.handed } has her helm`;
	if ( id === 'retrieve' ) {

		if ( now.moored ) return 'Not at the dock';
		if ( now.rail ) return now.crab ? 'Her gear\'s busy already' : 'There\'s a trap at her rail already';
		const b = now.buoy;
		if ( ! b && now.crab ) return now.set ? 'None of your strings about: go to one\'s mark' : 'You\'ve no crab strings down';
		if ( ! b ) return now.stripped ? 'Its buoy\'s gone: dive on your mark, and tie on another' : now.set ? 'None of your buoys about: go to a trap\'s mark' : 'You\'ve no traps set';
		if ( b.m > LIMIT.reach ) return `Your buoy's ${ Math.round( b.m / FT / 5 ) * 5 } ft off: he throws ${ Math.round( LIMIT.reach / FT / 5 ) * 5 }`;
		if ( b.port ) return 'It\'s on her port side: bring her starboard side to it';
		if ( now.way > LIMIT.slow ) return 'She\'s going too fast to throw a line';
		if ( now.strain >= LIMIT.sea ) return 'Too much sea to work a trap';
		return null;

	}

	if ( now.fuelL <= 0 ) return `Out of ${ now.fuelName || 'fuel' }`;
	if ( now.flooding ) return 'She\'s taking on water: bail her out first';
	if ( now.hauling ) return now.crab ? 'There\'s a string on the hauler' : 'There\'s a trap on the hauler';
	if ( now.moored && now.wind > now.lay ) return 'Blowing too hard to take her off her berth';
	if ( id === 'dock' ) return now.moored || now.metresHome < 3 ? 'She\'s home' : now.metresHome * now.perM > now.fuelL ? `Not the fuel for it: ${ nm( now.metresHome ) } NM` : null;
	if ( now.warned ) return 'Not with a hurricane on its way';
	if ( now.strain >= LIMIT.sea ) return 'Too much sea for her';
	if ( id === 'offshore' ) {

		const { nm: most, why } = mostOut( now );
		return most < LIMIT.least ? upper( why ) : null;

	}

	if ( ! now.marks ) return 'No marks on your chart: P makes one';
	if ( now.strainOut >= LIMIT.sea ) return 'Too much sea for her out there';
	return mark && mark.m * now.perM * LIMIT.home > now.fuelL ? `Not the fuel for it: ${ nm( mark.m ) } NM` : null;

}

// what's wrong with the way there (SeaRoute's WHY)
export const noWay = ( id, plan ) => ( {
	[ WHY.land ]: 'that mark\'s ashore',
	[ WHY.shallow ]: `there's ${ Math.max( 0, Math.round( ( plan.depth || 0 ) / FT ) ) } ft there at low water: too shoal for her`,
	[ WHY.shut ]: id === 'offshore' ? 'there\'s no way out for her from here' : 'there\'s no water deep enough for her all the way there',
	[ WHY.berth ]: 'there\'s no room to bring her in to her berth',
	[ WHY.here ]: 'there\'s not the water to take her anywhere from here',
} )[ plan.why ] || 'he can\'t find a way there';

export class CrewOrder {

	// id; who: 'deckhand' | 'mate'; name: a mark's ('Mark 3'); metres: heading offshore, how far; lie: 'roads' (off the pier: too much
	// wind to lay her alongside)
	constructor( { id, who = 'deckhand', name = '', metres = 0 } ) {

		Object.assign( this, { id, who, name, metres } );
		this.state = ORDERS[ id ].work ? 'going' : 'finding';
		this.why = null; // (why it's held, or how it ended: what the HUD says)
		this.left = metres;
		this.total = 0;
		this.said = null; // its last word, for a moment on the HUD after
		this._t = { stall: 0, sea: 0, hold: 0 };
		this._plans = 0;
		this._stuck = 0;
		this._halted = null; // (what he's stopping her for: how it ends)

	}

	get over() {

		return this.state === 'done' || this.state === 'failed' || this.state === 'off';

	}

	// he has her helm
	get helm() {

		return ! ORDERS[ this.id ].work && ( this.state === 'going' || this.state === 'stopping' );

	}

	// what it is, for the HUD: 'Making for Mark 3'
	get what() {

		return this.id === 'marker' ? `${ ORDERS.marker.doing } ${ this.name }` : ORDERS[ this.id ].doing;

	}

	// and how it's going: '1.2 NM', 'working out the way'…
	get how() {

		if ( this.state === 'finding' ) return 'working out the way';
		if ( this.state === 'held' ) return this.why === 'fish' ? 'a fish on: waiting' : 'a trap on the hauler: waiting';
		if ( this.state === 'stopping' ) return 'stopping her';
		if ( this.over || ORDERS[ this.id ].work ) return '';
		return leftSaid( this.left );

	}

	end( state, why, say ) {

		this.state = state;
		this.why = why;
		this.said = say;
		return say ? [ say ] : [];

	}

	// called off: by you, or as you or another takes the helm
	off( why = 'you' ) {

		if ( this.over ) return [];
		if ( why === 'you' && this.helm ) {

			this._halt( 'off', why, `${ upper( ORDERS[ this.id ].name.toLowerCase() ) }, called off · he's stopped her` );
			return [];

		}

		return this.end( 'off', why, why === 'helm' ? 'You have her helm' : why === 'you' ? `${ upper( ORDERS[ this.id ].name.toLowerCase() ) }, called off` : null );

	}

	// he takes the way off her first, then says it
	_halt( state, why, say ) {

		this.state = 'stopping';
		this._halted = { state, why, say };

	}

	step( dt, now ) {

		if ( this.over ) return [];
		const T = this._t, he = `Your ${ this.who }`, work = ORDERS[ this.id ].work;
		// ---- you've taken her helm, or one of those aboard has: it's off, at once
		if ( ! work && now.mode === 'helm' ) return this.off( 'helm' );
		if ( ! work && now.taken ) return this.end( 'off', 'taken', `${ now.taken } has her helm` );
		// ---- you've gone over the side, or ashore: she's not to leave you
		if ( now.mode === 'gone' && this.state !== 'stopping' ) {

			if ( work ) return this.end( 'off', 'gone', null );
			this._halt( 'failed', 'gone', `${ he } stopped her: you're off her` );

		}

		if ( this.state === 'stopping' ) {

			if ( ! now.stopped ) return [];
			const h = this._halted;
			return this.end( h.state, h.why, h.say );

		}

		if ( work ) return [];
		const fail = ( why, say ) => {

			this._halt( 'failed', why, say );
			return [];

		};

		// ---- what stops her, wherever she's bound
		if ( now.fuelL <= 0 ) return fail( 'fuel', `${ he } stopped: she's out of ${ now.fuelName || 'fuel' }` );
		if ( now.flooding ) return fail( 'flooding', `${ he } stopped her: she's taking on water. Bail her out` );
		T.stall = this.state === 'going' && now.engine === 'stalled' ? T.stall + dt : now.engine === 'running' ? 0 : T.stall;
		if ( T.stall > LIMIT.stallS ) return fail( 'engine', `${ he } can't start her engine: she's adrift` );
		T.sea = now.strain >= ( this.id === 'dock' ? LIMIT.homeSea : LIMIT.sea ) ? T.sea + dt : 0;
		if ( T.sea > LIMIT.seaS ) return fail( 'sea', `${ he } stopped her: it's more sea than she can stand` );

		// ---- a fish on comes first, and a trap on the hauler; then on, from wherever that's left her
		const held = now.fish ? 'fish' : now.hauling ? 'hauling' : null;
		if ( held ) {

			const was = this.state;
			this.state = 'held';
			this.why = held;
			T.hold = LIMIT.hold;
			return was !== 'held' && held === 'fish' ? [ `A fish on: ${ ORDERS[ this.id ].name.toLowerCase() } waits` ] : [];

		}

		if ( this.state === 'held' ) {

			T.hold -= dt;
			if ( T.hold > 0 ) return [];
			this.state = 'finding';
			this.why = null;
			this._plans = 1; // (not told of the way again)
			return [ `${ he }'s carrying on: ${ this.id === 'marker' ? this.name : ORDERS[ this.id ].name.toLowerCase() }` ];

		}

		// ---- the way there
		if ( this.state === 'finding' ) {

			const P = now.plan;
			if ( ! P ) return [];
			if ( ! P.ok ) return this.end( 'failed', P.why, `${ he } can't: ${ noWay( this.id, P ) }` );
			if ( this.id !== 'offshore' && P.metres * now.perM * LIMIT.home > now.fuelL ) return this.end( 'failed', 'range', `${ he } can't: it's ${ nm( P.metres ) } NM round, and she's fuel for ${ nm( now.fuelL / now.perM ) }` );
			this.state = 'going';
			this.left = P.metres;
			this.total = this.total || P.metres;
			this._plans ++;
			return this._plans > 1 ? [] : [ this.id === 'dock' ? `${ he } has her: home, ${ leftSaid( P.metres ) }` : this.id === 'marker' ? `${ he } has her: ${ this.name }, ${ leftSaid( P.metres ) }` : `${ he } has her: ${ leftSaid( P.metres ) } offshore` ];

		}

		// ---- on it
		this.left = Number.isFinite( now.left ) ? now.left : this.left;
		if ( now.pilot === 'there' ) {

			if ( this.id === 'dock' ) return this.end( 'done', 'there', this.lie === 'roads' ? 'Blowing too hard to lay her alongside: she\'s off the pier, and the rest\'s yours' : 'Home: she\'s made fast' );
			return this.end( 'done', 'there', this.id === 'marker' ? `${ upper( this.name ) }: she's stopped by it` : `${ leftSaid( this.metres ) } offshore: she's stopped` );

		}

		if ( now.pilot === 'lost' || now.pilot === 'stuck' ) {

			if ( now.pilot === 'stuck' ) this._stuck ++;
			if ( this._stuck > LIMIT.stuck ) return fail( 'stuck', `${ he } stopped her: she's making no way` );
			if ( this._plans >= LIMIT.plans ) return fail( 'lost', this.id === 'dock' && now.metresHome < 90 ? `${ he } can't lay her alongside in this: the helm's yours` : `${ he } stopped her: he can't hold her to it` );
			this.state = 'finding';

		}

		return [];

	}

}
