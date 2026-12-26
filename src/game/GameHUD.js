import { FISH, CARAPACE, fishLengthCm } from './FishTable.js';
import { UPGRADES, nextLevel, fuelOf, fuelPrice } from './Gear.js';
import { FRESH_H, iceHeld, boxBars, iceSaid } from './Seaworthy.js';
import { FLEET_CSS, fleetRows, bindFleet, martaSays } from './fleet/FleetPanel.js';
import { BAIT, baitCovers, baitedAboard, ownedTraps } from './Traps.js';
import { BAIT as POT_BAIT, baitCovers as potCovers, ownedPots } from './Crab.js';
import { BAITS, BAIT_IDS, chunksOf } from './Bait.js';
import { LOOKS, LOOK_NAMES } from '../together/Avatar.js';
import { NIGHT_BOX, biteHint, orderTerms, orderPlace } from './Orders.js';
import { trophyNote, trophyRows, slamRows, slamNote, slamTold, slamToday, slamDay, SLAMS } from './Trophies.js';
import { LEGENDS } from './Legends.js';
import { lifeList, lifeCount, whenWhere, KINDS } from './LifeList.js';
import { classLabel, classKg } from './LineClass.js';
import { WEEK_MUL, delivered, filled, mineOf, shareOf, weekEnds } from './WeekOrder.js';
import { timeText } from './IslandClock.js';
import { runSaid, shutSaid } from './Season.js';
import { LB, IN, GAL, lb, pounds, inches, feet, farOff, gallons, lbOz, feetInches } from './Units.js';
import { PLACES, FAR_PLACES, placeName, farName } from './Places.js';
import { FINDS, messageOf } from './Beachcomb.js';
import { shellTab, bindShellTab, shellShopRow, stepShell, SHELL_CSS } from './ShellCase.js';
import { shellsHave } from './Shells.js';
import { CAMP } from './FishCamp.js';
import { NAMES, MAX_MARKS, legTo, magnetic, namedAs } from './Chart.js';
import { tidesOf, tideText } from '../world/shore/Tide.js';
import { LEFT, RIGHT, CHECK, CROSS, STAR, EM_DASH, OPEN_QUOTE, CLOSE_QUOTE, DOT, RING } from '../core/Glyphs.js';
import { ChartMap, CHART_MAP_CSS } from './ChartMap.js';
import { sightState, sightText } from './SpearSights.js';

// (other players' names, into HTML)
const escape = ( t ) => String( t ).replace( /[&<>"']/g, ( c ) => ( { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } )[ c ] );
// a row of the cooler or Joe's stand: a name over its details, then what's on the right
const item = ( name, meta, ...right ) => `<div class="gm-item"><span class="gm-item-main"><span class="gm-item-name">${ name }</span><span class="gm-item-meta">${ meta }</span></span>${ right.join( '' ) }</div>`;
// ((M17) the life list's: one still to get, its name dimmed, what to look for under it)
const leftItem = ( name, meta ) => `<div class="gm-item is-left"><span class="gm-item-main"><span class="gm-item-name">${ name }</span><span class="gm-item-meta">${ meta }</span></span></div>`;
// (Salt Life) price: what it fetches here (a wanted fish: the order's price); wanted: on today's list
// ((M22) n: a lot of them, a crab pot's: the biggest's size, and what they weigh together)
const fishItem = ( f, button, price = f.value, wanted = false ) => item( `${ f.legend ? `${ LEGENDS[ f.species ].name }<small>${ FISH[ f.species ].name }</small>` : FISH[ f.species ].name }${ f.n > 1 ? ` x ${ f.n }` : '' }${ f.record ? '<small>record</small>' : '' }${ wanted ? '<small class="is-wanted">wanted</small>' : '' }`,
	`${ f.n > 1 ? 'to ' : '' }${ sizeOf( f.species, f.cm ?? fishLengthCm( f.species, f.kg ) ) } · ${ lb( f.kg ) }${ { spear: ' · speared', net: ' · netted', hand: ' · by hand', pot: ' · potted' }[ f.method ] || '' }${ f.w > FRESH_H ? ' · <span class="is-going">going soft</span>' : '' }`, `<span class="gm-item-val">${ cash( price ) }</span>`, button );
// ((M22) in thousands, as your purse has it, now one fish can be worth five figures: '$29,508')
const cash = ( n ) => `$${ n.toLocaleString( 'en-US' ) }`;
// (Salt Life) why the net's catch went back (GameState.addHaul)
const BACK = { protected: 'protected', notNet: 'not bait', full: 'no room in the cooler', bucket: 'the bucket\'s full' };
const upper = ( t ) => t.charAt( 0 ).toUpperCase() + t.slice( 1 );
// ((v2.3.0) the box your catch goes in, as said: 'the hold', or riding along, 'Jeremy's hold')
const boxIn = ( b ) => ( b.whose ? `${ escape( b.whose ) }'s ${ b.word }` : `the ${ b.word }` );
// ((M22) one too big for your box, even empty (a giant bluefin): what would take it, if anything does)
const bigBoxFor = ( kg, b, boat ) => {

	const cap = UPGRADES.sfFishBox.levels[ 1 ].holdKg;
	return b.whose || b.cap >= cap || kg > cap * 0.95 ? '' : boat === 'sportfisher' ? ' · Marta\'s big fish box would take it' : ' · it wants the sportfisher\'s big fish box';

};
// (and the others' fish in it: "Jeremy's 3 fish, 420 lb")
const othersIn = ( b ) => ( b.by || [] ).map( ( o ) => `${ escape( o.name ) }'s ${ o.n } fish, ${ pounds( o.kg ) } lb` ).join( ' · ' );
// ((v2.4.1) the box's bars: pounds in thousands as your money is, "13 / 1,287 lb"; a bar's width)
const lbs = ( kg ) => ( kg * LB < 10 ? pounds( kg ) : Math.round( kg * LB ).toLocaleString( 'en-US' ) );
// ((v2.4.1) and as the Fish hold panel says them: "13 of 1,287 lb of room for fish")
const roomSaid = ( k ) => `${ lbs( k.fish ) } of ${ lbs( k.room ) } lb of room for fish`;
const barW = ( f ) => `${ ( Math.max( 0, Math.min( 1, f ) ) * 100 ).toFixed( 1 ) }%`;
// (Salt Life) a spiny lobster's carapace (the gauge's measure), of its total length (cm), in inches;
// a catch's size as it's told (a lobster by its carapace)
const carapaceIn = ( cm ) => cm * CARAPACE / IN;
const sizeOf = ( species, cm ) => species === 'lobster' ? `${ carapaceIn( cm ).toFixed( 1 ) } in carapace` : FISH[ species ].pot ? `${ inches( cm ) } across` : inches( cm ); // ((M22) a crab by its shell's width)

// DOM for the fishing game, in the look of the rest of the HUD (ui/game-ui.css tokens, .tw-glass):
//   top right     purse and cooler / hold load
//   bottom centre the fight: line tension with its safe band, the fish's stamina, line out
//   centre        "!" when a fish takes the bait
//   panels        inventory (I / Tab) and the fish stand's offer
//   catch card    full screen: the world dims and blurs, the fish lies side-on in its own studio light
//                 (FishPortrait) with the species above and length, weight, value, record below
const CSS = /* css */`
.gm-purse { position: absolute; top: calc(var(--tw-edge) + var(--portal-safe-top, 0px)); right: var(--tw-edge); display: flex; flex-direction: column; align-items: stretch;
	padding: var(--tw-2) var(--tw-4); border-radius: var(--tw-r-lg); font: 500 var(--tw-fs-lg) var(--tw-font); color: var(--tw-ink); pointer-events: none;
	transition: transform var(--tw-med) var(--tw-ease), right var(--tw-slow) var(--tw-ease), opacity 300ms var(--tw-ease); }
/* (M16) one panel: the time and your money; ((v2.4.1) under them the box: its room for fish and how long its ice keeps
   them;) under them aboard, the boat's: fuel, hull, bilge, finder and the way home */
.gm-purse-top, .gm-purse-box, .gm-purse-boat { display: flex; flex-wrap: wrap; gap: var(--tw-1) var(--tw-3); align-items: center; justify-content: flex-end; }
.gm-purse-box { margin-top: var(--tw-1); }
.gm-purse-boat { max-width: calc(620 * var(--tw-u)); margin-top: var(--tw-2); padding-top: var(--tw-2); border-top: 1px solid var(--tw-line); }
.gm-purse-boat:not(:has(.is-on)) { display: none; }
.gm-fuel-bar { position: relative; overflow: visible; }
.gm-fuel-tick { display: none; position: absolute; top: -3px; bottom: -3px; width: 2px; margin-left: -1px; background: #fff; box-shadow: 0 0 2px rgba(0,0,0,0.7); }
.gm-fuel-tick.is-on { display: block; }
.gm-fuel-state { font-style: normal; font-weight: 700; }
.gm-fuel-state.is-ok { color: #8fdc8a; } .gm-fuel-state.is-tight { color: #f2c14e; } .gm-fuel-state.is-short { color: #ff7a6a; }
.tw-root[data-panel='open'] .gm-purse { right: calc(var(--tw-panel-w) + 2 * var(--tw-3)); }
.tw-root.is-photo .gm-panel { display: none; }
.gm-purse.is-bump { animation: gm-bump 420ms var(--tw-ease); }
@keyframes gm-bump { 30% { transform: scale(1.08); } }
.gm-money { font-family: var(--tw-mono); color: var(--tw-sun); font-weight: 600; }
.gm-cooler { display: flex; align-items: center; gap: var(--tw-2); color: var(--tw-ink-2); font-size: var(--tw-fs-md); }
.gm-cooler-kg { white-space: nowrap; }
.gm-cooler-bar { width: calc(64 * var(--tw-u)); height: calc(5 * var(--tw-u)); border-radius: 99px; background: var(--tw-fill-2); overflow: hidden; }
.gm-cooler-bar > span { display: block; height: 100%; width: 0; background: var(--tw-aqua); border-radius: inherit; transition: width var(--tw-med) var(--tw-ease); }
.gm-cooler.is-full .gm-cooler-bar > span { background: var(--tw-coral); }
.gm-ice:not(.is-on) { display: none; }
.gm-spare { display: block; margin-top: 2px; }
.gm-ice-bar > span { background: #a8dcf0; }
.gm-ice.is-low .gm-ice-bar > span { background: var(--tw-coral); }
.gm-fight { position: absolute; left: 50%; bottom: calc(max(calc(72 * var(--tw-u)), 13vh) + calc(58 * var(--tw-u))); transform: translateX(-50%);
	width: calc(360 * var(--tw-u)); padding: var(--tw-3) var(--tw-4); border-radius: var(--tw-r-lg); font: 500 var(--tw-fs-md) var(--tw-font); color: var(--tw-ink);
	opacity: 0; transition: opacity var(--tw-med) var(--tw-ease); pointer-events: none; }
.gm-fight.is-on { opacity: 1; }
.gm-fight-head { display: flex; justify-content: space-between; margin-bottom: var(--tw-2); }
.gm-fight-call { font-weight: 600; letter-spacing: 0.02em; }
.gm-fight-call.is-warn { color: var(--tw-coral); }
.gm-fight-call.is-good { color: var(--tw-aqua); }
.gm-fight-dist { font-family: var(--tw-mono); color: var(--tw-ink-2); }
.gm-tension { position: relative; height: calc(12 * var(--tw-u)); border-radius: 99px; background: var(--tw-fill-2); overflow: hidden; }
.gm-band { position: absolute; top: 0; bottom: 0; background: rgba(var(--tw-aqua-rgb), 0.28); border-left: 1px solid rgba(var(--tw-aqua-rgb), 0.6); border-right: 1px solid rgba(var(--tw-aqua-rgb), 0.6); }
.gm-danger { position: absolute; top: 0; bottom: 0; right: 0; width: 8%; background: rgba(255, 122, 133, 0.35); }
.gm-needle { position: absolute; top: -2px; bottom: -2px; width: 3px; margin-left: -1.5px; border-radius: 2px; background: var(--tw-ink); box-shadow: 0 0 8px rgba(255,255,255,0.6); }
.gm-needle.is-hot { background: var(--tw-coral); box-shadow: 0 0 10px var(--tw-coral); }
.gm-stamina { margin-top: var(--tw-2); display: flex; align-items: center; gap: var(--tw-2); color: var(--tw-ink-3); font-size: var(--tw-fs-sm); }
.gm-stamina-bar { flex: 1; height: calc(4 * var(--tw-u)); border-radius: 99px; background: var(--tw-fill-2); overflow: hidden; }
.gm-stamina-bar > span { display: block; height: 100%; background: var(--tw-sun); }
.gm-bite { position: absolute; left: 50%; top: 42%; transform: translate(-50%, -50%) scale(0.6); font: 800 calc(56 * var(--tw-u)) var(--tw-font);
	color: var(--tw-sun); text-shadow: 0 0 18px rgba(var(--tw-sun-rgb), 0.8), 0 2px 4px rgba(0,0,0,0.5); opacity: 0; pointer-events: none;
	transition: opacity 120ms, transform 200ms var(--tw-ease); }
.gm-bite.is-on { opacity: 1; transform: translate(-50%, -50%) scale(1); }
.gm-cast { position: absolute; left: 50%; top: 58%; transform: translateX(-50%); width: calc(140 * var(--tw-u)); height: calc(5 * var(--tw-u));
	border-radius: 99px; background: var(--tw-fill-2); overflow: hidden; opacity: 0; transition: opacity var(--tw-fast); pointer-events: none; }
.gm-cast.is-on { opacity: 1; }
.gm-cast > span { display: block; height: 100%; width: 0; background: linear-gradient(90deg, var(--tw-aqua), var(--tw-sun)); }
/* (Salt Life) the cast net's wind-up: the needle swings across, the moment that spins it fully open is
   the band (it lights while the needle's in it); held past it, the arms tire (coral) */
.gm-netwind { position: absolute; left: 50%; top: 58%; transform: translateX(-50%); width: calc(170 * var(--tw-u)); height: calc(7 * var(--tw-u));
	border-radius: 99px; background: var(--tw-fill-2); opacity: 0; transition: opacity var(--tw-fast); pointer-events: none; }
.gm-netwind.is-on { opacity: 1; }
.gm-netwind > i { position: absolute; top: 0; bottom: 0; border-radius: 99px; background: rgba(var(--tw-aqua-rgb), 0.3); box-shadow: inset 0 0 0 1px rgba(var(--tw-aqua-rgb), 0.65);
	transition: background var(--tw-fast), box-shadow var(--tw-fast); }
.gm-netwind.is-sweet > i { background: rgba(var(--tw-aqua-rgb), 0.85); box-shadow: 0 0 14px rgba(var(--tw-aqua-rgb), 0.85); }
.gm-netwind > b { position: absolute; top: -4px; bottom: -4px; width: 3px; margin-left: -1.5px; border-radius: 2px; background: var(--tw-ink); box-shadow: 0 0 6px rgba(255,255,255,0.5); }
.gm-netwind.is-tired > b { background: var(--tw-coral); box-shadow: 0 0 8px var(--tw-coral); }
/* (Salt Life) what the cast net brought up: a card over the prompt for a few seconds */
.gm-haul { position: absolute; left: 50%; bottom: calc(max(calc(72 * var(--tw-u)), 13vh) + calc(58 * var(--tw-u))); transform: translate(-50%, 10px);
	min-width: calc(280 * var(--tw-u)); max-width: min(92vw, calc(420 * var(--tw-u))); padding: var(--tw-3) var(--tw-4); border-radius: var(--tw-r-lg);
	font: 500 var(--tw-fs-md) var(--tw-font); color: var(--tw-ink); pointer-events: none; opacity: 0;
	transition: opacity var(--tw-med) var(--tw-ease), transform var(--tw-slow) var(--tw-ease); }
.gm-haul.is-on { opacity: 1; transform: translate(-50%, 0); }
.gm-haul-h { display: flex; justify-content: space-between; align-items: baseline; gap: var(--tw-3); margin-bottom: var(--tw-1); }
.gm-haul-h b { font-weight: 600; }
.gm-haul-h small { color: var(--tw-ink-3); font-size: var(--tw-fs-sm); }
.gm-haul-row { display: grid; grid-template-columns: calc(26 * var(--tw-u)) minmax(0, 1fr) auto; gap: var(--tw-2); align-items: baseline; padding: 2px 0; }
.gm-haul-row > b { font: 600 var(--tw-fs-md) var(--tw-mono); color: var(--tw-aqua); text-align: right; }
.gm-haul-row > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gm-haul-row > em { font-style: normal; color: var(--tw-ink-3); font-size: var(--tw-fs-sm); white-space: nowrap; }
.gm-haul-row.is-cooler > b { color: var(--tw-sun); }
.gm-haul-row.is-back { color: var(--tw-ink-3); }
.gm-haul-row.is-back > b { color: var(--tw-ink-3); }
.gm-haul-tags { display: flex; flex-wrap: wrap; gap: var(--tw-1); margin-top: var(--tw-2); }
.gm-haul-tags span { padding: 1px var(--tw-2); border-radius: 999px; font-size: var(--tw-fs-xs); font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; }
.gm-haul-tags .is-new { color: #062420; background: #6fd6c6; }
.gm-haul-tags .is-record { color: #2a1604; background: #e7bd68; }
.gm-btns { display: inline-flex; gap: var(--tw-1); }
.gm-dot { position: absolute; left: 50%; top: 50%; width: 4px; height: 4px; margin: -2px; border-radius: 50%; background: rgba(255,255,255,0.7); box-shadow: 0 0 3px rgba(0,0,0,0.6); opacity: 0; pointer-events: none; }
.gm-dot.is-on { opacity: 1; }
/* (M22) the speargun's sights about the dot, on a fish: each state a shape of its own (SpearSights.sightState). Close: a small whole
   ring; in reach: a wider one in four arcs; a long shot: four ticks, wide; too far: a ring of dots; something in the way: the ring
   barred; not to be taken: crossed */
.gm-sight { position: absolute; left: 50%; top: 50%; width: 64px; height: 64px; margin: -32px; pointer-events: none; opacity: 0; transition: opacity var(--tw-fast);
	fill: none; stroke: rgba(255,255,255,0.82); stroke-width: 1.6; stroke-linecap: round; filter: drop-shadow(0 0 1.5px rgba(0,0,0,0.75)); }
.gm-sight.is-on { opacity: 1; }
.gm-sight > * { display: none; }
.gm-sight.is-close .s-close, .gm-sight.is-good .s-good, .gm-sight.is-long .s-long, .gm-sight.is-out .s-out, .gm-sight.is-wall .s-wall, .gm-sight.is-no .s-no { display: inline; }
.gm-sight.is-no { stroke: var(--tw-coral); }
.gm-sight.is-long, .gm-sight.is-out { stroke: rgba(255,255,255,0.6); }
.gm-panel { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -48%); width: calc(420 * var(--tw-u)); max-height: 70vh; display: flex; flex-direction: column;
	padding: var(--tw-4) var(--tw-5); border-radius: var(--tw-r-lg); font: 500 var(--tw-fs-md) var(--tw-font); color: var(--tw-ink);
	opacity: 0; pointer-events: none; transition: opacity var(--tw-med) var(--tw-ease), transform var(--tw-slow) var(--tw-ease); }
.gm-panel.is-open { opacity: 1; pointer-events: auto; transform: translate(-50%, -50%); }
.gm-panel h2 { margin: 0 0 var(--tw-1); font-size: calc(17 * var(--tw-u)); font-weight: 600; }
.gm-panel p.gm-sub { margin: 0 0 var(--tw-3); color: var(--tw-ink-3); font-size: var(--tw-fs-sm); }
.gm-list { overflow: auto; min-height: 0; overscroll-behavior: contain; margin: 0 calc(-1 * var(--tw-2)); padding: 0 var(--tw-2); }
.gm-panel > :not(.gm-list) { flex: none; }
.gm-empty { color: var(--tw-ink-3); padding: var(--tw-4) 0; text-align: center; }
.gm-note-text { margin: var(--tw-2) 0 var(--tw-3); font-style: italic; line-height: 1.5; color: var(--tw-ink); }
.gm-foot { display: flex; justify-content: space-between; align-items: center; margin-top: var(--tw-3); gap: var(--tw-3); }
.gm-foot .gm-btn { flex: none; white-space: nowrap; }
/* ((M22) a villager's panel: what they say, and what you can ask) */
.gm-say { margin: 0 0 var(--tw-3); font-size: var(--tw-fs-lg); line-height: 1.4; min-height: 4.2em; }
@media (min-width: 900px) and (min-height: 501px) { .gm-panel:has(.gm-say) { left: max(calc(210 * var(--tw-u) + var(--gm-l, var(--tw-edge))), calc(50% - 270 * var(--tw-u))); } } /* (to one side of whoever's talking) */
.gm-say-act { margin: 0 0 var(--tw-3); }
.gm-asks { display: grid; gap: var(--tw-1); }
/* (M22) the legends: a page of each in the log, and the talk at a stall */
.gm-legends .gm-item { align-items: flex-start; }
.gm-legends .gm-item-meta b { color: var(--tw-ink-2); font-weight: 700; }
.gm-legends .gm-item-meta em { font-style: italic; }
.gm-legend-talk .gm-say { margin: 0 0 var(--tw-2); }
.gm-legend-talk .gm-say-act { margin-bottom: var(--tw-2); }
.gm-asks .gm-btn { text-align: left; border-radius: var(--tw-r-md); }
.gm-asks .gm-btn.is-asked { color: var(--tw-aqua); }
.gm-asks .gm-btn:focus { outline: 2px solid var(--tw-aqua); outline-offset: 1px; }
.gm-btn { font: 600 var(--tw-fs-md) var(--tw-font); color: #0b1418; background: var(--tw-aqua); border: 0; border-radius: 999px; padding: var(--tw-2) var(--tw-4); cursor: pointer; }
.gm-btn[disabled] { opacity: 0.4; cursor: default; }
.gm-btn.is-ghost { background: var(--tw-fill-2); color: var(--tw-ink); }
.gm-mini { font: 500 var(--tw-fs-sm) var(--tw-font); color: var(--tw-ink-2); background: var(--tw-fill); border: 1px solid var(--tw-line); border-radius: 999px; padding: 2px var(--tw-2); cursor: pointer; }
.gm-mini.is-on { color: #0b1418; background: var(--tw-aqua); border-color: transparent; }
/* (Salt Life) the cooler's tabs (the fish in it, your log, the island's records, your islander), and
   the rows of the cooler and Joe's stand: a fish's name over its numbers, its value and a button */
.gm-tabs { display: flex; flex-wrap: wrap; gap: 2px; padding: 3px; margin: 0 0 var(--tw-2); border-radius: calc(16 * var(--tw-u)); background: var(--tw-fill); border: 1px solid var(--tw-line); }
.gm-tab { flex: 1 1 auto; white-space: nowrap; display: inline-flex; align-items: center; justify-content: center; gap: 0.35em; padding: var(--tw-1) calc(5 * var(--tw-u));
	font: 600 var(--tw-fs-sm) var(--tw-font); color: var(--tw-ink-2); background: none; border: 0; border-radius: 999px; white-space: nowrap; cursor: pointer; }
.gm-tab small { font: 500 0.92em var(--tw-mono); color: var(--tw-ink-3); }
.gm-tab.is-on { color: #0b1418; background: var(--tw-aqua); }
.gm-tab.is-on small { color: rgba(11, 20, 24, 0.62); }
.gm-tabs-keys { position: absolute; top: var(--tw-4); right: var(--tw-4); color: var(--tw-ink-3); font-size: var(--tw-fs-xs); white-space: nowrap; }
.gm-item { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: var(--tw-3); align-items: center; padding: var(--tw-2) 0; border-bottom: 1px solid var(--tw-line); }
.gm-item:last-child { border-bottom: 0; }
.gm-item-main { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.gm-item-name { color: var(--tw-ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gm-item-name small { color: var(--tw-aqua); margin-left: var(--tw-1); }
.gm-item-meta { color: var(--tw-ink-3); font-size: var(--tw-fs-sm); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gm-item-meta b { color: var(--tw-aqua); font-weight: 600; }
.gm-item-val { font-family: var(--tw-mono); color: var(--tw-sun); }
.gm-item-num { font-family: var(--tw-mono); font-size: var(--tw-fs-sm); color: var(--tw-ink-2); white-space: nowrap; text-align: right; }
.gm-looks { display: grid; grid-template-columns: 1fr 1fr; gap: var(--tw-2); padding: var(--tw-1) 0; }
.gm-look { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; padding: var(--tw-2) var(--tw-3); text-align: left; cursor: pointer;
	font: 500 var(--tw-fs-sm) var(--tw-font); color: var(--tw-ink-2); background: var(--tw-fill); border: 1px solid var(--tw-line-2); border-radius: var(--tw-r-md); }
.gm-look b { font-size: var(--tw-fs-md); font-weight: 600; color: var(--tw-ink); }
.gm-look.is-on { background: rgba(var(--tw-aqua-rgb), 0.14); border-color: var(--tw-aqua); box-shadow: inset 0 0 0 1px var(--tw-aqua); }
.gm-look.is-on b::after { content: ' \\2713'; color: var(--tw-aqua); }
/* short screens (phones on their side): a panel's title and what's under it on one line, less padding */
@media (max-height: 500px) {
	.gm-panel { padding: var(--tw-3) var(--tw-4); }
	.gm-head { display: flex; flex-wrap: wrap; align-items: baseline; column-gap: var(--tw-3); margin-bottom: var(--tw-2); }
	.gm-head h2, .gm-head p.gm-sub { margin: 0; }
	.gm-foot { margin-top: var(--tw-2); }
}
/* a panel up: the first hint about the controls steps aside */
html:has(.gm-panel.is-open) .hud-hint { visibility: hidden; }
.gm-gauge { display: none; align-items: center; gap: var(--tw-2); color: var(--tw-ink-2); font-size: var(--tw-fs-md); }
.gm-gauge.is-on { display: flex; }
.gm-gauge b { font-family: var(--tw-mono); font-weight: 500; color: var(--tw-ink); }
.gm-fuel-bar > span { background: var(--tw-sun); }
.gm-fuel.is-low .gm-fuel-bar > span { background: var(--tw-coral); }
/* (M10) the boat's hull once it's worn (what's left of it), and the water in her bilge (up to the engine);
   it pulses as the water nears the engine, as the breath does */
.gm-hull-bar > span { background: var(--tw-ink-2); }
.gm-hull.is-low .gm-hull-bar > span { background: var(--tw-coral); }
.gm-bilge-bar > span { background: var(--tw-aqua); }
.gm-batt-bar > span { background: #8fdc8a; }
.gm-batt.is-low .gm-batt-bar > span { background: var(--tw-coral); }
.gm-bilge.is-low .gm-bilge-bar > span { background: var(--tw-coral); }
.gm-bilge.is-low { animation: gm-breath-pulse 0.9s ease-in-out infinite; }
.gm-sonar-dots { letter-spacing: 1px; color: var(--tw-aqua); }
.is-going { color: var(--tw-coral); }
/* (Salt Life) the held breath under water; what's under the speargun's sights; the edges of sight
   closing in as the breath runs out (dark when you black out) */
.gm-breath-bar > span { background: var(--tw-aqua); }
.gm-breath.is-low .gm-breath-bar > span { background: var(--tw-coral); }
.gm-breath.is-low { animation: gm-breath-pulse 0.9s ease-in-out infinite; }
@keyframes gm-breath-pulse { 50% { opacity: 0.55; } }
.gm-aim { position: absolute; left: 50%; top: calc(50% + 24px); transform: translateX(-50%); padding: 2px var(--tw-2); border-radius: 999px;
	font: 600 var(--tw-fs-sm) var(--tw-font); color: var(--tw-ink); background: rgba(6, 16, 24, 0.5); white-space: nowrap; pointer-events: none;
	opacity: 0; transition: opacity var(--tw-fast); }
.gm-aim.is-on { opacity: 1; }
.gm-aim small { font-weight: 500; color: var(--tw-ink-2); margin-left: 6px; }
.gm-aim.is-far small { color: var(--tw-ink-3); }
.gm-aim.is-no { color: var(--tw-coral); }
.gm-aim.is-small { color: var(--tw-sun); }
.gm-veil { position: absolute; inset: 0; pointer-events: none; opacity: 0;
	background: radial-gradient(closest-side at 50% 50%, rgba(1, 6, 10, 0) 35%, rgba(1, 6, 10, 0.94) 125%); }
.gm-shop-row { display: grid; grid-template-columns: 1fr auto; gap: var(--tw-3); align-items: center; padding: var(--tw-2) 0; border-bottom: 1px solid var(--tw-line); }
.gm-shop-row small { display: block; color: var(--tw-ink-3); font-size: var(--tw-fs-sm); margin-top: 2px; }
.gm-shop-row .gm-have { color: var(--tw-ink-3); font-size: var(--tw-fs-sm); }
/* (Salt Life) the day's wanted list at Joe's and Marta's: a small block at the top of the list, and a
   tag on the fish it wants */
.gm-item-name small.is-wanted { color: var(--tw-sun); }
.gm-wanted { margin: 0 0 var(--tw-2); padding: var(--tw-1) var(--tw-3); border-radius: var(--tw-r-md); background: rgba(var(--tw-sun-rgb), 0.07); border: 1px solid rgba(var(--tw-sun-rgb), 0.22); }
.gm-wanted-h { display: block; margin: var(--tw-1) 0 0; color: var(--tw-sun); font-size: var(--tw-fs-xs); font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; }
.gm-wanted .gm-item { padding: var(--tw-1) 0; border-color: rgba(var(--tw-sun-rgb), 0.14); }
.gm-wanted .gm-item-meta { white-space: normal; }
.gm-wanted .gm-item.is-done .gm-item-name { color: var(--tw-ink-3); text-decoration: line-through; }
/* (M17) the life list: how far along (a bar, as the week's order's), the lists' heads, and a kind or a slam still to get: its
   name dimmed, where to look under it, whole */
.gm-life { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--tw-1) var(--tw-2); margin: 0 0 var(--tw-2); color: var(--tw-ink-2); font-size: var(--tw-fs-md); }
.gm-life b { color: var(--tw-ink); font-size: var(--tw-fs-lg); font-weight: 700; }
.gm-life .gm-week-bar { flex: 1 0 100%; margin: 0; background: rgba(var(--tw-aqua-rgb), 0.14); }
.gm-life .gm-week-bar > span { background: var(--tw-aqua); }
.gm-list-h { display: block; margin: var(--tw-3) 0 0; color: var(--tw-ink-2); font-size: var(--tw-fs-xs); font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; }
.gm-item.is-left .gm-item-name { color: var(--tw-ink-2); }
.gm-item.is-left .gm-item-meta { white-space: normal; }
/* (Salt Life) the week's order: the group's progress under it */
.gm-week-bar { height: calc(4 * var(--tw-u)); margin: var(--tw-1) 0 0; border-radius: 99px; background: rgba(var(--tw-sun-rgb), 0.14); overflow: hidden; }
.gm-week-bar > span { display: block; height: 100%; border-radius: inherit; background: var(--tw-sun); }
.gm-week-note { display: block; margin: var(--tw-1) 0; color: var(--tw-ink-2); font-size: var(--tw-fs-sm); }
.gm-label { display: block; margin: 0 0 var(--tw-1); color: var(--tw-ink-3); font-size: var(--tw-fs-xs); font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; }

/* catch card: full screen. The world dims and blurs; the fish lies side-on in its own studio light
   (FishPortrait, a WebGPU canvas) between the name above and the numbers below */
.gm-catch-scrim { position: absolute; inset: 0; pointer-events: none; opacity: 0; visibility: hidden;
	background: radial-gradient(70% 60% at 50% 50%, rgba(10, 22, 34, 0.55) 0%, rgba(4, 9, 15, 0.86) 100%);
	-webkit-backdrop-filter: blur(10px) saturate(0.8); backdrop-filter: blur(10px) saturate(0.8);
	transition: opacity 420ms var(--tw-ease), visibility 0s linear 420ms; }
.gm-catch-scrim.is-on { opacity: 1; visibility: visible; transition: opacity 420ms var(--tw-ease), visibility 0s; }
.gm-catch { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: clamp(6px, 1.4vh, 18px);
	padding: calc(var(--tw-6) + var(--portal-safe-top, 0px)) calc(var(--tw-edge) + var(--portal-safe-right, 0px)) calc(var(--tw-6) + var(--portal-safe-bottom, 0px)) calc(var(--tw-edge) + var(--portal-safe-left, 0px)); color: #f4ead6; font: 500 var(--tw-fs-md) var(--tw-font); text-align: center;
	pointer-events: none; opacity: 0; visibility: hidden; transition: opacity 300ms var(--tw-ease), visibility 0s linear 300ms; }
.gm-catch.is-on { opacity: 1; visibility: visible; transition: opacity 300ms var(--tw-ease), visibility 0s; }
/* ((M22) what's in the corners makes way for the card: on a boat with everything fitted the purse and her sounders' screens lay over
   the fish's name and its records. The purse stays with a fish there's no room for: it's the room that's the question) */
.do-screen, .bm-screen { transition: opacity 300ms var(--tw-ease); }
.tw-root:has(.gm-catch.is-on:not(.has-room)) .gm-purse, .tw-root:has(.gm-catch.is-on) :is(.do-screen, .bm-screen) { opacity: 0; }
.gm-catch-top, .gm-catch-bottom { display: flex; flex-direction: column; align-items: center; opacity: 0; }
.gm-catch.is-on .gm-catch-top { animation: gm-rise 700ms var(--tw-ease) 120ms forwards; }
.gm-catch.is-on .gm-catch-bottom { animation: gm-rise 700ms var(--tw-ease) 520ms forwards; }
@keyframes gm-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
.gm-catch-eyebrow { display: flex; align-items: center; justify-content: center; min-height: calc(26 * var(--tw-u)); margin-bottom: var(--tw-2);
	font-size: var(--tw-fs-sm); font-weight: 700; letter-spacing: 0.32em; text-transform: uppercase; color: rgba(244, 234, 214, 0.62); }
.gm-badge { display: inline-flex; align-items: center; gap: 0.5em; padding: calc(4 * var(--tw-u)) calc(12 * var(--tw-u)); border-radius: 4px;
	letter-spacing: 0.22em; font-weight: 800; transform: scale(2.4) rotate(-8deg); opacity: 0; }
.gm-catch.is-on .gm-badge { animation: gm-stamp 520ms cubic-bezier(0.3, 1.5, 0.5, 1) 900ms forwards; }
.gm-badge.is-record { color: #2a1604; background: linear-gradient(100deg, #f3cf8a 0%, #d9a441 40%, #fff0cf 50%, #d9a441 60%, #f3cf8a 100%); background-size: 250% 100%;
	box-shadow: 0 0 0 2px rgba(42, 22, 4, 0.35) inset, 0 0 26px rgba(217, 164, 65, 0.55); }
.gm-catch.is-on .gm-badge.is-record { animation: gm-stamp 520ms cubic-bezier(0.3, 1.5, 0.5, 1) 900ms forwards, gm-shine 2.6s var(--tw-ease-io) 1.6s infinite; }
.gm-badge.is-new { color: #062420; background: #6fd6c6; box-shadow: 0 0 0 2px rgba(6, 36, 32, 0.3) inset, 0 0 22px rgba(111, 214, 198, 0.45); }
.gm-badge.is-plain { color: rgba(244, 234, 214, 0.8); background: none; box-shadow: inset 0 0 0 1px rgba(244, 234, 214, 0.35); }
@keyframes gm-stamp { 0% { transform: scale(2.4) rotate(-8deg); opacity: 0; } 70% { transform: scale(0.94) rotate(-3deg); opacity: 1; } 100% { transform: scale(1) rotate(-3deg); opacity: 1; } }
@keyframes gm-shine { 0% { background-position: 100% 0; } 100% { background-position: -150% 0; } }
.gm-catch h2 { margin: 0; font-family: 'Caveat Brush', 'Kalam', var(--tw-font); font-weight: 400; font-size: clamp(38px, 6.2vw, 92px); line-height: 1; letter-spacing: 0.01em;
	color: #fbf1dc; text-shadow: 0 2px 0 rgba(0, 0, 0, 0.35), 0 8px 30px rgba(0, 0, 0, 0.45); }
.gm-catch-sci { margin-top: calc(4 * var(--tw-u)); font-family: 'Kalam', var(--tw-font); font-style: italic; color: rgba(244, 234, 214, 0.66); font-size: clamp(13px, 1.3vw, 19px); }
/* (the fish's stage gives way on a short window, so the name, the numbers and "continue" stay on screen) */
.gm-catch-stage { position: relative; width: min(94vw, 1400px, calc(min(46vh, 100vh - 360px) * 2.4)); aspect-ratio: 2.4 / 1; }
.gm-catch-stage canvas { position: absolute; inset: 0; width: 100%; height: 100%;
	-webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 14%, #000 86%, transparent 100%); mask-image: linear-gradient(90deg, transparent 0%, #000 14%, #000 86%, transparent 100%); }
/* the card owns the screen: the minimap and the settings rail step aside */
.tw-root:has(.gm-catch.is-on) .gm-map, .tw-root:has(.gm-catch.is-on) .tw-rail { opacity: 0; pointer-events: none; transition: opacity 300ms; }
.gm-catch-stage::before { content: ''; position: absolute; left: 12%; right: 12%; bottom: 6%; height: 16%; border-radius: 50%;
	background: radial-gradient(closest-side, rgba(0, 0, 0, 0.5), transparent); opacity: 0; }
.gm-catch.is-on .gm-catch-stage::before { animation: gm-fade 900ms var(--tw-ease) 350ms forwards; }
@keyframes gm-fade { to { opacity: 1; } }
.gm-splash { position: absolute; left: 50%; top: 52%; width: 0; height: 0; pointer-events: none; }
.gm-splash i { position: absolute; left: 0; top: 0; width: var(--s); height: var(--s); margin: calc(var(--s) / -2); border-radius: 50%;
	background: radial-gradient(circle at 35% 35%, rgba(255, 255, 255, 0.95), rgba(190, 235, 245, 0.55) 55%, transparent 72%); opacity: 0; }
.gm-catch.is-on .gm-splash i { animation: gm-drop 1100ms cubic-bezier(0.2, 0.7, 0.3, 1) var(--d) forwards; }
@keyframes gm-drop { 0% { opacity: 0; transform: translate(0, 0) scale(0.4); } 12% { opacity: 1; }
	100% { opacity: 0; transform: translate(var(--x), var(--y)) scale(1); } }
.gm-catch-stats { display: flex; justify-content: center; gap: clamp(8px, 1.6vw, 22px); margin-top: var(--tw-2); }
.gm-stat { min-width: clamp(96px, 11vw, 150px); padding: calc(10 * var(--tw-u)) calc(16 * var(--tw-u)) calc(9 * var(--tw-u)); border-radius: 6px;
	background: linear-gradient(180deg, rgba(232, 220, 192, 0.12), rgba(232, 220, 192, 0.05)); box-shadow: inset 0 0 0 1px rgba(214, 180, 110, 0.38), 0 10px 30px rgba(0, 0, 0, 0.25); }
.gm-stat span { display: block; font-size: var(--tw-fs-xs); font-weight: 700; letter-spacing: 0.22em; text-transform: uppercase; color: rgba(222, 190, 125, 0.9); }
.gm-stat b { display: block; margin-top: calc(4 * var(--tw-u)); font: 600 clamp(20px, 2.2vw, 32px) var(--tw-mono); color: #fbf1dc; white-space: nowrap; }
.gm-stat b small { font-size: 0.55em; font-weight: 500; color: rgba(244, 234, 214, 0.7); margin-left: 0.2em; }
.gm-stat i { display: block; white-space: nowrap; font-style: normal; font-family: var(--tw-mono); font-size: var(--tw-fs-sm); color: rgba(244, 234, 214, 0.5); margin-top: 2px; }
.gm-stat.is-value b { color: #f0c46a; }
.gm-catch-note { margin-top: var(--tw-3); min-height: 1.4em; color: rgba(244, 234, 214, 0.78); font-family: 'Kalam', var(--tw-font); font-size: clamp(14px, 1.25vw, 19px); line-height: 1.4; }
.gm-catch-note b { color: #f0c46a; font-weight: 700; }
.gm-catch-note.is-warn { color: #ff9a8a; }
/* (M17) a slam's line, over the catch's own */
.gm-catch-note.is-slam { color: #f6dfae; }
.gm-catch-note.is-slam + .gm-catch-note { margin-top: var(--tw-1); }
.gm-catch-foot { display: flex; align-items: center; justify-content: center; gap: var(--tw-2); margin-top: var(--tw-3); color: rgba(244, 234, 214, 0.5); font-size: var(--tw-fs-sm); }
.gm-catch-foot kbd { font: 600 var(--tw-fs-xs) var(--tw-mono); color: #f4ead6; padding: 2px calc(6 * var(--tw-u)); border-radius: 4px; border: 1px solid rgba(244, 234, 214, 0.3); background: rgba(244, 234, 214, 0.08); }
.gm-catch-timer { width: calc(80 * var(--tw-u)); height: 2px; margin-left: var(--tw-2); border-radius: 2px; background: rgba(244, 234, 214, 0.15); overflow: hidden; }
/* ((v2.1.6) let it go instead: one line, and the timer shorter beside it) */
.gm-catch-free { flex: none; white-space: nowrap; font-size: var(--tw-fs-sm); padding: var(--tw-1) var(--tw-3); margin-right: var(--tw-1); }
.gm-catch-foot:has(.gm-catch-free) .gm-catch-timer { width: calc(48 * var(--tw-u)); flex: none; }
.gm-catch-timer > span { display: block; height: 100%; width: 100%; background: rgba(244, 234, 214, 0.55); transform-origin: 0 50%; }
.gm-catch.is-on .gm-catch-timer > span { animation: gm-timer var(--gm-catch-ms, 9000ms) linear forwards; }
@keyframes gm-timer { from { transform: scaleX(1); } to { transform: scaleX(0); } }
/* (M15) no room for it: the cooler's fish, cheapest first, each to let go to make room, and the room it
   needs; the card waits */
.gm-room { width: min(calc(94vw - var(--portal-safe-left, 0px) - var(--portal-safe-right, 0px)), 760px); margin-top: var(--tw-3); }
.gm-room-head { display: flex; align-items: center; gap: var(--tw-3); font-size: var(--tw-fs-sm); color: rgba(244, 234, 214, 0.78); }
.gm-room-head b { color: #ff9a8a; font-weight: 700; white-space: nowrap; }
.gm-room-head b.is-ok { color: #6fd6c6; }
.gm-room-meter { position: relative; flex: 1; height: calc(6 * var(--tw-u)); border-radius: 99px; background: rgba(244, 234, 214, 0.12); overflow: hidden; }
.gm-room-meter > span { position: absolute; top: 0; bottom: 0; left: 0; border-radius: inherit; transition: width var(--tw-med) var(--tw-ease), left var(--tw-med) var(--tw-ease); }
.gm-room-meter > .is-in { background: rgba(244, 234, 214, 0.55); }
.gm-room-meter > .is-new { background: #ff9a8a; }
.gm-room-meter > .is-new.is-ok { background: #6fd6c6; }
.gm-room-list { display: flex; gap: var(--tw-2); margin-top: var(--tw-2); padding-bottom: var(--tw-1); overflow-x: auto; scroll-snap-type: x proximity; overscroll-behavior: contain; }
.gm-room-fish { flex: 0 0 auto; display: flex; flex-direction: column; align-items: flex-start; gap: 2px; min-width: calc(128 * var(--tw-u)); padding: var(--tw-2) var(--tw-3);
	border-radius: 6px; text-align: left; scroll-snap-align: start; background: rgba(232, 220, 192, 0.08); box-shadow: inset 0 0 0 1px rgba(214, 180, 110, 0.3); }
.gm-room-fish.is-pick { box-shadow: inset 0 0 0 2px #f0c46a; background: rgba(240, 196, 106, 0.14); }
.gm-room-fish b { font-weight: 600; color: #fbf1dc; white-space: nowrap; }
.gm-room-fish span { font-family: var(--tw-mono); font-size: var(--tw-fs-sm); color: rgba(244, 234, 214, 0.6); white-space: nowrap; }
.gm-room-fish .gm-mini { margin-top: var(--tw-1); color: #f4ead6; background: rgba(244, 234, 214, 0.1); border-color: rgba(244, 234, 214, 0.3); }
.gm-room-acts { display: flex; justify-content: center; gap: var(--tw-3); margin-top: var(--tw-3); }
.gm-room-keys { margin-top: var(--tw-2); font-size: var(--tw-fs-xs); color: rgba(244, 234, 214, 0.5); }
/* (the fish's stage gives way to it: smaller, and gone on a short screen) */
.gm-catch.has-room .gm-catch-stage, .gm-catch.has-room.is-gl .gm-catch-stage { width: min(94vw, 1400px, calc(max(0px, min(40vh, 100vh - 600px)) * 2.4)); }
.gm-catch.has-room.is-flat .gm-catch-stage { width: 100%; }
@media (max-height: 500px) {
	.gm-catch.has-room .gm-catch-stats { margin-top: 0; }
	.gm-catch.has-room .gm-stat { padding: 6px 10px; }
	.gm-catch.has-room .gm-stat i { display: none; }
	.gm-room { margin-top: var(--tw-1); }
	.gm-room-fish { padding: var(--tw-1) var(--tw-2); }
	.gm-room-acts { margin-top: var(--tw-2); }
}
@media (prefers-reduced-motion: reduce) {
	.gm-catch.is-on .gm-catch-top, .gm-catch.is-on .gm-catch-bottom { animation: none; opacity: 1; }
	.gm-catch.is-on .gm-badge, .gm-catch.is-on .gm-badge.is-record { animation: none; transform: rotate(-3deg); opacity: 1; }
	.gm-catch.is-on .gm-splash i { animation: none; }
}
@media (max-width: 640px) {
	.gm-catch-stage { width: 96vw; }
	.gm-catch-stats { gap: 6px; width: 100%; }
	.gm-stat { flex: 1 1 0; min-width: 0; padding: 8px 6px; }
}
/* (a fish's whole name and size, over two lines if need be, not cut off beside its buttons; its best under it, in the log) */
@media (max-width: 640px), (max-height: 500px) {
	.gm-item { gap: var(--tw-2); }
	.gm-item-name, .gm-item-meta { white-space: normal; overflow: visible; }
	.gm-item-name small { white-space: nowrap; }
}
@media (max-width: 640px) {
	/* (seven tabs in two rows at most: their counts are on the lists themselves, and in the head) */
	.gm-tab small { display: none; }
	.gm-stat i { white-space: normal; }
	.gm-item:has(.gm-item-num) { grid-template-columns: minmax(0, 1fr); row-gap: 1px; }
	.gm-item:has(.gm-item-num) .gm-item-num { text-align: left; }
}
/* (a short phone: a panel from under the purse to the foot of the screen, not 70% of it in the middle) */
@media (max-width: 640px) and (max-height: 700px) {
	.gm-panel { top: calc(var(--gm-band, 56px) + var(--tw-2)); transform: translate(-50%, 2%); max-height: calc(100vh - var(--gm-band, 56px) - 2 * var(--tw-2)); max-height: calc(100dvh - var(--gm-band, 56px) - 2 * var(--tw-2)); }
	.gm-panel.is-open { transform: translate(-50%, 0); }
}
/* (a narrow phone: a fish with two buttons has its name over them, the whole width, not squeezed beside them) */
@media (max-width: 420px) {
	.gm-item:has(.gm-btns > :nth-child(2)) { row-gap: var(--tw-1); }
	.gm-item:has(.gm-btns > :nth-child(2)) .gm-item-main { grid-column: 1 / -1; }
	.gm-item:has(.gm-btns > :nth-child(2)) .gm-btns { grid-column: 2 / -1; }
}
/* (nothing over a card or a panel: the first hint's words under its title; on a short screen the purse's too) */
body:has(.gm-catch.is-on, .gm-panel.is-open) .hud-hint { visibility: hidden; }
@media (max-height: 500px) {
	.gm-tab small { display: none; }
}
@media (max-height: 500px), (max-width: 480px) and (max-height: 700px) {
	.tw-root:has(.gm-catch.is-on) .gm-purse { visibility: hidden; }
}
/* (Salt Life) the portrait is drawn in the game's canvas, under the card (FishPortrait): the dimming
   and blur are drawn there too, so nothing above it blurs */
.gm-catch-scrim.is-gl { display: none; }
.gm-catch.is-gl.tw-glass { background: none; border-color: transparent; box-shadow: none; -webkit-backdrop-filter: none; backdrop-filter: none; }
.gm-catch.is-gl .gm-catch-stage canvas { display: none; }
@media (max-height: 500px) {
	.gm-catch.is-gl { gap: 2px; padding-top: calc(var(--tw-3) + var(--portal-safe-top, 0px)); padding-bottom: calc(var(--tw-3) + var(--portal-safe-bottom, 0px)); }
	.gm-catch.is-gl .gm-catch-stage { width: min(94vw, calc((34vh - var(--portal-safe-bottom, 0px)) * 2.4)); }
	.gm-catch.is-gl .gm-catch-sci, .gm-catch.is-gl .gm-catch-note { display: none; }
}
/* (Salt Life) the card without its studio portrait: the name at the top and the numbers at the bottom,
   and between them the real fish, hanging on the line in the world, which is neither dimmed nor blurred */
.gm-catch.is-on { pointer-events: auto; }
.gm-catch.is-flat { justify-content: space-between; padding-top: calc(64px + var(--portal-safe-top, 0px)); padding-bottom: calc(var(--tw-4) + var(--portal-safe-bottom, 0px)); }
.gm-catch.is-flat .gm-catch-stage { flex: 1 1 0; min-height: 0; aspect-ratio: auto; }
.gm-catch.is-flat.tw-glass { background: none; border-color: transparent; box-shadow: none; -webkit-backdrop-filter: none; backdrop-filter: none; }
.gm-catch-scrim.is-flat { -webkit-backdrop-filter: none; backdrop-filter: none;
	background: linear-gradient(180deg, rgba(4, 9, 15, 0.72) 0%, rgba(4, 9, 15, 0.12) 30%, rgba(4, 9, 15, 0.12) 52%, rgba(4, 9, 15, 0.8) 100%); }
@media (max-height: 500px) {
	.gm-catch.is-flat { padding-top: calc(var(--tw-3) + var(--portal-safe-top, 0px)); }
	.gm-catch.is-flat .gm-catch-sci, .gm-catch.is-flat .gm-catch-note { display: none; }
	.gm-catch h2 { font-size: clamp(30px, 5vw, 56px); }
}
`;

const h = ( tag, cls, html ) => {

	const e = document.createElement( tag );
	if ( cls ) e.className = cls;
	if ( html !== undefined ) e.innerHTML = html;
	return e;

};

export class GameHUD {

	constructor( ui, game ) {

		this.ui = ui;
		this.game = game;
		const style = h( 'style' );
		style.textContent = CSS + FLEET_CSS + SHELL_CSS + CHART_MAP_CSS;
		document.head.append( style );

		this.purse = h( 'div', 'gm-purse tw-glass', `<div class="gm-purse-top"><span class="gm-money">$0</span><span class="gm-gauge gm-breath"><span>Breath</span><span class="gm-cooler-bar gm-breath-bar"><span></span></span></span><span class="gm-gauge gm-bait"><span class="gm-bait-l">Bait</span><b class="gm-bait-t">Shrimp</b></span></div><div class="gm-purse-box"><span class="gm-cooler"><span class="gm-cooler-label">Cooler</span><span class="gm-cooler-bar"><span></span></span><span class="gm-cooler-kg">0 / 66 lb</span></span><span class="gm-cooler gm-ice"><span>Ice</span><span class="gm-cooler-bar gm-ice-bar"><span></span></span><span class="gm-cooler-kg gm-ice-t"></span></span></div><div class="gm-purse-boat"><span class="gm-gauge gm-fuel"><span>Fuel</span><span class="gm-cooler-bar gm-fuel-bar"><span></span><i class="gm-fuel-tick"></i></span><b class="gm-fuel-l">11 gal</b><i class="gm-fuel-state"></i></span><span class="gm-gauge gm-batt"><span>Battery</span><span class="gm-cooler-bar gm-batt-bar"><span></span></span><b class="gm-batt-p">100%</b></span><span class="gm-gauge gm-hull"><span>Hull</span><span class="gm-cooler-bar gm-hull-bar"><span></span></span><b class="gm-hull-p">100%</b></span><span class="gm-gauge gm-bilge"><span>Bilge</span><span class="gm-cooler-bar gm-bilge-bar"><span></span></span><b class="gm-bilge-l">0 gal</b></span><span class="gm-gauge gm-sonar"><span>Sonar</span><b class="gm-sonar-d">0 ft</b><span class="gm-sonar-dots"></span></span><span class="gm-gauge gm-home"><span>Home</span><b class="gm-home-t"></b></span></div>` );
		this.purseTop = this.purse.firstElementChild;
		this.fuelTick = this.purse.querySelector( '.gm-fuel-tick' );
		this.fuelState = this.purse.querySelector( '.gm-fuel-state' );
		this.homeEl = this.purse.querySelector( '.gm-home' );
		this.homeT = this.purse.querySelector( '.gm-home-t' );
		this.baitEl = this.purse.querySelector( '.gm-bait' );
		this.baitL = this.purse.querySelector( '.gm-bait-l' );
		this.baitT = this.purse.querySelector( '.gm-bait-t' );
		this.breathEl = this.purse.querySelector( '.gm-breath' );
		this.breathBar = this.purse.querySelector( '.gm-breath-bar > span' );
		this.fuelEl = this.purse.querySelector( '.gm-fuel' );
		this.fuelBar = this.purse.querySelector( '.gm-fuel-bar > span' );
		this.fuelL = this.purse.querySelector( '.gm-fuel-l' );
		this.battEl = this.purse.querySelector( '.gm-batt' ); // ((M20) the trolling motor's batteries)
		this.battBar = this.purse.querySelector( '.gm-batt-bar > span' );
		this.battP = this.purse.querySelector( '.gm-batt-p' );
		this.hullEl = this.purse.querySelector( '.gm-hull' );
		this.hullBar = this.purse.querySelector( '.gm-hull-bar > span' );
		this.hullP = this.purse.querySelector( '.gm-hull-p' );
		this.bilgeEl = this.purse.querySelector( '.gm-bilge' );
		this.bilgeBar = this.purse.querySelector( '.gm-bilge-bar > span' );
		this.bilgeL = this.purse.querySelector( '.gm-bilge-l' );
		this.sonarEl = this.purse.querySelector( '.gm-sonar' );
		this.sonarD = this.purse.querySelector( '.gm-sonar-d' );
		this.sonarDots = this.purse.querySelector( '.gm-sonar-dots' );
		this.moneyEl = this.purse.querySelector( '.gm-money' );
		this.coolerEl = this.purse.querySelector( '.gm-cooler' );
		this.coolerBar = this.coolerEl.querySelector( '.gm-cooler-bar > span' ); // ((v2.4.1) its own: the breath's is first in the purse now)
		this.coolerKg = this.coolerEl.querySelector( '.gm-cooler-kg' );
		this.coolerLabel = this.purse.querySelector( '.gm-cooler-label' );
		this.iceEl = this.purse.querySelector( '.gm-ice' );
		this.iceBar = this.purse.querySelector( '.gm-ice-bar > span' );
		this.iceT = this.purse.querySelector( '.gm-ice-t' );

		this.fight = h( 'div', 'gm-fight tw-glass', `
			<div class="gm-fight-head"><span class="gm-fight-call">Fish on!</span><span class="gm-fight-dist">0 ft</span></div>
			<div class="gm-tension"><span class="gm-band"></span><span class="gm-danger"></span><span class="gm-needle"></span></div>
			<div class="gm-stamina"><span>Fish</span><span class="gm-stamina-bar"><span></span></span></div>` );
		this.fCall = this.fight.querySelector( '.gm-fight-call' );
		this.fDist = this.fight.querySelector( '.gm-fight-dist' );
		this.fBand = this.fight.querySelector( '.gm-band' );
		this.fNeedle = this.fight.querySelector( '.gm-needle' );
		this.fStam = this.fight.querySelector( '.gm-stamina-bar > span' );

		this.bite = h( 'div', 'gm-bite', '!' );
		this.cast = h( 'div', 'gm-cast', '<span></span>' );
		this.castBar = this.cast.firstChild;
		this.netWind = h( 'div', 'gm-netwind', '<i></i><b></b>' );
		this.netWin = this.netWind.querySelector( 'i' );
		this.netNeedle = this.netWind.querySelector( 'b' );
		this.haul = h( 'div', 'gm-haul tw-glass' );
		this._haulT = 0;
		this.dot = h( 'div', 'gm-dot' );
		this.aimTag = h( 'div', 'gm-aim' );
		// ((M22) the sights' shapes)
		this.sight = document.createElementNS( 'http://www.w3.org/2000/svg', 'svg' );
		this.sight.setAttribute( 'viewBox', '0 0 64 64' );
		this.sight.setAttribute( 'class', 'gm-sight' );
		this.sight.innerHTML = '<circle class="s-close" cx="32" cy="32" r="8"/>'
			+ '<circle class="s-good" cx="32" cy="32" r="12" pathLength="8" stroke-dasharray="1.3 0.7" stroke-dashoffset="0.65"/>'
			+ '<path class="s-long" d="M32 12v5M32 47v5M12 32h5M47 32h5"/>'
			+ '<circle class="s-out" cx="32" cy="32" r="18" pathLength="24" stroke-dasharray="0.01 0.99"/>'
			+ '<path class="s-wall" stroke-width="2.6" d="M20 32h24"/><circle class="s-wall" cx="32" cy="32" r="12"/>'
			+ '<path class="s-no" d="M25 25l14 14M39 25l-14 14"/>';
		this.veil = h( 'div', 'gm-veil' );
		this.catchScrim = h( 'div', 'gm-catch-scrim' );
		this.catchCard = h( 'div', 'gm-catch tw-glass' );
		this.catchOpen = false;
		this._catchTap = false;
		this.catchCard.addEventListener( 'pointerdown', () => {

			if ( this.catchOpen && ! this.room ) this._catchTap = true;

		} );
		this.room = null; // (M15) { info, pick, ids, fits } while the card's making room for its fish
		this.free = false; // ((v2.1.6) whether the card's fish, just kept, may be let go off it: GameState.canFree)
		this._catchAct = null;
		const hud = ui.hud || ui.root;
		hud.append( this.veil, this.catchScrim, this.purse, this.fight, this.bite, this.cast, this.netWind, this.haul, this.dot, this.sight, this.aimTag, this.catchCard );
		// (Salt Life) on touch screens the minimap, the tips and the fight panel line up under the purse,
		// which wraps on narrow screens (game-ui.css): where it ends, and how tall the fight panel is (and
		// where the purse starts, for the toasts: style.css. On a computer a toast goes under the purse
		// when it doesn't fit beside it, so that's checked again here)
		// ((M17) a toast waits while it would cover the catch card's name: Hud.clearOf)
		if ( ui.toastClearOf ) ui.toastClearOf( () => this.catchOpen ? this.catchCard.querySelectorAll( '.gm-catch-eyebrow, h2, .gm-catch-sci' ) : null );
		if ( typeof ResizeObserver !== 'undefined' ) {

			const measure = () => {

				const css = document.documentElement.style;
				const r = this.purse.getBoundingClientRect();
				css.setProperty( '--gm-band', `${ Math.ceil( r.bottom ) }px` );
				css.setProperty( '--gm-purse-l', `${ Math.floor( r.left ) }px` );
				css.setProperty( '--gm-fight-h', `${ Math.ceil( this.fight.offsetHeight ) }px` );
				if ( ui.placeToast ) ui.placeToast();

			};

			const ro = new ResizeObserver( measure );
			ro.observe( this.purse );
			ro.observe( this.fight );
			window.addEventListener( 'resize', measure );
			// (the app says where the screen's edges are after the phone has turned: that moves the purse without changing its size)
			const portal = game.app && game.app.portal;
			if ( portal ) portal.onViewport( measure );

		}


		// panels (interactive)
		this.inv = h( 'div', 'gm-panel tw-glass tw-interactive' );
		this.stand = h( 'div', 'gm-panel tw-glass tw-interactive' );
		// ((M15) a message in a bottle's note: Beachcomb.js)
		this.note = h( 'div', 'gm-panel tw-glass tw-interactive' );
		this.noteOpen = false;
		ui.root.append( this.inv, this.stand, this.note );
		this.invOpen = false;
		this.invTab = 'fish';
		this.standOpen = false;
		this._last = {};
		game.state.onChange( () => this.refresh() );
		this.refresh();

	}

	toast( text, ms ) {

		this.ui.toast( text, ms );

	}

	refresh() {

		const s = this.game.state;
		this.moneyEl.textContent = `$${ s.money.toLocaleString() }`;
		this.drawHold();
		if ( this._last.money !== undefined && this._last.money !== s.money ) {

			this.purse.classList.remove( 'is-bump' );
			void this.purse.offsetWidth;
			this.purse.classList.add( 'is-bump' );

		}

		this._last.money = s.money;
		if ( this.invOpen ) this.renderInventory();
		if ( this.standOpen ) this.renderTrader();
		if ( this.room ) this.renderRoom();

	}

	// (v2.3.0) The box your catch is in: your fish, anyone else's (your guests', or riding along, her owner's and theirs) and
	// its ice. Drawn as it changes, not only when the save does (the ice melts, an icemaker makes it, a guest's catch comes
	// aboard: none of them is a change to your save). (v2.4.1) In two bars, each a skipper's own question (Seaworthy's
	// boxBars): how many more fish fit, all the fish in it against the room they can have once the ice the catch must keep
	// is in (the rest gives way to them as they go in); and how long the ice keeps them, full at a day. A fish going in
	// grows the first and takes its chill off the second; as melt takes the ice under a day, the room it held goes to fish
	drawHold() {

		const s = this.game.state, b = s.box(), k = boxBars( b, s.holdKg );
		const label = upper( b.word ), text = `${ lbs( k.fish ) } / ${ lbs( k.room ) } lb`, width = barW( k.fish / Math.max( 1e-6, k.room ) );
		if ( this.coolerLabel.textContent !== label ) this.coolerLabel.textContent = label;
		if ( this.coolerKg.textContent !== text ) this.coolerKg.textContent = text;
		if ( this.coolerBar.style.width !== width ) this.coolerBar.style.width = width;
		this.coolerEl.classList.toggle( 'is-full', k.full );
		// (the ice: while there's any, or it's being made, or fish in the box that want it)
		const ice = b.ice > 0 || b.makes > 0 || k.fish > 0;
		this.iceEl.classList.toggle( 'is-on', ice );
		if ( ! ice ) return;
		const said = k.hours === Infinity && s.stats.chilled && ! b.whose ? 'Chilled' : iceSaid( k.hours ), iw = barW( k.ice );
		if ( this.iceT.textContent !== said ) this.iceT.textContent = said;
		if ( this.iceBar.style.width !== iw ) this.iceBar.style.width = iw;
		this.iceEl.classList.toggle( 'is-low', k.low );

	}

	// per frame
	// (Salt Life) aim: what's under the speargun's sights ({ label, cm, rule, far }); breath: the swimmer's
	// ({ s, max, blackout }) while it matters; netWind: the cast net's wind-up ({ charge, win: [ lo, hi ],
	// tired }); bait: the chip in the purse ({ label, text }: the hook's bait, or the bucket); (M10) hull:
	// the boat's wear (0..1) once it shows, bilge: the litres in her bilge while there are any
	update( { fight, casting, power, bite, aiming, fuel = null, sonar = null, aim = null, breath = null, netWind = null, bait = null, hull = null, bilge = null, battery = null } ) {

		// ((v2.3.0) the hold's bar, every 20 frames)
		if ( ( this._holdT = ( this._holdT || 0 ) + 1 ) >= 20 ) {

			this._holdT = 0;
			this.drawHold();

		}

		this.netWind.classList.toggle( 'is-on', !! netWind );
		if ( netWind ) {

			const [ lo, hi ] = netWind.win, c = netWind.charge;
			this.netWin.style.left = `${ lo * 100 }%`;
			this.netWin.style.width = `${ ( hi - lo ) * 100 }%`;
			this.netNeedle.style.left = `${ c * 100 }%`;
			this.netWind.classList.toggle( 'is-sweet', c >= lo && c <= hi );
			this.netWind.classList.toggle( 'is-tired', !! netWind.tired );

		}

		this.baitEl.classList.toggle( 'is-on', !! bait );
		if ( bait ) {

			if ( this.baitL.textContent !== bait.label ) this.baitL.textContent = bait.label;
			if ( this.baitT.textContent !== bait.text ) this.baitT.textContent = bait.text;

		}

		if ( this._haulT && performance.now() > this._haulT ) {

			this._haulT = 0;
			this.haul.classList.remove( 'is-on' );

		}

		// boat instruments in the purse: fuel while aboard, the fish finder when fitted
		this.fuelEl.classList.toggle( 'is-on', !! fuel );
		if ( fuel ) {

			this.fuelBar.style.width = `${ fuel.litres / fuel.tank * 100 }%`;
			this.fuelL.textContent = `${ gallons( fuel.litres ) } gal`;
			this.fuelEl.classList.toggle( 'is-low', fuel.litres < fuel.tank * 0.15 );

		}

		// ((M20) the trolling motor's batteries, fitted: what's left)
		this.battEl.classList.toggle( 'is-on', battery !== null );
		if ( battery !== null ) {

			const left = Math.round( battery * 100 );
			this.battBar.style.width = `${ left }%`;
			if ( this.battP.textContent !== `${ left }%` ) this.battP.textContent = `${ left }%`;
			this.battEl.classList.toggle( 'is-low', battery < 0.15 );

		}

		this.hullEl.classList.toggle( 'is-on', hull !== null );
		if ( hull !== null ) {

			const left = Math.round( ( 1 - hull ) * 100 );
			this.hullBar.style.width = `${ left }%`;
			if ( this.hullP.textContent !== `${ left }%` ) this.hullP.textContent = `${ left }%`;
			this.hullEl.classList.toggle( 'is-low', hull >= 0.5 );

		}

		this.bilgeEl.classList.toggle( 'is-on', bilge !== null );
		if ( bilge !== null ) {

			this.bilgeBar.style.width = `${ Math.min( 1, bilge / this.game.hull.floodL ) * 100 }%`;
			const t = `${ gallons( bilge ) } gal`;
			if ( this.bilgeL.textContent !== t ) this.bilgeL.textContent = t;
			this.bilgeEl.classList.toggle( 'is-low', bilge >= this.game.hull.floodL * 0.7 );

		}

		this.sonarEl.classList.toggle( 'is-on', !! sonar );
		if ( sonar ) {

			this.sonarD.textContent = sonar.depth === null ? 'no bottom' : feet( sonar.depth );
			const n = Math.round( sonar.fish * 4 );
			this.sonarDots.textContent = DOT.repeat( n ) + RING.repeat( 4 - n );

		}


		this.fight.classList.toggle( 'is-on', !! fight );
		if ( fight ) {

			const T = Math.min( fight.tension, 1.05 );
			this.fNeedle.style.left = `${ T / 1.05 * 100 }%`;
			this.fNeedle.classList.toggle( 'is-hot', fight.tension > fight.band[ 1 ] );
			this.fBand.style.left = `${ fight.band[ 0 ] / 1.05 * 100 }%`;
			this.fBand.style.width = `${ ( fight.band[ 1 ] - fight.band[ 0 ] ) / 1.05 * 100 }%`;
			this.fStam.style.width = `${ fight.stamina * 100 }%`;
			this.fDist.textContent = feet( fight.distance );
			let call = fight.spear ? 'Pull it in' : 'Reel in', cls = '';
			if ( fight.tension > 0.88 ) { call = 'Ease off!'; cls = 'is-warn'; }
			else if ( fight.surge > 0.55 ) { call = 'It\'s running!'; cls = 'is-warn'; }
			else if ( fight.tension < 0.15 ) { call = 'Slack line!'; cls = 'is-warn'; }
			else if ( fight.lineSpooled && fight.distance > fight.maxDistance * 0.85 ) { call = 'Nearly spooled!'; cls = 'is-warn'; }
			else if ( fight.drag && fight.arms < 0.25 ) { call = 'Your arms are going'; cls = 'is-warn'; }
			else if ( fight.tension >= fight.band[ 0 ] && fight.tension <= fight.band[ 1 ] ) { call = fight.circling ? 'Circling deep under you' : 'Good pressure'; cls = 'is-good'; } // ((M22) a bluefin's last stand)
			this.fCall.textContent = call;
			this.fCall.className = 'gm-fight-call ' + cls;

		}

		this.bite.classList.toggle( 'is-on', !! bite );
		this.cast.classList.toggle( 'is-on', !! casting );
		if ( casting ) this.castBar.style.width = `${ power * 100 }%`;
		this.dot.classList.toggle( 'is-on', !! aiming && ! this.invOpen && ! this.standOpen );

		// (Salt Life) the speargun's sights: the fish's name and size, and whether it may be taken
		const tag = aim && ! this.invOpen && ! this.standOpen && ! this.catchOpen;
		this.aimTag.classList.toggle( 'is-on', !! tag );
		const mark = tag && aim.gun ? sightState( aim ) : null; // ((M22) the sights' shape)
		if ( mark !== this._mark ) {

			this._mark = mark;
			this.sight.setAttribute( 'class', mark ? `gm-sight is-on is-${ mark }` : 'gm-sight' );

		}

		if ( tag ) {

			// (a lobster: its carapace by eye, the gauge has the last word)
			const size = aim.carapace ? `~${ carapaceIn( aim.cm ).toFixed( 1 ) } in carapace` : inches( aim.cm );
			const short = aim.carapace && aim.cm < FISH.lobster.minCm;
			const why = { protected: 'protected', notTarget: 'not a target', small: `${ size } · too small`, byHand: 'by hand only', shark: 'no spearing sharks' }[ aim.rule ];
			const said = aim.gun ? sightText( aim, size ) : why || ( aim.shut ? `${ size } · ${ aim.shut }` : aim.far ? `${ size } · get closer` : short ? `${ size } · looks short` : size );
			const html = `${ escape( aim.label ) }<small>${ said }</small>`;
			if ( html !== this._aimHtml ) {

				this._aimHtml = html;
				this.aimTag.innerHTML = html;

			}

			this.aimTag.className = 'gm-aim is-on' + ( aim.rule === 'small' || short || aim.shut ? ' is-small' : aim.rule !== 'ok' ? ' is-no' : aim.far ? ' is-far' : '' );

		}

		// the breath: its gauge, and the edges of sight closing in as it runs out
		this.breathEl.classList.toggle( 'is-on', !! breath );
		let veil = 0;
		if ( breath ) {

			const f = breath.s / breath.max;
			this.breathBar.style.width = `${ f * 100 }%`;
			this.breathEl.classList.toggle( 'is-low', f < 0.25 );
			veil = breath.blackout === 1 ? 1 : Math.max( 0, 1 - f / 0.22 ) * 0.85;

		}

		this._veil = ( this._veil || 0 ) + ( veil - ( this._veil || 0 ) ) * 0.1;
		const op = this._veil < 0.01 ? '0' : this._veil.toFixed( 2 );
		if ( this.veil.style.opacity !== op ) this.veil.style.opacity = op;

	}

	// ---- catch card
	// info: GameState.lastCatch ({ species, kg, cm, value, newSpecies, record, prevBestKg, prevBestCm, kept,
	// released, why, method, bag })
	showCatch( info, ms = 9000 ) {

		const f = FISH[ info.species ];
		const inch = info.cm / IN, lbs = info.kg * LB;
		const isle = info.islandHeld;
		// ((M17) a slam's last fish: the slam's the badge, and its line over the rest (Trophies.slamNote; docs/m17/life-list.md))
		const slams = info.slams && info.slams.length && ! info.trophyView ? slamTold( info.slams ) : null;
		// ((M22) one with a name: its name over its kind's, and its own line)
		const own = info.legend ? LEGENDS[ info.species ] : null;
		const badge = own ? `<span class="gm-badge is-record">${ STAR } ${ info.legendView ? 'Legend' : 'A legend' }</span>` : slams ? `<span class="gm-badge is-record">${ STAR } ${ SLAMS[ slams[ 0 ] ].name }</span>` : info.trophyView ? `<span class="gm-badge is-record">${ STAR } Trophy</span>` : info.islandRecord ? `<span class="gm-badge is-record">${ STAR } Island record</span>`
			: info.record ? `<span class="gm-badge is-record">${ STAR } New record</span>`
			: info.clsRecord ? `<span class="gm-badge is-record">${ STAR } Line-class record</span>` // ((M19))
			: info.newSpecies ? '<span class="gm-badge is-new">New species</span>' : `<span class="gm-badge is-plain">${ { spear: 'Speared', hand: 'By hand', pot: 'Potted' }[ info.method ] || 'Catch' }</span>`;
		let note;
		// (Salt Life: a protected fish is measured and let go, as is a catch-and-release one and a short or
		// berried lobster; one over the day's bag goes back; the lionfish's bounty)
		const board = info.islandRecord ? '. It still goes on the board at the fish stand' : '';
		// ((M15) no room for one that could be kept: the card waits while you make room for it)
		const room = this.game.state.roomFor( info ), box = this.game.state.box(), where = boxIn( box );
		// ((v2.1.6) one just kept may go straight back instead, alive, and then it isn't in the day's bag)
		const free = this.free = ! room && ! info.trophyView && this.game.state.canFree( info );
		if ( info.why === 'closed' ) note = `<div class="gm-catch-note is-warn">Crawfish are closed, April to July: ${ shutSaid( this.game.yearDay ).replace( 'crawfish closed, ', '' ).replace( ': they all go back', '' ) || 'open again now' } · back it goes${ board }.</div>`; // ((M22) Season.CLOSED)
		else if ( info.why === 'short' ) note = `<div class="gm-catch-note is-warn">Short: under ${ ( f.minCm * CARAPACE / IN ).toFixed( 2 ) } in on the gauge · back it goes, to grow${ board }.</div>`; // ((M19) the Bahamas' 3.25
		else if ( info.why === 'berried' ) note = `<div class="gm-catch-note is-warn">Berried: she's carrying eggs under her tail · back she goes${ board }.</div>`;
		else if ( own && info.legendView ) note = '';
		else if ( info.trophyView || info.bonus || info.hurt ) note = `<div class="gm-catch-note">${ trophyNote( info ) }${ board }.</div>`;
		else if ( info.tagged ) note = `<div class="gm-catch-note">Tagged and let go alive for Marta's tag-and-release log: <b>$${ info.tagged }</b>${ board }.</div>`;
		else if ( info.released ) note = `<div class="gm-catch-note">${ f.cr ? 'Catch and release: everyone lets one go. Measured and' : 'Protected: measured and' } let go alive${ board }.</div>`;
		else if ( info.bag && info.bag.full ) note = `<div class="gm-catch-note is-warn">That's your ${ info.bag.max } for today, the most anyone may keep · back it goes</div>`;
		else if ( info.aboard ) note = `<div class="gm-catch-note is-warn">That's ${ Math.round( info.aboard.max / 0.45359237 ) } lb of them aboard, the most she may carry · back it goes</div>`; // ((M19) the crawfish's
		else if ( room ) note = `<div class="gm-catch-note is-warn">No room in ${ where } for it · let fish go to make room, or let this one go</div>`;
		else if ( ! info.kept ) note = `<div class="gm-catch-note is-warn">${ info.kg > box.cap ? `Too big for ${ where }, even empty${ bigBoxFor( info.kg, box, this.game.state.boat ) }` : box.others > 0 ? `No room in ${ where } with ${ box.whose ? 'the rest of the catch' : 'your guests\' catch' } in it` : box.ice > 0 ? `No room in ${ where } beside the ice that keeps the catch` : `No room in ${ where }` } · you let it go</div>`;
		else if ( f.bounty && ! info.islandRecord && ! info.record ) note = `<div class="gm-catch-note">An invader on the reef: Joe pays $${ f.bounty } a fish on top.</div>`;
		else if ( info.islandRecord ) note = `<div class="gm-catch-note">The heaviest anyone here has landed${ isle ? `. It beats ${ isle.id && this.game.app.together && isle.id === this.game.app.together.me.id ? 'your own' : `${ escape( isle.who || 'someone' ) }'s` } <b>${ lb( isle.kg ) }</b>` : '' }. It goes on the board at the fish stand.</div>`;
		else if ( info.record ) note = `<div class="gm-catch-note">Previous best <b>${ lb( info.prevBestKg ) }</b> · ${ sizeOf( info.species, info.prevBestCm ) }. Beaten by ${ lb( info.kg - info.prevBestKg ) }.</div>`;
		else if ( info.placeRecord ) note = `<div class="gm-catch-note">The heaviest fish anyone here has had from ${ placeName( info.placeRecord ) }. It's on the records, in your cooler.</div>`;
		else if ( info.newSpecies ) note = `<div class="gm-catch-note">First one in your fish log: <b>${ lifeCount( this.game.state ) } of ${ KINDS }</b> kinds${ info.firstAt ? `, and your first fish from ${ placeName( info.firstAt ) }` : '' }.</div>`;
		else if ( info.firstAt ) note = `<div class="gm-catch-note">Your first fish from ${ placeName( info.firstAt ) }: it's in your log.</div>`;
		else note = `<div class="gm-catch-note">Your best: ${ lb( info.prevBestKg ) } · ${ sizeOf( info.species, info.prevBestCm ) }</div>`;
		if ( slams ) note = `<div class="gm-catch-note is-slam">${ slamNote( slams, ( t ) => `<b>${ t }</b>` ) }.</div>` + note;
		// ((M22) what a legend's worth hearing of, over the rest: of which a warning, and what it broke, stay)
		if ( own ) note = `<div class="gm-catch-note is-slam">${ this.game.legends.cardNote( info ) }</div>` + ( room || ! info.kept && ! info.released || info.islandRecord || info.bonus ? note : '' );
		// ((M19) a line-class record (LineClass.js): your heaviest of its kind on the class it was fought on, IGFA's way; and the
		// island's best fish for its line class, on the board)
		const C = info.clsRecord && ! info.trophyView ? info.clsRecord : null;
		if ( C ) note = `<div class="gm-catch-note is-slam">A line-class record: your heaviest ${ f.name.toLowerCase() } on <b>${ classLabel( C.cls ) }</b>${ C.prevKg ? `, beating ${ lb( C.prevKg ) }` : ', the first on it' }${ info.islandClass ? '. The island\'s best for its line class: it goes on the board' : '' }.</div>` + note;
		// splash burst around the fish as it lands in view
		let drops = '';
		for ( let i = 0; i < 26; i ++ ) {

			const a = ( i / 26 ) * Math.PI * 2 + Math.random() * 0.3, r = 90 + Math.random() * 260;
			drops += `<i style="--s:${ ( 4 + Math.random() * 12 ).toFixed( 1 ) }px;--x:${ ( Math.cos( a ) * r * 1.8 ).toFixed( 0 ) }px;--y:${ ( Math.sin( a ) * r * 0.55 - 40 ).toFixed( 0 ) }px;--d:${ ( 250 + Math.random() * 220 ).toFixed( 0 ) }ms"></i>`;

		}

		const c = this.catchCard;
		c.style.setProperty( '--gm-catch-ms', `${ ms }ms` );
		c.innerHTML = `
			<div class="gm-catch-top">
				<div class="gm-catch-eyebrow">${ badge }</div>
				<h2>${ own ? own.name : f.name }</h2>
				<div class="gm-catch-sci">${ own ? `${ f.name } · ` : '' }${ f.sci || '' }</div>
			</div>
			<div class="gm-catch-stage"><canvas></canvas><div class="gm-splash">${ drops }</div></div>
			<div class="gm-catch-bottom">
				<div class="gm-catch-stats">
					${ info.species === 'lobster' ? `<div class="gm-stat"><span>Carapace</span><b>${ carapaceIn( info.cm ).toFixed( 2 ) }<small>in</small></b><i>${ inches( info.cm ) } long</i></div>` : `<div class="gm-stat"><span>${ f.pot ? 'Across' : 'Length' }</span><b>${ inch.toFixed( 1 ) }<small>in</small></b><i>${ feetInches( info.cm ) || '&nbsp;' }</i></div>` }
					<div class="gm-stat"><span>Weight</span>${ lbs * 16 < 15.5 ? `<b>${ Math.max( 1, Math.round( lbs * 16 ) ) }<small>oz</small></b><i>&nbsp;</i>` : `<b>${ lbs.toFixed( 1 ) }<small>lb</small></b><i>${ lbOz( info.kg ) }</i>` }</div>
					<div class="gm-stat is-value"><span>${ info.legendView ? 'Worth' : 'Value' }</span><b>${ info.legendView ? cash( own.pays ) : info.bonus ? `+$${ info.bonus + ( info.tagged || 0 ) }` : info.released ? EM_DASH : cash( info.value ) }</b><i>${ info.legendView ? this.game.state.legends.done[ info.species ]?.paid ? 'paid' : 'to be paid' : info.released ? 'released' : room ? 'no room yet' : ! info.kept ? 'let go' : info.wanted ? info.wanted.text : info.bag ? `${ info.bag.n } of ${ info.bag.max } today` : 'in the cooler' }</i></div>
				</div>
				${ note }
				${ room ? '<div class="gm-room"></div>' : `<div class="gm-catch-foot">${ free ? `<button class="gm-btn is-ghost gm-catch-free" data-free>${ this.keyed( 'Let it go', 'R', 'X' ) }</button>` : '' }<span>${ { touch: 'Tap to continue', gamepad: '<kbd>RT</kbd> or <kbd>B</kbd> to continue' }[ this.device ] || '<kbd>Click</kbd> or <kbd>E</kbd> to continue' }</span><span class="gm-catch-timer"><span></span></span></div>` }
			</div>`;
		const freeBtn = c.querySelector( '[data-free]' );
		// (its own press: not the card's tap, which keeps it)
		if ( freeBtn ) freeBtn.addEventListener( 'pointerdown', ( e ) => {

			e.preventDefault();
			e.stopPropagation();
			if ( this.free ) this._catchAct = 'free';

		} );
		// restart the entrance even when a card is already up
		c.classList.remove( 'is-on' );
		void c.offsetWidth;
		c.classList.add( 'is-on' );
		this.catchScrim.classList.add( 'is-on' );
		this.catchOpen = true;
		this._catchAct = null;
		this.room = room ? { info, pick: 0, ids: [], fits: false } : null;
		c.classList.toggle( 'has-room', !! room );
		if ( room ) {

			this.renderRoom();
			releaseMouse(); // (the pointer, for its buttons)

		}
		// the fish itself: the real model in a studio, drawn live into the stage canvas
		// (Salt Life: the game's FishPortrait, drawn in the game's canvas under the card: no blur above it)
		let live = false;
		try {

			this.portrait = this.game.portrait || null;
			live = !! this.portrait && this.portrait.attach( c.querySelector( '.gm-catch-stage canvas' ) );
			if ( live ) this.portrait.show( info.species, info.kg, !! info.legend );

		} catch ( e ) {

			console.warn( 'fish portrait unavailable', e );

		}

		// (no portrait: the fish on the line shows through)
		c.classList.toggle( 'is-flat', ! live );
		c.classList.toggle( 'is-gl', live );
		this.catchScrim.classList.toggle( 'is-flat', ! live );
		this.catchScrim.classList.toggle( 'is-gl', live );

	}

	// (Salt Life) what the cast net brought up (GameState.addHaul's result; n: how many fish; out: the
	// ones that got away, Fish.netStep): into the bait bucket, into the cooler, back in the water and
	// why; a new kind or a record. A few seconds, over the prompt; an empty net is only a toast, saying
	// why if any were under it
	showHaul( r, n, out = null, ms = 5200 ) {

		const s = this.game.state;
		if ( ! n ) {

			const k = ( x ) => x === 1 ? 'One' : x;
			const heavier = nextLevel( s.upgrades, 'castNet' ) ? ' · a heavier net sinks faster' : ' · let it sink, then close it';
			const why = ! out ? '' : out.under ? `${ k( out.under ) } got out under the lead line before it was down${ heavier }`
				: out.leapt ? `${ k( out.leapt ) } leapt clear as it settled` : out.big ? `${ k( out.big ) } too big for this net tore out of it`
					: out.mesh ? `${ k( out.mesh ) } slipped through the mesh` : '';
			const tips = [ 'Look for nervous water and jumping mullet', 'Bait fish gather by the pier\'s pilings', 'Mullet run the trough by the beach at dawn and dusk', 'Throw ahead of a moving school' ];
			this.toast( `Nothing in the net · ${ why || tips[ Math.floor( Math.random() * tips.length ) ] }`, why ? 3600 : 2600 );
			return;

		}

		const row = ( k, name, where, cls = '' ) => `<div class="gm-haul-row${ cls }"><b>${ k }</b><span>${ escape( name ) }</span><em>${ where }</em></div>`;
		let rows = '';
		for ( const [ kind, k ] of Object.entries( r.bait ) ) rows += row( k, FISH[ kind ] ? FISH[ kind ].name : BAITS[ kind ].name, 'bait bucket' );
		for ( const e of r.cooler ) rows += row( 1, `${ FISH[ e.species ].name } · ${ lb( e.kg ) }`, 'cooler', ' is-cooler' );
		const back = new Map();
		for ( const b of r.back ) {

			const key = b.label + '|' + b.why;
			back.set( key, ( back.get( key ) || 0 ) + 1 );

		}

		for ( const [ key, k ] of back ) {

			const [ label, why ] = key.split( '|' );
			rows += row( k, label, `let go · ${ BACK[ why ] || why }`, ' is-back' );

		}

		const tags = [ ...r.news.map( ( sp ) => `<span class="is-new">New · ${ FISH[ sp ].name }</span>` ), ...r.records.map( ( sp ) => `<span class="is-record">Record · ${ FISH[ sp ].name }</span>` ) ].join( '' );
		this.haul.innerHTML = `
			<div class="gm-haul-h"><b>The net came up with ${ n } fish</b><small>Bucket ${ s.baitCount } / ${ s.stats.baitMax }</small></div>
			${ rows }${ tags ? `<div class="gm-haul-tags">${ tags }</div>` : '' }`;
		this.haul.classList.remove( 'is-on' );
		void this.haul.offsetWidth;
		this.haul.classList.add( 'is-on' );
		this._haulT = performance.now() + ms;

	}

	// a button's label with its key, for keyboards and gamepads ('Leave (E)'); touch screens just tap it
	keyed( label, key, pad ) {

		const d = this.device;
		return d === 'touch' ? label : `${ label } (${ d === 'gamepad' ? pad : key })`;

	}

	// a tap or click on the catch card (Game dismisses the card with it), once
	takeCatchTap() {

		const t = this._catchTap;
		this._catchTap = false;
		return t;

	}

	// (M15) what the card's own buttons said, once: 'keep' (room made: keep it), 'go' (let it go), or null
	takeCatchAct() {

		const a = this._catchAct;
		this._catchAct = null;
		return a;

	}

	// (M15) the card making room for its fish: the room it needs, the cooler's fish (cheapest first), each to
	// let go, and keep it or let it go
	renderRoom() {

		const R = this.room, el = this.catchCard.querySelector( '.gm-room' );
		if ( ! R || ! el ) return;
		// ((v2.3.0) in the box: anyone else's fish, and the ice it holds for the catch, as well as yours)
		const s = this.game.state, info = R.info, box = s.box(), cap = box.cap;
		const need = s.shortOf( info.kg, s.holdKg, box ), held = cap + need - info.kg;
		const fish = s.inventory.slice().sort( ( a, b ) => a.value - b.value || a.kg - b.kg );
		R.ids = fish.map( ( f ) => f.id );
		R.pick = Math.max( 0, Math.min( R.pick, fish.length - 1 ) );
		R.fits = need <= 1e-6;
		const d = this.device, ice = iceHeld( box, info.kg );
		const where = `${ box.whose ? `${ escape( box.whose ) }'s ${ box.word }` : upper( box.word ) }${ ice > 0.05 ? ` (${ pounds( ice ) } lb of it ice)` : '' }`;
		const pct = ( kg ) => Math.max( 0, Math.min( 100, kg / cap * 100 ) ).toFixed( 1 );
		const chips = fish.map( ( f, i ) => `<div class="gm-room-fish${ i === R.pick && d !== 'touch' ? ' is-pick' : '' }"><b>${ FISH[ f.species ].name }</b><span>${ lb( f.kg ) } · $${ f.value }</span><button class="gm-mini" data-let="${ f.id }">Let go</button></div>` ).join( '' );
		const keys = { gamepad: `<kbd>${ LEFT }</kbd> <kbd>${ RIGHT }</kbd> on the d-pad to pick one · <kbd>X</kbd> lets it go`, keyboard: `<kbd>${ LEFT }</kbd> <kbd>${ RIGHT }</kbd> to pick one · <kbd>R</kbd> lets it go` }[ d ];
		el.innerHTML = `
			<div class="gm-room-head"><span>${ where } ${ pounds( held ) } of ${ pounds( cap ) } lb</span>
				<span class="gm-room-meter"><span class="is-in" style="width:${ pct( held ) }%"></span><span class="is-new${ R.fits ? ' is-ok' : '' }" style="left:${ pct( held ) }%;width:${ pct( info.kg ) }%"></span></span>
				<b class="${ R.fits ? 'is-ok' : '' }">${ R.fits ? 'Room for it' : `${ lb( need, 1 ) } short` }</b></div>
			<div class="gm-room-list">${ chips }</div>
			<div class="gm-room-acts"><button class="gm-btn is-ghost" data-go>${ this.keyed( 'Let it go', 'E', 'B' ) }</button><button class="gm-btn" data-keep ${ R.fits ? '' : 'disabled' }>${ this.keyed( 'Keep it', 'Enter', 'RT' ) }</button></div>
			${ keys ? `<div class="gm-room-keys">${ keys }</div>` : '' }`;
		for ( const b of el.querySelectorAll( '[data-let]' ) ) b.onclick = () => s.release( Number( b.dataset.let ) );
		el.querySelector( '[data-go]' ).onclick = () => this._catchAct = 'go';
		el.querySelector( '[data-keep]' ).onclick = () => {

			if ( this.room && this.room.fits ) this._catchAct = 'keep';

		};
		const pick = el.querySelector( '.gm-room-fish.is-pick' );
		if ( pick ) pick.scrollIntoView( { block: 'nearest', inline: 'nearest' } );

	}

	// (M15) the next or previous fish to let go (← →, the d-pad), and letting it go (R, X)
	roomStep( step ) {

		const R = this.room;
		if ( ! R || ! R.ids.length ) return;
		R.pick = ( R.pick + step + R.ids.length ) % R.ids.length;
		this.renderRoom();

	}

	roomLetGo() {

		const R = this.room;
		if ( R && R.ids.length ) this.game.state.release( R.ids[ R.pick ] );

	}

	// the input in use ('keyboard' | 'touch' | 'gamepad'), for what the panels call the controls
	get device() {

		return this.game.app.input.lastDevice;

	}

	hideCatch() {

		this.catchCard.classList.remove( 'is-on' );
		this.catchScrim.classList.remove( 'is-on' );
		this.catchOpen = false;
		this._catchTap = false;
		this._catchAct = null;
		this.room = null;
		this.free = false;
		if ( this.portrait ) this.portrait.detach();

	}

	// ---- inventory
	toggleInventory( force ) {

		this.invOpen = force ?? ! this.invOpen;
		if ( this.invOpen ) {

			this.closeStand();
			this.renderInventory();
			releaseMouse();

		}

		this.inv.classList.toggle( 'is-open', this.invOpen );

	}

	// (M16) the way home, past sight of the dock (HomeReadout, twice a second): where getting there takes the fuel to, a
	// tick on the bar, and whether it will. Its mark's a different shape for each as well as its colour: a red tick would
	// read as all's well
	setHome( h ) {

		this.homeEl.classList.toggle( 'is-on', !! h );
		const need = h && h.need !== null ? h.need : null;
		this.fuelTick.classList.toggle( 'is-on', need !== null );
		if ( need !== null ) this.fuelTick.style.left = `${ need * 100 }%`;
		const state = h && h.state || '';
		if ( this._homeState !== state ) {

			this._homeState = state;
			this.fuelState.className = `gm-fuel-state${ state ? ` is-${ state }` : '' }`;
			this.fuelState.textContent = { ok: CHECK, tight: '!', short: CROSS }[ state ] || '';
			this.fuelState.title = state ? `Fuel to get home: ${ state }` : '';

		}

		if ( h && this.homeT.textContent !== h.text ) this.homeT.textContent = h.text;
		if ( h && this.homeEl.firstElementChild.textContent !== h.label ) this.homeEl.firstElementChild.textContent = h.label;

	}

	// the cooler, in tabs: the fish in it, your log, the island's records, and how the others see you
	renderInventory() {

		const s = this.game.state, box = s.box(), bars = boxBars( box, s.holdKg );
		const together = this.game.app && this.game.app.together, me = together && together.me.id;
		// (Salt Life) the island's records: the group's heaviest of each kind (together/)
		const isle = together ? Object.entries( together.records ).filter( ( [ k ] ) => FISH[ k ] ).sort( ( a, b ) => b[ 1 ].kg - a[ 1 ].kg ) : [];
		const tabs = [ [ 'fish', 'Fish', s.inventory.length ], [ 'bait', 'Bait', Object.values( s.bait ).reduce( ( a, n ) => a + n, 0 ) ], [ 'finds', 'Finds', s.finds.length ], [ 'shells', 'Shells', shellsHave( s.shells ) ], [ 'log', 'Log', lifeCount( s ) ], [ 'chart', 'Chart', s.chart.marks.length ] ];
		if ( together ) tabs.push( [ 'records', 'Records', isle.length ], [ 'islander', 'Islander', 0 ] );
		this._invTabs = tabs.map( ( t ) => t[ 0 ] );
		const tab = this._invTabs.includes( this.invTab ) ? this.invTab : 'fish';
		const empty = ( text ) => `<div class="gm-empty">${ text }</div>`;
		const d = this.device;
		let body, hint;
		if ( tab === 'fish' ) {

			// (Salt Life) a mullet can be cut into bait for the hook
			const g = this.game, wanted = s.wantedIds( g.orders, g.tradeDay, g.weekTerms ? g.weekTerms() : null );
			body = s.inventory.map( ( f ) => fishItem( f, `<span class="gm-btns">${ f.species === 'mullet' ? `<button class="gm-mini" data-cut="${ f.id }" title="Cut into ${ chunksOf( f.kg ) } chunks of bait">Cut bait</button>` : '' }<button class="gm-mini" data-release="${ f.id }">Release</button></span>`, f.value, wanted.has( f.id ) ) ).join( '' ) || empty( 'Nothing yet. Cast from the pier, the beach or the boat, throw the cast net, dive with the speargun, or hunt lobsters on the reef after dark.' );
			hint = 'Sell at the fish stand by the pier';

		} else if ( tab === 'bait' ) {

			// (Salt Life) the bait bucket (Bait.js): what goes on the hook at the next cast
			const pick = s.baitPick, well = UPGRADES.baitWell.levels[ s.upgrades.baitWell | 0 ].label.toLowerCase();
			const on = ( k ) => `<button class="gm-mini${ pick === k ? ' is-on' : '' }" data-bait="${ k || '' }" aria-pressed="${ pick === k }">${ pick === k ? 'On the hook' : 'Use' }</button>`;
			body = item( 'Frozen shrimp', 'never runs out · the little fish take it', on( null ) )
				+ BAIT_IDS.filter( ( k ) => s.bait[ k ] > 0 ).map( ( k ) => item( BAITS[ k ].name, `${ s.bait[ k ] } in the ${ BAITS[ k ].live ? well : 'cooler' }`, `<span class="gm-btns">${ on( k ) }<button class="gm-mini" data-dump="${ k }">${ BAITS[ k ].live ? 'Let go' : 'Toss' }</button></span>` ) ).join( '' );
			if ( ! BAIT_IDS.some( ( k ) => s.bait[ k ] > 0 ) ) body += empty( 'Throw the cast net for live bait: silversides, sergeant majors, small grunts and mullet. The big fish come for it.' );
			hint = `${ s.baitCount } / ${ s.stats.baitMax } in the bucket · ${ d === 'gamepad' ? `D-pad ${ LEFT } ${ RIGHT }` : d === 'touch' ? 'Bait, in the actions wheel,' : '<kbd>B</kbd>' } changes it with the rod out`;

		} else if ( tab === 'finds' ) {

			// ((M15) what you've picked up off the beaches: who buys it and for what; a bottle's note to read again)
			body = s.finds.map( ( f ) => {

				const F = FINDS[ f.kind ], buyer = F.who ? `${ F.who === 'joe' ? 'Joe' : 'Marta' } pays $${ F.price }` : 'a keepsake';
				const btns = f.kind === 'bottle' ? `<button class="gm-mini" data-read="${ f.id }">Read</button>` : '';
				return item( F.name, `${ F.what } · ${ buyer }`, `<span class="gm-btns">${ btns }<button class="gm-mini" data-toss="${ f.id }">Toss</button></span>` );

			} ).join( '' ) || empty( 'The sea brings things in on the north beach, along the line of weed at the top of the tide: driftwood, floats, sea beans, now and then a bottle. Most after a blow from the north, and after a hurricane. The bay\'s beach has its own: sand dollars, sea glass, what the village has lost. Every shore has something.' );
			hint = 'Marta buys most of it; Joe knows a buyer for ambergris';

		} else if ( tab === 'shells' ) {

			// ((M16) the shell collection: ShellCase.js)
			( { body, hint } = shellTab( s, d ) );

		} else if ( tab === 'log' ) {

			// ((M17) a life list (LifeList.js; docs/m17/life-list.md): how far along you are, the slams had and to have, the billfish
			// let go, each kind you've caught with its first and its best (the day and the place), and each still to catch with
			// where to look (FishTable's hint))
			const yd = this.game.yearDay; // ((M22) when each kind runs: Season.runSaid)
			const L = lifeList( s ), ww = ( w ) => whenWhere( w, s.found ), set = this.game.app.settings;
			body = `<div class="gm-life"><span><b>${ L.n }</b> of ${ L.of } kinds</span>${ L.left.length ? `<button class="gm-mini" data-left>${ L.left.length } still to catch</button>` : '<span>every one!</span>' }<span class="gm-week-bar"><span style="width: ${ ( 100 * L.n / L.of ).toFixed( 1 ) }%"></span></span></div>`;
			// ((M17) the slams: had (with their days), and still to have (with the day's tally toward each))
			const today = slamToday( s, slamDay( set.day, set.timeOfDay ) );
			body += `<div class="gm-wanted"><span class="gm-wanted-h">Slams</span>${ [ ...slamRows( s ).map( ( t ) => item( t.name, t.meta ) ),
				...Object.keys( SLAMS ).filter( ( id ) => ! s.trophies[ 'slam:' + id ] ).map( ( id ) => leftItem( SLAMS[ id ].name, `${ upper( SLAMS[ id ].what ) }${ today[ id ].got.length ? ` · today ${ today[ id ].got.length } of ${ SLAMS[ id ].kinds.length }` : '' }` ) ) ].join( '' ) }</div>`;
			// ((M22) the legends: heard of, with what's known of each, and had, with its picture)
			body += this.game.legends.logHtml( item );
			// ((M16) and the billfish you've let go: the log's their trophy, and the button their picture)
			const won = trophyRows( s ).filter( ( t ) => t.species );
			// (its weight in its line, so on a narrow phone the line isn't squeezed beside the weight and the button)
			if ( won.length ) body += `<div class="gm-wanted"><span class="gm-wanted-h">Billfish, let go alive</span>${ won.map( ( t ) => item( t.name, `${ lb( t.kg ) } · ${ t.meta }`, `<button class="gm-mini" data-trophy="${ t.species }">See it</button>` ) ).join( '' ) }</div>`;
			// ((M19) the line-class records: your heaviest of each kind on each IGFA class it's been fought on, the lines' classes
			// first, then the tippets', lightest first)
			const rank = ( c ) => ( c[ 0 ] === 'f' ? 100 : 0 ) + classKg( c );
			const cls = Object.entries( s.log ).flatMap( ( [ k, e ] ) => FISH[ k ] && e.cls ? Object.entries( e.cls ).map( ( [ c, r ] ) => ( { k, c, r } ) ) : [] ).sort( ( a, b ) => rank( a.c ) - rank( b.c ) || b.r.kg - a.r.kg );
			if ( cls.length ) body += `<div class="gm-wanted"><span class="gm-wanted-h">Line-class records</span>${ cls.map( ( { k, c, r } ) => item( FISH[ k ].name, [ `on ${ classLabel( c ) }`, ww( r ) ].filter( Boolean ).join( ' · ' ), `<span class="gm-item-num">${ lb( r.kg ) }</span>` ) ).join( '' ) }</div>`;
			// (one caught once: its first is its best, told once)
			const once = ( e ) => e.count === 1 && e.first.day === e.best.day && e.first.place === e.best.place;
			body += `<span class="gm-list-h">Caught</span>` + ( L.caught.map( ( e ) => item( FISH[ e.species ].name, [ `${ e.count } caught`, once( e ) ? ww( e.best ) : ww( e.first ) && `first ${ ww( e.first ) }`, ! once( e ) && ww( e.best ) && `best ${ ww( e.best ) }`, runSaid( e.species, yd ) && upper( runSaid( e.species, yd ) ) ].filter( Boolean ).join( ' · ' ), `<span class="gm-item-num">${ lb( e.kg ) } · ${ sizeOf( e.species, e.cm ?? fishLengthCm( e.species, e.kg ) ) }</span>` ) ).join( '' )
				|| empty( 'Each kind you catch is logged here, with your best: the day and the place.' ) );
			if ( L.left.length ) body += `<span class="gm-list-h gm-left-h">Still to catch</span>${ L.left.map( ( e ) => leftItem( FISH[ e.species ].name, upper( e.hint ) + ( runSaid( e.species, yd ) ? ` · ${ runSaid( e.species, yd ) }` : '' ) ) ).join( '' ) }`;
			// ((M15) and the places you've fished: how many there, and the first)
			const places = Object.entries( s.places || {} ).filter( ( [ k ] ) => PLACES[ k ] );
			if ( places.length ) body += `<div class="gm-wanted"><span class="gm-wanted-h">Places you've fished</span>${ places.map( ( [ k, p ] ) => item( placeName( k, true ), `first ${ p.first && FISH[ p.first ] ? `a ${ FISH[ p.first ].name.toLowerCase() }` : 'a fish' }${ Number.isFinite( p.day ) ? `, day ${ p.day + 1 }` : '' }`, `<span class="gm-item-num">${ p.n } fish</span>` ) ).join( '' ) }</div>`;
			// ((M15) the far places you've come to and not fished yet, and how many are still out there)
			const seen = FAR_PLACES.filter( ( k ) => s.found[ k ] !== undefined && ! s.places[ k ] ), left = FAR_PLACES.filter( ( k ) => s.found[ k ] === undefined ).length;
			if ( seen.length || left ) body += `<div class="gm-wanted"><span class="gm-wanted-h">Far places you've found</span>${ seen.map( ( k ) => item( placeName( k, true ), `${ PLACES[ k ].what }${ Number.isFinite( s.found[ k ] ) ? `, day ${ s.found[ k ] + 1 }` : '' }`, '<span class="gm-item-num">no fish yet</span>' ) ).join( '' ) }${ left ? `<div class="gm-item"><span class="gm-item-main"><span class="gm-item-meta">${ left } more out there, not found yet</span></span></div>` : '' }</div>`;
			hint = 'Your bests, and where to look for the rest';

		} else if ( tab === 'chart' ) {

			// ((M15) your chart (Chart.js): your marks, how far and which way each is from you (magnetic, as the
			// compass), the names you've come to)
			const c = s.chart, a = this.game.app, aboard = a.player.mode === 'boat' || a.player.mode === 'deck';
			const at = aboard && a.boatCtl ? a.boatCtl.position : a.camera.position;
			const named = NAMES.filter( ( n ) => c.named( n.id ) && ! n.peak ).map( namedAs );
			// ((M16) and the whole chart to look at: ChartMap)
			body = `<div class="gm-chartmap-slot"></div><div class="gm-shop-row"><span>Mark where you are<small>${ c.own } of ${ MAX_MARKS } marks · on the map and the boat's plotter</small></span><button class="gm-btn" data-mark>Mark here</button></div>`
				+ c.marks.map( ( m ) => {

					const leg = legTo( at.x, at.z, m.x, m.z ), far = leg.m < 1852 * 0.2 ? feet( leg.m ) : `${ ( leg.m / 1852 ).toFixed( 1 ) } NM`;
					// ((M22) a trap's: how it is, and no taking off a mark with a trap at it: it's how one with no buoy's found, and it goes as it's hauled)
					const trap = m.trap ? this.game.traps.markSaid( m.id ) || this.game.crab.markSaid( m.id ) : null;
					return item( `${ m.trap ? 'Trap' : 'Mark' } ${ m.id }`, `${ far } · ${ String( magnetic( leg.bearing ) ).padStart( 3, '0' ) }°${ trap ? ` · ${ trap }` : Number.isFinite( m.day ) ? ` · day ${ m.day + 1 }` : '' }`, trap ? '' : '<span class="gm-btns">' + `<button class="gm-mini" data-unmark="${ m.id }">Remove</button></span>` );

				} ).join( '' );
			// ((M22) and the rings of the legends you've heard of: how far each is)
			body += this.game.legends.chartRows( item, ( x, z ) => {

				const leg = legTo( at.x, at.z, x, z );
				return `${ leg.m < 1852 * 0.2 ? feet( leg.m ) : `${ ( leg.m / 1852 ).toFixed( 1 ) } NM` } · ${ String( magnetic( leg.bearing ) ).padStart( 3, '0' ) }°`;

			} );
			if ( ! c.marks.length ) body += empty( 'Your chart\'s drawn in where you go: the coast as you see it, the far grounds\' depths as you run over them, each place\'s name as you come to it. Mark a good spot to find it again.' );
			if ( named.length ) body += `<div class="gm-wanted"><span class="gm-wanted-h">Named on your chart</span><p class="gm-sub">${ named.join( ' · ' ) }</p></div>`;
			// ((M17) the day's tides, as the chart's table gives them: each turn's time and height over its datum)
			body += `<div class="gm-wanted"><span class="gm-wanted-h">Tides, day ${ Math.max( 1, Math.floor( a.settings.day ) || 1 ) }</span><p class="gm-sub">${ tidesOf( a.settings.day ).map( ( t ) => tideText( t, a.portal && a.portal.locale ) ).join( ' · ' ) }</p><p class="gm-sub">Heights over chart datum (mean lower low water); depths on the chart are below it, and the green dries at low water</p></div>`;
			hint = `${ d === 'touch' ? 'Mark here' : d === 'gamepad' ? 'Mark here' : '<kbd>P</kbd>' } marks where you are${ c.bought ? '' : ' · Marta sells a chart of the island' }${ { gamepad: ' · Stick moves the map, <kbd>RB</kbd> <kbd>LB</kbd> zoom, <kbd>RT</kbd> where you are', keyboard: ' · <kbd>WASD</kbd> moves the map, <kbd>+</kbd> <kbd>-</kbd> zoom, <kbd>F</kbd> where you are' }[ d ] || '' }`;

		} else if ( tab === 'records' ) {

			body = isle.map( ( [ k, r ] ) => item( FISH[ k ].name, ( r.id === me ? '<b>You</b>' : escape( r.who || '?' ) ) + ( { s: ' · speared', n: ' · netted', h: ' · by hand', p: ' · potted' }[ r.m ] || '' ), `<span class="gm-item-num">${ lb( r.kg ) }${ r.cm ? ` · ${ sizeOf( k, r.cm ) }` : '' }</span>` ) ).join( '' )
				|| empty( 'None yet: the first of each kind anyone lands here sets one.' );
			// ((M15) and each place's: the heaviest fish anyone's had there; a far place named once you've found it)
			const at = Object.entries( together.records ).filter( ( [ k, r ] ) => k[ 0 ] === '@' && PLACES[ k.slice( 1 ) ] && FISH[ r.s ] ).sort( ( a, b ) => b[ 1 ].kg - a[ 1 ].kg );
			if ( at.length ) body += `<div class="gm-wanted"><span class="gm-wanted-h">The heaviest from each place</span>${ at.map( ( [ k, r ] ) => item( farName( k.slice( 1 ), s.found, true ), `${ FISH[ r.s ].name } · ${ r.id === me ? '<b>You</b>' : escape( r.who || '?' ) }`, `<span class="gm-item-num">${ lb( r.kg ) }</span>` ) ).join( '' ) }</div>`;
			// ((M17) and everyone's life list: how many kinds each has had, and their slams ('#' and their id: Together's)
			const lives = Object.entries( together.records ).filter( ( [ k ] ) => k[ 0 ] === '#' ).sort( ( a, b ) => b[ 1 ].k - a[ 1 ].k );
			if ( lives.length ) body += `<div class="gm-wanted"><span class="gm-wanted-h">Life lists</span>${ lives.map( ( [ k, r ] ) => item( k.slice( 1 ) === me ? '<b>You</b>' : escape( r.who || '?' ), r.sl.length ? slamTold( r.sl ).map( ( id ) => SLAMS[ id ].name ).join( ', ' ) : 'no slams yet', `<span class="gm-item-num">${ r.k } of ${ KINDS } kinds</span>` ) ).join( '' ) }</div>`;
			hint = 'The heaviest of each kind anyone here has landed, from each place, and everyone\'s kinds';

		} else {

			body = `<div class="gm-looks">${ LOOKS.map( ( l ) => {

				const [ who, wear ] = LOOK_NAMES[ l ].split( ' · ' ), on = l === together.myLook;
				return `<button class="gm-look${ on ? ' is-on' : '' }" data-look="${ l }" aria-pressed="${ on }"><b>${ who }</b><span>${ upper( wear || '' ) }</span></button>`;

			} ).join( '' ) }</div>`;
			hint = d === 'gamepad' ? 'How the others see you. <kbd>RT</kbd> for the next one' : 'How the others on the island see you';

		}

		// (the list keeps its place when the same tab is drawn again: a fish released, a record broken)
		const old = this.inv.querySelector( '.gm-list' );
		const scroll = old && this._invDrawn === tab ? old.scrollTop : 0;
		this._invDrawn = tab;
		const keys = d === 'touch' ? '' : `<span class="gm-tabs-keys">${ d === 'gamepad' ? 'D-pad' : `<kbd>${ LEFT }</kbd><kbd>${ RIGHT }</kbd>` }</span>`;
		this.inv.innerHTML = `
			<div class="gm-head"><h2>${ box.whose ? `${ escape( box.whose ) }'s ${ box.word }` : box.word === 'hold' ? 'Fish hold' : 'Cooler' }</h2>
			<p class="gm-sub">${ box.whose || box.by.length ? `Yours: ${ s.inventory.length } fish · ${ pounds( s.holdKg ) } lb · worth ${ cash( s.holdValue ) } · ${ box.by.length ? `${ othersIn( box ) } · ` : '' }${ roomSaid( bars ) }, in all` : `${ s.inventory.length } fish · ${ roomSaid( bars ) } · worth ${ cash( s.holdValue ) }` }${ this.game.daysOut.boxSaid( bars ) }${ bars.spare >= 0.5 ? `<span class="gm-spare"> ${ lbs( bars.spare ) } lb of spare ice gives way as fish go in</span>` : '' }</p></div>
			<div class="gm-tabs" role="tablist">${ tabs.map( ( [ id, label, n ] ) => `<button class="gm-tab${ id === tab ? ' is-on' : '' }" role="tab" aria-selected="${ id === tab }" data-tab="${ id }">${ label }${ n ? `<small>${ n }</small>` : '' }</button>` ).join( '' ) }${ keys }</div>
			<div class="gm-list" role="tabpanel">${ body }</div>
			<div class="gm-foot"><span class="gm-sub">${ hint }</span><button class="gm-btn is-ghost" data-close>${ this.keyed( 'Close', 'I', 'Back' ) }</button></div>`;
		this.inv.querySelector( '.gm-list' ).scrollTop = scroll;
		this.inv.querySelector( '[data-close]' ).onclick = () => this.toggleInventory( false );
		for ( const b of this.inv.querySelectorAll( '[data-tab]' ) ) b.onclick = () => this.showTab( b.dataset.tab );
		if ( tab === 'shells' ) bindShellTab( this.inv, s, () => this.renderInventory() );
		if ( tab === 'chart' ) ( this._chartMap ||= new ChartMap( this.game ) ).mount( this.inv.querySelector( '.gm-chartmap-slot' ) );
		for ( const b of this.inv.querySelectorAll( '[data-release]' ) ) b.onclick = () => s.release( Number( b.dataset.release ) );
		for ( const b of this.inv.querySelectorAll( '[data-trophy]' ) ) b.onclick = () => this.game.showTrophy( b.dataset.trophy );
		for ( const b of this.inv.querySelectorAll( '[data-legend]' ) ) b.onclick = () => this.game.showLegend( b.dataset.legend );
		// ((M17) the life list's kinds still to catch, down the list)
		for ( const b of this.inv.querySelectorAll( '[data-left]' ) ) b.onclick = () => {

			const list = this.inv.querySelector( '.gm-list' ), h = list.querySelector( '.gm-left-h' );
			if ( h ) list.scrollTop = h.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop - 4;

		};
		for ( const b of this.inv.querySelectorAll( '[data-cut]' ) ) b.onclick = () => {

			const n = s.cutBait( Number( b.dataset.cut ) );
			if ( n ) this.toast( `Cut into ${ n } chunks of bait`, 1800 );

		};
		for ( const b of this.inv.querySelectorAll( '[data-bait]' ) ) b.onclick = () => s.pickBait( b.dataset.bait || null );
		for ( const b of this.inv.querySelectorAll( '[data-toss]' ) ) b.onclick = () => s.dropFind( b.dataset.toss );
		for ( const b of this.inv.querySelectorAll( '[data-read]' ) ) b.onclick = () => {

			const f = s.finds.find( ( q ) => q.id === b.dataset.read );
			if ( f ) this.showNote( messageOf( f.seed ) );

		};
		for ( const b of this.inv.querySelectorAll( '[data-dump]' ) ) b.onclick = () => s.dumpBait( b.dataset.dump );
		for ( const b of this.inv.querySelectorAll( '[data-unmark]' ) ) b.onclick = () => {

			s.chart.unmark( Number( b.dataset.unmark ) );
			s.save();
			this.renderInventory();

		};
		const mk = this.inv.querySelector( '[data-mark]' );
		if ( mk ) mk.onclick = () => this.game.addMark();
		for ( const b of this.inv.querySelectorAll( '[data-look]' ) ) b.onclick = () => {

			together.setLook( b.dataset.look );
			this.renderInventory();

		};

	}

	showTab( tab ) {

		this.invTab = tab;
		this.renderInventory();

	}

	// the next or previous tab (← → on a keyboard, the d-pad)
	cycleTab( step ) {

		const list = this._invTabs || [ 'fish' ];
		const i = Math.max( 0, list.indexOf( this.invTab ) );
		this.showTab( list[ ( i + step + list.length ) % list.length ] );

	}

	// (a gamepad on the Islander tab) the next islander
	nextLook() {

		const together = this.game.app && this.game.app.together;
		if ( ! together ) return;
		together.setLook( LOOKS[ ( LOOKS.indexOf( together.myLook ) + 1 ) % LOOKS.length ] );
		this.renderInventory();

	}

	// ((M16) no pointer on the Shells tab) the next shell's close look, or the last's; it's at the top of the page
	nextShell( step ) {

		stepShell( step );
		this.renderInventory();
		const body = this.inv.querySelector( '.gm-shelllook' );
		if ( body && body.scrollIntoView ) body.scrollIntoView( { block: 'nearest' } );

	}

	// ---- fish stand
	openStand( vendor ) {

		this.standOpen = true;
		this.vendor = vendor;
		this._standDrawn = null; // (opened again: its list from the top)
		this.toggleInventory( false );
		// (Salt Life) Joe pays your share of a filled week's order when he's in
		if ( vendor.kind === 'buyer' && this.game.collectWeek ) this.game.collectWeek();
		this.renderTrader();
		this.stand.classList.add( 'is-open' );
		releaseMouse();

	}

	closeStand() {

		this.standOpen = false;
		this.stand.classList.remove( 'is-open' );
		this.game.paidNote = 0;
		this.game.legends.hush();
		this._campPaid = 0; // ((M19) Pearl's word on paying for the challenges said the once)

	}

	// (Salt Life) a trader's part of the day's wanted list ('joe' | 'marta'): a block over the list, each
	// fish with what it pays, where it bites and how many you've brought
	// ((M19) box: his night box, where his bait tank's order isn't taken)
	wantedBlock( who, title, box = false ) {

		const g = this.game, s = g.state;
		const rows = ( g.orders || [] ).filter( ( o ) => o.who === who && ! ( box && o.bait ) ).map( ( o ) => {

			const n = s.filledOf( o, g.tradeDay ), hint = o.place ? orderPlace( o ) : o.bait ? 'for his bait tank, live' : biteHint( o.species ); // ((M19) the bait's Joe's
			return item( FISH[ o.species ].name, `${ orderTerms( o ) }${ hint ? ` · ${ hint }` : '' }`, `<span class="gm-item-num">${ n } / ${ o.max }</span>` )
				.replace( 'class="gm-item"', `class="gm-item${ n >= o.max ? ' is-done' : '' }"` );

		} ).join( '' );
		return rows ? `<div class="gm-wanted"><span class="gm-wanted-h">${ title }</span>${ rows }</div>` : '';

	}

	// (Salt Life) the week's order at Joe's (WeekOrder.js): what it is, how far the group has got and
	// what you've brought; once it's filled, your share of the bonus
	weekBlock( box ) {

		const g = this.game, t = g.week ? g.week() : null;
		if ( ! t ) return '';
		const me = g.app.together.me.id, got = delivered( t ), mine = mineOf( t, me ), done = filled( t ), share = shareOf( t, me );
		const days = Math.ceil( ( weekEnds( t.week ) - Date.now() ) / 864e5 );
		const when = days > 1 ? `${ days } days left` : 'last day';
		const helped = Object.keys( t.by ).length;
		const meta = done ? `filled by ${ helped === 1 ? ( mine ? 'you' : 'one islander' ) : `${ helped } of you` }` : `for a restaurant on the mainland · pays ×${ WEEK_MUL }`;
		const note = done ? ( share ? `Your share of the $${ t.bonus } bonus: $${ share }${ g.state.weekPaid !== null && g.state.weekPaid >= t.week ? ', paid' : box ? '. Joe pays it when he\'s in' : '' }.` : 'A new order next week.' )
			: `$${ t.bonus } bonus when it's filled, shared by what each of you brings.${ mine ? ` You've brought ${ pounds( mine ) } lb.` : '' }`;
		const row = item( FISH[ t.species ].name, meta, `<span class="gm-item-num">${ done ? `${ CHECK } ` : '' }${ pounds( Math.min( got, t.kg ) ) } / ${ pounds( t.kg ) } lb</span>` );
		return `<div class="gm-wanted"><span class="gm-wanted-h">The week's order${ done ? '' : ` · ${ when }` }</span>${ row }<div class="gm-week-bar"><span style="width:${ Math.min( 100, got / t.kg * 100 ).toFixed( 1 ) }%"></span></div><span class="gm-week-note">${ note }</span></div>`;

	}

	// the last ¾ hour before a trader shuts
	closingSoon( v ) {

		const h = this.game.hour, close = v.hours && v.hours[ 1 ];
		return !! v.open && close !== undefined && h < close && close - h <= 0.75;

	}

	// an hour of the day as the person reads it ('7:00 PM')
	at( hour ) {

		const p = this.game.app && this.game.app.portal;
		return timeText( hour, p && p.locale, 30 );

	}

	renderStand() {

		const g = this.game, s = g.state;
		const v = this.vendor || { name: 'Fish buyer', open: true };
		// (Salt Life) Joe's price and his wanted list; gone home, his night box
		const box = ! v.open, terms = g.saleTerms ? g.saleTerms( v ) : null;
		const all = s.quote( null, terms );
		const rows = s.inventory.map( ( f ) => {

			const q = s.quote( [ f.id ], terms );
			return fishItem( f, `<button class="gm-mini" data-sell="${ f.id }">${ box ? 'Drop' : 'Sell' }</button>`, q.prices.get( f.id ), q.wanted > 0 || q.weekN > 0 );

		} ).join( '' );
		// ((M9) or he's shut for the weather)
		const sub = box ? `${ v.boarded ? 'Joe\'s boarded up for the hurricane' : v.weatherShut ? 'Joe\'s shut for the weather' : `Joe's back at ${ this.at( v.hours[ 0 ] ) }` }. The box pays ${ Math.round( NIGHT_BOX * 100 ) }% of his price, and his orders in full.`
			: g.paidNote ? `The restaurant's paid for the week's order. Here's your share: $${ g.paidNote }.`
			: this.closingSoon( v ) ? `Last orders: I shut at ${ this.at( v.hours[ 1 ] ) }.`
			: s.inventory.length ? v.greeting || 'Let\'s see what you caught.' : v.idle || 'Come back when you\'ve got fish.';
		// the wanted list and the week's order scroll with the fish, under the title and over the
		// buttons: on a short screen they'd leave no room for either. On a phone on its side with
		// room, they're beside the fish (gm-split, game-ui.css)
		const orders = this.joeBait( box ) + this.wantedBlock( 'joe', 'Wanted today', box ) + this.weekBlock( box ) + ( box ? '' : this.findsBlock( 'joe', 'He\'ll take off your hands' ) );
		this.drawStand( v, `
			<div class="gm-head"><h2>${ box ? 'Joe\'s night box' : v.name }</h2>
			<p class="gm-sub">${ sub }</p></div>
			<div class="gm-list${ orders ? ' gm-split' : '' }"><div class="gm-orders">${ orders }</div><div class="gm-rows">${ rows || '<div class="gm-empty">Your cooler is empty.</div>' }</div></div>
			<div class="gm-foot"><button class="gm-btn is-ghost" data-close>${ this.keyed( 'Leave', 'E', 'B' ) }</button><button class="gm-btn" data-all ${ s.inventory.length ? '' : 'disabled' }>${ box ? 'Drop all' : 'Sell all' } · ${ cash( all.total ) }</button></div>` );
		this.stand.querySelector( '[data-close]' ).onclick = () => this.closeStand();
		this.stand.querySelector( '[data-all]' ).onclick = () => this.game.sellAll();
		for ( const b of this.stand.querySelectorAll( '[data-sell]' ) ) b.onclick = () => this.game.sell( [ Number( b.dataset.sell ) ] );
		this.bindFinds( 'joe' );
		this.bindBait( () => this.renderStand() );

	}

	// (M19) Joe's bait and ice (stream STALLS: docs/m19/stalls.md): the bucket's live bait fish for his bait tank's order, ice for
	// her box, the frozen bait by the lot (and his live shrimp and sardines), trap bait once you've traps. Out of hours, ice from the
	// chest by his night box, on trust ((M22) and trap bait: traps are worked at first light, before he's there)
	joeBait( box ) {

		const g = this.game, s = g.state, trap = this.potBait( box ) + this.trapBait( box );
		if ( box ) return `${ trap }<div class="gm-wanted"><span class="gm-wanted-h">His ice chest</span>${ g.daysOut.iceRow( true ) }</div>`;
		const bq = s.quoteBait( g.saleTerms( this.vendor ) );
		const bucket = bq && bq.n ? item( `${ FISH[ bq.species ].name }<small class="is-wanted">wanted</small>`, `${ bq.n } live from your bait bucket · $${ bq.each } each`, `<span class="gm-item-val">$${ bq.total }</span>`, `<button class="gm-mini" data-sellbait>Sell ${ bq.n }</button>` ) : '';
		const lots = BAIT_IDS.filter( ( k ) => BAITS[ k ].price && ! BAITS[ k ].lure && ( ! BAITS[ k ].seller || BAITS[ k ].seller === 'joe' ) ).map( ( k ) => lotRow( s, k ) ).join( '' );
		return `${ trap }<div class="gm-wanted"><span class="gm-wanted-h">Bait and ice</span>${ bucket }${ g.daysOut.iceRow() }${ lots }</div>`;

	}

	// (M22) and the crab pots', a tub at a time
	potBait( trust ) {

		const s = this.game.state, own = ownedPots( s.upgrades );
		if ( ! own ) return '';
		const have = potCovers( s.crab, s.upgrades );
		return `<div class="gm-wanted"><span class="gm-wanted-h">For your crab pots</span><div class="gm-shop-row"><span>A tub of fish heads and frames, bait for ${ POT_BAIT.per } pots${ trust ? ' · from his ice chest, on trust' : '' }<small>${ have ? `You've ${ have }` : `None aboard · a pot with no bait catches next to nothing. ${ own } pots to bait` }</small></span><button class="gm-btn" data-potbait ${ s.money < POT_BAIT.price ? 'disabled' : '' }>Buy · $${ POT_BAIT.price }</button></div></div>`;

	}

	// (M17) trap bait, for whoever has traps ((M22) first of what he sells, under a heading of its own, and how far what you've got goes)
	trapBait( trust ) {

		const s = this.game.state, own = ownedTraps( s.upgrades );
		if ( ! own ) return '';
		const has = baitCovers( s.traps, s.upgrades ), loaded = baitedAboard( s.traps, s.upgrades );
		const you = `${ has ? `You've ${ has }` : 'You\'ve none: a trap with no bait fishes about a third as well' }${ loaded ? ` · ${ loaded } aboard ${ loaded === 1 ? 'is' : 'are' } baited already` : '' }`;
		return `<div class="gm-wanted"><span class="gm-wanted-h">For your lobster traps</span><div class="gm-shop-row"><span>Trap bait for ${ BAIT.per } traps${ trust ? ' · from his ice chest, on trust' : '' }<small>${ you }</small><small>Fish heads and cowhide, good for about ${ BAIT.nights } nights · load it at her hauler before you set each one</small>${ shutSaid( this.game.yearDay ) ? `<small class="is-wanted">${ upper( shutSaid( this.game.yearDay ) ) }. What\'s in your cooler from before he\'ll still buy</small>` : '' }</span><button class="gm-btn" data-trapbait ${ BAIT.price > s.money ? 'disabled' : '' }>$${ BAIT.price }</button></div></div>`;

	}

	// (M19) a stall's bait buttons bound: lots, the bucket's sale, trap bait, ice (again: the panel drawn afresh)
	bindBait( again ) {

		const g = this.game;
		for ( const b of this.stand.querySelectorAll( '[data-lot]' ) ) b.onclick = () => {

			g.buyBait( b.dataset.lot );
			again();

		};
		const sb = this.stand.querySelector( '[data-sellbait]' );
		if ( sb ) sb.onclick = () => g.sellBait();
		// ((M22) and the crab pots')
		const pb = this.stand.querySelector( '[data-potbait]' );
		if ( pb ) pb.onclick = () => {

			g.crab.buyBait();
			again();

		};
		const tb = this.stand.querySelector( '[data-trapbait]' );
		if ( tb ) tb.onclick = () => {

			g.traps.buyBait();
			again();

		};
		g.daysOut.bindShop( this.stand, again );

	}

	// the open trader's panel: Marta's shop, (M15) Pearl's camp, or Joe's stand
	renderTrader() {

		const k = this.vendor && this.vendor.kind;
		if ( k === 'shop' ) this.renderShop();
		else if ( k === 'camp' ) this.renderCamp();
		else if ( k === 'villager' ) this.game.folk.render( this, this.vendor ); // ((M22) Folk.js)
		else this.renderStand();

	}

	// (M15) Pearl at the fish camp on the north beach: your catch at her price (Joe's, less the trip round to
	// market), diesel from her drums at hers; gone round to market, nothing
	renderCamp() {

		const g = this.game, s = g.state, v = this.vendor, name = v.name.split( ' ·' )[ 0 ];
		if ( ! v.open ) {

			this.drawStand( v, `
				<div class="gm-head"><h2>${ v.name }</h2>
				<p class="gm-sub">${ v.boarded ? `${ name }'s boarded up for the hurricane` : v.weatherShut ? `${ name }'s shut for the weather` : `${ name }'s gone round to market with the day's fish. She's back at ${ this.at( v.hours[ 0 ] ) }` }.</p></div>
				<div class="gm-foot"><span class="gm-sub">Her drums are locked while she's away</span><button class="gm-btn is-ghost" data-close>${ this.keyed( 'Leave', 'E', 'B' ) }</button></div>` );
			this.stand.querySelector( '[data-close]' ).onclick = () => this.closeStand();
			return;

		}

		const terms = g.saleTerms( v ), all = s.quote( null, terms );
		const rows = s.inventory.map( ( f ) => fishItem( f, `<button class="gm-mini" data-sell="${ f.id }">Sell</button>`, s.quote( [ f.id ], terms ).prices.get( f.id ), false ) ).join( '' );
		// ((M19) what she's owed you for her challenges, paid as you come by; her bait, cut conch and hermit crabs; the day's challenges)
		const paid = s.collectChallenges();
		if ( paid > 0 ) this._campPaid = paid;
		const bait = BAIT_IDS.filter( ( k ) => BAITS[ k ].seller === 'pearl' ).map( ( k ) => lotRow( s, k ) ).join( '' );
		const day = g.challenges && g.challenges.today ? g.challenges.today() : null;
		const challenges = day ? `<div class="gm-wanted"><span class="gm-wanted-h">Pearl's challenges today</span>${ day.list.map( ( c ) => item( { rod: 'With a rod', spear: 'With a speargun', net: 'With the cast net' }[ c.id ], c.what, `<span class="gm-item-val">$${ c.pay }</span>`, c.done ? '<span class="gm-have">Done</span>' : '' ).replace( 'class="gm-item"', `class="gm-item${ c.done ? ' is-done' : '' }"` ) ).join( '' )}</div>` : '';
		// ((M16) what your boat burns, at what she charges over Marta)
		const missing = s.stats.fuelL - s.fuelL, F = fuelOf( s.boat ), litre = fuelPrice( s.boat, CAMP.fuel );
		const fuelRow = ! F ? '' : `<div class="gm-shop-row"><span>${ F.name } · $${ ( litre * GAL ).toFixed( 2 ) } / gal<small>From her drums by the jetty · tank: ${ gallons( s.fuelL ) } of ${ gallons( s.stats.fuelL ) } gal</small></span>${ missing > 0.5 ? `<button class="gm-btn" data-fuel ${ s.money < litre ? 'disabled' : '' }>Fill · $${ Math.min( s.refuelCost( litre ), Math.floor( s.money / litre ) * litre ) }</button>` : '<span class="gm-have">Full</span>' }</div>`;
		const sub = this.closingSoon( v ) ? `I'm off round to market at ${ this.at( v.hours[ 1 ] ) }.` : F ? ( s.inventory.length ? v.greeting : v.idle ) : s.inventory.length ? 'Paddled round from the bay? I\'ll take what you caught.' : 'Nothing today? Come back when you\'ve got fish.';
		this.drawStand( v, `
			<div class="gm-head"><h2>${ v.name }</h2>
			<p class="gm-sub">${ this._campPaid ? `Here's your money for the challenges: $${ this._campPaid }. ` : '' }${ sub } She pays ${ Math.round( CAMP.rate * 100 ) }% of Joe's price. You have $${ s.money.toLocaleString() }</p></div>
			<div class="gm-list">${ challenges }${ bait ? `<div class="gm-wanted"><span class="gm-wanted-h">Her bait</span>${ bait }</div>` : '' }${ fuelRow }<div class="gm-rows">${ rows || '<div class="gm-empty">Your cooler is empty.</div>' }</div></div>
			<div class="gm-foot"><button class="gm-btn is-ghost" data-close>${ this.keyed( 'Leave', 'E', 'B' ) }</button><button class="gm-btn" data-all ${ s.inventory.length ? '' : 'disabled' }>Sell all · $${ all.total }</button></div>` );
		// (each drawn again by the state's change: refresh)
		this.stand.querySelector( '[data-close]' ).onclick = () => this.closeStand();
		this.stand.querySelector( '[data-all]' ).onclick = () => this.game.sellAll();
		for ( const b of this.stand.querySelectorAll( '[data-sell]' ) ) b.onclick = () => this.game.sell( [ Number( b.dataset.sell ) ] );
		const f = this.stand.querySelector( '[data-fuel]' );
		if ( f ) f.onclick = () => this.game.refuel( litre );
		this.bindBait( () => this.renderCamp() );

	}

	// (M15) what a trader ('marta' | 'joe') buys of your finds: a block of them, each with its price, and all of
	// them at once
	findsBlock( who, title ) {

		const s = this.game.state, q = s.quoteFinds( who );
		if ( ! q.items.length ) return '';
		const rows = q.items.map( ( f ) => item( FINDS[ f.kind ].name, FINDS[ f.kind ].what, `<span class="gm-item-val">$${ FINDS[ f.kind ].price }</span>`, `<button class="gm-mini" data-sellfind="${ f.id }">Sell</button>` ) ).join( '' );
		return `<div class="gm-wanted"><span class="gm-wanted-h">${ title }</span>${ rows }${ q.items.length > 1 ? `<button class="gm-mini" data-sellfinds>Sell them all · $${ q.total }</button>` : '' }</div>`;

	}

	bindFinds( who ) {

		for ( const b of this.stand.querySelectorAll( '[data-sellfind]' ) ) b.onclick = () => this.game.sellFinds( who, [ b.dataset.sellfind ] );
		const all = this.stand.querySelector( '[data-sellfinds]' );
		if ( all ) all.onclick = () => this.game.sellFinds( who );

	}

	// (M15) a message in a bottle's note, unrolled
	showNote( m ) {

		this.noteOpen = true;
		this.note.innerHTML = `
			<div class="gm-head"><h2>A message in a bottle</h2><p class="gm-sub">From ${ escape( m.from ) }</p></div>
			<div class="gm-list"><p class="gm-note-text">${ OPEN_QUOTE }${ escape( m.text ) }${ CLOSE_QUOTE }</p></div>
			<div class="gm-foot"><span class="gm-sub">Kept in your finds</span><button class="gm-btn is-ghost" data-close>${ this.keyed( 'Close', 'E', 'B' ) }</button></div>`;
		this.note.querySelector( '[data-close]' ).onclick = () => this.closeNote();
		this.note.classList.add( 'is-open' );
		releaseMouse();

	}

	// (M15) Marta's note: what happened to your boat while you were away (Away.tellOf) ((M22) or what else it's about, `sub`)
	showAwayNote( paragraphs, sub = 'While you were away' ) {

		this.noteOpen = true;
		this.note.innerHTML = `
			<div class="gm-head"><h2>A note from Marta</h2><p class="gm-sub">${ sub }</p></div>
			<div class="gm-list">${ paragraphs.map( ( p ) => `<p class="gm-note-text">${ escape( p ) }</p>` ).join( '' ) }<p class="gm-note-text">${ EM_DASH } Marta</p></div>
			<div class="gm-foot"><span></span><button class="gm-btn is-ghost" data-close>${ this.keyed( 'Close', 'E', 'B' ) }</button></div>`;
		this.note.querySelector( '[data-close]' ).onclick = () => this.closeNote();
		this.note.classList.add( 'is-open' );
		releaseMouse();

	}

	closeNote() {

		this.noteOpen = false;
		this.note.classList.remove( 'is-open' );

	}

	// a trader's panel drawn again, its list (or Joe's two columns) keeping its place for the same
	// trader (a fish sold, a thing bought)
	drawStand( v, html ) {

		const scrollers = () => this.stand.querySelectorAll( '.gm-list, .gm-orders, .gm-rows' );
		const was = this._standDrawn === v ? [ ...scrollers() ].map( ( e ) => e.scrollTop ) : [];
		this._standDrawn = v;
		this.stand.innerHTML = html;
		this.game.legends.decorate( v, this.stand ); // ((M22) what they've heard of: Joe's, Marta's and Pearl's, over what they sell)
		scrollers().forEach( ( e, i ) => e.scrollTop = was[ i ] || 0 );

	}

}

// (M19) a lot of bait, as Joe and Pearl sell it: its name, how many come, how many you have, its price
function lotRow( s, k ) {

	const B = BAITS[ k ];
	return `<div class="gm-shop-row"><span>${ B.name }<small>${ B.per > 1 ? `${ B.per } at a time` : 'A block' } · you have ${ s.bait[ k ] | 0 }</small></span><button class="gm-btn" data-lot="${ k }" ${ B.price > s.money ? 'disabled' : '' }>$${ B.price }</button></div>`;

}

GameHUD.prototype.renderShop = function () {

	// ((M16) typing her name: not drawn again under you)
	if ( this._fleetTyping ) return;
	const g = this.game, s = g.state;
	const v = this.vendor;
	const missing = s.stats.fuelL - s.fuelL, F = fuelOf( s.boat ), litre = fuelPrice( s.boat );
	const fuelRow = ! F ? '' : `<div class="gm-shop-row"><span>${ F.name } · $${ ( litre * GAL ).toFixed( 2 ) } / gal<small>Tank: ${ gallons( s.fuelL ) } of ${ gallons( s.stats.fuelL ) } gal</small></span>${ missing > 0.5 ? `<button class="gm-btn" data-fuel ${ s.money < litre ? 'disabled' : '' }>Fill · $${ s.refuelCost() }</button>` : '<span class="gm-have">Full</span>' }</div>`;
	// (Salt Life) your boat drifted off: Marta tows her back to the dock (out of hours too: into the box)
	const job = g.towJob ? g.towJob() : null;
	const towRow = job ? `<div class="gm-shop-row"><span>Tow your boat in<small>She's drifted ${ farOff( job.metres ) } off the dock</small></span><button class="gm-btn" data-tow>Tow · $${ Math.min( job.fee, s.money ) }</button></div>` : '';
	// (M10) her hull: Marta repairs it while she's open, with the boat at her dock (as far as your money goes)
	const fix = g.repairJob ? g.repairJob() : null;
	const pays = fix ? Math.min( fix.fee, s.money ) : 0;
	// (M13) ahead of a hurricane she hauls your boat out onto a cradle ashore, and puts her back in after
	const haul = g.haulJob ? g.haulJob() : null;
	const haulRow = ! haul ? '' : haul.back !== undefined
		? `<div class="gm-shop-row"><span>Put her back in<small>${ haul.back ? 'She\'s on her cradle ashore · the hurricane\'s gone by' : 'She\'s on her cradle ashore until the hurricane\'s gone by' }</small></span><button class="gm-btn" data-relaunch>Back in</button></div>`
		: `<div class="gm-shop-row"><span>Haul her out for the hurricane<small>${ haul.here ? 'On a cradle ashore, out of the storm · back in once it\'s gone by' : 'Bring her in to the dock first' }</small></span>${ haul.here ? `<button class="gm-btn" data-haul ${ s.money < haul.fee ? 'disabled' : '' }>Haul out · $${ haul.fee }</button>` : '' }</div>`;
	const repairRow = fix ? `<div class="gm-shop-row"><span>Repair the hull<small>${ fix.here ? `She's ${ Math.round( fix.wear * 100 ) }% worn${ pays < fix.fee ? ` · $${ fix.fee } for all of it` : '' }` : 'Bring her in to the dock first' }</small></span>${ fix.here ? `<button class="gm-btn" data-repair ${ pays < 1 ? 'disabled' : '' }>Repair · $${ pays }</button>` : '' }</div>` : '';
	const bindFuel = () => {

		const f = this.stand.querySelector( '[data-fuel]' );
		if ( f ) f.onclick = () => this.game.refuel();
		const t = this.stand.querySelector( '[data-tow]' );
		if ( t ) t.onclick = () => {

			this.game.tow();
			this.renderShop();

		};
		this.stand.querySelector( '[data-close]' ).onclick = () => this.closeStand();

	};
	// (Salt Life) gone home: the diesel is on the honesty box, the gear waits for her
	if ( v.open === false ) {

		this.drawStand( v, `
			<div class="gm-head"><h2>Marta's honesty box</h2>
			<p class="gm-sub">${ v.boarded ? 'Marta\'s boarded up for the hurricane' : v.weatherShut ? 'Marta\'s shut for the weather' : `Marta's back at ${ this.at( v.hours[ 0 ] ) }` }. ${ F ? `The ${ F.name.toLowerCase() }'s left out: pay into the box.` : 'Everything\'s locked up.' } You have $${ s.money.toLocaleString() }</p></div>
			<div class="gm-list">${ towRow }${ fuelRow }</div>
			<div class="gm-foot"><span class="gm-sub">Gear when she's back</span><button class="gm-btn is-ghost" data-close>${ this.keyed( 'Leave', 'E', 'B' ) }</button></div>` );
		bindFuel();
		return;

	}

	// ((M19) what she's after is her tag-and-release asks; the bait tank's, the bait and the ice are Joe's now: renderStand)
	// ((M16) your own gear, then the boat's you're in: the others' wait till you are)
	const track = ( [ key, track ] ) => {

		const cur = track.levels[ s.upgrades[ key ] | 0 ];
		const next = nextLevel( s.upgrades, key );
		// ((M19) one that needs another fitted first says so: UPGRADES' needs)
		const needs = next && ! s.hasNeeds( key ) ? UPGRADES[ track.needs ] : null;
		const btn = next
			? `<button class="gm-btn" data-buy="${ key }" ${ next.cost > s.money || needs ? 'disabled' : '' }>$${ next.cost }</button>`
			: '<span class="gm-have">Top of the line</span>';
		const needed = needs ? track.needsName || ( /^[A-Z][a-z]/.test( needs.name ) ? needs.name[ 0 ].toLowerCase() + needs.name.slice( 1 ) : needs.name ) : '';
		return `<div class="gm-shop-row"><span>${ track.name }: ${ next ? next.label : cur.label }<small>${ needs ? `Needs the ${ needed } first` : `Now: ${ cur.label }` }${ track.note ? ` · ${ track.note }` : '' }</small></span>${ btn }</div>`;

	};

	const tracks = Object.entries( UPGRADES ), mine = tracks.filter( ( [ , t ] ) => ! t.on ), hers = tracks.filter( ( [ , t ] ) => t.on === s.boat );
	const rows = `<span class="gm-boat-section">Your gear</span>${ mine.map( track ).join( '' ) }${ hers.length ? `<span class="gm-boat-section">For ${ escape( s.boatName() ) }</span>${ hers.map( track ).join( '' ) }` : '' }`;
	// ((M19) bait by the trip's lot is Joe's now, and Pearl's: lures are still hers, the Lures track)
	// ((M19) trap bait's Joe's now, with the rest of the bait: (M22) said with her traps, Gear's note)
	const greeting = this.closingSoon( v ) ? `I'm shutting at ${ this.at( v.hours[ 1 ] ) }` : martaSays( s ) || v.greeting;
	const boats = this._shopTab === 'boats';
	const tabs = `<div class="gm-tabs" role="tablist">${ [ [ 'gear', 'Gear' ], [ 'boats', 'Boats' ] ].map( ( [ id, label ] ) => `<button class="gm-tab${ boats === ( id === 'boats' ) ? ' is-on' : '' }" role="tab" aria-selected="${ boats === ( id === 'boats' ) }" data-shoptab="${ id }">${ label }</button>` ).join( '' ) }</div>`;
	// (her wanted list scrolls with the rest, as Joe's does)
	this.drawStand( v, `
		<div class="gm-head"><h2>${ v.name }</h2>
		<p class="gm-sub">${ greeting } · You have $${ s.money.toLocaleString() }</p></div>
		${ tabs }
		<div class="gm-list">${ boats ? fleetRows( this ) : `${ this.wantedBlock( 'marta', 'Marta\'s after' ) }${ this.findsBlock( 'marta', 'From the beach: she\'ll buy' ) }${ shellShopRow( s ) }${ haulRow }${ towRow }${ repairRow }${ fuelRow }${ g.daysOut.shopRows() }${ rows }` }</div>
		<div class="gm-foot"><span class="gm-sub">${ boats ? 'Boats stay at their berths till you take one out' : 'Upgrades take effect at once' }</span><button class="gm-btn is-ghost" data-close>${ this.keyed( 'Leave', 'E', 'B' ) }</button></div>` );
	bindFuel();
	g.daysOut.bindShop( this.stand, () => this.renderShop() );
	for ( const b of this.stand.querySelectorAll( '[data-lot]' ) ) b.onclick = () => {

		g.buyBait( b.dataset.lot );
		this.renderShop();

	};
	for ( const b of this.stand.querySelectorAll( '[data-shoptab]' ) ) b.onclick = () => {

		this._shopTab = b.dataset.shoptab;
		this.renderShop();

	};
	bindFleet( this );
	const sb = this.stand.querySelector( '[data-sellbait]' );
	if ( sb ) sb.onclick = () => this.game.sellBait();
	const hl = this.stand.querySelector( '[data-haul]' );
	if ( hl ) hl.onclick = () => {

		this.game.haul();
		this.renderShop();

	};
	const rl = this.stand.querySelector( '[data-relaunch]' );
	if ( rl ) rl.onclick = () => {

		this.game.relaunch();
		this.renderShop();

	};
	const rp = this.stand.querySelector( '[data-repair]' );
	if ( rp ) rp.onclick = () => {

		this.game.repair();
		this.renderShop();

	};
	for ( const b of this.stand.querySelectorAll( '[data-buy]' ) ) b.onclick = () => this.game.buy( b.dataset.buy );
	for ( const b of this.stand.querySelectorAll( '[data-sell]' ) ) b.onclick = () => this.game.sell( [ Number( b.dataset.sell ) ] );
	this.bindFinds( 'marta' );
	const sw = this.stand.querySelector( '[data-shellwall]' );
	if ( sw ) sw.onclick = () => this.game.giveShells();

};

function releaseMouse() {

	try {

		if ( document.pointerLockElement && document.exitPointerLock ) document.exitPointerLock();

	} catch ( e ) { /* ignore */ }

}
