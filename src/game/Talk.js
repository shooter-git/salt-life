import { FISH } from './FishTable.js';
import { BAITS } from './Bait.js';
import { timeText } from './IslandClock.js';
import { hash } from './Weather.js';
import { KNOWS, PLACES_TOLD } from './Advice.js';
import { RUNS, YEAR, runDays, runState, runText, seasonAt, yearDay, opensIn } from './Season.js';

// (M22) How the villagers put it (docs/m22/seasons.md): what Advice.js has worked out, said in each one's own way. The old man slow and
// dry, Inez warm and quick, Cleve in as few words as he can, the boy all at once. Which way of putting it goes by the day, so ask again
// and it's the same; ask tomorrow and it may not be. Nothing's said here that isn't in the tip or the season's own table.
// Pure (no three.js): test/villagers.mjs.
//   ASKS -> [ { id, ask } ]     hello( who, T )     say( who, id, { result, T, locale } ) -> the line

export const ASKS = [ { id: 'biting', ask: 'What\'s biting today?' }, { id: 'when', ask: 'When should I go?' }, { id: 'bring', ask: 'What should I bring?' } ];

// each kind as someone here would call a few of them
const MANY = { graySnapper: 'mangrove snapper', grunt: 'grunts', sergeant: 'sergeant majors', jack: 'jacks', needlefish: 'houndfish', trout: 'seatrout', yellowtail: 'yellowtail', goliathGrouper: 'goliath grouper',
	muttonSnapper: 'muttons', blackGrouper: 'black grouper', cuberaSnapper: 'cubera', tuna: 'blackfin', yellowfin: 'yellowfin', mahi: 'mahi', redSnapper: 'red snapper', silkSnapper: 'silks', snook: 'snook', pompano: 'pompano', barracuda: 'barracuda', bluefin: 'bluefin' };
export const many = ( id ) => MANY[ id ] || FISH[ id ].name.toLowerCase();
const upper = ( t ) => t.charAt( 0 ).toUpperCase() + t.slice( 1 );

const VOICES = {
	toby: {
		hello: [ 'Shh, they\'re right under us. What?', 'Hi! I had one this long yesterday. It got off.', 'Auntie says I can stay till the lamps come on.' ],
		biting: [ '{F}! Loads, {W}.{S}', 'It\'s {F} today, {W}. I counted.{S}', '{F}, {W}. I nearly had one.{S}' ],
		also: [ ' And {X} if you\'re quick.', ' There\'s {X} too.', ' I saw {X} as well.' ],
		run: [ ' They\'re only like this from {R}.', ' Best time of the year for them, {R}.' ],
		soon: [ ' The {N} come {D}. I can\'t wait.', ' You wait till the {N} come, that\'s {D}.' ],
		now: [ 'Now! Right now! It\'s good till {B}.', 'Quick, now. They go off about {B}.' ],
		later: [ 'I\'d go from {A} to {B}.', '{A}. Then you\'ve got till {B}.' ],
		why: { front: ' There\'s wind coming and they\'re eating everything.', lamps: ' The lamps bring them in.', tide: ' That\'s when the tide\'s right.', dusk: ' They come in when it gets dim.', dawn: ' You have to get up early though.', dark: ' It has to be dark. Bring a torch.', day: ' They like it bright.' },
		hand: [ 'I\'d use {G}, {Q}. You\'ve got some!', '{G}. You\'ve got that on you. Put it {Q}.' ],
		sold: [ '{G}. {V} sells it. Put it {Q}.', 'You want {G}, {Q}. {V} has it.' ],
		net: [ 'Throw your net for {G} first. They go mad for a live one, {Q}.', '{G}! You have to net it. Then {Q}.' ],
		none: { rough: 'Auntie says nobody\'s to go near the water with that coming.', windy: 'It\'s too windy. My line goes sideways.', far: 'I only know the pier.' },
	},
	inez: {
		hello: [ 'Morning, love. Everything on the table\'s from this island.', 'Come and look, it\'s free to look.', 'You\'ve salt in your hair already. Good.' ],
		biting: [ 'You want {F}, {W}.{S}', 'It\'s {F} I keep hearing about, {W}.{S}', '{F}, love. {W}.{S}' ],
		also: [ ' And {X} after that.', ' And {X}, if you\'ve the patience.', ' You might see {X} too.' ],
		run: [ ' {R}, that\'s their time.', ' You\'re in luck, they\'re about from {R}.' ],
		soon: [ ' Come back {D}, the {N} will be in.', ' The {N} aren\'t far off now, they start {D}.' ],
		now: [ 'Go now, and don\'t stop to chat. You\'ve till {B}.', 'This minute, love. It\'s good until {B}.' ],
		later: [ 'I\'d leave it till {A}. It\'s good until {B}.', 'Be there for {A}, and stay till {B}.' ],
		why: { front: ' There\'s a blow on its way and everything\'s feeding ahead of it.', tide: ' It\'s the tide you\'re waiting on, not the clock.', dusk: ' The light goes soft and in they come.', dawn: ' Before the sun\'s on the water.', dark: ' After dark, mind how you go.', day: ' They want the sun on them.' },
		hand: [ 'You\'ve {G} with you, that\'s all you need. {Q}.', '{G}, {Q}. You\'ve got that already.' ],
		sold: [ '{G}, {Q}. {V} keeps it.', 'Get some {G} from {V}, and fish it {Q}.' ],
		net: [ 'Take your net and catch some {G} first. Then {Q}.', 'Live {G}, out of your own net. {Q}.' ],
		none: { rough: 'Nobody\'s going anywhere in what\'s coming. Stay in, love.', windy: 'Not in this wind, not in anything small. The water\'s all stirred up.', far: 'That\'s further than I walk, love.' },
	},
	ezra: {
		hello: [ 'You\'ll not hurry a net. Sit, if you like.', 'I\'ve fished that reef forty years. It\'s still there.', 'Hm. You\'ve the look of someone with a question.' ],
		biting: [ '{F}. {W}.{S}', 'I\'d go for {F}, {W}.{S}', '{F} will be there, {W}. They generally are.{S}' ],
		also: [ ' {X}, too, if the first lot won\'t have you.', ' You\'ll meet {X} while you wait.', ' And {X}, some.' ],
		run: [ ' {R} is when they gather. It always was.', ' It\'s their time, {R}.' ],
		soon: [ ' The {N} will be along {D}. I can wait.', ' {D} you\'ll have {N}. Not before.' ],
		now: [ 'Now would do. Till {B}, or thereabouts.', 'You\'re stood here in the best of it. It\'s done by {B}.' ],
		later: [ '{A}, and not before. Pack up by {B}.', 'Sleep first. {A}, till {B}.' ],
		why: { front: ' Weather\'s coming. They know it before we do.', tide: ' The tide says so.', dusk: ' They come up off the bottom as the light goes.', dawn: ' First light. I never missed one.', dark: ' It\'s a night\'s work, that.', day: ' They want light to feed by.' },
		hand: [ '{G}, {Q}. You have it on you.', 'What you\'ve got will do. {G}, {Q}.' ],
		sold: [ '{G}, {Q}. {V} will sell you some.', 'See {V} for {G}. Then {Q}.' ],
		net: [ 'Live {G}. Net your own, as we did. {Q}.', '{G} out of the net, still kicking, {Q}.' ],
		none: { rough: 'I\'ve seen that sky before. Stay in.', windy: 'Too much wind for a small boat over the reef. It\'ll keep.', far: 'You\'d want a boat for where I fished.' },
	},
	cleve: {
		hello: [ 'Fuel, ice, bait. Then we talk.', 'Mind the lines there.', 'You going out, or just looking?' ],
		biting: [ '{F}. {W}.{S}', '{F}, {W}. That\'s where I\'d point her.{S}', 'Go for {F}. {W}.{S}' ],
		also: [ ' Or {X}.', ' You\'ll see {X}.', ' Then {X}, if those won\'t play.' ],
		run: [ ' {R}, that\'s the run.', ' They come through {R}.' ],
		soon: [ ' {N} next. {D}.', ' {D}, the {N} start.' ],
		now: [ 'Now. Good till {B}.', 'Cast off. You\'ve till {B}.' ],
		later: [ 'Lines in by {A}. It\'s over by {B}.', '{A} to {B}. Allow for the run out.' ],
		why: { front: ' There\'s weather behind it. Watch the sky and be back ahead of it.', tide: ' Tide\'s right then.', dusk: ' Last light.', dawn: ' First light. Leave in the dark.', dark: ' Take your lights.', day: ' Sun up, so they can see it.' },
		hand: [ '{G}, {Q}. You\'ve got it.', 'What you have. {G}, {Q}.' ],
		sold: [ '{G}, {Q}. {V} has it.', '{V}, for {G}. {Q}.' ],
		net: [ 'Live {G}. Net them on the way out. {Q}.', '{G}, live, {Q}. So net some first.' ],
		none: { rough: 'Not today. Double your lines and stay ashore.', windy: 'Not in what you\'ve got. Wait for it to drop.', far: 'Get a proper boat, then ask me.' },
	},
};

const pick = ( list, who, T, salt ) => list[ Math.floor( hash( Math.floor( T / 24 ), 0x7a1c + salt * 977 + who.charCodeAt( 0 ) * 31 ) * list.length ) % list.length ];
const fill = ( t, words ) => {

	// (a word that starts a sentence has its capital)
	const s = t.replace( /\{(\w)\}/g, ( m, k ) => words[ k ] ?? '' );
	return s.replace( /(^|[.!?] )([a-z])/g, ( m, a, b ) => a + b.toUpperCase() );

};

export function hello( who, T ) {

	return pick( VOICES[ who ].hello, who, T, 1 );

}

// a time of day, with 'tomorrow' where it is ('5:30 AM', 'tomorrow, 5:30 AM')
export function clockSaid( T, now, locale ) {

	const days = Math.floor( T / 24 ) - Math.floor( now / 24 );
	return `${ days > 0 ? 'tomorrow, ' : '' }${ timeText( ( ( T % 24 ) + 24 ) % 24, locale, 30 ) }`;

}

// how the bait's fished
const WAY = { float: 'under a float', bottom: 'on a sinker, right on the bottom', drop: 'down on the electric reel' };
export const fishedSaid = ( t ) => t.how[ 0 ] === 'troll' ? `towed at ${ t.how[ 2 ] } knots` : BAITS[ t.bait ]?.surface ? 'worked along the top' : WAY[ t.how[ 0 ] ];
// what it is, and whose
const BAIT_SAID = { silverside: 'silversides', sergeant: 'sergeant majors', grunt: 'grunts', mullet: 'mullet', sardine: 'sardines', liveShrimp: 'live shrimp', conch: 'cut conch', hermitCrab: 'hermit crabs', jig: 'a jig', plug: 'a plug', skirt: 'a skirt' };
export const baitSaid = ( bait ) => ( bait === null ? 'plain shrimp' : BAIT_SAID[ bait ] || BAITS[ bait ].short );
const sellerOf = ( bait ) => ( BAITS[ bait ].seller === 'pearl' ? 'Pearl, up at the north beach,' : 'Joe' );

// the next of their kinds to come into its run, within `within` days, that isn't in it now (nor one of `not`): { species, days }
export function nextRun( who, T, within = 9, not = [] ) {

	const yd = yearDay( T );
	let best = null;
	for ( const species of KNOWS[ who ].kinds ) if ( RUNS[ species ] && ! not.includes( species ) && runState( species, yd ) !== 'run' ) for ( const [ from ] of runDays( species ) ) {

		const days = ( from - yd + YEAR ) % YEAR;
		if ( days > 0 && days <= within && ( ! best || days < best.days ) ) best = { species, days };

	}

	return best;

}

const daysSaid = ( n ) => ( n === 1 ? 'tomorrow' : `in ${ n } days` );

export function say( who, id, { result, T, locale = undefined } ) {

	const V = VOICES[ who ], [ t, u ] = result.tips;
	if ( ! t ) return V.none[ result.none ] || V.none.rough;
	if ( id === 'biting' ) {

		// (whose run it is, if it's the first's; else what's coming, if something is)
		const yd = yearDay( T ), next = nextRun( who, T, 9, result.tips.slice( 0, 2 ).map( ( x ) => x.species ) ), other = u && many( u.species );
		const also = other ? fill( pick( V.also, who, T, 3 ), { X: other + ( u.spot !== t.spot ? ` ${ PLACES_TOLD[ u.spot ].say }` : '' ) } ) : '';
		const year = runState( t.species, yd ) === 'run' ? fill( pick( V.run, who, T, 4 ), { R: runText( t.species ) } ) : next ? fill( pick( V.soon, who, T, 4 ), { N: many( next.species ), D: daysSaid( next.days ) } ) : '';
		return fill( pick( V.biting, who, T, 2 ), { F: many( t.species ), W: PLACES_TOLD[ t.spot ].say, S: year + also } );

	}

	if ( id === 'when' ) {

		const now = t.from <= T + 0.4;
		return fill( pick( now ? V.now : V.later, who, T, 5 ), { A: clockSaid( t.from, T, locale ), B: timeText( ( ( t.to % 24 ) + 24 ) % 24, locale, 30 ), F: many( t.species ) } ) + ( V.why[ t.why ] || '' );

	}

	return fill( pick( V[ t.got ], who, T, 6 ), { G: baitSaid( t.bait ), Q: fishedSaid( t ), V: t.got === 'sold' ? sellerOf( t.bait ) : '' } ) + ( FISH[ t.species ].teeth ? ' Wire on the end of it, or you\'ll lose the lot.' : '' );

}

// ---- what one of them knows besides
// Ezra's, the crawfish: the season (Season.CLOSED), where the traps do best and how long to leave them (Traps' BOTTOMS, SOAK and BAIT)
export function trapsSaid( T, baitNights ) {

	const yd = yearDay( T ), n = opensIn( 'lobster', yd );
	if ( n ) return `Shut till August. It opens ${ daysSaid( n ) }. Haul them if you must, and bait them, but every one goes back. We'd have had none left, else.`;
	return `Set along the reef's edge, not on the sand. Bait them, and give them ${ baitNights } nights: past that the bait's done. ${ seasonAt( T ).id === 'winter' ? 'And they shut the season come April, so don\'t dawdle.' : 'They\'re open till the end of March.' }`;

}

