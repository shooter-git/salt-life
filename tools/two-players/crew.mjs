// (guest work) A guest as her crew, with two real games: her rods worked on her owner's tackle and bait (her spread let out and
// brought in, a rod taken off her holder, her kite, her electric reel, her chum, her searchlight at her helm, her lights over his
// fish), a flashlight seen on the other's game, her traps set and hauled by her deckhand with what's in them in his own hold and
// the work seen from both games, and a boat taken out showing her hold at once. (v2.3.0) One fish box aboard: his catch in her
// hold, on her ice, and his. ((v2.4.1) Its two bars: room for fish, and how long the ice keeps them.)
//   tools/render-slot.sh node tools/two-players/crew.mjs [dir] [port] <part>
//   parts: rods  lights  traps  hold  box  mate ((M20) her mate backing her down on a guest's fish in her chair; (M21) and drawn on
//          the guest's game: in her cockpit, at her helm while he backs her down, then in her cockpit again; and her owner at her
//          helm on the guest's game, her hands to her wheel's rim)  picks ((v2.7.1) her bait and his leader on her electric reel,
//          as picked, in the chip once it's down)  over ((v2.7.1) she's gone over with him aboard: righted and brought in on both games)
//          ((v2.8.0) traps: her bait loaded into one of hers by his B at her hauler, set baited first, and the hauled one baited again
//          at her rail before he stacks it)  orders ((M22) her hired deckhand's orders, a guest riding along)
import { OTHER as other, start } from './lib.mjs';
import { boxBars, iceSaid } from '../../src/game/Seaworthy.js';
import { LB } from '../../src/game/Units.js';
const [ out = 'qa-output', PORT = '5223', PART = 'rods' ] = process.argv.slice( 2 );
const G = await start( { out, port: PORT } );
const { say, note, until, frames, press, shot } = G;
// ((v2.4.1) a bar's pounds, "1,287" as well as "13")
const num = ( t ) => parseFloat( String( t ).replace( /,/g, '' ) );

const toasts = ( who ) => who.game.evaluate( () => { const g = window.__app.game, was = g.toast; window.__toasts = []; g.toast = function ( t, ms ) { window.__toasts.push( t ); return was.call( this, t, ms ); }; } );
const told = ( who ) => who.game.evaluate( () => window.__toasts.splice( 0 ) );
const bait = ( who ) => who.game.evaluate( () => ( { ...window.__app.game.state.bait } ) );
const ready = async ( owner, guest ) => {

	await until( guest.game, `${ other } && ${ other }.cur` );
	await until( owner.game, `${ other } && ${ other }.cur` );

};

// his rod out, a rig picked, her bait picked, and the cast key: what her owner's game is asked
const pressHers = async ( guest, rig, b ) => {

	await guest.game.evaluate( ( [ rig, b ] ) => { const g = window.__app.game; if ( ! g.rod.equipped ) g.rod.equip( true ); g.rigs.pick = rig; g.rigs.boatPick = b; }, [ rig, b ] );
	await frames( guest.game, 2 );
	const prompt = await guest.game.evaluate( () => { const r = window.__app.game.rigs; return { boat: r.boatRig(), said: r.prompt() && r.prompt().text, chip: r.chip().text }; } );
	await press( guest, 'KeyF', 2 );
	return prompt;

};

if ( PART === 'rods' || PART === 'lights' ) {

	const owner = await G.open( 'Robin', 'sportfisher', 30 ), guest = await G.open( 'Sam', 'lobster', 30 );
	await ready( owner, guest );
	await G.buy( owner );
	// (her owner's tackle: the top of each track that isn't a boat's; his, as he started. Her bait: some of each)
	await owner.game.evaluate( async () => { const { UPGRADES } = await import( '/src/game/Gear.js' ); const g = window.__app.game, s = g.state, u = s.upgrades; for ( const [ k, t ] of Object.entries( UPGRADES ) ) if ( ! t.on ) u[ k ] = t.levels.length - 1; Object.assign( s.bait, { ballyhoo: 12, squid: 6, chum: 2, silverside: 4 } ); g.applyGear(); } );
	const hers = await owner.game.evaluate( () => { const s = window.__app.game.state.stats; return { lineKg: s.lineKg, dragKg: s.dragKg, reelSpeed: s.reelSpeed, spoolM: s.spoolM, standUp: s.standUp, electricReel: s.electricReel }; } );
	const his = await guest.game.evaluate( () => { const s = window.__app.game.state.stats; return { lineKg: s.lineKg, dragKg: s.dragKg, reelSpeed: s.reelSpeed, spoolM: s.spoolM, standUp: s.standUp }; } );
	note( 'her tackle:', JSON.stringify( hers ), ' his:', JSON.stringify( his ) );
	say( await G.aboard( owner, guest ), 'Sam\'s aboard the sportfisher' );
	await G.helm( owner );
	await G.toSea( owner );
	await until( guest.game, `Math.hypot( window.__app.player.boat.position.x + 2600, window.__app.player.boat.position.z - 3000 ) < 300` );
	await toasts( owner );
	await toasts( guest );
	await until( guest.game, '!! window.__app.game.rigs.boatKit', 30000 ).catch( () => {} );
	const kit = await guest.game.evaluate( () => window.__app.game.rigs.boatKit );
	say( kit && kit.t.lineKg === hers.lineKg && kit.b.ballyhoo === 12 && kit.sp === 5, `her tackle and bait reach him: ${ JSON.stringify( kit ) }` );

	if ( PART === 'rods' ) {

		// her spread: a line let out with her ballyhoo, and another; then brought in by the right button
		const p1 = await pressHers( guest, 'troll', 'ballyhoo' );
		await until( owner.game, 'window.__app.game.rigs.lines.length === 1', 30000 ).catch( () => {} );
		await until( guest.game, `${ other }.cur.spread && ${ other }.cur.spread.length === 1`, 30000 ).catch( () => {} );
		const b1 = await bait( owner );
		say( b1.ballyhoo === 11, `a line out on her spread by F: prompt "${ p1.said }", chip "${ p1.chip }"; her ballyhoo ${ b1.ballyhoo } of 12` );
		await press( guest, 'KeyF', 2 );
		await until( owner.game, 'window.__app.game.rigs.lines.length === 2', 30000 ).catch( () => {} );
		note( 'her toasts:', JSON.stringify( await told( owner ) ), ' his:', JSON.stringify( await told( guest ) ) );
		await press( guest, 'KeyG', 2 );
		await until( owner.game, 'window.__app.game.rigs.lines.every( ( L ) => L.in ) || ! window.__app.game.rigs.lines.length', 30000 ).catch( () => {} );
		await until( owner.game, '! window.__app.game.rigs.lines.length', 60000 ).catch( () => {} );
		const b2 = await bait( owner );
		say( b2.ballyhoo === 12, `brought in by G (the right button): her lines ${ await owner.game.evaluate( () => window.__app.game.rigs.lines.length ) }, her ballyhoo back to ${ b2.ballyhoo }` );

		// a rod off her holder, on her tackle
		await guest.game.evaluate( () => { const g = window.__app.game; g.stowRod(); } );
		await owner.game.evaluate( async () => {

			const { BAIT_IDS, BAITS } = await import( '/src/game/Bait.js' );
			const a = window.__app, r = a.game.rigs, V = a.camera.position.constructor, s = r.spots()[ 0 ];
			const L = { spot: s, bait: 'ballyhoo', len: 30, p: new V(), tip: new V(), clip: null, butt: new V(), on: { species: 'yellowfin', kg: 30, t: - 600, place: null, at: { x: a.boatCtl.position.x, z: a.boatCtl.position.z } }, in: false, torn: 0, bend: 0 };
			r.lines.length = 0;
			r._place( L );
			L.p.copy( L.tip );
			r.lines.push( L );
			r._trollT = 1e9;

		} );
		await until( guest.game, `${ other }.cur.spread && ${ other }.cur.spread.some( ( x ) => x.on )`, 60000 );
		await guest.game.evaluate( `( async () => { const { rodOf } = await import( '/src/together/Spread.js' ); const p = window.__app.player, V = p.deckPos.constructor, at = { butt: new V(), tip: new V(), clip: new V() }, L = ${ other }.cur.spread.find( ( x ) => x.on ); rodOf( p.boat.model, L, at ); const y = p.deckGroundAt( at.butt.x * 0.8, at.butt.z + 0.5, at.butt.y ); p.deckPos.set( at.butt.x * 0.8, y, at.butt.z + 0.5 ); p.deckVel.set( 0, 0, 0 ); } )()` );
		await frames( guest.game, 4 );
		await press( guest, 'KeyR', 3 );
		await until( guest.game, '!! window.__app.game.fight', 60000 ).catch( () => {} );
		const f = await guest.game.evaluate( () => { const g = window.__app.game, f = g.fight, r = g.rigs; return f ? { lineKg: f.lineKg, dragKg: f.dragKg, reelSpeed: f.reelSpeed, holdKg: f.holdKg, spoolM: f.spoolM, kit: !! r.kit } : null; } );
		say( f && f.lineKg === hers.lineKg && f.dragKg === hers.dragKg && f.holdKg === 18 && f.kit, `a rod taken off her holder is fought on her tackle, not his: ${ JSON.stringify( f ) }` );
		note( 'his toasts:', JSON.stringify( await told( guest ) ) );
		await guest.game.evaluate( () => { const g = window.__app.game; g.cancelLine( true ); g.stowRod(); } );
		await frames( guest.game, 3 );

		// her kite, on her stand-up rod (his own rod has none), with her live bait; and her bait back as the rod goes away
		await owner.game.evaluate( () => window.__app.together.setWeather( 'breezy', 0 ) );
		await frames( owner.game, 30 );
		const wind = await guest.game.evaluate( async () => { const { G } = await import( performance.getEntriesByType( 'resource' ).map( ( e ) => e.name ).filter( ( u ) => u.includes( '/src/core/Globals.js' ) ).pop() || '/src/core/Globals.js' ); return +G.windSpeed.value.toFixed( 1 ); } );
		const pk = await pressHers( guest, 'kite', 'silverside' );
		await until( guest.game, '!! window.__app.game.rigs.kite', 30000 ).catch( () => {} );
		const k = await guest.game.evaluate( () => { const g = window.__app.game, r = g.rigs; return { kite: !! r.kite, kit: !! r.kit, hook: g.hookBait, lent: r._lent, spool: g.rod.spoolM }; } );
		const b3 = await bait( owner );
		say( k.kite && k.kit && k.hook === 'silverside' && b3.silverside === 3, `her kite up off her stern (wind ${ wind } m/s): prompt "${ pk.said }", ${ JSON.stringify( k ) }, her silversides ${ b3.silverside } of 4` );
		await frames( guest.game, 60 );
		await until( owner.game, `!! ${ other }.cur.kite`, 30000 ).catch( () => {} );
		const sees = await owner.game.evaluate( `( () => { const o = ${ other }, T = window.__app.together, k = T.spread._kiteBoat( o, T.others ); return { kite: o.cur.kite, off: k ? ( k.f ? 'a copy' : 'her own' ) : null }; } )()` );
		say( sees.kite && sees.off === 'her own', `Robin sees his kite flown off her own stern: ${ JSON.stringify( sees ) }` );
		await guest.game.evaluate( () => window.__app.game.stowRod() );
		await until( owner.game, '( window.__app.game.state.bait.silverside | 0 ) === 4', 20000 ).catch( () => {} );
		const b4 = await bait( owner );
		say( b4.silverside === 4, `the rod away, her silverside's back with her: ${ b4.silverside }` );

		// her electric reel
		await frames( guest.game, 3 );
		await pressHers( guest, 'drop', 'squid' );
		await until( guest.game, 'window.__app.game.rod.rig === "drop"', 30000 ).catch( () => {} );
		const d = await guest.game.evaluate( () => { const g = window.__app.game; return { rig: g.rod.rig, reach: g.rod.dropReach, electric: g.rod.electric, kit: !! g.rigs.kit, hook: g.hookBait }; } );
		say( d.reach === 900 && d.electric && d.kit, `down on her electric reel (his own has none): ${ JSON.stringify( d ) }` );
		await guest.game.evaluate( () => window.__app.game.stowRod() );
		await frames( guest.game, 6 );

		// her chum: her slick, and his fish come up it too
		await pressHers( guest, 'troll', 'chum' );
		await until( owner.game, '!! window.__app.game.rigs.slick', 30000 ).catch( () => {} );
		await until( guest.game, 'window.__app.game.rigs.theirSlicks.length > 0', 30000 ).catch( () => {} );
		const c = await guest.game.evaluate( () => { const r = window.__app.game.rigs, S = r.theirSlicks[ 0 ]; return S ? { slicks: r.theirSlicks.length, at: +r.slickAt( S.x, S.z ).toFixed( 2 ) } : null; } );
		const b5 = await bait( owner );
		say( c && c.at > 0.5 && b5.chum === 1, `her chum over the side: her slick's in his game too, ${ JSON.stringify( c ) }; her chum ${ b5.chum } of 2` );
		note( 'her toasts:', JSON.stringify( await told( owner ) ), ' his:', JSON.stringify( await told( guest ) ) );
		await guest.game.evaluate( () => window.__app.game.stowRod() );
		await shot( guest, 'crew-rods-guest' );

	}

	if ( PART === 'lights' ) {

		// at night
		await owner.game.evaluate( () => { const a = window.__app; a.together.setClock( 22, a.settings.day, 0.0001 ); } );
		await frames( owner.game, 20 );
		await frames( guest.game, 20 );
		// her searchlight, from her helm: she leaves it and he takes it
		await owner.game.evaluate( () => { const p = window.__app.player; p.leaveHelm(); } );
		await frames( owner.game, 6 );
		await until( guest.game, `${ other }.cur.mode === 'deck'`, 30000 ).catch( () => {} );
		await guest.game.evaluate( () => { const p = window.__app.player, M = p.boat.model; p.deckPos.set( M.helm.x + 0.05, M.helm.y ?? M.lines.deckY, M.helm.z - 0.45 ); p.deckVel.set( 0, 0, 0 ); } );
		await frames( guest.game, 6 );
		await press( guest, 'KeyE', 3 );
		await until( guest.game, 'window.__app.player.mode === "boat"', 20000 ).catch( () => {} );
		const atHelm = await guest.game.evaluate( () => ( { mode: window.__app.player.mode, theirs: window.__app.together.theirSearchlight() } ) );
		say( atHelm.mode === 'boat' && atHelm.theirs, `Sam at her helm, her searchlight his to switch: ${ JSON.stringify( atHelm ) }` );
		await press( guest, 'KeyL', 2 );
		await until( owner.game, 'window.__app.searchlight === true', 20000 ).catch( () => {} );
		await until( guest.game, `${ other }.cur.spot === true`, 20000 ).catch( () => {} );
		const spot = { hers: await owner.game.evaluate( () => window.__app.searchlight ), seen: await guest.game.evaluate( `${ other }.cur.spot` ), his: await guest.game.evaluate( () => window.__app.searchlight ) };
		say( spot.hers && spot.seen && ! spot.his, `L at her helm switched her searchlight on, on her game: ${ JSON.stringify( spot ) }` );
		await shot( guest, 'crew-lights-searchlight' );
		// his flashlight, seen on hers: off her helm and on her deck
		await guest.game.evaluate( () => window.__app.player.leaveHelm() );
		await frames( guest.game, 6 );
		await press( guest, 'KeyL', 2 );
		await until( owner.game, `${ other }.cur.torch === true`, 20000 ).catch( () => {} );
		await frames( owner.game, 10 );
		const torch = await owner.game.evaluate( `( () => { const o = ${ other }, t = o.torch, L = window.__app.localLights; return t ? { on: t.spot, beam: t.beam.visible, light: !! t.light && t.light.enabled && L.sources.includes( t.light ), at: t.group.position.toArray().map( ( v ) => +v.toFixed( 1 ) ), him: o.avatar.group.position.toArray().map( ( v ) => +v.toFixed( 1 ) ) } : null; } )()` );
		say( torch && torch.on && torch.beam && torch.light, `his flashlight seen on her game, at his hand: ${ JSON.stringify( torch ) }` );
		await owner.game.evaluate( () => { const a = window.__app, p = a.player; p.camMode = 'third'; p.orbitDist = 9; p.orbitYaw = a.boatCtl.getYaw() + 2.4; p.orbitPitch = 0.25; } );
		await frames( owner.game, 6 );
		await shot( owner, 'crew-lights-torch' );
		// her underwater lights over his fish: his bites see them, from her stern, not his own boat's
		const under = await guest.game.evaluate( () => { const a = window.__app, g = a.game, r = g._litBy(); return r ? { under: +r.under.toFixed( 2 ), at: +g.underAt( r.stern.x + 4, r.stern.z + 4 ).toFixed( 2 ), own: +g.underOn.toFixed( 2 ) } : null; } );
		say( under && under.under > 0.5 && under.at > 0.3, `her underwater lights in his bites: ${ JSON.stringify( under ) }` );

	}

	await G.end( `crew ${ PART }` );

}

// (v2.7.1) What a guest picks for her rods is what goes down, and what the HUD says once it's down: a guest riding on a
// sportfisher picked her owner's ballyhoo for her electric reel; once the lead was away the chip said his own frozen squid and his
// wire leader, as if his pick had been put back. On her reel his leader's his pick too, if she has it, in the bite and the fight
if ( PART === 'picks' ) {

	const owner = await G.open( 'Robin', 'sportfisher', 30 ), guest = await G.open( 'Sam', 'lobster', 30 );
	await ready( owner, guest );
	await G.buy( owner );
	await owner.game.evaluate( async () => { const { UPGRADES } = await import( '/src/game/Gear.js' ); const g = window.__app.game, s = g.state, u = s.upgrades; for ( const [ k, t ] of Object.entries( UPGRADES ) ) if ( ! t.on ) u[ k ] = t.levels.length - 1; Object.assign( s.bait, { ballyhoo: 11, squid: 6 } ); g.applyGear(); } );
	// (his own: squid in his bucket and picked, wire tied on)
	await guest.game.evaluate( () => { const g = window.__app.game, s = g.state; s.upgrades.leader = 2; Object.assign( s.bait, { squid: 16 } ); g.applyGear(); s.pickBait( 'squid' ); s.pickLeader( 'wire' ); } );
	say( await G.aboard( owner, guest ), 'Sam\'s aboard the sportfisher' );
	await G.helm( owner );
	await G.toSea( owner );
	await until( guest.game, `Math.hypot( window.__app.player.boat.position.x + 2600, window.__app.player.boat.position.z - 3000 ) < 300` );
	await toasts( guest );
	await until( guest.game, '!! window.__app.game.rigs.boatKit', 30000 ).catch( () => {} );

	// (the depth each press during the drop came at, as her game had it)
	await guest.game.evaluate( () => { const r = window.__app.game.rigs, was = r.holdLead.bind( r ); window.__held = []; r.holdLead = () => { window.__held.push( +window.__app.game.rod.hookM.toFixed( 2 ) ); return was(); }; } );
	const pk = await pressHers( guest, 'drop', 'ballyhoo' );
	say( pk.boat && /Robin's ballyhoo/i.test( pk.chip ), `before: her ballyhoo picked for her electric reel, the chip "${ pk.chip }"` );
	await until( guest.game, 'window.__app.game.rod.rig === "drop"', 30000 ).catch( () => {} );
	// (a second click as the lead goes away, a player's "Stopped 1 m down": it waited on her owner's game, so it's not a stop)
	await press( guest, 'KeyF', 2 );
	await frames( guest.game, 20 );
	const d = await guest.game.evaluate( () => { const g = window.__app.game, r = g.rigs; return { hook: g.hookBait, lent: r._lent, kit: !! r.kit, chip: r.chip().text, stop: g.rod.stopM, down: +g.rod.hookM.toFixed( 1 ), held: window.__held, bite: r.handRig().leader, fight: r.fightTerms( { species: 'wahoo', kg: 12 } ).leader, own: g.state.baitPick }; } );
	say( d.hook === 'ballyhoo' && d.lent === 'ballyhoo' && d.kit, `down on her reel with her ballyhoo on the hook: ${ JSON.stringify( d ) }` );
	say( /Robin's ballyhoo/i.test( d.chip ) && ! /squid/i.test( d.chip ), `the chip once it's down still says her ballyhoo: "${ d.chip }"` );
	say( d.bite === 'wire' && d.fight === 'wire' && / wire/.test( d.chip ), `his wire leader on her line, in the bite, the fight and the chip (she has wire): bite ${ d.bite }, fight ${ d.fight }` );
	say( d.held.length && d.held[ 0 ] < 3 && d.stop === null, `a second click as it goes away (at ${ d.held.join( ', ' ) } m) doesn't stop it: ${ d.down } m down and going` );
	await shot( guest, 'crew-picks-chip' );
	// (and a stop meant, further down, still stops it)
	await until( guest.game, 'window.__app.game.rod.hookM > 12', 60000 ).catch( () => {} );
	await press( guest, 'KeyF', 2 );
	await frames( guest.game, 20 );
	const s2 = await guest.game.evaluate( () => { const g = window.__app.game; return { stop: g.rod.stopM === null ? null : +g.rod.stopM.toFixed( 1 ), down: +g.rod.hookM.toFixed( 1 ), held: window.__held.slice( -1 )[ 0 ] }; } );
	say( s2.stop !== null && s2.stop > 3 && Math.abs( s2.down - s2.stop ) < 0.5, `a press further down stops it there: ${ JSON.stringify( s2 ) }` );
	note( 'his toasts:', JSON.stringify( await told( guest ) ) );
	await guest.game.evaluate( () => window.__app.game.stowRod() );
	await G.end( `crew ${ PART }` );

}

if ( PART === 'over' ) {

	// ((v2.7.1) she's gone over with a guest aboard: upside down she floats as steadily as right way up, and with her helm and deck
	// upside down there was no getting off her but a reload. Her owner's game has Marta right her and bring her in, and the guest
	// rides in with her)
	const owner = await G.open( 'Robin', 'console', 30 ), guest = await G.open( 'Sam', 'lobster', 30 );
	await ready( owner, guest );
	say( await G.aboard( owner, guest ), 'Sam\'s aboard the center console' );
	await G.helm( owner );
	await G.toSea( owner );
	await until( guest.game, `Math.hypot( window.__app.player.boat.position.x + 2600, window.__app.player.boat.position.z - 3000 ) < 300` );
	await toasts( owner );
	await toasts( guest );
	const was = await owner.game.evaluate( () => ( window.__app.game.state.money = 1000 ) ); // (a new game's $0: Marta takes what you have)
	// (rolled over about her keel, and left to float as she will)
	await owner.game.evaluate( () => { const b = window.__app.boatCtl, q = b.quaternion.clone(), f = { x: 0, y: 0, z: 1 }; const r = q.clone().setFromAxisAngle( Object.assign( b.position.clone(), f ).applyQuaternion( q ).normalize(), Math.PI ); b.quaternion.premultiply( r ); b.angular.set( 0, 0, 0 ); } );
	await frames( owner.game, 10 );
	const flipped = await owner.game.evaluate( () => { const b = window.__app.boatCtl; return +b.position.clone().set( 0, 1, 0 ).applyQuaternion( b.quaternion ).y.toFixed( 2 ); } );
	say( flipped < 0, `she floats upside down (her up ${ flipped })` );
	const home = ( who ) => `( () => { const a = window.__app, b = a.player.boat, d = ${ who === 'owner' ? 'a.boatCtl.berth.position' : 'null' }; return d ? Math.hypot( b.position.x - d.x, b.position.z - d.z ) < 40 : Math.hypot( b.position.x + 2600, b.position.z - 3000 ) > 1000; } )()`;
	await until( owner.game, home( 'owner' ), 90000 ).catch( () => {} );
	await frames( owner.game, 20 );
	const o = await owner.game.evaluate( () => { const a = window.__app, b = a.boatCtl, d = b.berth.position; return { up: +b.position.clone().set( 0, 1, 0 ).applyQuaternion( b.quaternion ).y.toFixed( 2 ), berth: Math.round( Math.hypot( b.position.x - d.x, b.position.z - d.z ) ), mode: a.player.mode, aboard: a.player.boat === b, money: a.game.state.money }; } );
	const ot = await told( owner );
	say( o.berth < 40 && o.up > 0.9, `her owner's game: righted and at her berth (${ o.berth } m off it, her up ${ o.up })` );
	say( o.aboard && o.mode === 'deck', `her owner on her deck, out of the upside-down helm (${ o.mode })` );
	say( ot.some( ( t ) => /went over · Marta righted her/.test( t ) ) && o.money < was, `what he's told, and her tow paid ($${ was - o.money }): ${ JSON.stringify( ot ) }` );
	await until( guest.game, home( 'guest' ), 60000 ).catch( () => {} );
	await frames( guest.game, 30 );
	const gs = await guest.game.evaluate( () => { const a = window.__app, p = a.player, b = p.boat; return { riding: !! p.riding, mode: p.mode, up: +b.position.clone().set( 0, 1, 0 ).applyQuaternion( b.quaternion ).y.toFixed( 2 ), out: Math.round( Math.hypot( b.position.x + 2600, b.position.z - 3000 ) ), feet: Math.round( Math.hypot( p.position.x - b.position.x, p.position.z - b.position.z ) ) }; } );
	const gt = await told( guest );
	say( gs.riding && gs.mode === 'deck' && gs.up > 0.9 && gs.out > 1000 && gs.feet < 12, `the guest's game: on her deck as she's brought in, right way up (${ JSON.stringify( gs ) })` );
	say( gt.some( ( t ) => /Robin's boat has gone over/.test( t ) ), `what the guest's told: ${ JSON.stringify( gt ) }` );
	await G.end( `crew ${ PART }` );

}

if ( PART === 'traps' ) {

	const owner = await G.open( 'Robin', 'lobster', 30 ), guest = await G.open( 'Sam', 'console', 30 );
	await ready( owner, guest );
	await G.buy( owner );
	// ((M20) and her crawfish trap permit, M19's: without it her game refuses a guest's set, "A trap needs a crawfish trap permit")
	await owner.game.evaluate( async () => { const { UPGRADES } = await import( '/src/game/Gear.js' ); const g = window.__app.game; g.state.upgrades.trapPermit = UPGRADES.trapPermit.levels.length - 1; g.applyGear(); } );
	const owned = await owner.game.evaluate( async () => { const { ownedTraps } = await import( '/src/game/Traps.js' ); return ownedTraps( window.__app.game.state.upgrades ); } );
	note( 'her traps:', owned );
	say( await G.aboard( owner, guest ), 'Sam\'s aboard the lobster boat' );
	await G.helm( owner );
	// somewhere a trap can be set: 8 to 25 m of good bottom, away from the dock
	const F = await owner.game.evaluate( async () => {

		const { BOTTOMS } = await import( '/src/game/Traps.js' );
		const w = window.__app.game.traps;
		for ( let r = 300; r < 2500; r += 60 ) for ( let a = 0; a < 6.28; a += 0.2 ) {

			const x = Math.cos( a ) * r, z = Math.sin( a ) * r + 200, d = w.depthAt( x, z );
			if ( d > 9 && d < 22 && BOTTOMS[ w.bottom( x, z ) ].q >= 0.45 ) return { x, z, d: +d.toFixed( 1 ), b: w.bottom( x, z ) };

		}

		return null;

	} );
	note( 'set her traps at', JSON.stringify( F ) );
	await G.toSea( owner, F );
	await until( guest.game, `Math.hypot( window.__app.player.boat.position.x - ${ F.x }, window.__app.player.boat.position.z - ${ F.z } ) < 40` );
	await toasts( owner );
	await toasts( guest );
	await until( guest.game, `${ other }.cur.ts === ${ owned }`, 30000 ).catch( () => {} );
	await until( guest.game, 'window.__app.player.boat.flat < 1', 60000 ).catch( () => {} );
	say( await guest.game.evaluate( `${ other }.cur.ts` ) === owned, `her stack seen from his game: ${ await guest.game.evaluate( `${ other }.cur.ts` ) } on her deck` );
	await frames( guest.game, 10 );
	const drawn = await guest.game.evaluate( () => { const w = window.__app.game.traps; return { theirs: w._theirs.length, stacked: w._theirs[ 0 ] && w._theirs[ 0 ].stacked, drawn: w.meshes ? w.meshes.traps.count : 0, colliders: window.__app.player.boat.model.colliders.filter( ( c ) => c.tag === 'trap' ).length }; } );
	say( drawn.stacked === owned && drawn.drawn >= owned && drawn.colliders > 0, `her stack drawn on her copy and walked round: ${ JSON.stringify( drawn ) }` );

	// to her hauler, and E: one of hers over the side
	const stand = async () => {

		// (looking at her rail, where the work's done)
		await guest.game.evaluate( async () => { const { stationsOf } = await import( '/src/game/TrapWork.js' ); const p = window.__app.player, A = stationsOf( p.boat.model.lines ); p.deckPos.set( A.stand.x, p.deckGroundAt( A.stand.x, A.stand.z, 3 ), A.stand.z ); p.deckVel.set( 0, 0, 0 ); p.deckYaw = Math.atan2( A.rail.x - A.stand.x, A.rail.z - A.stand.z ) + 0.5; p.pitch = - 0.3; window.__app.game.rod.equipped && window.__app.game.stowRod(); } );
		await frames( guest.game, 4 );
		return guest.game.evaluate( () => window.__app.player.prompt && window.__app.player.prompt.text );

	};

	// ((v2.8.0) her bait: two traps' worth, his to load into hers by B: her owner's game says it's there, the pose's tk)
	await owner.game.evaluate( () => { const s = window.__app.game.state; s.traps.bait = 2; s.traps.baited = 0; } );
	await until( guest.game, `${ other }.cur.tk === 2`, 20000 ).catch( () => {} );
	const s0 = await stand();
	say( /none baited.*B  bait one/.test( s0 || '' ), `her bait offered at her hauler: "${ s0 }"` );
	await press( guest, 'KeyB', 2 );
	await until( owner.game, 'window.__app.game.state.traps.baited === 1', 20000 ).catch( () => {} );
	await until( guest.game, `${ other }.cur.tv === 1`, 20000 ).catch( () => {} );
	const loaded = await owner.game.evaluate( () => { const t = window.__app.game.state.traps; return { bait: t.bait, baited: t.baited }; } );
	const s1 = await stand();
	say( loaded.bait === 1 && loaded.baited === 1 && / 1 baited/.test( s1 || '' ), `B baited one of hers: her save ${ JSON.stringify( loaded ) }, his prompt "${ s1 }"` );
	const way = { hers: await owner.game.evaluate( () => +window.__app.boatCtl.speed.toFixed( 2 ) ), seen: await guest.game.evaluate( () => { const b = window.__app.player.boat; return { speed: +b.speed.toFixed( 2 ), flat: +b.flat.toFixed( 2 ) }; } ) };
	say( /Set one of Robin's traps/.test( s1 || '' ), `at her hauler: "${ s1 }" (her way: ${ JSON.stringify( way ) })` );
	await press( guest, 'KeyE', 2 );
	await until( owner.game, 'window.__app.game.traps.traps.set.length === 1', 30000 ).catch( () => {} );
	await until( guest.game, `!! ${ other }.cur.tj`, 10000 ).catch( () => {} );
	const set = await owner.game.evaluate( () => { const w = window.__app.game.traps, j = w.job; return { set: w.traps.set.length, by: j && j.by, mark: w.traps.set[ 0 ] && w.traps.set[ 0 ].mark }; } );
	const mirror = await guest.game.evaluate( () => { const w = window.__app.game.traps, e = w._theirs[ 0 ]; return e && e.job ? { kind: e.job.kind, t: +e.job.t.toFixed( 2 ) } : null; } );
	say( set.set === 1 && set.by === 'sam-1' && mirror && mirror.kind === 'set', `E set one of hers: on her save and her chart (${ JSON.stringify( set ) }), and he sees it go over: ${ JSON.stringify( mirror ) }` );
	const went = await owner.game.evaluate( () => { const t = window.__app.game.state.traps; return { baitedOne: t.set[ 0 ] && t.set[ 0 ].bait !== false, baited: t.baited, bait: t.bait }; } );
	say( went.baitedOne && went.baited === 0 && went.bait === 1, `the baited one went over: ${ JSON.stringify( went ) }` );
	await shot( guest, 'crew-traps-set' );
	note( 'her toasts:', JSON.stringify( await told( owner ) ), ' his:', JSON.stringify( await told( guest ) ) );
	await until( owner.game, '! window.__app.game.traps.job', 60000 ).catch( () => {} );

	// some nights down, on the reef's edge; her buoy to his gaff
	await until( guest.game, `( window.__app.game.traps.others[ 'robin-1' ] || { b: [] } ).b.length === 1`, 30000 ).catch( () => {} );
	say( await guest.game.evaluate( `( window.__app.game.traps.others[ 'robin-1' ] || { b: [] } ).b.length` ) === 1, 'her buoy reaches his game' );
	await owner.game.evaluate( async () => {

		const { buoyOffset } = await import( '/src/game/Traps.js' );
		const { stationsOf } = await import( '/src/game/TrapWork.js' );
		const a = window.__app, w = a.game.traps, t = w.traps.set[ 0 ], b = a.boatCtl, A = stationsOf( a.boat.lines );
		t.T -= 72; t.at -= 72 * 3600e3; t.q = 1; t.size = 1.5; // (three nights down, on the best of it)
		const o = buoyOffset( t.x, t.z, w.depthAt( t.x, t.z ) ), r = A.reach.clone().applyQuaternion( b.quaternion );
		b.position.x = t.x + o.x - r.x;
		b.position.z = t.z + o.z - r.z;
		b.velocity.set( 0, 0, 0 );

	} );
	await frames( owner.game, 10 );
	await frames( guest.game, 10 );
	const s2 = await stand();
	say( /Gaff Robin's buoy/.test( s2 || '' ), `alongside her buoy: "${ s2 }"` );
	const before = await guest.game.evaluate( () => window.__app.game.state.holdKg );
	await press( guest, 'KeyE', 2 );
	await until( owner.game, 'window.__app.game.traps.job && window.__app.game.traps.job.by === "sam-1"', 20000 ).catch( () => {} );
	await until( guest.game, `${ other }.cur.tj && ${ other }.cur.tj[ 0 ] === 2`, 120000 ).catch( () => {} );
	await frames( guest.game, 6 );
	await shot( guest, 'crew-traps-hauling' );
	await until( guest.game, '!! window.__app.game.traps.helping', 400000 ).catch( () => {} );
	const help = await guest.game.evaluate( () => { const H = window.__app.game.traps.helping; return H ? { n: H.q.length, lobsters: H.q.filter( ( x ) => x.lobster ).length } : null; } );
	say( help, `up on her rail, his to take out: ${ JSON.stringify( help ) }` );
	await frames( guest.game, 6 );
	await shot( guest, 'crew-traps-rail' );
	let n = 0, rebait = null;
	const caught = [];
	for ( ; n < 30; n ++ ) {

		const s = await guest.game.evaluate( () => { const w = window.__app.game.traps, H = w.helping; return H ? { q: H.q.length, card: !! H.card, baited: !! H.baited, prompt: window.__app.player.prompt && window.__app.player.prompt.text } : null; } );
		if ( ! s ) break;
		// ((v2.8.0) emptied: her bait into it before it's stacked, by B)
		if ( ! s.card && ! s.q && ! rebait ) {

			rebait = { prompt: s.prompt };
			await press( guest, 'KeyB', 2 );
			await until( guest.game, '!! ( window.__app.game.traps.helping && window.__app.game.traps.helping.baited )', 20000 ).catch( () => {} );
			rebait.his = await guest.game.evaluate( () => ( { baited: !! ( window.__app.game.traps.helping && window.__app.game.traps.helping.baited ), prompt: window.__app.player.prompt && window.__app.player.prompt.text } ) );
			rebait.hers = await owner.game.evaluate( () => { const w = window.__app.game.traps, t = w.traps; return { job: !! ( w.job && w.job.baited ), bait: t.bait, baited: t.baited }; } );
			continue;

		}

		if ( s.card ) await press( guest, 'KeyE', 2 );
		else await press( guest, 'KeyE', 2 );
		await frames( guest.game, 4 );
		// ((v2.8.0) what became of each: kept, or let go and why: a short or berried one's over the side, in no one's hold)
		const c = await guest.game.evaluate( () => { const l = window.__app.game.state.lastCatch; return l ? { species: l.species, kg: l.kg, kept: l.kept, why: l.why || null } : null; } );
		if ( c && ( ! caught.length || JSON.stringify( caught.at( - 1 ) ) !== JSON.stringify( c ) ) ) caught.push( c );

	}

	say( rebait && /B  bait it first/.test( rebait.prompt || '' ) && rebait.his.baited && rebait.hers.job && rebait.hers.bait === 0 && rebait.hers.baited === 1, `baited again on her rail before he stacked it: ${ JSON.stringify( rebait ) }` );

	await until( owner.game, '! window.__app.game.traps.job', 30000 ).catch( () => {} );
	const after = await guest.game.evaluate( () => window.__app.game.state.holdKg );
	const herEnd = await owner.game.evaluate( async () => { const { aboardTraps } = await import( '/src/game/Traps.js' ); const w = window.__app.game.traps, s = window.__app.game.state; return { set: w.traps.set.length, aboard: aboardTraps( w.traps, s.upgrades ), job: !! w.job, hold: s.holdKg }; } );
	say( ! herEnd.job && herEnd.set === 0 && herEnd.aboard === owned, `taken out by E and stacked: her trap's back on her deck (${ JSON.stringify( herEnd ) }), his hold ${ before.toFixed( 2 ) } -> ${ after.toFixed( 2 ) } kg after ${ n } presses` );
	note( 'what came up:', JSON.stringify( caught ) );
	say( help && ( ! help.lobsters || after > before || ( caught.length && caught.every( ( c ) => ! c.kept && c.why ) ) ), 'what came up is his: in his save, not hers (in her box while he\'s aboard: v2.3.0), (v2.8.0) or let go as the law says' );
	note( 'her toasts:', JSON.stringify( await told( owner ) ), ' his:', JSON.stringify( await told( guest ) ) );
	await G.end( 'crew traps' );

}

if ( PART === 'hold' ) {

	// a boat bought and taken out: the bar at the top shows her hold at once (it kept the boat you'd left)
	const one = await G.open( 'Sam', 'kayak', 30 );
	const r = await one.game.evaluate( async () => {

		const a = window.__app, g = a.game, s = g.state, p = a.player;
		s.money = 1e6;
		const bought = s.owns( 'console' ) || !! s.buyBoat( 'console' );
		// (ashore: a boat's only taken out from the land)
		const start = { mode: p.mode, riding: p.riding };
		if ( p.mode === 'boat' && a.boat.seated ) p.leaveHelm ? p.leaveHelm() : null;
		if ( p.mode === 'boat' || p.mode === 'deck' ) p.exitBoat( null, 1 );
		if ( p.mode === 'swim' || p.mode === 'boat' || p.mode === 'deck' ) { p.mode = 'walk'; p.position.set( 60, 2, - 70 ); }
		const was = g.hud.coolerKg.textContent, from = s.boat;
		const ok = await a.setBoat( 'console' );
		return { bought, start, mode: p.mode, from, ok, was, now: g.hud.coolerKg.textContent, kg: s.stats.holdKg, boat: s.boat };

	} );
	note( JSON.stringify( r ) );
	const lbs = r.now.split( '/' )[ 1 ];
	// ((v2.4.1) her room for fish: all of her hold, with no ice in it yet)
	say( r.ok && r.was !== r.now && Math.abs( num( lbs ) - r.kg * 2.20462 ) < 1.5, `the console taken out: the bar reads "${ r.now }" at once (was "${ r.was }"; her hold ${ r.kg } kg)` );
	await G.end( 'crew hold' );

}

if ( PART === 'box' ) {

	// (v2.3.0) one fish box aboard: Sam's catch in her hold, kept on her ice and his to keep; her ice chilling it, once; both
	// bars drawn from the box as it changes; her icemaker stopping when the box is full; his fish with him when he's off her
	const owner = await G.open( 'Robin', 'sportfisher', 30 ), guest = await G.open( 'Sam', 'lobster', 30 );
	await ready( owner, guest );
	await G.buy( owner );
	// (her big box, and her icemaker off for now: what her ice does is the catch's alone)
	await owner.game.evaluate( () => { const g = window.__app.game; g.state.upgrades.sfIcemaker = 0; g.applyGear(); g.daysOut.box.ice = 100; g.state.emit(); } );
	// ((v2.4.1) both bars: the hold's room for fish and the ice's time, with whether each is coral)
	const bar = ( who ) => who.game.evaluate( () => { const a = window.__app, s = a.game.state, b = s.box(), h = a.game.hud; return { bar: h.coolerKg.textContent, label: h.coolerLabel.textContent, full: h.coolerEl.classList.contains( 'is-full' ), iceT: h.iceEl.classList.contains( 'is-on' ) ? h.iceT.textContent : null, low: h.iceEl.classList.contains( 'is-low' ), cap: b.cap, ice: +b.ice.toFixed( 2 ), melt: b.melt, makes: b.makes, others: +b.others.toFixed( 2 ), mine: +s.holdKg.toFixed( 2 ), whose: b.whose, by: b.by, fish: s.inventory.length }; } );
	const lbs = ( kg ) => String( Math.round( kg * 2.20462 ) );
	// the bars as Seaworthy's boxBars has that box, to a pound (and the ice's time a moment either way: it's drawn every 20 frames)
	const drawn = ( r ) => {

		const k = boxBars( r, r.mine ), [ f, room ] = r.bar.split( '/' ).map( num );
		const times = [ 0.97, 1, 1.03 ].map( ( m ) => iceSaid( k.hours * m ) );
		return Math.abs( f - k.fish * LB ) <= 1 && Math.abs( room - k.room * LB ) <= 1 && r.full === k.full && times.includes( r.iceT ) && r.low === k.low;

	};
	const clock = ( speed ) => owner.game.evaluate( ( v ) => { const a = window.__app; a.together.setClock( a.settings.timeOfDay, a.settings.day, v ); }, speed );
	say( await G.aboard( owner, guest ), 'Sam\'s aboard the sportfisher' );
	await G.helm( owner );
	await G.toSea( owner );
	await until( guest.game, '!! window.__app.together.box.herBox()', 30000 ).catch( () => {} );
	await frames( guest.game, 25 );
	const g0 = await bar( guest );
	// ((v2.4.1) her room for fish, the box less the day's ice the catch must keep; her ice's time)
	say( g0.cap === 600 && g0.whose === 'Robin' && g0.label === 'Hold' && drawn( g0 ) && num( g0.bar ) === 0 && Math.round( num( g0.bar.split( '/' )[ 1 ] ) ) === 1287 && g0.iceT === '6 days' && ! g0.full && ! g0.low, `aboard her, Sam's bars are her hold's room and her ice: "${ g0.bar }", "${ g0.iceT }" ${ JSON.stringify( g0 ) }` );

	// his tuna, in her hold (his own cooler holds 30 kg)
	const kept = await guest.game.evaluate( () => { const g = window.__app.game, f = g.state.addFish( 'yellowfin', 40, g.hour, { day: g.tradeDay } ); return f ? f.kg : null; } );
	say( kept === 40, 'a 40 kg tuna kept, in her hold: his own cooler holds 30 kg' );
	await until( owner.game, 'Math.abs( window.__app.game.daysOut.guestsKg - 40 ) < 0.01', 30000 ).catch( () => {} );
	await frames( owner.game, 25 );
	const o1 = await bar( owner );
	say( Math.abs( o1.ice - ( 100 - 0.285 * 40 ) ) < 0.3 && o1.others === 40 && o1.by.length === 1 && o1.by[ 0 ].name === 'Sam' && Math.abs( num( o1.bar ) - lbs( 40 ) ) <= 1 && drawn( o1 ), `Robin's game: his tuna in her box, chilled on her ice, and on her bars ("${ o1.bar }", ice "${ o1.iceT }"): ${ JSON.stringify( o1 ) }` );
	await frames( owner.game, 90 );
	const o1b = await bar( owner );
	say( Math.abs( o1b.ice - o1.ice ) < 0.05, `chilled once, though he says what's his each few seconds (${ o1.ice } -> ${ o1b.ice } kg)` );
	await frames( guest.game, 40 );
	const g1 = await bar( guest );
	say( g1.mine === 40 && Math.abs( g1.ice - o1.ice ) < 0.3 && g1.bar === o1.bar && g1.iceT === o1.iceT && drawn( g1 ), `and Sam's bars the same box: "${ g1.bar }", ice "${ g1.iceT }" ${ JSON.stringify( g1 ) }` );
	const panel = ( who ) => who.game.evaluate( () => { const i = window.__app.game.hud.inv; return `${ i.querySelector( 'h2' ).textContent } | ${ i.querySelector( '.gm-sub' ).textContent }`; } );
	await guest.game.evaluate( () => window.__app.game.hud.toggleInventory( true ) );
	const gp = await panel( guest );
	note( 'Sam\'s panel:', gp );
	await shot( guest, 'crew-box-guest' );
	await guest.game.evaluate( () => window.__app.game.hud.toggleInventory( false ) );
	await owner.game.evaluate( () => window.__app.game.hud.toggleInventory( true ) );
	const op = await panel( owner );
	note( 'Robin\'s panel:', op );
	await shot( owner, 'crew-box-owner' );
	await owner.game.evaluate( () => window.__app.game.hud.toggleInventory( false ) );
	say( gp.startsWith( 'Robin\'s hold' ) && gp.includes( 'Yours: 1 fish' ) && op.includes( 'Sam\'s 1 fish' ), 'each panel says whose is whose' );
	say( [ gp, op ].every( ( p ) => p.includes( `${ g1.bar.split( '/' )[ 0 ].trim() } of ${ g1.bar.split( '/' )[ 1 ].replace( ' lb', '' ).trim() } lb of room for fish` ) && p.includes( `ice for ${ g1.iceT }` ) ), 'and both panels the same two figures as the bars' );

	// thirteen island hours: his tuna on her ice
	const t0 = await guest.game.evaluate( () => window.__app.settings.timeOfDay ), T0 = await guest.game.evaluate( () => window.__app.settings.day * 24 + window.__app.settings.timeOfDay );
	await clock( 0.4 );
	await until( guest.game, `( ( window.__app.settings.timeOfDay - ${ t0 } + 24 ) % 24 ) > 13`, 300000 ).catch( () => {} );
	await clock( 0.0001 );
	await frames( guest.game, 40 );
	const aged = await guest.game.evaluate( () => { const a = window.__app, f = a.game.state.inventory[ 0 ]; return f ? { w: +( f.w || 0 ).toFixed( 2 ), value: f.value, v0: f.v0, T: a.settings.day * 24 + a.settings.timeOfDay } : null; } );
	const o2 = await bar( owner ), hours = aged ? aged.T - T0 : 0;
	// (iced, a fish ages a twenty-fourth as fast: what it's aged past that is the hours it was warm. A slow game's clock can run on past 13)
	say( aged && hours >= 13 && aged.w - hours / 24 < 0.3 && aged.value === aged.v0 && o2.ice < o1.ice, `${ hours.toFixed( 1 ) } hours on: his tuna iced all of them and fresh (aged ${ aged && aged.w } hours, ${ ( hours / 24 ).toFixed( 2 ) } of them for its hours on ice); her ice ${ o1.ice } -> ${ o2.ice } kg` );

	await toasts( guest );
	const watch = setInterval( () => guest.game.evaluate( () => { const a = window.__app, f = a.game.state.inventory[ 0 ], h = a.together.box.herBox(); return { t: +a.settings.timeOfDay.toFixed( 2 ), d: a.settings.day, fish: a.game.state.inventory.length, w: f ? +( f.w || 0 ).toFixed( 2 ) : null, her: !! h, ice: h ? h.ice : null, mode: a.player.mode, riding: a.player.riding }; } ).then( ( r ) => note( 'Sam:', JSON.stringify( r ) ) ).catch( () => {} ), 4000 );
	// her icemaker on, under way on her generator: the bars follow the ice as it's made (no change to anyone's save), and it
	// stops when the box is full
	await owner.game.evaluate( () => { const g = window.__app.game; g.state.upgrades.sfIcemaker = 1; g.applyGear(); } );
	await clock( 0.4 );
	await frames( owner.game, 150 );
	await clock( 0.0001 );
	await frames( owner.game, 40 );
	await frames( guest.game, 60 );
	clearInterval( watch );
	note( 'Sam\'s toasts:', JSON.stringify( await told( guest ) ) );
	const o3 = await bar( owner ), g3 = await bar( guest );
	// ((v2.4.1) the ice made isn't fish: the hold bar holds still, and the ice bar says it's being made, on both games)
	say( o3.ice > o2.ice + 1 && drawn( o3 ) && drawn( g3 ) && o3.iceT === 'Making' && g3.iceT === 'Making' && g3.bar === o3.bar && Math.abs( num( o3.bar ) - lbs( o3.mine + o3.others ) ) <= 1, `her icemaker making ice: ${ o2.ice } -> ${ o3.ice } kg; both hold bars still the fish ("${ o3.bar }", "${ g3.bar }"), both ice bars "${ o3.iceT }", "${ g3.iceT }"` );
	await owner.game.evaluate( () => { const g = window.__app.game; g.daysOut.box.ice = 600 - 40 - 3; } );
	await clock( 0.4 );
	await frames( owner.game, 150 );
	await clock( 0.0001 );
	await frames( owner.game, 40 );
	const o4 = await bar( owner );
	// ((v2.4.1) a box full of ice isn't a full hold: the bar's his tuna against the room fish have, not coral)
	say( o4.ice <= 560 + 0.01 && o4.ice > 559 && drawn( o4 ) && Math.abs( num( o4.bar ) - lbs( 40 ) ) <= 1 && ! o4.full && o4.iceT === 'Making', `and the box full, it stops: ${ o4.ice } kg of ice beside his 40 kg tuna, and the bars "${ o4.bar }" (not coral), ice "${ o4.iceT }"` );
	const big = await guest.game.evaluate( () => { const s = window.__app.game.state; return { fits60: s.fits( 60 ), short60: +s.shortOf( 60 ).toFixed( 1 ) }; } );
	say( big.fits60, `a box full of ice still takes a fish: the ice past the catch's day is let go for it (${ JSON.stringify( big ) })` );

	// he goes over her side: his tuna's still his, her box hers alone
	await guest.game.evaluate( () => window.__app.player.exitBoat( null, 1 ) );
	await frames( guest.game, 40 );
	await until( owner.game, 'window.__app.game.daysOut.guestsKg === 0', 30000 ).catch( () => {} );
	await frames( owner.game, 25 );
	const g5 = await bar( guest ), o5 = await bar( owner );
	say( g5.fish === 1 && g5.cap === 30 && g5.whose === null && o5.others === 0 && o5.by.length === 0, `off her: his tuna's his, in his own cooler's count (${ JSON.stringify( g5 ) }); hers alone (${ JSON.stringify( o5 ) })` );
	// ((v2.4.1) his own bars again: his tuna in his cooler, over its room and coral, and no ice in it, coral)
	say( drawn( g5 ) && g5.full && g5.iceT === 'No ice' && g5.low && drawn( o5 ), `and his bars his own cooler's: "${ g5.bar }" and "${ g5.iceT }", both coral; hers "${ o5.bar }", "${ o5.iceT }"` );
	await G.end( 'crew box' );

}

// (M20, stream CHECKS) Her mate backing her down on a guest's fish (M19's, docs/m19/big.md, never run with two games): Robin
// hires him and stands on her deck; Sam takes a big fish off her holder into her chair. On her game her mate has her helm
// (helmsman 'mate'), brings her stern round to Sam's line and backs her down on it, closing at 1 to 3 m/s; on Sam's, his fight
// takes her way through the water as she moves on his screen (Game._riddenVelocity), so the line comes back to him with it.
// ((M21) And her mate seen (docs/m21/deckhand.md): on her game and on Sam's copy of her, in her cockpit once she's out, at her helm
// while he backs her down, in her cockpit again once the fish is off; on Sam's game in his own look once it's loaded)
if ( PART === 'mate' ) {

	// (her mate as each game draws him: where, shown, his look or the stand-in, and where he stands in her frame against where
	// he should: her cockpit's spot, or hers for him at her helm: SportfisherModel.mateSpot)
	const seen = ( who, mine ) => who.game.evaluate( `( () => {

		const a = window.__app, o = ${ other };
		const b = ${ mine } ? a.boat.group : o && o.boat, M = ${ mine } ? a.boat : b && b.userData.model, d = ${ mine } ? a.game.mate.hand : b && b.userData.mate;
		if ( ! d ) return null;
		const s = d.where === 'cockpit' ? M.mateSpot : d.where === 'helm' ? M.mateSpot.helm : null, r = d.root.position;
		return { where: d.where, shown: d.root.visible && !! b && b.visible, inHer: d.root.parent === b, look: !! d.character, standIn: !! d.standIn, clip: d.character ? d.character.current : null, at: r.toArray().map( ( v ) => +v.toFixed( 2 ) ), off: s ? +Math.hypot( r.x - s.x, r.y - s.y, r.z - s.z ).toFixed( 3 ) : null };

	} )()` );
	const placed = ( m, where ) => !! m && m.where === where && m.shown && m.inHer && m.off === 0;

	const owner = await G.open( 'Robin', 'sportfisher', 30 ), guest = await G.open( 'Sam', 'lobster', 30 );
	await ready( owner, guest );
	await G.buy( owner );
	const hired = await owner.game.evaluate( async () => { const { UPGRADES } = await import( '/src/game/Gear.js' ); const g = window.__app.game, s = g.state, u = s.upgrades; for ( const [ k, t ] of Object.entries( UPGRADES ) ) if ( ! t.on ) u[ k ] = t.levels.length - 1; u.sfMate = UPGRADES.sfMate.levels.length - 1; s.money = Math.max( s.money, 5000 ); g.applyGear(); return { mate: !! s.stats.mate, day: s.stats.mateDay }; } );
	say( hired.mate, `Robin's hired her mate: ${ JSON.stringify( hired ) }` );
	say( await G.aboard( owner, guest ), 'Sam\'s aboard the sportfisher' );
	await G.helm( owner );
	await G.toSea( owner );
	await until( guest.game, `Math.hypot( window.__app.player.boat.position.x + 2600, window.__app.player.boat.position.z - 3000 ) < 300` );
	// ((M21) Robin at her helm as Sam's game draws her: her hands reached to her wheel's rim after the clip (game/ArmReach.js), each
	// wrist 5 cm shy of its grip, or as near as her arms reach from where a figure at her bridge's helm stands (Crew.helmStand))
	await until( guest.game, `${ other }.avatar.character && ${ other }.cur && ${ other }.cur.mode === 'helm' && ${ other }.wheel && ${ other }.avatar.short !== null`, 300000 ).catch( () => {} );
	const atHelm = await guest.game.evaluate( `( () => { const o = ${ other }, A = o.avatar, B = A.arms, V = o.wheel.r.constructor, w = ( b ) => b.getWorldPosition( new V() ); if ( ! B || A.short === null ) return { look: A.look, short: A.short }; A.group.updateMatrixWorld( true ); return { look: A.look, clip: A.character && A.character.current, short: +A.short.toFixed( 3 ), right: +w( B.handR ).distanceTo( o.wheel.r ).toFixed( 3 ), left: +w( B.handL ).distanceTo( o.wheel.l ).toFixed( 3 ) }; } )()` );
	const most = Math.max( atHelm.right, atHelm.left ) - 0.05;
	say( atHelm.short !== null && atHelm.clip === 'trolley_idle' && Math.abs( most - atHelm.short ) < 0.01 && Math.min( atHelm.right, atHelm.left ) > 0.04 && atHelm.short < 0.15, `Robin at her helm on Sam's game, her hands to her wheel's rim (${ JSON.stringify( atHelm ) }: ${ atHelm.short ? ( atHelm.short * 100 ).toFixed( 0 ) + ' cm short of it, as far as her arms reach' : 'on it' })` );
	await toasts( owner );
	// (Robin off her helm, on her deck: her engines left running for him)
	await owner.game.evaluate( () => { const a = window.__app; a.player.leaveHelm(); a.boatCtl.engineOn = true; } );
	await frames( owner.game, 10 );
	say( await owner.game.evaluate( () => window.__app.player.mode === 'deck' && ! window.__app.player.riding ), 'Robin on her deck, off her helm' );
	// ((M21) her mate aboard, in her cockpit, on both games; on Sam's in his own look (the islander in the polo shirt) once it's in.
	// (Nothing of him on a game till Joe's and Marta's looks are in: on a CPU that can be minutes after the start)
	await until( guest.game, `${ other }.boat && ${ other }.boat.userData.mate && ${ other }.boat.userData.mate.where === 'cockpit'`, 300000 ).catch( () => {} );
	const herCockpit = await seen( owner, true ), hisCockpit = await seen( guest, false );
	say( placed( herCockpit, 'cockpit' ) && await owner.game.evaluate( () => window.__app.game.mate.wire() === 2 ), `her mate in her cockpit on her game, Mt 2 in her pose (${ JSON.stringify( herCockpit ) })` );
	say( placed( hisCockpit, 'cockpit' ), `and on Sam's copy of her (${ JSON.stringify( hisCockpit ) })` );
	await until( guest.game, `${ other }.boat.userData.mate.character`, 300000 ).catch( () => {} );
	const hisLook = await seen( guest, false );
	say( placed( hisLook, 'cockpit' ) && hisLook.look && ! hisLook.standIn && hisLook.clip === 'idle_neutral_01', `in his own look on Sam's game, standing (${ JSON.stringify( hisLook ) })` );

	// a blue marlin on her first rod, off to port and long on it
	await owner.game.evaluate( async () => {

		const a = window.__app, r = a.game.rigs, V = a.camera.position.constructor, s = r.spots()[ 0 ];
		const L = { spot: s, bait: 'ballyhoo', len: 60, p: new V(), tip: new V(), clip: null, butt: new V(), on: { species: 'blueMarlin', kg: 220, t: - 600, place: null, at: { x: a.boatCtl.position.x, z: a.boatCtl.position.z } }, in: false, torn: 0, bend: 0 };
		r.lines.length = 0;
		r._place( L );
		L.p.copy( L.tip );
		r.lines.push( L );
		r._trollT = 1e9;

	} );
	await until( guest.game, `${ other }.cur.spread && ${ other }.cur.spread.some( ( x ) => x.on )`, 90000 );
	await guest.game.evaluate( `( async () => { const { rodOf } = await import( '/src/together/Spread.js' ); const p = window.__app.player, V = p.deckPos.constructor, at = { butt: new V(), tip: new V(), clip: new V() }, L = ${ other }.cur.spread.find( ( x ) => x.on ); rodOf( p.boat.model, L, at ); const y = p.deckGroundAt( at.butt.x * 0.8, at.butt.z + 0.5, at.butt.y ); p.deckPos.set( at.butt.x * 0.8, y, at.butt.z + 0.5 ); p.deckVel.set( 0, 0, 0 ); } )()` );
	await frames( guest.game, 4 );
	await press( guest, 'KeyR', 3 );
	await until( guest.game, '!! window.__app.game.fight', 60000 ).catch( () => {} );
	// (into her chair, by E beside it)
	await guest.game.evaluate( () => { const p = window.__app.player, s = p.boat.model.chair; p.deckPos.set( s.eye.x + 0.6, 0.5, s.eye.z + 0.6 ); p.deckVel.set( 0, 0, 0 ); } );
	await frames( guest.game, 3 );
	await press( guest, 'KeyE', 3 );
	await frames( guest.game, 3 );
	const sat = await guest.game.evaluate( () => { const g = window.__app.game, f = g.fight; return { fight: !! f, species: f && f.species, kg: f && f.kg ? +f.kg.toFixed( 0 ) : null, inChair: g.rigs.inChair, hold: f && f.holdKg }; } );
	say( sat.fight && sat.inChair, `Sam's fighting her blue marlin from her chair: ${ JSON.stringify( sat ) }` );
	// (his fight held on, the fish kept from tiring or throwing the hook while it's watched, and her way through the water as his
	// game has it, each frame: what _riddenVelocity gives his fight, and the closing speed it makes along his line)
	await guest.game.evaluate( () => {

		const g = window.__app.game, rv = g._riddenVelocity.bind( g ), W = window.__ride = [];
		g._riddenVelocity = function ( boat, dt ) {

			const v = rv( boat, dt ), r = this.rod, dx = r.bobber.x - r.tip.x, dz = r.bobber.z - r.tip.z, l = Math.hypot( dx, dz ) || 1;
			W.push( { t: Date.now(), dt, v: Math.hypot( v.x, v.z ), closing: ( v.x * dx + v.z * dz ) / l, out: this.fight ? this.fight.distance : null } );
			if ( W.length > 4000 ) W.splice( 0, 1000 );
			return v;

		};
		window.__hold = setInterval( () => { const f = g.fight; if ( f ) { f.stamina = 1; f.overload = 0; f.slack = 0; f.hookM = f.hookStart; f.distance = Math.min( f.distance, f.maxDistance - 80 ); } }, 200 );

	} );
	// ---- on her game: her mate at her helm, her stern round to the line, backing down
	await until( owner.game, 'window.__app.boatCtl.helmsman === "mate"', 90000 ).catch( () => {} );
	const took = await owner.game.evaluate( `( () => { const a = window.__app, g = a.game, b = a.boatCtl, p = a.player, o = ${ other }, T = a.together, crew = T && T.crew && T.crew.aboard ? T.crew.aboard() : null, V = b.position.constructor; return { helmsman: b.helmsman, fishOn: !! ( o && o.fishOn ), bobber: !! ( o && o.cur && o.cur.bobber ), figure: !! ( g.mate.figure && g.mate.figure.visible ), why: { mate: !! g.state.stats.mate, boat: a.boat.id, mode: p.mode, riding: !! p.riding, crew: crew ? crew.length : null, fish: !! g.mate._fishAt( new V() ), moored: !! b.moored, hauled: !! b.hauled, beached: !! b.beached, engineOn: !! b.engineOn, handed: !! T._handed, fuel: g.state.fuelL } }; } )()` );
	say( took.helmsman === 'mate', `her mate has her helm on Sam's fish (${ JSON.stringify( took ) })` );
	// ((M21) at her helm on both games, both hands on her wheel)
	await until( guest.game, `${ other }.boat.userData.mate.where === 'helm'`, 60000 ).catch( () => {} );
	const herHelm = await seen( owner, true ), hisHelm = await seen( guest, false );
	say( placed( herHelm, 'helm' ) && placed( hisHelm, 'helm' ) && ( ! hisHelm.look || hisHelm.clip === 'trolley_idle' ), `at her helm while he backs her down, on her game (${ JSON.stringify( herHelm ) }) and on Sam's (${ JSON.stringify( hisHelm ) })` );
	await owner.game.evaluate( `( () => { window.__mate = []; const a = window.__app, b = a.boatCtl, o = ${ other }; window.__mateT = setInterval( () => { const c = o && o.cur && o.cur.bobber; if ( ! c ) return; const dx = c.x - b.position.x, dz = c.z - b.position.z, l = Math.hypot( dx, dz ) || 1; let err = Math.atan2( - dx, - dz ) - b.getYaw(); err = Math.atan2( Math.sin( err ), Math.cos( err ) ); window.__mate.push( { t: Date.now(), d: l, err, closing: ( b.velocity.x * dx + b.velocity.z * dz ) / l, helm: b.helmsman, th: b.throttle } ); }, 250 ); } )()` );
	await until( owner.game, 'window.__mate.some( ( m ) => Math.abs( m.err ) < 0.5 )', 120000 ).catch( () => {} );
	await frames( owner.game, 120 );
	const her = await owner.game.evaluate( () => {

		const M = window.__mate, round = M.findIndex( ( m ) => Math.abs( m.err ) < 0.5 ), after = round < 0 ? [] : M.slice( round + 8 ), med = ( a ) => a.length ? a.slice().sort( ( p, q ) => p - q )[ a.length >> 1 ] : null;
		clearInterval( window.__mateT );
		let came = 0;
		for ( let i = 1; i < after.length; i ++ ) came += after[ i ].closing * ( after[ i ].t - after[ i - 1 ].t ) / 1000;
		return { from: after.length ? after[ 0 ].t : null, to: after.length ? after.at( - 1 ).t : null, came, samples: M.length, roundAt: round, firstErr: M.length ? +( M[ 0 ].err * 180 / Math.PI ).toFixed( 0 ) : null, err: med( after.map( ( m ) => Math.abs( m.err ) * 180 / Math.PI ) ), closing: med( after.map( ( m ) => m.closing ) ), most: after.length ? Math.max( ...after.map( ( m ) => m.closing ) ) : null, d: med( after.map( ( m ) => m.d ) ), helm: after.every( ( m ) => m.helm === 'mate' ), astern: after.length ? med( after.map( ( m ) => m.th ) ) : null };

	} );
	note( `her mate: ${ JSON.stringify( her ) }` );
	say( her.roundAt >= 0 && her.err !== null && her.err < 30, `her stern round to his line (from ${ her.firstErr }° off to ${ her.err && her.err.toFixed( 0 ) }° off, median)` );
	// (test/mate.mjs' bounds: 0.75 to 1.2 of the 3 m/s he wants; his fish well past the 60 m he starts easing off at)
	// (test/mate.mjs' bounds, 0.75 to 1.2 of the 3 m/s he wants, are at 30 frames a second; at the 8 two games get here his wheel
	// and lever come a frame late each time, and he runs over: 1.3 of it here, inside boat tests' 3.3 to 4.6 m/s)
	say( her.helm && her.closing > 0.75 * 3 && her.closing < 1.3 * 3 && her.most < 4.6, `backing down on it at ${ her.closing && her.closing.toFixed( 2 ) } m/s (the most ${ her.most && her.most.toFixed( 2 ) }; his fish ${ her.d && her.d.toFixed( 0 ) } m off)` );
	// ---- on his game: her way through the water reaches his fight
	const his = await guest.game.evaluate( ( [ from, to ] ) => {

		const W = window.__ride.filter( ( w ) => w.t >= from && w.t <= to ), med = ( a ) => a.length ? a.slice().sort( ( p, q ) => p - q )[ a.length >> 1 ] : null;
		clearInterval( window.__hold );
		return { frames: W.length, line: W.reduce( ( s, w ) => s + w.closing * w.dt, 0 ), gameS: W.reduce( ( s, w ) => s + w.dt, 0 ), realS: W.length ? ( W.at( - 1 ).t - W[ 0 ].t ) / 1000 : 0, v: med( W.map( ( w ) => w.v ) ), closing: med( W.map( ( w ) => w.closing ) ), riding: window.__app.player.riding, inChair: window.__app.game.rigs.inChair, fight: !! window.__app.game.fight };

	}, [ her.from, her.to ] );
	note( `on his game, over the same seconds: ${ JSON.stringify( his ) }` );
	// (by the line it gives back to him, her closing times his game's own time: a slow game's frames are held to 0.1 s of its
	// time while her copy moves in real time, so the speed his fight sees is higher, and the line it gets back the same)
	say( his.riding && his.fight && his.frames > 30 && his.line > 0.7 * her.came && his.line < 1.3 * her.came, `his fight takes her backing down as she moves on his screen: ${ his.line.toFixed( 1 ) } m of line back to him over those seconds, against the ${ her.came.toFixed( 1 ) } m she closed on hers (his game's ${ his.gameS.toFixed( 1 ) } s of time in ${ his.realS.toFixed( 1 ) } s)` );
	await owner.game.evaluate( () => { const a = window.__app, p = a.player; p.camMode = 'third'; p.orbitDist = 16; p.orbitYaw = a.boatCtl.getYaw() + 2.4; p.orbitPitch = 0.3; } );
	await frames( owner.game, 6 );
	await shot( owner, 'crew-mate-owner' );
	await shot( guest, 'crew-mate-guest' );
	// (the fish off: she's hers again, stopped)
	await guest.game.evaluate( () => { const g = window.__app.game; if ( g.rigs.inChair ) g.rigs._sit( false ); g.cancelLine( true ); g.fight = null; } );
	await until( owner.game, 'window.__app.boatCtl.helmsman !== "mate"', 60000 ).catch( () => {} );
	const back = await owner.game.evaluate( () => { const b = window.__app.boatCtl; return { helmsman: b.helmsman, throttle: b.throttle, driven: b.driven }; } );
	say( back.helmsman !== 'mate' && ! back.driven, `the fish off, she's Robin's again, stopped (${ JSON.stringify( back ) })` );
	// ((M21) and her mate back in her cockpit on both games)
	await until( guest.game, `${ other }.boat.userData.mate.where === 'cockpit'`, 60000 ).catch( () => {} );
	const herBack = await seen( owner, true ), hisBack = await seen( guest, false );
	say( placed( herBack, 'cockpit' ) && placed( hisBack, 'cockpit' ) && ( ! hisBack.look || hisBack.clip === 'idle_neutral_01' ), `handed back: in her cockpit again on her game (${ JSON.stringify( herBack ) }) and on Sam's (${ JSON.stringify( hisBack ) })` );
	// (Sam at her transom, looking forward to port at him in her cockpit's corner)
	await guest.game.evaluate( () => { const p = window.__app.player; p.deckPos.set( - 0.6, 0.5, - 5.8 ); p.deckVel.set( 0, 0, 0 ); p.deckYaw = Math.atan2( 2.2, 1.8 ); p.pitch = - 0.12; } );
	await frames( guest.game, 3 );
	note( `Sam's sea: ${ JSON.stringify( await guest.game.evaluate( () => ( { plain: !! window.__app.water.plainMaterial, nodes: window.__app.water.lod.count } ) ) ) }` );
	await shot( guest, 'crew-mate-guest-back' );
	await G.end( 'crew mate' );

}

// (M22, stream ORDERS) Her hired deckhand told what to do, with a guest aboard (docs/m22/orders.md): Robin hires him, and from her deck
// has him fetch in the buoy of a trap of hers, then take her offshore. Sam, riding along, sees him at her rail, the hook thrown and the
// buoy drawn in, then at her wheel, and what he's been told, and rides with her; O tells Sam it's hers to say; and Sam taking her helm
// ends it
if ( PART === 'orders' ) {

	const owner = await G.open( 'Robin', 'lobster', 30 ), guest = await G.open( 'Sam', 'console', 30 );
	await ready( owner, guest );
	await G.buy( owner );
	const hired = await owner.game.evaluate( () => { const g = window.__app.game, s = g.state; Object.assign( s.upgrades, { deckhand: 1, trapPermit: 1, traps: 2, fuel: 2 } ); s.fuel = null; g.applyGear(); return s.stats.deckhand && s.stats.deckhandDay; } );
	say( hired === 160, `Robin's hired a deckhand, $${ hired } a day` );
	say( await G.aboard( owner, guest ), 'Sam\'s aboard the lobster boat' );
	await G.helm( owner );
	await G.toSea( owner, { x: 60, z: 420 } );
	await until( guest.game, 'Math.hypot( window.__app.player.boat.position.x - 60, window.__app.player.boat.position.z - 420 ) < 40' );
	await toasts( owner );
	await toasts( guest );
	await owner.game.evaluate( () => { const a = window.__app; a.player.leaveHelm(); a.game._wasDriven = false; } );
	await frames( owner.game, 10 );
	// (him drawn on Sam's game, once its traders' looks are in: minutes after the start, on a CPU)
	await until( guest.game, `${ other }.boat && ${ other }.boat.userData.mate && ${ other }.boat.userData.mate.where === 'cockpit' && ${ other }.boat.userData.mate.character`, 300000 ).catch( () => {} );
	// (a trap of hers down, its buoy 9 m off her hauler, to starboard)
	await owner.game.evaluate( async () => {

		const a = window.__app, g = a.game, w = g.traps, { buoyOffset } = await import( '/src/game/Traps.js' ), V = a.camera.position.constructor, b = a.boatCtl;
		const at = b.toWorld( w.at.reach, new V() ), yaw = b.getYaw(), x = at.x - Math.cos( yaw ) * 9, z = at.z + Math.sin( yaw ) * 9, o = buoyOffset( x, z, w.depthAt( x, z ) );
		w.traps.set.push( { x: Math.round( ( x - o.x ) * 10 ) / 10, z: Math.round( ( z - o.z ) * 10 ) / 10, T: w._T() - 40, at: null, seed: 4242, buoy: true, mark: null, seen: w._T(), q: 1, size: 2 } );
		w._dirty = true;

	} );
	await frames( owner.game, 6 );
	const buoy = await owner.game.evaluate( () => { const N = window.__app.game.hands.now(); return N.buoy && { m: + N.buoy.m.toFixed( 1 ), port: N.buoy.port }; } );
	note( 'her buoy, as he sees it:', JSON.stringify( buoy ) );
	// (Sam looks on from the other side of her deck, aft)
	await guest.game.evaluate( () => { const p = window.__app.player; p.deckPos.set( 0.35, window.__app.player.boat.model.lines.deckY, - 2.5 ); p.deckVel.set( 0, 0, 0 ); p.deckYaw = - 0.75; p.pitch = - 0.1; } );
	await press( guest, 'KeyO', 2 );
	const no = await told( guest );
	say( no.some( ( t ) => /Her owner gives the orders/.test( t ) ), `Sam's O: ${ JSON.stringify( no ) }` );
	const why = await owner.game.evaluate( () => window.__app.game.hands.give( 'retrieve' ) );
	say( why === null, 'Robin has him fetch the buoy in' );
	const hooked = `( () => { const a = window.__app, o = ${ other }, m = o && o.boat && o.boat.userData.mate, h = a.game.traps.hooks, j = o && a.game.traps.workOf( o.person.id ); return { where: m && m.where, phase: j && j.phase, hooks: h ? h.out.size : 0 }; } )()`;
	await until( guest.game, `( ${ hooked } ).phase === 'throw' && ( ${ hooked } ).hooks === 1`, 20000 ).catch( () => {} );
	note( 'on Sam\'s game:', JSON.stringify( await guest.game.evaluate( hooked ) ) );
	await shot( guest, 'crew-orders-throw' );
	await until( guest.game, `( ${ hooked } ).phase === 'draw'`, 20000 ).catch( () => {} );
	const drawn = await guest.game.evaluate( hooked );
	say( drawn.where === 'rail' && drawn.phase === 'draw' && drawn.hooks === 1, `the hook thrown and the buoy drawn in, by him at her rail, on Sam's game (${ JSON.stringify( drawn ) })` );
	await shot( guest, 'crew-orders-draw' );
	await until( owner.game, 'window.__app.game.traps.job && window.__app.game.traps.job.phase === "rail" && window.__app.game.hands.order.over', 90000 ).catch( () => {} );
	const up = await owner.game.evaluate( () => { const g = window.__app.game, j = g.traps.job, o = g.hands.order; return { phase: j && j.phase, order: o && o.state, set: g.traps.traps.set.length, said: o && o.said }; } );
	say( up.phase === 'rail' && up.order === 'done' && up.set === 0, `up on her rail by the hauler, his part done (${ JSON.stringify( up ) })` );
	await owner.game.evaluate( () => { const j = window.__app.game.traps.job; if ( j ) j.queue = []; } );
	await until( owner.game, '! window.__app.game.traps.job', 30000 ).catch( () => {} );
	say( await owner.game.evaluate( () => ! window.__app.game.traps.job ), 'and emptied, he stacks it himself, Robin not there to' );

	// ---- and off she goes, with Sam aboard
	await owner.game.evaluate( () => window.__app.game.hands.give( 'offshore', { metres: 1852 } ) );
	await until( owner.game, 'window.__app.boatCtl.helmsman === "hand" && window.__app.boatCtl.speed > 3', 60000 ).catch( () => {} );
	await until( guest.game, `${ other }.cur && ${ other }.cur.orders && ${ other }.boat.userData.mate && ${ other }.boat.userData.mate.where === 'helm'`, 30000 ).catch( () => {} );
	const from = await guest.game.evaluate( () => { const p = window.__app.player; return { x: p.boat.position.x, z: p.boat.position.z }; } );
	await guest.game.waitForTimeout( 12000 );
	const his = await guest.game.evaluate( `( () => { const a = window.__app, o = ${ other }, p = a.player, L = document.querySelector( '.op-line' ); return { riding: p.riding, mode: p.mode, went: Math.hypot( p.boat.position.x - ${ from.x }, p.boat.position.z - ${ from.z } ), where: o.boat.userData.mate.where, od: o.cur.orders, line: L.classList.contains( 'is-on' ) ? L.innerText.replace( /\\s+/g, ' ' ) : null }; } )()` );
	say( his.riding && his.mode === 'deck' && his.went > 20 && his.where === 'helm' && his.od && /Heading offshore/.test( his.line || '' ) && /Robin's deckhand/.test( his.line || '' ), `Sam rides along, sees him at her wheel, and what he's been told (${ JSON.stringify( his ) })` );
	await shot( guest, 'crew-orders-guest' );
	await shot( owner, 'crew-orders-owner' );
	// (Sam takes her helm: it's Sam's, and the order's off)
	await told( owner );
	await guest.game.evaluate( () => window.__app.player.takeHelm() );
	await until( owner.game, 'window.__app.game.hands.order.over', 20000 ).catch( () => {} );
	const took = await owner.game.evaluate( () => { const a = window.__app; return { state: a.game.hands.order.state, why: a.game.hands.order.why, helmsman: a.boatCtl.helmsman, driven: a.boatCtl.driven, handed: a.together._handed && a.together._handed.person.name }; } );
	say( took.state === 'off' && took.why === 'taken' && ! took.helmsman && took.driven && took.handed === 'Sam', `Sam at her helm: the order's off, and she's in Sam's hands (${ JSON.stringify( took ) }; ${ JSON.stringify( await told( owner ) ) })` );
	await G.end( 'crew orders' );

}
