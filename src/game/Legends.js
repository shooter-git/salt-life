import { FISH, FISH_IDS, fishLengthCm } from './FishTable.js';
import { BAITS, onHand } from './Bait.js';
import { UPGRADES } from './Gear.js';
import { PLACES } from './Places.js';
import { SEASONS, yearDay, seasonAt, closedOn } from './Season.js';
import { moonAt, tideState, timeText } from './IslandClock.js';
import { NORTH } from './Weather.js';

// (M22) The legends (docs/m22/legends.md): one fish of every kind that's known on the island by name, bigger than its kind comes and
// marked so you'd know it again (world/fish/LegendLooks.js). Somebody's seen it, or lost it; what they tell you puts a circle on your
// chart, what someone else tells you, or what you find there, narrows it down; and then it's caught as any of its kind is. This is the
// whole of it as data and rules: no quest has code of its own. Pure (no three.js): test/legends.mjs reads every row. The game's side of
// it, what's put in the water and what's said and paid, is LegendHunt.js.
//
// A row, by its kind:
//   name     what it's called      line  a line of its story, for its page in the log
//   kg       what it weighs, past its kind's biggest (FishTable's kg)
//   at       { x, z, r, say }: a circle (m) in water its kind lives in, and how it's told
//   when     what it wants, and it's only about then: season [ ids ], hours [ from, to ] (over midnight if from > to), tide 'flood' |
//            'ebb', moon 'dark' | 'full', weather 'calm' | 'breeze' | 'front' | 'surf'. Two of the last three at most
//   ways     how it's taken: a rig (rigs/Presentation.js: float, bottom, troll, kite, drop, fly), 'net', 'spear', 'hand', 'trap' or 'pot' (the crab boat's)
//   baits    what it'll take, any of these ('shrimp': the frozen shrimp); null: whatever's on
//   boat     the least boat that gets you there: 'foot', 'kayak', 'console', 'lobster', 'sportfisher', 'crabber'
//   gear     the least of your own gear that'll land it: { an upgrade's track: its level } (Gear.js)
//   fight    how it fights beside an ordinary one of its weight: { stamina, runs: times; fight, sounds: its own }
//   shy      a swimming one takes fright this many times further off
//   back     it's let go whatever it is: nobody'd cut it up for bait (a protected kind's let go anyway)
//   who      whose story it is: tale, how they tell it. clue: { who, say }, or { sign }: what's found in the circle
//            In both, {at} {way} {bait} {season} {hours} {tide} {moon} {weather} are put in from the row, so what's said is what's so
//   pays     $ from whoever told you, once
//   set      'inshore' | 'reef' | 'offshore'
export const LEGENDS = {
	// ---- the pier's and the bay's
	silverside: { name: 'Captain Enormous', kg: 0.1, set: 'inshore', boat: 'foot', gear: {}, pays: 60, back: true,
		line: 'The biggest silverside there has ever been. Toby measured it against his hand and lost.',
		at: { x: 10, z: - 24, r: 70, say: 'in the shallows off the village beach' }, when: { hours: [ 7, 11 ] }, ways: [ 'net' ], baits: null, fight: null, shy: 1.2,
		who: 'toby', tale: 'There\'s a silverside {at} as long as my HAND. All the little ones follow it about. I call it Captain Enormous. Nobody believes me.',
		clue: { who: 'inez', say: 'The Captain? He\'s real, love, I\'ve seen the gold on him. {Hours}, when the fry are right in along the sand. {Way}, there\'s no hook that small.' } },
	sergeant: { name: 'The Deserter', kg: 0.4, set: 'inshore', boat: 'foot', gear: {}, pays: 60,
		line: 'A sergeant major that\'s losing its stripes. The others under the pier won\'t swim with it.',
		at: { x: 54, z: 18, r: 18, say: 'round the piles, halfway along the pier' }, when: { hours: [ 8, 17 ] }, ways: [ 'float' ], baits: null, fight: { stamina: 1.4 },
		who: 'toby', tale: 'You know the stripy ones? There\'s one {at}, and he\'s going white in bits. He\'s got hardly any stripes left! The rest chase him. He\'s called the Deserter.',
		clue: { sign: 'A stripy fish hangs by itself off one of the piles, half of it white. It comes up for {bait} {way}, {hours}, and drops back when a shadow falls on it.' } },
	grunt: { name: 'Mr Grumbles', kg: 1.5, set: 'inshore', boat: 'foot', gear: {}, pays: 80,
		line: 'You can hear him through the boards. He\'s been under there longer than the bench has been on top.',
		at: { x: 56, z: 9, r: 20, say: 'under the shore end of the pier' }, when: { hours: [ 18, 22 ] }, ways: [ 'float', 'bottom' ], baits: [ 'shrimp', 'cutMullet', 'liveShrimp' ], fight: { stamina: 1.5 },
		who: 'toby', tale: 'Put your ear on the boards {at}. That grumbling? That\'s all one fish. That\'s Mr Grumbles. He bent my hook straight.',
		clue: { who: 'ezra', say: 'The boy\'s grunt. It feeds {hours}. {Bait}, {way}, and don\'t stamp about up there. It hears you as well as you hear it.' } },
	needlefish: { name: 'Bowsprit', kg: 3.9, set: 'inshore', boat: 'foot', gear: { line: 1 }, pays: 120,
		line: 'It broke its beak on somebody\'s boat and swims as if the boat should apologise.',
		at: { x: 30, z: 52, r: 48, say: 'along the top of the water, out by the pier\'s end' }, when: { hours: [ 9, 16 ] }, ways: [ 'float' ], baits: [ 'silverside', 'sardine', 'plug' ], fight: { stamina: 1.5, runs: 1.3 },
		who: 'toby', tale: 'There\'s a houndfish {at} that\'s longer than ME. Its nose is snapped off. It jumped clean over the rail once and I nearly fell in. Bowsprit!',
		clue: { who: 'cleve', say: 'Hit my bow and broke its beak. My paint, too. It hunts {hours}. {Bait}, {way}.' } },
	jack: { name: 'The Gatecrasher', kg: 17.5, set: 'inshore', boat: 'foot', gear: { line: 2, reel: 1, landing: 1 }, pays: 300,
		line: 'One eye, no manners. When the bait\'s balled up at the pier\'s head it comes through the middle.',
		at: { x: 57, z: 40, r: 34, say: 'off the pier\'s head' }, when: { season: [ 'summer', 'autumn' ], hours: [ 17, 19.5 ] }, ways: [ 'float' ], baits: [ 'mullet', 'silverside', 'plug' ], fight: { stamina: 1.4, runs: 1.3 },
		who: 'joe', tale: 'A man brought me half a jack once, and said the other half was still fighting. There\'s one {at} with a blind eye and a yellow tail. It\'s cost me more bait than the rest of the bay put together.',
		clue: { who: 'toby', say: 'It ate my WHOLE bucket. It only comes {season}, {hours}, all at once, and everything jumps. {Bait}! {Way}! And hold on.' } },
	tarpon: { name: 'The Lamplighter', kg: 84, set: 'inshore', boat: 'foot', gear: { line: 2, reel: 2, rod: 1 }, pays: 600,
		line: 'White as the lamps it comes to. It\'s there a minute before they\'re lit, as if it did the lighting.',
		at: { x: 57, z: 36, r: 24, say: 'under the lamps at the pier\'s head' }, when: { season: [ 'spring', 'summer' ], hours: [ 20, 3 ] }, ways: [ 'float' ], baits: [ 'mullet', 'silverside' ], fight: { stamina: 1.4, runs: 1.2 },
		who: 'toby', tale: 'When the lamps come on, a big white one\'s there already, {at}. Every time! Auntie says it\'s only a tarpon. It\'s NOT only a tarpon. It\'s the Lamplighter.',
		clue: { who: 'inez', say: 'He\'s told you about his Lamplighter. It comes {season}, love, {hours}. {Bait}, {way}. And you put it back after, or he\'ll never forgive you.' } },
	goliathGrouper: { name: 'The Harbourmaster', kg: 150, set: 'inshore', boat: 'foot', gear: { line: 2, reel: 2 }, pays: 800,
		line: 'It has a collection of other people\'s hooks, and takes a share of whatever\'s landed.',
		at: { x: 53, z: 39, r: 17, say: 'in the dark under the pier\'s head' }, when: { season: [ 'summer', 'autumn' ] }, ways: [ 'bottom', 'float' ], baits: [ 'mullet', 'grunt' ], fight: { stamina: 1.3, runs: 0.9 },
		who: 'joe', tale: 'You\'ve had a fish taken off you out there? That\'ll be the Harbourmaster. It lives {at} and it takes its dues. It\'s as heavy as two of you and nobody\'s ever moved it.',
		clue: { who: 'cleve', say: 'Ate a whole snapper off my line. And the line. It\'s about {season}, any hour. {Bait}, {way}, right by the piles. Then pull. It goes back, mind.' } },
	trout: { name: 'The Schoolmistress', kg: 6.2, set: 'inshore', boat: 'kayak', gear: { line: 1 }, pays: 200,
		line: 'Purple-grey, with spots like ink. The small trout line up behind her.',
		at: { x: 30, z: 58, r: 46, say: 'over the bay\'s grass, west of the pier' }, when: { season: [ 'spring' ], hours: [ 5.5, 8.5 ] }, ways: [ 'float' ], baits: [ 'silverside', 'liveShrimp' ], fight: { stamina: 1.6 },
		who: 'inez', tale: 'There\'s a seatrout {at} the size of my arm, and all the little ones go behind her in a row. I taught at that school. I know a schoolmistress when I see one.',
		clue: { who: 'ezra', say: 'A soft mouth, a trout that size. Don\'t haul on her. {Season}, {hours}, {bait} {way}.' } },
	whiteMullet: { name: 'Sister Agnes', kg: 0.97, set: 'inshore', boat: 'foot', gear: { castNet: 1 }, pays: 150, back: true,
		line: 'All in white, but for the hems. The shoal goes where she goes, and goes quietly.',
		at: { x: 136, z: 33, r: 42, say: 'in the thin water at the east end of the bay' }, when: { season: [ 'spring' ], hours: [ 6.5, 10.5 ] }, ways: [ 'net' ], baits: null, fight: null, shy: 1.4,
		who: 'inez', tale: 'Go and look at the mullet {at}. One\'s as white as an altar cloth, twice the size of the others, and they follow her two by two. I call her Sister Agnes.',
		clue: { sign: 'The mullet are here, and one of them shows white from a long way off. They come in {season}, {hours}, to the edge of the sand: {way}, from above them, and gently.' } },
	mullet: { name: 'The Drummer', kg: 2.4, set: 'inshore', boat: 'foot', gear: { castNet: 3 }, pays: 350,
		line: 'It jumps, and lands flat, three times, and then there\'s a rest. You could dance to it.',
		at: { x: - 15, z: 0, r: 52, say: 'off the west half of the village beach' }, when: { season: [ 'autumn' ], hours: [ 15, 18.5 ] }, ways: [ 'net' ], baits: null, fight: null, shy: 1.5,
		who: 'inez', tale: 'You\'ll hear it before you see it. Slap, slap, slap, {at}. A great dark mullet with a torn tail. My mother called it the Drummer and set her washing by it.',
		clue: { who: 'pearl', say: 'It went through my old net like a boot through a cobweb. You\'d need the ten-foot one. {Season}, when they run, {hours}. {Way}, and lead enough to beat it to the bottom.' } },
	// ---- the west flats' and the creek's
	redfish: { name: 'Double Six', kg: 26, set: 'inshore', boat: 'kayak', gear: { line: 2, reel: 1, landing: 1 }, pays: 250,
		line: 'A redfish has one spot by its tail, two if it\'s vain. This one\'s a domino.',
		at: { x: - 371, z: 51, r: 32, say: 'on the sand off the west point' }, when: { hours: [ 5.5, 9 ] }, ways: [ 'float' ], baits: [ 'cutMullet', 'shrimp', 'liveShrimp' ], fight: { stamina: 1.4, runs: 1.2 },
		who: 'inez', tale: 'My husband and his domino table named it. It\'s a redfish {at}, with a dozen spots where it should have the one. Double Six. They\'ve all had a go.',
		clue: { sign: 'A copper tail stands up out of the water, and there are spots right down it. It\'s rooting: {hours}, {bait}, {way}, put down ahead of it and left alone.' } },
	bonefish: { name: 'Whisper', kg: 7.2, set: 'inshore', boat: 'kayak', gear: { line: 1, reel: 1, flatsLicence: 1 }, pays: 400,
		line: 'White on white sand. What you see is its shadow, and then you don\'t.',
		at: { x: - 365, z: 54, r: 36, say: 'on the flat inside the west point' }, when: { season: [ 'autumn', 'winter', 'spring' ], hours: [ 7.5, 16.5 ], tide: 'flood' }, ways: [ 'float', 'fly' ], baits: [ 'liveShrimp', 'conch', 'shrimp', 'flyShrimp' ], fight: { stamina: 1.5, runs: 1.7 }, shy: 1.3,
		who: 'inez', tale: 'My father had it on for as long as it takes to say so. It\'s {at}: a bonefish with no colour in it at all. He never raised his voice when he told it, so we called it Whisper.',
		clue: { who: 'pearl', say: 'It wants water over its back before it\'ll come up on the sand. So, {tide}, {hours}, {season}. {Bait}, {way}. It\'ll run further than you think you have line for.' } },
	snook: { name: 'The Toll-Keeper', kg: 20, set: 'inshore', boat: 'kayak', gear: { line: 2, reel: 1 }, pays: 400,
		line: 'Everything that leaves the creek goes past it, or doesn\'t.',
		at: { x: - 516, z: - 126, r: 34, say: 'at the mangrove creek\'s mouth' }, when: { season: [ 'autumn' ], hours: [ 17, 20.5 ], tide: 'ebb' }, ways: [ 'float' ], baits: [ 'silverside', 'mullet', 'plug', 'liveShrimp' ], fight: { stamina: 1.5, runs: 1.2 },
		who: 'inez', tale: 'There\'s a big yellow snook sits {at}, love, and takes one in ten of whatever goes by. The Toll-Keeper. I\'ve paid it myself, and I was only washing a pot.',
		clue: { who: 'ezra', say: 'It lets the water bring its dinner. {Tide}, {hours}. {Season}, when the mullet go down the coast. {Bait}, {way}. And everyone lets a snook go.' } },
	graySnapper: { name: 'The Pickpocket', kg: 6.4, set: 'inshore', boat: 'kayak', gear: { line: 2 }, pays: 300,
		line: 'Three hooks in its lip and none of them held it. It wears them like medals.',
		at: { x: - 480, z: - 158, r: 30, say: 'up the creek, under the roots by the pool' }, when: { hours: [ 18, 21.5 ] }, ways: [ 'float' ], baits: [ 'liveShrimp', 'silverside' ], fight: { stamina: 1.7 },
		who: 'inez', tale: 'You bait your hook, you look down, and it\'s clean. That\'s the Pickpocket, {at}: a snapper with a black face. It had a sandwich off me.',
		clue: { sign: 'A bare hook hangs from a root on a yard of line, straightened. Something\'s been eating well here. The shells on the mud say {bait}; the marks on the bark say {way}, {hours}.' } },
	// ---- the north beach's
	pompano: { name: 'The Doubloon', kg: 3.6, set: 'inshore', boat: 'foot', gear: { line: 1 }, pays: 250,
		line: 'Round, gold, and washed up on a beach. What else would you call it?',
		at: { x: 40, z: - 868, r: 60, say: 'in the trough, straight out from my camp on the north beach' }, when: { season: [ 'spring', 'autumn' ], hours: [ 6, 11 ], weather: 'surf' }, ways: [ 'float' ], baits: [ 'shrimp', 'liveShrimp', 'conch' ], fight: { stamina: 1.7, runs: 1.3 },
		who: 'pearl', tale: 'I was digging for clams and thought I\'d struck money. A pompano, gold all over, {at}. It looked at me and went. I\'ve called it the Doubloon since.',
		clue: { who: 'inez', say: 'Pearl\'s Doubloon? It wants the sand stirred, so go {weather}. {Season}, {hours}. {Bait}, {way}, dropped where the water goes brown.' } },
	permit: { name: 'Black Tie', kg: 25, set: 'inshore', boat: 'kayak', gear: { line: 2, reel: 1 }, pays: 500,
		line: 'Dressed for something better than this, and leaving early.',
		at: { x: - 300, z: - 846, r: 46, say: 'at the west end of the north beach' }, when: { season: [ 'spring' ], hours: [ 9, 15 ] }, ways: [ 'float' ], baits: [ 'hermitCrab' ], fight: { stamina: 1.5, runs: 1.5 },
		who: 'pearl', tale: 'I see two black fins going along {at} like a gentleman late for dinner. It\'s a permit, and I never saw a bigger. I\'ve sold a lot of crabs to people who were going to catch Black Tie.',
		clue: { sign: 'Broken shell on the sand under a yard of water, crab and nothing but, all of it fresh. Two black fins were just here. {Season}, {hours}: {bait}, {way}, and no splash.' } },
	// ---- the reef's
	chromis: { name: 'The Bride', kg: 0.12, set: 'reef', boat: 'kayak', gear: {}, pays: 120,
		line: 'A cloud of blue, and one white one in the middle of it with all the others turned to look.',
		at: { x: - 50, z: 79, r: 28, say: 'over the coral heads on the reef\'s seaward side' }, when: { hours: [ 10, 15 ], weather: 'calm' }, ways: [ 'float' ], baits: null, fight: { stamina: 1.5 },
		who: 'ezra', tale: 'You\'ll want a small hook. {At} there\'s a cloud of blue chromis, and one of them is white. I saw it the week I was married. I\'ve seen it since. Can\'t be the same one.',
		clue: { sign: 'The blue ones part, and there it is, white, and gone again. In a chop you\'d never see it. {Weather}, {hours}, {bait}, {way}, and the smallest pull you ever felt.' } },
	tang: { name: 'The Canary', kg: 0.78, set: 'reef', boat: 'kayak', gear: {}, pays: 120,
		line: 'Blue tangs are yellow when they\'re young. This one liked it and stayed.',
		at: { x: - 124, z: 60, r: 32, say: 'on the reef\'s west side, where the tangs graze' }, when: { hours: [ 9, 16 ] }, ways: [ 'float' ], baits: null, fight: { stamina: 1.6 },
		who: 'ezra', tale: 'They\'re born yellow and they go blue. All but one. {At} there\'s a full-grown tang as yellow as a canary. It must be twenty years old. It never got round to it.',
		clue: { who: 'marta', say: 'I see it from the boat when I run past: a yellow plate in with the blue ones. {Hours}. {Bait}, {way}. Not a fish for the table, so bring me a picture and put it back.' } },
	lionfish: { name: 'The Chandelier', kg: 1.5, set: 'reef', boat: 'kayak', gear: {}, pays: 150,
		line: 'White from end to end, and every spine of it lit. It\'s eaten a great deal of reef to get so pretty.',
		at: { x: - 62, z: 60, r: 40, say: 'under a ledge on the top of the reef' }, when: { hours: [ 9, 17 ] }, ways: [ 'spear' ], baits: null, fight: null, shy: 1.6,
		who: 'joe', tale: 'You know what I pay for lionfish. There\'s one {at}, white, as wide as a dinner plate. Looks like something off a hotel ceiling. I\'d pay a good deal more for that one.',
		clue: { sign: 'Not one small fish under any of these ledges. Something\'s cleared them out. It hangs in the shade {hours}, and there\'s only {way} for it.' } },
	yellowtail: { name: 'The Candle', kg: 3.2, set: 'reef', boat: 'kayak', gear: { line: 1 }, pays: 200,
		line: 'Gold from nose to tail. When the light goes it\'s the last thing on the reef you can see.',
		at: { x: - 107, z: 98, r: 36, say: 'off the reef\'s south-west corner, up in the water' }, when: { season: [ 'spring', 'summer' ], hours: [ 16.5, 19.5 ] }, ways: [ 'float' ], baits: [ 'sardine', 'silverside', 'liveShrimp' ], fight: { stamina: 1.5, runs: 1.3 },
		who: 'ezra', tale: 'My wife used to say it was the only light I ever came home by. A yellowtail, gold all through, {at}. The Candle. I had it on twice.',
		clue: { who: 'inez', say: 'He\'ll have told you about the Candle, and not that he lost it both times. {Season}, {hours}. {Bait}, {way}, and let it drift down to them.' } },
	wrasse: { name: 'The Cardinal', kg: 7.9, set: 'reef', boat: 'kayak', gear: { speargun: 1 }, pays: 400,
		line: 'Red to the hem, with a dark hood. It turns over stones as if it had lost a ring.',
		at: { x: - 48, z: 113, r: 27, say: 'on the sand below the reef\'s seaward foot' }, when: { season: [ 'winter' ], hours: [ 8, 12 ] }, ways: [ 'spear' ], baits: null, fight: { stamina: 1.4 }, shy: 1.5,
		who: 'ezra', tale: 'A hog doesn\'t care for a hook, not a big one. There\'s one {at}, dark red, with a hood on it, and hens all round. The Cardinal. I went down after him with a spear, and he was politer about it than I was.',
		clue: { who: 'marta', say: 'A hog that size wants more gun than the one you were given: the teak, at least. He\'s up feeding {hours}, {season}. So, {way}, and go slowly, and don\'t look at him.' } },
	muttonSnapper: { name: 'Sunday Best', kg: 11.5, set: 'reef', boat: 'kayak', gear: { line: 2, reel: 1 }, pays: 300,
		line: 'Rose pink with red fins, and not a scale out of place.',
		at: { x: - 113, z: 111, r: 34, say: 'on the sand off the bay reef\'s south-west corner' }, when: { season: [ 'spring' ], hours: [ 16.5, 19.5 ] }, ways: [ 'bottom', 'float' ], baits: [ 'conch', 'cutMullet', 'sardine' ], fight: { stamina: 1.5, runs: 1.2 },
		who: 'pearl', tale: 'Every mutton\'s handsome. This one\'s dressed for church. {At}, pink as a hat. I followed it for an hour once, only to look, and came up with my mask full.',
		clue: { who: 'ezra', say: 'It\'s there with the rest of them when they gather. {Season}. {Hours}. {Bait}, {way}. When it takes, count two before you lift.' } },
	grouper: { name: 'The Magistrate', kg: 20, set: 'reef', boat: 'kayak', gear: { line: 2, reel: 1 }, pays: 400,
		line: 'It sits, it looks at you, and it lets you go. Now it\'s your turn.',
		at: { x: - 56, z: 96, r: 26, say: 'at the deep heads on the seaward side of the reef' }, when: { hours: [ 15, 19.5 ], moon: 'full' }, ways: [ 'bottom', 'float' ], baits: [ 'grunt', 'sardine', 'cutMullet', 'sergeant' ], fight: { stamina: 1.4, runs: 1.1 },
		who: 'ezra', tale: 'There are few enough of them left. {At} there\'s an old Nassau, pale, with barnacles on its brow. It hears both sides and says nothing. We call it the Magistrate.',
		clue: { who: 'marta', say: 'They gather by the moon, always did. So {moon}, {hours}. {Bait}, {way}. And it\'s against the law to keep one, so you\'ll be letting the judge go.' } },
	parrot: { name: 'The Mason', kg: 5, set: 'reef', boat: 'console', gear: { line: 1 }, pays: 200,
		line: 'Half that beach went through this fish. It\'s chipped its beak on the work.',
		at: { x: - 478, z: - 768, r: 40, say: 'on the top of the windward reef' }, when: { hours: [ 10, 15 ] }, ways: [ 'float' ], baits: null, fight: { stamina: 1.5 },
		who: 'ezra', tale: 'You can hear it chewing. {At}, a parrotfish, rose and green in patches like an old wall. It eats the stone and leaves the sand. That\'s the Mason, building the beach.',
		clue: { who: 'pearl', say: 'It works a full day, {hours}, and goes to bed in a bag. {Bait}, {way}. Then back it goes: I need the sand.' } },
	angel: { name: 'The Duchess', kg: 2, set: 'reef', boat: 'console', gear: { line: 1 }, pays: 250,
		line: 'Midnight blue and gold. She has a wreck, and receives there.',
		at: { x: - 486, z: - 834, r: 30, say: 'by the wreck on the windward reef' }, when: { hours: [ 9, 14 ], weather: 'calm' }, ways: [ 'float', 'bottom' ], baits: [ 'conch', 'shrimp', 'liveShrimp' ], fight: { stamina: 1.6 },
		who: 'marta', tale: 'I lay over that wreck once with a dead pump and watched an angelfish look me up and down. Dark blue, gold fins. {At}. I bailed, and she disapproved. The Duchess.',
		clue: { sign: 'A blue angelfish comes round the plates, sees you, and goes in. She\'d be out {hours}, {weather}. {Bait}, {way}, let down beside the hull.' } },
	blackGrouper: { name: 'The Purser', kg: 50, set: 'reef', boat: 'console', gear: { speargun: 3, spearFloats: 1, diveKit: 1 }, pays: 800,
		line: 'It went down with the ship, as far as anyone knows, and still has the keys.',
		at: { x: - 466, z: - 844, r: 28, say: 'aboard the wreck on the windward reef' }, when: { season: [ 'winter' ], hours: [ 9, 16 ] }, ways: [ 'spear' ], baits: null, fight: { stamina: 1.3, runs: 1.2 }, shy: 1.8,
		who: 'ezra', tale: 'There\'s a grouper {at}, black as a coal-hole, with barnacles on it. I saw the door it lives behind. It looks out, and it counts you, and it shuts the door. The Purser.',
		clue: { who: 'marta', say: 'Go at it fast and it\'s in the hold before you\'ve drawn breath. Hang in the water and let it come out. {Season}, {hours}. It\'s {way} or nothing, and the big one at that, with two floats on the line: it\'ll be off through the plates with your shaft.' } },
	lobster: { name: 'The Constable', kg: 5.4, set: 'reef', boat: 'lobster', gear: { trapPermit: 1, traps: 1 }, pays: 500,
		line: 'Blue coat, one whisker, and it\'s never been moved along.',
		at: { x: - 113, z: 103, r: 46, say: 'along the rocky ridge at the reef\'s south-west corner' }, when: { season: [ 'autumn', 'winter' ] }, ways: [ 'trap', 'hand' ], baits: null, fight: null, shy: 1.3,
		who: 'ezra', tale: 'A blue one comes up once in a man\'s life. I had mine in the trap, at the rail, and it looked at me and took hold of the gunwale. It\'s {at} yet. One feeler gone. The Constable.',
		clue: { who: 'marta', say: 'It\'s too old to be tickled out in daylight. {Way1}, left down over a night, right on the ridge and not on the sand. Or go down after dark and take it {way2}, on its beat. {Season}, while the season\'s open.' } },
	// ---- offshore
	barracuda: { name: 'The Barber', kg: 26, set: 'offshore', boat: 'kayak', gear: { line: 2, reel: 1, leader: 2, landing: 1 }, pays: 300,
		line: 'It takes a little off the back, every time, and you\'re never asked how you want it.',
		at: { x: 10, z: 250, r: 120, say: 'at the bay\'s mouth' }, when: { hours: [ 6, 10 ] }, ways: [ 'float', 'troll' ], baits: [ 'plug', 'mullet', 'silverside', 'ballyhoo' ], fight: { stamina: 1.4, runs: 1.3 },
		who: 'cleve', tale: 'Barracuda. {At}. Cuts every fish in half, dead straight. Has a plug of mine in its face. The Barber.',
		clue: { sign: 'Half a yellowtail floats by, cut as clean as a plank. The other half can\'t have gone far. {Hours}: {bait}, {way}, and nothing but wire in front of it.' } },
	redSnapper: { name: 'The Landlady', kg: 12.4, set: 'offshore', boat: 'console', gear: { line: 2, reel: 2, landing: 1 }, pays: 500,
		line: 'She owns the hole, and the small ones pay to live in it.',
		at: { x: 0, z: 1000, r: 240, say: 'on the shelf, due south of the bay' }, when: { season: [ 'summer' ], hours: [ 5.5, 10 ] }, ways: [ 'bottom' ], baits: [ 'squid', 'cutMullet', 'grunt', 'sardine' ], fight: { stamina: 1.5, runs: 1.1 },
		who: 'cleve', tale: 'There\'s a hole {at}. Good snapper. One very big one, dark red, and she doesn\'t like callers. The Landlady.',
		clue: { who: 'joe', say: 'A red snapper that size would pay my rent, which is what I told Cleve, and that\'s how she got the name. {Season}, {hours}. {Bait}, {way}. You\'ll want a gaff.' } },
	cuberaSnapper: { name: 'The Blacksmith', kg: 55, set: 'offshore', boat: 'console', gear: { line: 2, reel: 2, landing: 1 }, pays: 700,
		line: 'It shuts its jaws on a hook and hands it back as a nail.',
		at: { x: - 700, z: 610, r: 200, say: 'on the shelf, out beyond the west point' }, when: { season: [ 'summer' ], hours: [ 17, 20.5 ] }, ways: [ 'bottom' ], baits: [ 'grunt', 'mullet' ], fight: { stamina: 1.2, runs: 1 },
		who: 'cleve', tale: 'Cubera. {At}. I sent down a good hook. Got back a straight one. Sent down a better one. Same. The Blacksmith.',
		clue: { who: 'ezra', say: 'They come up to spawn and they\'re angry about it. {Season}, {hours}. {Bait}, {way}. Give it nothing in the first minute, or it\'s in the rocks and you\'re tying knots.' } },
	tuna: { name: 'Little Thunder', kg: 21.9, set: 'offshore', boat: 'console', gear: { line: 2, reel: 2, landing: 1, lures: 1 }, pays: 400,
		line: 'Black, with gold fins. You hear the water break before the birds do.',
		at: { x: 0, z: - 2170, r: 180, say: 'on the drop-off, due north of the island' }, when: { season: [ 'spring', 'summer' ], hours: [ 5.5, 9 ] }, ways: [ 'troll', 'float' ], baits: [ 'ballyhoo', 'skirt', 'silverside' ], fight: { stamina: 1.5, runs: 1.3 },
		who: 'cleve', tale: 'Blackfin, {at}. Gold fins, like a yellowfin\'s, on a black fish. Comes up under the birds with a bang. Little Thunder.',
		clue: { sign: 'The sea ahead goes flat, then breaks with a crack like a plank dropped on a dock. {Season}, {hours}. {Bait}, {way}, across the front of it and not through.' } },
	wahoo: { name: 'The Nine O\'Clock Ferry', kg: 70, set: 'offshore', boat: 'console', gear: { line: 3, reel: 2, leader: 2, landing: 1, lures: 2 }, pays: 700,
		line: 'Same place, same time, and it won\'t wait for you.',
		at: { x: 2180, z: - 442, r: 200, say: 'on the drop-off, east of the island' }, when: { season: [ 'winter' ], hours: [ 7, 10 ] }, ways: [ 'troll' ], baits: [ 'plug', 'skirt', 'ballyhoo' ], fight: { stamina: 1.3, runs: 1.5 },
		who: 'cleve', tale: 'Wahoo. {At}. Purple, not blue. Goes by at nine, every morning, going north. You could set a watch. I did. The Nine O\'Clock Ferry.',
		clue: { who: 'marta', say: 'He never says it\'s only {season}. He sat out there a month, the wrong month. {Hours}. {Bait}, {way}, fast, on wire. I sell the wire.' } },
	sailfish: { name: 'Miss Adelaide', kg: 61, set: 'offshore', boat: 'console', gear: { line: 3, reel: 2, leader: 3 }, pays: 900,
		line: 'Her sail\'s in ribbons, like a parasol that\'s seen some weather. She puts it up all the same.',
		at: { x: 40, z: 1430, r: 200, say: 'at the head of the canyon, south of the bay' }, when: { season: [ 'autumn', 'winter' ], hours: [ 7, 17.5 ], weather: 'front' }, ways: [ 'kite' ], baits: [ 'silverside', 'mullet' ], fight: { stamina: 1.4, runs: 1.3 },
		who: 'marta', tale: 'A customer of mine had a sailfish up, {at}, with its sail in tatters, and it danced for him. He\'d had a great-aunt Adelaide, who was the same. Miss Adelaide. He let her go. They all do.',
		clue: { who: 'cleve', say: 'She feeds {weather}. {Season}, {hours}. {Bait}, {way}. Heavy leader, for the bill. When the wind gets up, you go home. She doesn\'t.' } },
	silkSnapper: { name: 'The Seamstress', kg: 6.7, set: 'offshore', boat: 'lobster', gear: { line: 2, reel: 2 }, pays: 500,
		line: 'One eye, and it can still thread itself through a hole in a rock 700 feet down.',
		at: { x: 0, z: - 2500, r: 320, say: 'down on the north ledge' }, when: { hours: [ 10, 15 ] }, ways: [ 'bottom', 'drop' ], baits: [ 'squid', 'cutMullet', 'sardine' ], fight: { stamina: 1.5 },
		who: 'cleve', tale: 'Silk snapper, {at}. One eye. I\'ve felt her pick a bait off seven hundred feet down. Neat work. The Seamstress.',
		clue: { who: 'joe', say: 'If she comes up, I\'d like to see her before anyone fillets her. {Hours}, Cleve reckons. {Bait}, {way}. It\'s a long way to wind.' } },
	mahi: { name: 'Harlequin', kg: 38, set: 'offshore', boat: 'lobster', gear: { line: 3, reel: 2, landing: 1, lures: 1 }, pays: 600,
		line: 'Mahi change colour when they\'re caught. This one couldn\'t decide, and kept both.',
		at: { x: 0, z: - 4500, r: 450, say: 'in the blue, two miles and more north of the island' }, when: { season: [ 'summer' ], hours: [ 9, 15 ] }, ways: [ 'troll', 'float' ], baits: [ 'ballyhoo', 'skirt', 'squid' ], fight: { stamina: 1.4, runs: 1.3 },
		who: 'cleve', tale: 'Bull mahi, {at}. Blue where it should be gold, gold where it should be blue. I thought it was the sun. Harlequin.',
		clue: { sign: 'A line of weed, and something under it lights up blue, then in patches, and goes out. {Season}, {hours}. {Bait}, {way}, close along the edge.' } },
	whiteMarlin: { name: 'Stub', kg: 77, set: 'offshore', boat: 'lobster', gear: { line: 4, reel: 3, leader: 3 }, pays: 1200,
		line: 'It left the rest of its bill in the side of a boat, and seems to have come out of it best.',
		at: { x: 1500, z: - 2000, r: 260, say: 'on the drop-off, north-east of the island' }, when: { season: [ 'spring' ], hours: [ 8, 14 ] }, ways: [ 'troll' ], baits: [ 'ballyhoo', 'skirt' ], fight: { stamina: 1.4, runs: 1.3 },
		who: 'cleve', tale: 'White marlin with no bill. Well, half. {At}. Other half\'s in my transom. Marta wanted to charge me for taking it out. Stub.',
		clue: { who: 'marta', say: 'I\'ve got the end of it on the shelf by the till. He was after the bait, not the boat. {Season}, {hours}. {Bait}, {way}, and let him have it a moment before you strike: he has to find it with what\'s left.' } },
	yellowfin: { name: 'The Brass Band', kg: 160, set: 'offshore', boat: 'sportfisher', gear: { line: 4, reel: 3, rod: 3, landing: 1, lures: 3 }, pays: 1800,
		line: 'Brass all over, and it never goes anywhere without birds, dolphins and a great deal of noise.',
		at: { x: 5430, z: - 3620, r: 280, say: 'on the edge of the hump, out to the east-north-east' }, when: { season: [ 'spring', 'summer' ], hours: [ 5.5, 10 ] }, ways: [ 'troll' ], baits: [ 'skirt', 'ballyhoo' ], fight: { stamina: 1.25, runs: 1.3 },
		who: 'marta', tale: 'I run parts out to boats. {At} I passed a yellowfin the colour of a tuba, with every bird in the Bahamas over it. I had the radio up and I still heard it. The Brass Band.',
		clue: { who: 'cleve', say: 'It\'s real. Took two hundred metres and my hat. {Season}, {hours}. {Bait}, {way}. Eighty-pound line. A chair, if you\'ve got one.' } },
	swordfish: { name: 'The Night Watchman', kg: 300, set: 'offshore', boat: 'sportfisher', gear: { line: 4, reel: 4, leader: 3, landing: 1, sfChair: 1 }, pays: 2000,
		line: 'One white eye. It comes up when the last light\'s gone and goes round trying the doors.',
		at: { x: 700, z: 4200, r: 420, say: 'over the canyon, two miles south of the bay' }, when: { hours: [ 20.5, 4 ], moon: 'dark' }, ways: [ 'float' ], baits: [ 'squid' ], fight: { stamina: 1.2, runs: 1.3 },
		who: 'cleve', tale: 'I was drifting, {at}, engines off. Something came up and leaned on the boat. Brown. One white eye. Went all the way round her, and left. The Night Watchman.',
		clue: { who: 'ezra', say: 'I don\'t go out there. But I know what my father said. {Moon}, {hours}, a lamp over the side and wait. {Bait}, {way}. And be sitting down.' } },
	blueMarlin: { name: 'The Undertaker', kg: 520, set: 'offshore', boat: 'sportfisher', gear: { line: 5, reel: 5, leader: 3, landing: 2, lures: 3, sfChair: 1, sfMate: 1 }, pays: 2500,
		line: 'Black, and in no hurry. It\'s seen off better boats than yours.',
		at: { x: 3000, z: 3000, r: 450, say: 'in the blue, out to the south-east' }, when: { season: [ 'summer' ], hours: [ 10, 16 ] }, ways: [ 'troll' ], baits: [ 'skirt' ], fight: { stamina: 1.1, runs: 1.2 },
		who: 'cleve', tale: 'I\'ll say this once. {At}. A blue marlin, only it isn\'t blue. Came up behind the lure, black, the length of the cockpit. Looked at me. I took the lines in. The Undertaker.',
		clue: { who: 'marta', say: 'He\'s never told anyone but you. I sold him the tackle after, the hundred-and-thirty, and he\'s not used it. {Season}, {hours}. {Bait}, {way}. She goes back, whatever happens. It\'s always a she, that size.' } },
	bluefin: { name: 'Ten-Mile Solomon', kg: 475, set: 'offshore', boat: 'sportfisher', gear: { line: 5, reel: 5, leader: 3, landing: 1, sfChair: 1, sfMate: 1, sfFishBox: 1 }, pays: 3500,
		line: 'It towed a man ten miles and gave him back his boat. He said it was a fair decision.',
		at: { x: - 1500, z: - 2000, r: 320, say: 'on the drop-off, north-west of the island' }, when: { season: [ 'spring' ], hours: [ 8, 16.5 ], weather: 'breeze' }, ways: [ 'troll', 'kite' ], baits: [ 'ballyhoo', 'mullet', 'squid' ], fight: { stamina: 1, runs: 1.25 },
		who: 'joe', tale: 'My uncle hooked a bluefin {at}, in a skiff, and it took him ten miles, stern first. Ten-Mile Solomon. He cut the line in the end and they were both glad of it. If you land that fish I\'ll shut the stand and come and look.',
		clue: { who: 'cleve', say: 'They come through {season}, {hours}, {weather}: they like it lumpy. {Bait}, {way}. The hundred-and-thirty, a chair, and a mate to back her down on it. It\'ll run. Then it\'ll run again. Let it. Joe\'s uncle didn\'t.' } },
};
// the golden crab's, for a game that has one (stream CRAB: docs/m22/crab.md)
if ( FISH.goldenCrab ) LEGENDS.goldenCrab = { name: 'The Lighthouse Keeper', kg: 2.5, set: 'offshore', boat: 'crabber', gear: { crabPots: 1 }, pays: 700,
	line: 'Pale as a candle, a third of a mile down in the dark, and in all that time not one visitor.',
	at: { x: 100, z: 2700, r: 260, say: 'on the mud down the canyon, due south of the bay' }, when: {}, ways: [ 'pot' ], baits: null, fight: null,
	who: 'cleve', tale: 'Crab. White one. {At}. Came up on the outside of a pot, had a look at the daylight, and let go. The Lighthouse Keeper.',
	clue: { who: 'joe', say: 'Any time of the year, any hour: it\'s all the same down there. It\'ll be {way}, on the mud and not the rock, and baited, and a day down at the least. I\'d put it in the window.' } };

// (in the fish table's order; `species` is a row's kind, and what everything's kept by)
export const LEGEND_IDS = FISH_IDS.filter( ( k ) => LEGENDS[ k ] );
for ( const k of LEGEND_IDS ) LEGENDS[ k ].species = k;
// how it fights, over its kind's own figures (CatchMinigame's own)
export function fightOf( id ) {

	const F = FISH[ id ], k = LEGENDS[ id ].fight || {};
	return { stamina: F.stamina * ( k.stamina || 1 ), runs: ( F.runs || 1 ) * ( k.runs || 1 ), fight: k.fight ?? F.fight, sounds: k.sounds ?? F.sounds };

}

export const legendCm = ( id ) => Math.round( fishLengthCm( id, LEGENDS[ id ].kg ) );

// what's paid when every one of a set's been told, and of all of them
export const SETS = {
	inshore: { name: 'Every legend inshore', short: 'Inshore', pays: 1000 },
	reef: { name: 'Every legend of the reef', short: 'The reef', pays: 1200 },
	offshore: { name: 'Every legend offshore', short: 'Offshore', pays: 3000 },
	all: { name: 'Every legend there is', short: 'All of them', pays: 5000 },
};
export const setOf = ( set ) => LEGEND_IDS.filter( ( k ) => set === 'all' || LEGENDS[ k ].set === set );

// ---- when it's about
// env: { T (island hours: Weather.islandTime), weather (Weather.weatherAt's) } -> the first of its wants that isn't so now ('season',
// 'hours', 'tide', 'moon', 'weather'), or null: it's about
export const CALM = 6.5, BREEZE = [ 9, 17 ], FRONT = 0.12, DARK = 0.3, BRIGHT = 0.7; // m/s; Weather's front; the moon's lit share
export function hoursIn( [ a, b ], hour ) {

	return a <= b ? hour >= a && hour <= b : hour >= a || hour <= b;

}

const wx = {
	calm: ( w ) => w.wind <= CALM && w.rain < 0.3,
	breeze: ( w ) => w.wind >= BREEZE[ 0 ] && w.wind <= BREEZE[ 1 ],
	front: ( w ) => w.front >= FRONT,
	surf: ( w ) => w.north >= NORTH.day,
};
export function wants( id, { T, weather } ) {

	const W = LEGENDS[ id ].when, hour = ( ( T % 24 ) + 24 ) % 24;
	// (one over midnight belongs to the evening it began on)
	const T0 = W.hours && W.hours[ 0 ] > W.hours[ 1 ] && hour <= W.hours[ 1 ] ? T - 12 : T;
	if ( W.season && ! W.season.includes( seasonAt( T0 ).id ) ) return 'season';
	if ( closedOn( id, yearDay( T ) ) ) return 'season';
	if ( W.hours && ! hoursIn( W.hours, hour ) ) return 'hours';
	if ( W.moon && ( ( l ) => ( W.moon === 'dark' ? l > DARK : l < BRIGHT ) )( moonAt( T ).lit ) ) return 'moon';
	if ( W.tide && tideState( T ).flood !== ( W.tide === 'flood' ) ) return 'tide';
	if ( W.weather && ( ! weather || ! wx[ W.weather ]( weather ) ) ) return 'weather';
	return null;

}

export const inWater = ( id, x, z, more = 0 ) => Math.hypot( x - LEGENDS[ id ].at.x, z - LEGENDS[ id ].at.z ) <= LEGENDS[ id ].at.r + more;
// fished this way, on this bait (null: the frozen shrimp)
export const byWay = ( id, way ) => LEGENDS[ id ].ways.includes( way );
export const onBait = ( id, bait ) => ! LEGENDS[ id ].baits || LEGENDS[ id ].baits.includes( bait || 'shrimp' );

// ---- how it's told
const list = ( a, or = 'or' ) => ( a.length < 2 ? a.join( '' ) : `${ a.slice( 0, - 1 ).join( ', ' ) } ${ or } ${ a[ a.length - 1 ] }` );
const upper = ( t ) => t.charAt( 0 ).toUpperCase() + t.slice( 1 );
// its name inside a sentence: 'the Landlady', 'Mr Grumbles'
export const nameIn = ( id ) => LEGENDS[ id ].name.replace( /^The /, 'the ' );
const BAIT_SAID = { shrimp: 'shrimp', silverside: 'a live silverside', sergeant: 'a live sergeant major', grunt: 'a live grunt', mullet: 'a live mullet', cutMullet: 'cut mullet', ballyhoo: 'ballyhoo', squid: 'squid', jig: 'a jig', plug: 'a plug', skirt: 'a trolling skirt',
	liveShrimp: 'live shrimp', sardine: 'a sardine', conch: 'cut conch', hermitCrab: 'a live hermit crab', flyShrimp: 'a shrimp fly', flyCrab: 'a crab fly', flyTarpon: 'a tarpon fly' };
const WAY_SAID = { float: 'under a float', bottom: 'on a sinker, right on the bottom', troll: 'towed behind the boat', kite: 'hung from a kite', drop: 'down on the electric reel', fly: 'on the fly rod', net: 'with the cast net', spear: 'the speargun', hand: 'by hand', trap: 'a baited trap', pot: 'in a crab pot' };
const TIDE_SAID = { flood: 'on the flood', ebb: 'on the ebb' };
const MOON_SAID = { dark: 'with the moon dark or near it', full: 'with the moon full or near it' };
const WEATHER_SAID = { calm: 'on a still day', breeze: 'in a stiff breeze', front: 'with a blow on its way', surf: 'with a sea running on the north shore' };
// one of what a row says: 'at', 'way', 'bait', 'season', 'hours', 'tide', 'moon', 'weather'
export function said( id, what, locale ) {

	const R = LEGENDS[ id ], W = R.when;
	switch ( what ) {

		case 'at': return R.at.say;
		case 'way': return list( R.ways.map( ( w ) => WAY_SAID[ w ] ) );
		case 'way1': return WAY_SAID[ R.ways[ 0 ] ];
		case 'way2': return WAY_SAID[ R.ways[ 1 ] ];
		case 'bait': return R.baits ? list( R.baits.map( ( b ) => BAIT_SAID[ b ] ) ) : 'any bait';
		case 'season': return W.season ? `in ${ list( W.season, 'and' ) }` : 'any time of the year';
		case 'hours': return W.hours ? `from ${ timeText( W.hours[ 0 ], locale, 30 ) } to ${ timeText( W.hours[ 1 ], locale, 30 ) }` : 'at any hour';
		case 'tide': return W.tide ? TIDE_SAID[ W.tide ] : '';
		case 'moon': return W.moon ? MOON_SAID[ W.moon ] : '';
		default: return W.weather ? WEATHER_SAID[ W.weather ] : '';

	}

}

// a line of the row's with its own facts put in ({Hours}: at the start of a sentence)
export const told = ( id, text, locale ) => text.replace( /\{(\w+)\}/g, ( m, k ) => ( k[ 0 ] < 'a' ? upper( said( id, k.toLowerCase(), locale ) ) : said( id, k, locale ) ) );
export const taleOf = ( id, locale ) => told( id, LEGENDS[ id ].tale, locale );
export const clueOf = ( id, locale ) => told( id, LEGENDS[ id ].clue.say || LEGENDS[ id ].clue.sign, locale );
// a row's facts for its page: what the clue tells
export const FACTS = [ [ 'season', 'When' ], [ 'hours', 'Hours' ], [ 'tide', 'Tide' ], [ 'moon', 'Moon' ], [ 'weather', 'Weather' ], [ 'bait', 'Takes' ], [ 'way', 'How' ] ];
export const factsOf = ( id, locale ) => FACTS.filter( ( [ k ] ) => ( k === 'bait' ? !! LEGENDS[ id ].baits : k === 'way' || LEGENDS[ id ].when[ k ] ) ).map( ( [ k, label ] ) => ( { k, label, text: upper( said( id, k, locale ) ) } ) );

// ---- who can be told of it
// can you get there, and have you what'd land it? state: GameState (upgrades, fleet)
// ((M22) the crab boat goes as far as any; what's hers alone is by her pots: the gear)
const REACH = { foot: 0, kayak: 1, console: 2, lobster: 3, sportfisher: 4, crabber: 4 };
export function canReach( id, state ) {

	const R = LEGENDS[ id ], fleet = Object.keys( state.fleet || {} );
	if ( Math.max( 0, ...fleet.map( ( b ) => REACH[ b ] || 0 ) ) < REACH[ R.boat ] ) return false;
	// (gear that's fitted to a boat, traps, pots, a chair, wants that boat in your fleet)
	return Object.entries( R.gear ).every( ( [ k, lv ] ) => ( state.upgrades[ k ] | 0 ) >= lv && ( ! UPGRADES[ k ].on || fleet.includes( UPGRADES[ k ].on ) ) );

}

export const OPEN = 4; // rumours on the go at once
// what's kept of the hunt (GameState.legends): on: { id: { by, day (when you were told), clue (the day you had the second of it),
// right (s it's been fished for just as it should be), rest (island time it's back at, after you lost it), lost: { n, how, day },
// seen } }, an unheard one's only right, rest and lost; done: { id: { kg, cm, day, place, x, z, method, kept, paid } }; sets: { id: true }
export const newHunt = () => ( { on: {}, done: {}, sets: {} } );
export const heard = ( H, id ) => !! ( H.on[ id ] && H.on[ id ].by );
export const openOnes = ( H ) => LEGEND_IDS.filter( ( k ) => heard( H, k ) && ! H.done[ k ] );

// the next one `who` has to tell you of (null: none, or you've enough on), the least of theirs you've still to hear: what's paid is how
// hard it is. yd: a closed kind's, or one whose season's most of a year off, waits its turn behind the rest
export function nextTale( H, who, state, T ) {

	if ( openOnes( H ).length >= OPEN ) return null;
	const far = ( id ) => {

		const S = LEGENDS[ id ].when.season, i = SEASONS.findIndex( ( s ) => s.id === seasonAt( T ).id );
		return ! S ? 0 : Math.min( ...S.map( ( s ) => ( SEASONS.findIndex( ( q ) => q.id === s ) - i + 4 ) % 4 ) );

	};
	const mine = LEGEND_IDS.filter( ( k ) => LEGENDS[ k ].who === who && ! heard( H, k ) && ! H.done[ k ] && canReach( k, state ) );
	return mine.sort( ( a, b ) => ( far( a ) > 1 ) - ( far( b ) > 1 ) || LEGENDS[ a ].pays - LEGENDS[ b ].pays )[ 0 ] || null;

}

// told: it's on your chart, and it has its page
export function hear( H, id, who, day ) {

	if ( heard( H, id ) || ! LEGENDS[ id ] ) return false;
	H.on[ id ] = { ...H.on[ id ], by: who, day };
	return true;

}

// the ones `who` can tell you more of, or (who null) that show themselves where you are
export const cluesOf = ( H, who ) => openOnes( H ).filter( ( k ) => H.on[ k ].clue === undefined && ( LEGENDS[ k ].clue.who || null ) === who );
export function learn( H, id, day ) {

	if ( ! heard( H, id ) || H.on[ id ].clue !== undefined ) return false;
	H.on[ id ].clue = day;
	return true;

}

// ---- meeting it
// How long it takes with everything right: each bite's it by how long the line's been in since the last (one in TAU s), and past MOST s
// of fishing just as it should be, kept from day to day, the next is. Someone who's heard nothing may still have it, a quarter as soon
export const TAU = 200, MOST = 420, STUMBLE = 4;
// (what's towed, hung from a kite or dropped deep gets a strike to a float's three or four, and most of the hour goes on what else takes
// it: each second of theirs counts for this many. With none, 15 minutes' trolling in the game itself didn't meet one)
export const SLOW = { troll: 2.5, kite: 2.5, drop: 2.5 };
export const REST = 14; // island hours it's off its water after you've lost it
export function meets( H, id, dt, rng = Math.random ) {

	const on = H.on[ id ] || ( H.on[ id ] = {} ), known = !! on.by;
	on.right = Math.min( MOST, ( on.right || 0 ) + dt / ( known ? 1 : STUMBLE ) );
	return ( known && on.right >= MOST ) || rng() < 1 - Math.exp( - dt / ( TAU * ( known ? 1 : STUMBLE ) ) );

}

export const resting = ( H, id, T ) => !! ( H.on[ id ] && H.on[ id ].rest > T );
// about now, and not yet had
export const about = ( H, id, env ) => ! H.done[ id ] && ! resting( H, id, env.T ) && wants( id, env ) === null;

// lost: how it's put in the log
export const LOST = {
	snapped: 'it broke the line', spooled: 'it took every metre of line you had', cut: 'it went through the leader', threw: 'it threw the hook', shook: 'it shook off at the side: too heavy to lift by hand',
	missed: 'it had the bait and you never struck', tore: 'it tore off the shaft', net: 'it burst through your net: too big for that one', slipped: 'it slipped back out of the net',
};
export function lose( H, id, how, T, day ) {

	const on = H.on[ id ] || ( H.on[ id ] = {} );
	on.lost = { n: ( on.lost ? on.lost.n : 0 ) + 1, how, day };
	// (it's remembered: half the wait next time. One that only had the bait off you hasn't gone anywhere)
	on.right = Math.max( on.right || 0, MOST / 2 );
	if ( how !== 'missed' ) on.rest = T + REST;

}

// had: { kg, cm, day, place, x, z, method, kept } -> true, once
export function land( H, id, info ) {

	if ( H.done[ id ] || ! LEGENDS[ id ] ) return false;
	H.done[ id ] = { kg: info.kg, cm: info.cm, day: info.day ?? null, place: info.place || null, x: Math.round( info.x || 0 ), z: Math.round( info.z || 0 ), method: info.method || 'rod', kept: !! info.kept, paid: false };
	return true;

}

// ---- what it pays
// whoever told you of it pays, and for one you met with no telling, whoever would have
export const payer = ( H, id ) => ( H.on[ id ] && H.on[ id ].by ) || LEGENDS[ id ].who;
export const owedBy = ( H, who ) => LEGEND_IDS.filter( ( k ) => H.done[ k ] && ! H.done[ k ].paid && payer( H, k ) === who );
// paid: marks it, and any set it finishes, and says how much, once -> { pays, sets: [ ids ] } or null. The caller puts the money in the same
// save (GameState.payLegend)
export function claim( H, id ) {

	const d = H.done[ id ];
	if ( ! d || d.paid ) return null;
	d.paid = true;
	const sets = Object.keys( SETS ).filter( ( s ) => ! H.sets[ s ] && setOf( s ).every( ( k ) => H.done[ k ] && H.done[ k ].paid ) );
	for ( const s of sets ) H.sets[ s ] = true;
	return { pays: LEGENDS[ id ].pays + sets.reduce( ( a, s ) => a + SETS[ s ].pays, 0 ), sets };

}

// the save's read back: a kind or a word that isn't known's left out, none made up
const int = ( v ) => ( Number.isInteger( v ) && v >= 0 ? v : null );
const TELLERS = new Set( [ 'toby', 'inez', 'ezra', 'cleve', 'joe', 'marta', 'pearl' ] );
export function cleanHunt( raw ) {

	const H = newHunt();
	if ( ! raw || typeof raw !== 'object' ) return H;
	for ( const [ k, v ] of Object.entries( raw.on && typeof raw.on === 'object' ? raw.on : {} ) ) {

		// (a kind this game hasn't got, a newer one's: kept as it is)
		if ( ! FISH[ k ] && v && typeof v === 'object' ) H.on[ k ] = v;
		if ( ! LEGENDS[ k ] || ! v || typeof v !== 'object' ) continue;
		const on = H.on[ k ] = {};
		if ( TELLERS.has( v.by ) ) {

			on.by = v.by;
			on.day = int( v.day ) ?? 0;
			if ( int( v.clue ) !== null ) on.clue = v.clue;
			if ( v.seen === true ) on.seen = true;

		}

		if ( Number.isFinite( v.right ) && v.right > 0 ) on.right = Math.min( MOST, v.right );
		if ( Number.isFinite( v.rest ) && v.rest > 0 ) on.rest = v.rest;
		if ( v.lost && int( v.lost.n ) && LOST[ v.lost.how ] ) on.lost = { n: v.lost.n, how: v.lost.how, day: int( v.lost.day ) };

	}

	for ( const [ k, v ] of Object.entries( raw.done && typeof raw.done === 'object' ? raw.done : {} ) ) {

		if ( ! FISH[ k ] && v && typeof v === 'object' ) H.done[ k ] = v;
		if ( ! LEGENDS[ k ] || ! v || ! ( v.kg > 0 ) ) continue;
		H.done[ k ] = { kg: v.kg, cm: v.cm > 0 ? v.cm : legendCm( k ), day: int( v.day ), place: PLACES[ v.place ] ? v.place : null, x: Number.isFinite( v.x ) ? v.x : LEGENDS[ k ].at.x, z: Number.isFinite( v.z ) ? v.z : LEGENDS[ k ].at.z,
			method: typeof v.method === 'string' ? v.method : 'rod', kept: v.kept === true, paid: v.paid === true };

	}

	for ( const s in SETS ) if ( raw.sets && raw.sets[ s ] === true ) H.sets[ s ] = true;
	return H;

}

// what'd get you to one you've heard of, that you haven't (its page): [ 'bait' ], if you've none of what it takes
export const baitless = ( id, state ) => !! LEGENDS[ id ].baits && ! LEGENDS[ id ].baits.some( ( b ) => b === 'shrimp' || ( BAITS[ b ] && onHand( b, state ) ) );
