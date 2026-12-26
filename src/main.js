import { connect } from '@allthespaces/portal';
import { LoadingVeil } from './ui/LoadingVeil.js';
import './style.css';

// Salt Life inside All the Spaces: connect to the app, build the island behind its loading veil
// (portal.progress), then say we're ready. On its own (pnpm dev, GitHub Pages) the SDK stands in for
// the app, and there's no veil: we put up our own (ui/LoadingVeil.js), at once, while the game itself
// (App.js and all it brings, most of the download) is still on its way.

const alone = window.parent === window;
let veil = alone ? new LoadingVeil() : null;
veil?.show( 0.02, 'Fetching the game' );
// (the strip under Safari's status bar is for a page of its own: inside the app the picture goes up there. style.css)
if ( ! alone ) document.querySelector( '.status-band' ).remove();
// ((M15) ?readout on its own: what the game's using as you play, its watches set before anything's drawn
// or heard: ui/Readout.js)
const readout = alone && new URLSearchParams( location.search ).has( 'readout' ) ? await import( './ui/Readout.js' ) : null;
readout?.installProbes();

try {

	const [ portal, { App } ] = await Promise.all( [
		connect( {
			// (in a frame, how long the app's given to answer before the game takes it that it's on its own: SDK 0.3.0's 1.5 s by the
			// clock ran out on a page kept busy loading, and the player's own save wasn't there. On its own page there's no wait)
			standaloneAfterMs: 10000,
			// version 1: Tidewater's progress shape (GameState) and the guide's seen tips
			save: { version: 1 },
			// the app's page on an iPhone's home screen: the whole screen, behind the clock too. The picture alone goes up
			// there; what's read or tapped starts at --portal-safe-top (style.css)
			underStatusBar: true,
		} ),
		import( './App.js' ),
	] );
	// (framed, but no app answered: the SDK stood in after a moment)
	if ( portal.standalone && ! veil ) veil = new LoadingVeil();
	// On its own, the SDK's stand-in calls every device 'high'; choose as All the Spaces would (as
	// Hallowed Lanterns does). ?tier= still overrides it (App.js).
	if ( portal.standalone ) portal.tier = standaloneTier();

	// report a stage, then let the page breathe before the next (synchronous) stage of work
	const progress = async ( p, label ) => {

		portal.progress( p, label );
		veil?.show( p, label );
		performance.mark( `load: ${ label }` ); // (where the load's time goes, in a profile)
		// ((M22) or without one, if none comes in a tenth of a second: while a slow compiler has hold of the graphics process there
		// are none, and there's all this to do meanwhile)
		await new Promise( ( r ) => {

			requestAnimationFrame( () => setTimeout( r, 0 ) );
			setTimeout( r, 100 );

		} );

	};

	const app = new App( portal );
	window.__app = app; // console and test access
	await app.init( progress );
	portal.progress( 1, 'Ready' );
	performance.mark( 'load: ready' );
	app.start();
	veil?.lift();
	portal.ready();
	if ( readout ) new readout.Readout( { app } );

} catch ( e ) {

	veil?.fail( e );
	throw e;

}

// The quality to start at on its own, chosen the way the All the Spaces app chooses it (its
// space-view quality.ts, without the advice it learns from other devices): phones at mid unless
// they say they're small, computers at high only with plenty of cores and memory.
function standaloneTier() {

	const cores = navigator.hardwareConcurrency ?? 4;
	const memory = navigator.deviceMemory ?? 4;
	if ( matchMedia( '(pointer: coarse)' ).matches ) return cores <= 2 || memory <= 2 ? 'low' : 'mid';
	return cores >= 8 && memory >= 8 ? 'high' : 'mid';

}
