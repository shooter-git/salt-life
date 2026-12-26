import * as THREE from './engine/index.js';
import './materials/HeightHaze.js'; // (three's fog chunks: before anything is compiled)
import { viewShadows } from './materials/ViewShadows.js'; // ((M15) and its shadows' chunk)
import { createStage, gltfLoader } from '@allthespaces/portal/three';
import { G } from './core/Globals.js';
import { Input } from './core/Input.js';
import { SaveStore } from './core/SaveStore.js';
import { TerrainData } from './world/TerrainData.js';
import { decodeIsland, decodeIslandAsync } from './world/terrain/IslandDecode.js';
import { NAMES } from './game/Chart.js';
import { Offshore, decodeSeabed } from './world/terrain/Offshore.js';
import { setDetailData, releaseDetailData } from './world/terrain/DetailTextures.js';
import { WORLD } from './world/WorldLayout.js';
import { Colliders } from './world/Colliders.js';
import { Village } from './world/Village.js';
import { CoverMap, COVER, surroundings } from './world/Cover.js';
import { RockCover } from './world/RockCover.js';
import { Terrain } from './world/Terrain.js';
import { Rocks } from './world/Rocks.js';
import { overhangsMade } from './world/terrain/OverhangsAsync.js';
import { LeafAtlas } from './world/vegetation/LeafTextures.js';
import { Vegetation } from './world/Vegetation.js';
import { BOATS, loadBoat } from './world/boat/Boats.js';
import { Sky } from './sky/Sky.js';
import { Waves, SWELL_WEST } from './ocean/Waves.js';
import { WaterQuery } from './ocean/WaterQuery.js';
import { WaterSurface } from './ocean/WaterSurface.js';
import { ShoreWaves, FAIR_AMPLITUDE, TIDE_FIELDS } from './ocean/ShoreWaves.js';
import { SEABED } from './world/terrain/SeabedModel.js';
import { findsAbout, hurricaneWake } from './game/Finds.js';
import { CHECK_SPOTS, checkSpotAt } from './game/CheckSpots.js';
import { Flotsam } from './world/Flotsam.js';
import { computeShoreField, fieldGround, sampledGround, shelter } from './world/ShoreField.js';
import ShoreWorker from './world/shore/ShoreWorker.js?worker&inline';
import { classicWorker } from './core/ClassicWorker.js';
import { Player } from './player/Player.js';
import { BoatController } from './player/BoatController.js';
import { GameState } from './game/GameState.js';
import { DAY_RATE, START_HOUR, advance, tideAt } from './game/IslandClock.js';
import { grassMask } from './game/TrapWork.js';
import { islandTime, isPick, NORTH, weatherAt, towardOf, seaSwell } from './game/Weather.js';
import { BACK_MS, awayClock, awayOf, besideHer, boatLeft, cleanBoats, intoWater, leftOf, othersAway, standBack, stoodOf, swimBy, tellOthers, withRecord } from './game/Away.js';
import { ableEnv } from './game/Seaworthy.js';
import { atOldBerth, berthOf } from './game/fleet/Berths.js';
import { FLEET } from './game/fleet/Fleet.js';
import { WeatherDriver } from './world/WeatherDriver.js';
import { Creeks } from './world/shore/Creeks.js';
import { lampsLit } from './game/Bites.js';
import { FishStand, STAND } from './game/FishStand.js';
import { Chandlery, CHANDLERY } from './game/Chandlery.js';
import { LocalLights, addBoatLights, addVillageLights, useLocalLights, holdLocalLights } from './materials/LocalLights.js';
import { cloudShadows, useCloudShadows } from './materials/CloudShadows.js';
import { useWet, wetSurfaces } from './materials/Wet.js';
import { useGroundBounce } from './materials/GroundBounce.js';
import { Wildlife } from './world/wildlife/Wildlife.js';
import { wildlifeMood, wildlifeNews } from './game/WildlifeWeather.js';
import { damageAt } from './game/StormDamage.js';
import { StormWrack } from './world/debris/StormWrack.js';
import { Beachcombing } from './world/Beachcombing.js';
import { FlyingSheets } from './world/debris/FlyingSheets.js';
import { vegUniforms } from './world/vegetation/VegNodes.js';
import { Debris } from './world/Debris.js';
import { Reef } from './world/Reef.js';
import { Lighthouse } from './world/Lighthouse.js';
import { HarbourLights } from './world/HarbourLights.js';
import { Wreck } from './world/Wreck.js';
import { NestingTurtles } from './world/NestingTurtles.js';
import { FarIsland } from './world/FarIsland.js';
import { wreckSpots } from './world/wreck/WreckPlan.js';
import { ReefLayout } from './world/reef/ReefLayout.js';
import { FishSchools } from './world/Fish.js';
import { fishModelsAsync } from './world/fish/FishModelsAsync.js';
import { Puffs } from './fx/Puffs.js';
import { MarineSnow } from './fx/MarineSnow.js';
import { Whale } from './world/marine/Whale.js';
import { Spray } from './fx/Spray.js';
import { StormSpray } from './fx/StormSpray.js';
import { WhitecapSpray } from './fx/WhitecapSpray.js';
import { SurfLine } from './audio/OpenSea.js';
import { FlyingDebris } from './fx/FlyingDebris.js';
import { BlownLitter } from './fx/BlownLitter.js';
import { insideRoom, roomMatrix } from './world/village/StormPlaces.js';
import { AirMotes } from './fx/AirMotes.js';
import { Rain } from './fx/Rain.js';
import { Drips, eavePoints, palmPoints } from './fx/Drips.js';
import { BoatInstruments } from './world/boat/Instruments.js';
import { BoatRadar } from './world/boat/Radar.js';
import { Lightning } from './sky/Lightning.js';
import { BoatSpray } from './player/BoatSpray.js';
import { WhaleWater } from './ocean/WhaleWater.js';
import { Character } from './game/Character.js';
import { TouchControls } from './ui/TouchControls.js';
import { ActionWheel } from './ui/ActionWheel.js';
import { Hud } from './ui/Hud.js';
import { Wake } from './ocean/Wake.js';
import { SoundScape, engineOf } from './audio/SoundScape.js';
import { Game } from './game/Game.js';
import { Together } from './together/Together.js';
import { fitStats } from './together/BoatCopies.js';
import { BoatLamps } from './world/boat/BoatLamps.js';
import { createGameUI } from './ui/GameUI.js';
import { hiddenBox } from './world/SightLine.js';
import { drawnAt } from './world/SmallThings.js';
import { Programs } from './core/Programs.js';
import { earlyStandIns } from './core/EarlyShaders.js';
import { OWN_SKINS } from './world/fish/OwnSkins.js';
import { PostChain } from './post/PostChain.js';
import { Pixels } from './post/Pixels.js';
import { Smoothing } from './post/Smoothing.js';
import { FLOOD_L } from './game/Hull.js';
import { releaseGeometries, releaseTextures, uploadTextures, watchContext } from './core/ReleaseAfterUpload.js';
import { decodeInWorker } from './core/MeshoptWorker.js';
import { freeNow } from './core/FreeNow.js';
import { releaseParts } from './world/village/GeoBuilder.js';
import { maskWindow } from './world/terrain/MaskWindow.js';
import { CRAB_BEACH } from './world/wildlife/Crabs.js';

// Salt Life: the island, the sea and the boat, drawn with three.js inside All the Spaces. It follows
// Tidewater's App (same systems, same order each frame); what isn't ported yet is simply not here.
//
// `portal` is the All the Spaces SDK (connect()): its tier ('low' | 'mid' | 'high') sizes everything.

// (M20) the tone curves FINISH's trial compares (?tone=), and the exposure each takes to give a scene's mid-grey (0.18) the display
// value ACES gives it, worked from three 0.186's own curves (Neutral x1.41, step 0's 1.38 to 1.42; AgX x0.99)
const TONE = { aces: { mapping: 'ACESFilmicToneMapping', k: 1 }, neutral: { mapping: 'NeutralToneMapping', k: 1.4 }, agx: { mapping: 'AgXToneMapping', k: 1 } };
// the sun's shadows: on high two maps fitted to the view (Sky's SunLight), each `size` px, as far as
// `distance` (m); on mid one map, `box` m across, its middle `ahead` m in front of the camera (2.3 cm
// a texel: the railings' shadows were stairs at mid's earlier 6 cm)
const SHADOW = { mid: { size: 2048, box: 48, ahead: 14 }, high: { size: 2048, distance: 110 } };
const ISLAND = { low: 'world/island-1024.bin', mid: 'world/island.bin', high: 'world/island.bin' };
// (M15) the seabed past the island: 32 m, or 64 m on low-powered devices
const SEABED_BIN = { low: 'world/offshore-512.bin', mid: 'world/offshore.bin', high: 'world/offshore.bin' };
// (M15) the bank's waves: its shore field's square (m, about its middle) and cells a side (14 m; 28 on low),
// solved once you're this near it (m)
const BANK = { size: 7168, res: { low: 256, mid: 512, high: 512 }, near: 9000 };
// ((M16) the island's shore fields' cells a side: four and more can be held at once, and each is about 5 MB of a phone's script memory at 512)
const SHORE_RES = { low: 384, mid: 512, high: 512 };
// (M15) how far about you what's found out there is looked for (m), and how near the bait the birds work has
// to be
const FIND_RANGE = 3000, FIND_BIRDS = 2500;
// (M15) the sand that isn't rock, 0..255 at 4 m texels (the average of the island's 1 m or 2 m masks over each),
// for the bites once the masks are let go: { data, res, texel, origin }
function beachMask( T ) {

	const k = Math.max( 1, Math.round( 4 / T.texel ) ), res = Math.floor( T.res / k ), data = new Uint8Array( res * res );
	for ( let j = 0; j < res; j ++ ) for ( let i = 0; i < res; i ++ ) {

		let a = 0;
		for ( let b = 0; b < k; b ++ ) for ( let c = 0; c < k; c ++ ) {

			const m = ( j * k + b ) * T.res + i * k + c;
			a += T.sand[ m ] * ( 1 - T.rock[ m ] );

		}

		data[ j * res + i ] = Math.round( a / ( k * k ) );

	}

	return { data, res, texel: T.texel * k, origin: T.origin };

}

// (M15) the windward reef (WORLD.northReef): laid out once you're within `near` m of it; on low, let go again
// past `far` (its 13 MB: the low tier's memory)
const NORTH_REEF = { near: 450, far: 800 };
// WebGL drawn on the CPU draws at most a phone screen's pixels (a laptop's is three times as many)
const CPU_PIXELS = 360_000;
const LENS_REACH = 0.02; // m below the surface before the view counts as under water
const UNDERWATER = new THREE.Color( 0.03, 0.17, 0.2 );
// (M10) the water a blow's stirred up: green-grey with silt, and the distance you see in it at its murkiest (m)
const SILT = new THREE.Color( 0.07, 0.12, 0.09 );
const MURK_FAR = 11;
// (M13) a hurricane's surge gets a shore field of its own when it rises past this (m), solved once it's
// watched for (or warned of), or near (m from its eye)
const SURGE_FIELD_FROM = 0.15, SURGE_FIELD_NEAR = 400000;
// (M13) a hurricane's spray in the air thins inland: from this far from the shore (m) to this, by this share
const SPRAY_INLAND = [ 20, 160, 0.55 ];
// how much a sheet of rain driving past thickens the air (of its haze: the sheets' mean is 3/8)
const SHEET_HAZE = 0.8;
const smoothstep = ( a, b, x ) => {

	const t = Math.min( 1, Math.max( 0, ( x - a ) / ( b - a ) ) );
	return t * t * ( 3 - 2 * t );

};
const _c = new THREE.Color();
const _c3 = new THREE.Vector3();
const _size = new THREE.Vector2();
const _fwd = new THREE.Vector3();
const _up = new THREE.Vector3();
const _hornAt = new THREE.Vector3( - 0.42, 3.4, 1.15 ); // (the boat's horn, if its model doesn't say)
const CATCH_UP = 10; // (M17) s of the water's time a frame of a slow game in company is worked out over, at most (past it, a jump: joining, a hidden tab)
const _shelter = new THREE.Matrix4(), _c4 = new THREE.Matrix4(); // (M9: the wheelhouse roof over the rain)
const _ride = new THREE.Matrix4(), _one = new THREE.Vector3( 1, 1, 1 ); // (riding along: the boat you're on)
const _fwdB = new THREE.Vector3(); // (M11: her heading, for her instruments)
// what starts the sound: browsers allow it only after one of these
const GESTURES = [ 'pointerdown', 'touchend', 'click', 'keydown' ];

export class App {

	constructor( portal ) {

		this.portal = portal;
		// ?tier=low|mid|high tries another device tier when running on its own (pnpm dev)
		const asked = portal.standalone && new URLSearchParams( location.search ).get( 'tier' );
		this.tier = [ 'low', 'mid', 'high' ].includes( asked ) ? asked : portal.tier;
		this.settings = {
			// (Salt Life) the island's clock (game/IslandClock.js): the hour and the day, running at
			// timeSpeed game hours a real second by day (0: held). Yours from the save until a session
			// shares one (together/)
			timeOfDay: START_HOUR,
			day: 1,
			sunAzimuth: 0, // degrees: turns the sun's daily path about the vertical
			timeSpeed: DAY_RATE,
			exposure: 0.55,
			// (Salt Life) the weather you picked on your own (an id from game/Weather.js), or null: the day's
			weather: null,
			// (M13) when you picked it (island time: a hurricane of your own passes from then)
			weatherSince: 0,
		};
		this._clockSaveT = 0;

	}

	async init( progress = async () => {} ) {

		const portal = this.portal, tier = this.tier;

		// ---------------------------------------------------------------- saves and the island
		await progress( 0.05, 'Fetching the island' );
		this.store = new SaveStore( portal, { onError: ( e ) => this.hud && this.hud.toast( saveErrorText( e ) ) } );
		const fetched = ( url ) => fetch( url ).then( ( r ) => {

			if ( ! r.ok ) throw new Error( `${ r.url }: ${ r.status }` );
			return r.arrayBuffer();

		} );
		const [ bytes, detail, seabed ] = await Promise.all( [
			// low-powered devices get the island at 2 m (a quarter of the memory), as their ground is drawn
			fetched( ISLAND[ tier ] ?? ISLAND.low ),
			fetched( 'world/detail.bin' ),
			fetched( SEABED_BIN[ tier ] ?? SEABED_BIN.low ),
			this.store.load(),
			// ((M15) the group's anchored boats, yours among them: pickUp)
			portal.save.shared.get( 'boats' ).catch( () => null ).then( ( boats ) => this._boatsRead = boats ),
		] );
		setDetailData( new Uint8Array( detail ) );
		decodeInWorker();
		this.state = new GameState( this.store );
		this.state.load(); // (the save was read above: money, the cooler, the log, upgrades, fuel)
		this.loadClock();

		await progress( 0.25, 'Shaping the island' );
		// ((M22) where a long load's time goes, on a machine there's no profiler on: performance.getEntriesByType( 'mark' ), each 'part: '
		// as that part's done. A Windows laptop took two minutes and more over what takes 10 s on a desktop)
		const part = ( name ) => performance.mark( `part: ${ name }` );
		const offshore = new Offshore( decodeSeabed( new Uint8Array( seabed ) ) );
		part( 'seabed' );
		let island = tier === 'low' ? decodeIsland( new Uint8Array( bytes ) ) : await decodeIslandAsync( new Uint8Array( bytes ) );
		part( 'island decoded' );
		this.terrainData = new TerrainData( 7, island, { offshore } );
		island = null; // (what it didn't keep, let go)
		part( 'ground' );
		freeNow( new Uint8Array( bytes ), new Uint8Array( seabed ), new Uint8Array( detail ) ); // ((M16) the files as they came, their memory back at once)

		// ---------------------------------------------------------------- stage
		// WebGL drawn on the CPU (no graphics card, or a blocklisted one): frames are paced (pacedFrame)
		// and kept to a phone's pixels (fitCpuPixels). Asked of a throwaway context, as it decides how
		// the stage's is made.
		// ((M15) in a driven browser, as All the Spaces' checks are, it's taken as read: the throwaway context was a tenth of a
		// second to half a second of a load that has 45 s on a slow machine. ?gpupath: the path a graphics card gets, to test it)
		const query = new URLSearchParams( location.search );
		this.cpuGL = query.has( 'gpupath' ) ? false : navigator.webdriver || probeCpuGL();
		// (with a graphics card the reef is laid out in a worker while the rest loads: reefGrows)
		if ( ! this.cpuGL ) this._reefLayout = Reef.layout( this.terrainData );
		// Anti-aliased on every tier where a graphics card draws (the SDK leaves it off on low: on a
		// phone the low tier's resolution, a third of the screen's across, then looks jagged, and
		// phones' GPUs smooth edges almost for free). Its resolution is this game's own (adaptResolution).
		// ((v2.10.0) on high the world's drawn anti-aliased into the post chain's own buffer (PostChain): the canvas has only
		// whole screens drawn on it, which the samples did nothing for)
		const stage = this.stage = createStage( portal, { fov: 70, shadows: tier !== 'low', antialias: ! this.cpuGL && tier !== 'high', dynamicResolution: false } );
		const { renderer, camera } = stage;
		part( 'stage' );
		// Tidewater's grading: ACES (the SDK's default AgX greys out the sand and the sea)
		// ((M20) ?tone=neutral|agx: three's other curves, for FINISH's trial (docs/m20/finish.md), each at the exposure that gives a
		// scene's mid-grey the display value ACES gives it: TONE)
		const tone = TONE[ portal.standalone && new URLSearchParams( location.search ).get( 'tone' ) ] || TONE.aces;
		renderer.toneMapping = THREE[ tone.mapping ];
		this.toneK = renderer.toneK = tone.k; // (the renderer's too, for what draws on its own exposure: FishPortrait)
		renderer.toneMappingExposure = this.settings.exposure * this.toneK;
		// the near clip plane is the lens: it slices the water surface at the waterline
		camera.near = 0.1;
		camera.far = 12000;
		camera.updateProjectionMatrix();
		this.renderer = renderer;
		this._drawn = null; // the last frame's fence
		this._owed = 0; // s not yet played while waiting for it
		this._slots = []; // bakes waiting for a frame of their own (frameSlot)
		this._firsts = []; // programs waiting for their first draw (firstDraws)
		this._uses = []; // programs waiting for their first use, with no frame being drawn (useNewPrograms)
		this._slotOwed = 0;
		this._rest = false; // the frame after a drawn one is skipped
		if ( this.cpuGL ) this.fitCpuPixels();
		// dynamic resolution, gentler than the stage's (which aims at 60 frames a second and goes down
		// to half the pixels, a blur): at least 70% of a 1080-line screen ((M22) or as many pixels of a bigger one), aiming at 30,
		// and back up when fewer pixels didn't make frames faster (frames held up by the processor): post/Pixels.js
		this.resolution = new Pixels();
		this._ratio = 0; // the pixel ratio last set here
		this._fullRatio = 1; // the stage's, for the screen
		this._lastTick = 0;

		this.camera = camera;
		const scene = this.scene = new THREE.Scene();
		if ( tier === 'high' ) this.compileForTheChain();
		if ( ! this.cpuGL ) this.programs = new Programs( renderer ); // ((M22) which are made, and when it's safe to use one)
		// ((M22) with a graphics card, the plants' leaves drawn at the end of the load, their program asked for before anything
		// else's: it's a long one)
		const leafAtlas = this.cpuGL ? null : new LeafAtlas();
		if ( leafAtlas ) leafAtlas.ask( renderer );

		this.input = new Input( renderer.domElement, { portal } );
		// (the actions wheel: everything that isn't under the thumb on a touch screen, Q / Start elsewhere)
		this.wheel = new ActionWheel( this.input );
		this.touch = new TouchControls( this.input, { wheel: this.wheel } );
		if ( portal.viewport.touch ) this.touch.show( true );
		this.hud = new Hud();
		renderer.domElement.addEventListener( 'click', () => this.input.requestLock() );

		// ---------------------------------------------------------------- sky
		await progress( 0.4, 'Lighting the sky' );
		this.sky = new Sky( { scene, renderer, tier, holdMoon: this.cpuGL } ); // ((M17) the moon's disc after the start there: prepareLate)
		// (high) the clouds' shadows on the island and the sea: lightUp gives them to the lit materials,
		// so before anything is lit (with a graphics card the plants are lit early in loading)
		this.cloudShadows = !! this.sky.clouds.shadowMap;
		if ( this.cloudShadows ) cloudShadows.attach( this.sky.clouds, renderer );
		if ( ! this.cpuGL ) this.sky.environment.ahead(); // ((M22) before anything's compiled: askForShaders)
		// ((M20) the drawn shadows for the CPU (FlatsFishing.shadeAt): on high, read back from their map; null, so its own field, elsewhere)
		this.cloudShade = this.cloudShadows ? ( x, z ) => cloudShadows.shadeAt( x, z ) : null;
		// the eye adapts at dusk and at night: the whole scene's exposure follows (Tidewater's auto exposure)
		this.sky.sceneAdaptation = true;
		if ( SHADOW[ tier ] ) {

			const s = this.sky.sun, o = SHADOW[ tier ];
			s.castShadow = true;
			s.shadow.mapSize.setScalar( o.size );
			if ( s.isSunLight ) s.shadow.camera.far = o.distance;
			else {

				const r = o.box / 2;
				Object.assign( s.shadow.camera, { left: - r, right: r, top: r, bottom: - r, near: 1, far: 400 } );
				this.sky.shadowAhead = o.ahead;

			}

			s.shadow.bias = - 0.0004;
			s.shadow.normalBias = 0.03;
			s.shadow.radius = 1.25;
			// (three r186's shadow pass draws what the view camera's layers show: the reef's
			// shadow-only stand-ins on layer 1 join it there, and only there)
			const shadowMap = renderer.shadowMap, renderShadows = shadowMap.render;
			shadowMap.render = function ( lights, scene, camera ) {

				const had = camera.layers.isEnabled( 1 );
				camera.layers.enable( 1 );
				renderShadows.call( this, lights, scene, camera );
				if ( ! had ) camera.layers.disable( 1 );

			};
			// ((M15) and looked up about the camera: exact tens of km out, materials/ViewShadows)
			viewShadows( renderer );

		}

		// ---------------------------------------------------------------- island
		await progress( 0.5, 'Laying out the ground' );
		this.colliders = new Colliders();
		// (M11) what covers the island from above (world/Cover.js): the pier, the boardwalks, the roofs, the
		// stalls; drawn once after the start (buildCover), nothing covers anything until then. The rain
		// stops on it, and what's wet in the rain stays dry under it (every wet material from now on)
		this.cover = new CoverMap();
		// ((M14) and the rocks about you, drawn as you go while it rains or anything's wet: world/RockCover.js)
		this.rockCover = new RockCover();
		wetSurfaces.under( this.cover, this.rockCover );
		if ( ! this.cpuGL ) this.askEarly();
		// ((M22) the clouds drawn once as soon as they can be, which may have the driver busy for seconds (SkyProClouds.prime): the rest of
		// the load goes on meanwhile, asking it nothing it would have to wait for)
		let asking = true;
		const clouds = this.cpuGL ? null : this.sky.cloudsMade.then( () => {

			this.programs.paused = asking;
			this.programs.use( this.programs.of( ...this.sky.clouds.meshes ) );
			this.sky.cloudsIn();

		} );
		OWN_SKINS.on = ! this.cpuGL; // ((M22) a mesh's fish have only their own markings in their skin's program: FishProps)
		// the village flattens building pads into the heightmap: build it before the ground (whose
		// textures are made from the heights) and everything placed on it
		// (WebGL drawn on the CPU: its textures baked after the start, lateReady; ((M22) and at the end of the load with a graphics
		// card, their programs asked for now)
		this.village = new Village( { scene, terrain: this.terrainData, colliders: this.colliders, tier, smallBakes: this.cpuGL, bakeLater: true } );
		// ((M22) drawn as soon as they're made, in among the rest of the load: with a graphics card)
		const drawn = [], toDraw = []; // (toDraw: what's drawn once too, but at the end)
		if ( ! this.cpuGL ) {

			this.village.textures.ask( renderer );
			drawn.push( this.village.textures.bake( renderer ) );

		}

		// ((M15) the lighthouse on the north-west headland: it levels its pad as the village does, before the
		// ground's drawn; the rocks and the plants keep off it as they do the village's buildings)
		this.lighthouse = new Lighthouse( { scene, terrain: this.terrainData, colliders: this.colliders } );
		this.village.footprints.push( ...this.lighthouse.footprints );
		// ((M15) and the bay's harbour lights: red to starboard coming in, green to port, white on the pier head)
		this.harbourLights = new HarbourLights( { scene, terrain: this.terrainData, colliders: this.colliders } );
		this.village.footprints.push( ...this.harbourLights.footprints );
		// ((M15) the wreck on the windward reef: a coaster broken in two on its crest)
		// ((step 20) on a device that draws on its CPU, after the start: lifeAndDebris)
		if ( ! this.cpuGL ) this.wreck = new Wreck( { scene, colliders: this.colliders } );
		// ((M15) the green turtles nesting on the north coast's turtle beach: world/NestingTurtles.js)
		this.turtles = new NestingTurtles( { scene, terrain: this.terrainData } );
		this.turtles.minding.restore( this._turnedBack, this.turtles.ground );
		// ((M15) the island seen from far off, where its own ground isn't drawn: world/FarIsland.js)
		this.farIsland = new FarIsland( { scene, terrain: this.terrainData } );
		// ((M22) with a graphics card the far things' programs wait: holdForLater)
		this._far = this.cpuGL ? [] : scene.children.filter( ( c ) => /^(Wreck|Turtles)/.test( c.name ) );
		for ( const c of this._far ) c.removeFromParent();
		part( 'village placed' );
		await this.village.init( renderer );
		part( 'village built' );
		// Joe's fish stand and Marta's chandlery (Tidewater's Game builds them; the fishing game isn't
		// ported yet): their scanned props load while the rest of the island is made
		this.stand = new FishStand( { scene, terrain: this.terrainData, colliders: this.colliders, tier } );
		this.chandlery = new Chandlery( { scene, terrain: this.terrainData, colliders: this.colliders, tier } );
		// ((M14) the sheets a hurricane tears off the roofs, Joe's, and Marta's sign, flying down the wind
		// as it was when each went (the same for everyone): world/debris/FlyingSheets)
		this.flyingSheets = new FlyingSheets( {
			scene, terrain: this.terrainData,
			windAt: ( T ) => {

				const w = weatherAt( T, this.weatherPick(), this.settings.weatherSince );
				return { wind: w.wind, toward: towardOf( w.windAngle ), surge: w.surge + tideAt( T ) }; // ((M17) the sea's level: on the tide)

			},
			walls: this.village.buildings.filter( ( b ) => b.footprint && b.roofTop ).map( ( b ) => ( { x: b.x, z: b.z, r: ( b.footprint.r - 1 ) * 0.85, top: b.roofTop } ) ),
		} );
		this.flyingSheets.add( this.village.sheetFlyers() );
		this.stand.ready.then( () => this.flyingSheets.add( this.stand.sheetFlyers() ) );
		this.chandlery.ready.then( () => this.flyingSheets.add( this.chandlery.sheetFlyers() ) );
		part( 'stalls' );
		// (the racks' fish now, whose skins take a slow compiler long, and the rest of the village once there's the ground too: asked
		// for all at once, they'd slow what's being made already)
		if ( ! this.cpuGL ) for ( const fish of this.village.fish || [] ) {

			this.lightUp( fish );
			renderer.compile( fish, camera, scene );

		}

		// ((M22) with a graphics card the plants placed in a worker from here on, while the page makes the rocks, the sea, the
		// boat and the rest of what's before them)
		const shoreRes = SHORE_RES[ tier ] ?? SHORE_RES.low, swell = [ WORLD.swellDir.x, WORLD.swellDir.y ];
		// (and the shore's waves' field solved in another)
		const shoreSolved = this.cpuGL ? null : this.solveShoreField( swell, TIDE_FIELDS[ 0 ], false, sampledGround( this.terrainData, shoreRes ), true );
		// (and the rocks' overhangs' shapes in a third)
		const overhangs = this.cpuGL ? null : overhangsMade( this.terrainData, Rocks.overhangSites( { lazyCaves: tier === 'low' } ) );
		const placed = this.cpuGL ? null : Vegetation.place( { terrain: this.terrainData, village: this.village, tier } );
		this.terrain = new Terrain( { scene, terrainData: this.terrainData, tier } );
		part( 'ground\'s maps' );
		// ((M22) with the rest at the first frame on mid and high with a graphics card: some drivers have an upload wait for every
		// program they're making. Low's memory can't wait)
		if ( this.cpuGL || tier === 'low' ) uploadTextures( renderer, [ this.terrain.heightTexture, this.terrain.normalTexture, this.terrain.splatTexture ] );
		part( 'ground\'s maps up' );
		this.askForShaders();
		// ((M22) with a graphics card the rocks come after the sea and the boat, below: their overhangs are being made meanwhile)
		const rocksAndPlants = async () => {

			// boulders, blocks, talus and outcrops (shaded like the ground's rock)
			this.rocks = new Rocks( { scene, terrain: this.terrain, colliders: this.colliders, village: this.village, castShadow: tier !== 'low', lite: tier === 'low', lazyCaves: tier === 'low', coarseCaves: this.cpuGL, made: await overhangs, make: overhangsMade } );
			part( 'rocks' );
			this.askForShaders();
			this.vegetation = new Vegetation( { scene, terrain: this.terrainData, ground: this.terrain, renderer, tier, village: this.village, rocks: this.rocks, smallBakes: this.cpuGL, bakeSlot: () => this.frameSlot(), coverage: ! this.cpuGL, leafAtlas, placed } );

		};

		if ( this.cpuGL ) await rocksAndPlants();
		// (WebGL drawn on the CPU: the plants grow in once the game has started, in start(); their
		// programs and bakes take seconds there, and a creation has 45 s to load. ((M22) With a graphics card, after the game's
		// made, below: they're being placed meanwhile))

		// ---------------------------------------------------------------- ocean
		await progress( 0.6, 'Rolling in the swell' );
		this.waves = new Waves( { tier, terrain: this.terrainData } );
		// the breaking shore waves: their phase from the wave travel-time field around the island ((M17) at low water:
		// high water's is solved after the start, solveTideField)
		this.shoreField = shoreSolved ? await shoreSolved : computeShoreField( this.terrainData, { res: shoreRes, swellDir: swell, seaLevel: TIDE_FIELDS[ 0 ] } );
		part( 'shore field' );
		this.shore = new ShoreWaves( { field: this.shoreField } );
		this.query = new WaterQuery( this.waves, this.terrainData, this.shore );
		// ((v2.1.5) lean, it's loaded with a plain sea too, the whole one put in after the start: fullSea)
		const lean = this.cpuGL && ! new URLSearchParams( location.search ).has( 'fullsea' );
		this.water = new WaterSurface( { scene, waves: this.waves, terrain: this.terrain, shore: this.shore, cover: this.cover, rocks: this.rockCover, tier, lean, plain: lean } );
		// (M15) what's found out there: the debris floating (game/Finds.js; the weed and the bait's boils are the
		// sea's own, the birds working it Wildlife's)
		this.flotsam = new Flotsam( { scene, waves: this.waves } );
		if ( this.cloudShadows ) useCloudShadows( this.water.material );
		this.askForShaders();

		// ---------------------------------------------------------------- boat and player
		await progress( 0.7, 'Mooring the boat' );
		// ((M16) the boat you're in: only she's built. ?boat= another, in a dev server or a driven browser, for looking at her)
		const lookAt = new URLSearchParams( location.search ).get( 'boat' );
		if ( BOATS[ lookAt ] && ( import.meta.env.DEV || navigator.webdriver ) ) {

			this.state.addBoat( lookAt );
			this.state.selectBoat( lookAt );

		}

		this.boat = await loadBoat( this.state.boat, tier );
		// (M11) her instruments as they read (world/boat/Instruments.js): made now, so the dash's program is
		// made with the rest
		this.instruments = new BoatInstruments( { material: this.boat.materials.display || new THREE.MeshBasicMaterial(), tier, gauges: this.boat.gauges } );
		// ((M14) and her radar, on the dash's third screen: Radar.js)
		this.radar = new BoatRadar( { terrain: this.terrainData, seaLevel: () => G.seaLevel.value, size: tier === 'low' ? 150 : 300 } );
		this._radarBoats = [];
		scene.add( this.boat.group );
		this.boat.group.position.copy( berthOf( this.boat.id ).position );
		this.boat.group.rotation.y = berthOf( this.boat.id ).heading;
		this.boat.group.traverse( ( o ) => {

			if ( o.isMesh ) o.castShadow = o.castShadow && tier !== 'low';

		} );
		this.boatCtl = new BoatController( { model: this.boat, query: this.query, terrain: this.terrainData, colliders: this.colliders } );
		// (Salt Life) the weather: the day's, or the one picked on your own (game/Weather.js), on the wind,
		// the sea, the surf, the cloud and the light (set from the first frame on)
		this.weather = new WeatherDriver( { sky: this.sky, waves: this.waves, shore: this.shore, water: this.water, boat: this.boatCtl } );
		// (M9: she feels the gusts on the sea where she is)
		this.boatCtl.windAt = ( x, z ) => this.weather.windAt( x, z );
		this.wake = new Wake( { scene, boat: this.boatCtl, waves: this.waves, tier } );
		// spray (fx/Spray.js): off the boat's bow (and the slap of its hull on the water), the
		// whale's blows and breaches, leaping mullet, diving birds
		this.spray = new Spray( { waves: this.waves, terrain: this.terrainData, tier } );
		scene.add( this.spray.mesh );
		this.boatSpray = new BoatSpray( { boat: this.boatCtl, spray: this.spray } );
		// ((M13) and in a hurricane's wind, the spray torn off the sea)
		this.stormSpray = new StormSpray( { spray: this.spray, terrain: this.terrainData, waves: this.waves, tier } );
		// ((M14) and off the open sea's whitecaps near you, in any breeze)
		this.whitecapSpray = new WhitecapSpray( { spray: this.spray, caps: this.water.whitecaps, waves: this.waves, tier } );
		// (M9) the rain around the camera (fx/Rain.js), and the lightning (sky/Lightning.js: the strikes
		// everyone sees, their flash on the clouds and the island, the bolts, the thunder)
		this.rain = new Rain( { terrain: this.terrain, cover: this.cover, rocks: this.rockCover, tier } );
		scene.add( this.rain.mesh, this.rain.splash );
		// (M11) the drips (fx/Drips.js): off the wheelhouse roof from the start, the eaves and the palms once
		// the cover map's built (buildCover)
		this.drips = new Drips( { tier, flash: this.rain.flash } );
		this.drips.setBoat( this.boat.dripPoints() );
		scene.add( this.drips.mesh );
		this.lightning = new Lightning( { scene, sky: this.sky } );
		// (its thunder, heard as it gets here)
		this.lightning.onThunder = ( strike, m, dir ) => {

			if ( this.audio ) this.audio.thunder( m, dir, strike.power );
			if ( this.wildlife ) this.wildlife.birds.thunder( m ); // ((M13) a near clap puts up the perched birds)

		};
		// ((M13) and what a hurricane's wind tears off and carries: fx/FlyingDebris.js)
		this.flying = new FlyingDebris( { terrain: this.terrain, tier } );
		this.flying.setRoom( roomMatrix( this.village.shelter && this.village.shelter.inside ) );
		scene.add( this.flying.mesh );
		// ((M14) and what a blow sets skittering along the ground: fx/BlownLitter.js)
		this.litter = new BlownLitter( { terrain: this.terrain, tier } );
		this.litter.setRoom( roomMatrix( this.village.shelter && this.village.shelter.inside ) );
		scene.add( this.litter.mesh );
		if ( tier === 'low' ) {

			this.nearDetail = [];
			// (the village's display fish, one mesh spanning the village, aren't built on these devices)
			this.stand.group?.traverse( ( o ) => o.isMesh && this.nearDetail.push( { o, dist: 60 } ) );
			this.chandlery.group?.traverse( ( o ) => o.isMesh && this.nearDetail.push( { o, dist: 60 } ) );
			for ( const k of this.boat.nearDetail ) if ( this.boat.meshes[ k ] ) this.nearDetail.push( { o: this.boat.meshes[ k ], dist: this.boat.nearDist ?? 70 } );
			for ( const d of this.nearDetail ) if ( ! d.o.geometry.boundingSphere ) d.o.geometry.computeBoundingSphere();

		}

		// laptops: bloom and SMAA (phones draw straight to the screen)
		this.post = tier === 'high' ? new PostChain( renderer, scene, camera, { samples: this.cpuGL ? 0 : 4 } ) : null;
		if ( this.post ) this.water.bloomThreshold = this.post.bloom.threshold; // ((M20) the moon's glint kept under it: MOON_CAP)
		// ((v2.10.0) its samples given up before its pixels when frames are slow; the leaves' edges go by whether there are any
		// (VegMaterials' coverage), as they do on a phone whose browser wouldn't anti-alias the canvas)
		const smoothed = ( samples ) => vegUniforms.vegCoverMin.value = samples > 1 ? 0.1 : 0.5;
		smoothed( this.post ? this.post.samples : renderer.getContext().getContextAttributes()?.antialias ? 4 : 0 );
		if ( this.post && ! this.cpuGL ) this.post.ask(); // ((M22) their programs, made meanwhile)
		this.smoothing = this.post && ! this.cpuGL ? new Smoothing( ( n ) => smoothed( this.post.samples = n ) ) : null;
		if ( ! this.cpuGL ) await rocksAndPlants();
		this.player = new Player( { camera, input: this.input, terrain: this.terrainData, colliders: this.colliders, query: this.query, boat: this.boatCtl } );
		this.player.rocks = this.rocks; // ((M15) the sea caves' roofs to walk on)
		// ((M13) the wind you stand in, in the gusts the sea shows: a hurricane's pushes you along)
		this.player.windAt = ( x, z ) => this.weather.windAt( x, z );
		// ((M17) the creeks running on the tide, for the boat you're in and a swimmer: world/shore/Creeks.js)
		this.creeks = new Creeks( ( x, z ) => this.terrainData.heightAt( x, z ) );
		this.boatCtl.currentAt = this.player.creekAt = ( x, z, out ) => this.creekAt( x, z, out );

		// ---------------------------------------------------------------- sound
		// Tidewater's field recordings (public/audio): surf wave by wave, wind, palms, birds by the
		// hour, footsteps, swimming, the boat. Out through All the Spaces' ambience group; started by
		// the first tap, click or key (start()); M mutes it.
		// (the ambience group at full: its default half is for a bed under other sounds, and this is the
		// whole mix, balanced in itself)
		const output = () => {

			portal.audio.setVolume( 'ambience', 1 );
			return portal.audio.bus( 'ambience' );

		};

		this.audio = new SoundScape( { context: () => portal.audio.context, output, tier } );
		if ( this.turtles ) Object.assign( this.turtles.sounds, this.audio.turtleHooks() );
		// (M10) the village's shutters, banging in a blow: (M14) each loose one as it hits the wall or its frame
		if ( this.village.shutters ) this.village.shutters.onBang = ( x, y, z, k ) => this.audio.shutterBang( x, y, z, k );
		// (the surf follows the shore waves: Tidewater's are { value } uniforms, these plain params)
		const P = this.shore.params, live = ( k ) => ( { get value() {

			return P[ k ];

		} } );
		this.audio.attachShore( {
			shore: { amplitude: live( 'amplitude' ), variation: live( 'variation' ), period: live( 'period' ), gamma: live( 'gamma' ), enabled: live( 'enabled' ), time: G.time,
				// (Salt Life: the waves' clock, as the period changes with the weather)
				phase: ( t, T ) => this.shore.phase( t, T ), timeOf: ( s, T ) => this.shore.timeOf( s, T ) },
			field: this.shoreField, terrain: this.terrainData,
		} );
		this.surfHeard( 1 );
		this.surfHeard( 2 );
		this.audio.attachSea( this.water.whitecaps );
		this.player.audio = this.audio;
		// (and, M10, the hull: a slam's wear and the green water it ships, Game.hull)
		this.boatCtl.onSlam = ( strength ) => {

			this.audio.hullSlap( strength );
			if ( this.game && ! this.boatCtl.handling.plastic ) this.game.hull.slam( strength * this.game.daysOut.slamK );

		};

		// ---------------------------------------------------------------- the fishing game
		// Tidewater's Game: the rod, bites, the fight, the catch, the cooler and log, Joe's and Marta's
		// trade and upgrades; its HUD, minimap and guide on GameUI (over the Hud)
		this.ui = { ui: createGameUI( this.hud ) };
		// the lights at night (lanterns, lit windows, the boat's lights, the flashlight): the nearest
		// few each frame, in every lit material (LocalLights). Before the Game: it adds the boat's deck
		// floodlights
		this.localLights = new LocalLights( { max: tier === 'low' ? 4 : 8 } );
		addVillageLights( this.localLights, this.village );
		this._boatLights = addBoatLights( this.localLights, this.boat );
		// (Salt Life) the boat's lamps as others see them at night, and its searchlight (on its group:
		// on a device that draws on the CPU, after the start, with the shaders for later)
		this.boatLamps = new BoatLamps( this.boat );
		this.boatLamps.addLight( this.localLights );
		this.searchlight = false;
		if ( ! this.cpuGL ) this.boat.group.add( this.boatLamps.group );
		// the lanterns at Joe's fish stand and Marta's chandlery, in each stall's frame (x right, z toward
		// the customer), turned by its yaw
		for ( const [ st, lx, ly, lz ] of [ [ STAND, - 0.9, 1.85, 0.1 ], [ CHANDLERY, - 0.75, 1.58, - 1.45 ] ] ) {

			const c = Math.cos( st.yaw ), sn = Math.sin( st.yaw );
			const x = st.x + lx * c + lz * sn, z = st.z - lx * sn + lz * c;
			const lamp = this.localLights.add( { position: new THREE.Vector3( x, this.terrainData.heightAt( st.x, st.z ) + ly, z ), color: new THREE.Color( 1.0, 0.72, 0.42 ), intensity: 5 * 1.5, range: 11, kind: 'lantern', flicker: 0.08 } );
			// ((M14) Marta's hangs from her sign: out while a hurricane's taken it)
			if ( st === CHANDLERY ) this._signLamp = lamp;

		}

		this.game = new Game( this );
		// whoever else is on the island, and the time of day you share (together/)
		this.together = new Together( this );
		this.pickUp();
		if ( ! this.cpuGL ) {

			this.holdForLater();
			this.askForShaders();
			// (and the boats you own at their berths: FleetDesk draws them from the first frame after the start)
			this.game.fleet.makeMoored();
			const moored = this.game.fleet.moored.like();
			this.lightUp( moored );
			renderer.compile( moored, camera, scene );
			// ((M22) the reef and its fish, whose models are made in a worker, side by side with the plants, the animals and the
			// debris, which wait for theirs)
			const reef = this.reefGrows();
			await this.plantsGrow();
			// (the leaves' and the far crowns' pictures, once their programs are made)
			const pictures = this.vegetation.bakePrograms( this.programs );
			toDraw.push( () => this.programs.ready( pictures ).then( () => this.vegetation.bakes() ) );
			this.askForShaders();
			this.askForShadows();
			await this.lifeAndDebris();
			await reef;
			this.releaseMasks();

		}

		if ( this.nearDetail ) {

			// (low-powered devices: the traders and the fish on ice only near the camera, too)
			for ( const v of this.game.vendors ) v.group.traverse( ( o ) => o.isMesh && this.nearDetail.push( { o, dist: 60 } ) );
			for ( const o of [ this.game.display.stallMesh, this.game.display.stallIce ] ) if ( o ) this.nearDetail.push( { o, dist: 60 } );
			for ( const d of this.nearDetail ) if ( ! d.o.geometry.boundingSphere ) d.o.geometry.computeBoundingSphere();

		}

		// ---------------------------------------------------------------- shaders
		await progress( 0.8, 'Preparing the shaders' );
		this.lightUp( scene );
		if ( ! this.cpuGL ) this.askForShadows(); // ((M22) and those of what's come since)
		// the CPU copies of the big static data go once it's on the GPU (phones' script memory)
		releaseGeometries( this.village.group );
		// ((M16) and of what else is only drawn: not the boat's, nor what moves)
		for ( const root of [ this.lighthouse.group, this.harbourLights.group, this.farIsland.mesh, this.game.rod.rodMesh, ...this.game.vendors.map( ( v ) => v.group ) ] ) releaseGeometries( root );
		releaseGeometries( this.rocks.group, { instanced: true } );
		this.rocks.releaseShapes();
		// (but the detail texture: the plants read its data as they're placed, and its bake keeps the data
		// anyway, so letting go of the texture's reference would free nothing; (M17) both go once they're placed:
		// plantsPlaced)
		releaseTextures( this.terrain.mesh, { keep: [ this.terrain.detailTexture ] } );
		// the stalls' scans (mid and high) arrive after the game has started: they're not needed to
		// begin, and the download before it does is limited
		Promise.all( [ this.stand.ready, this.chandlery.ready ] ).then( () => {

			for ( const root of [ this.stand.group, this.chandlery.group ] ) {

				releaseGeometries( root );
				releaseTextures( root );

			}

			return renderer.compileAsync( scene, camera );

		} ).catch( ( e ) => console.warn( 'stalls', e ) );
		watchContext( renderer );
		// WebGL drawn on the CPU draws one loading frame, tiny: it's for placing everything, uploading
		// it and making the GPU's programs, which a few pixels do as well, and there every frame takes
		// seconds (enough to miss the 45 s a creation has to load). The game's first frame is then
		// drawn by its loop.
		const full = this.cpuGL ? { ratio: renderer.getPixelRatio(), size: renderer.getSize( new THREE.Vector2() ) } : null;
		if ( full ) {

			renderer.setPixelRatio( 1 );
			renderer.setSize( 8, 8, false );

		}

		// WebGL drawn on the CPU: a shader's first draw is its slowest moment there (the driver builds
		// it then), and drawing every part of the island in the loading frame was most of the load.
		// The loading frame draws the sky, the ground and the sea; the rest appears over the first
		// frames after the start, a group a frame (revealLate), its shaders made after the start too
		// (lateReady). The rod and its line, out of sight until the rod comes out, are compiled after
		// the start (prepareLate).
		if ( this.cpuGL ) {

			const named = ( ...names ) => scene.children.filter( ( c ) => names.some( ( n ) => c.name === n || c.name.startsWith( n + ':' ) ) );
			this._late = [ named( 'Rocks' ), named( 'Village' ), named( 'FishStand', 'Chandlery', 'StallFish', 'Vendor' ) ];
			// ((v2.1.2) the boat you start in waits out of the scene as the rod does, her shaders made after the start
			// (prepareLate), whichever she is. Only the lobster boat was held, by her name, with the island's parts, and since
			// M16 a new game starts in the kayak, whose shaders came into the loading frame: past All the Spaces' 45 s)
			this._heldBoat = [ [ this.boat.group, this.boat.group.parent ] ];
			this.boat.group.removeFromParent();
			for ( const group of this._late ) for ( const o of group ) o.visible = false;
			// the rod, the speargun and the lobster gear wait out of the scene, not just out of sight: three's
			// compile() makes the shaders of what's hidden too, and theirs are six of the island's biggest
			// (made before the start, they stretched the load past the 45 s All the Spaces' checks allow,
			// on a busy machine)
			for ( const [ held, meshes ] of this.heldTools() ) {

				held.holdBack = true;
				for ( const m of meshes ) m.removeFromParent();

			}
			// the fish in the swimming fish's skin (the village's and the stall's: two big shaders, the
			// skin's and the fins') wait out of the scene, compiled after the start too
			this._heldFish = [ ...( this.village.fish || [] ), this.game.display.stallMesh ]
				.filter( ( m ) => m && Array.isArray( m.material ) ).map( ( m ) => [ m, m.parent ] );
			for ( const [ m ] of this._heldFish ) m.removeFromParent();
			// (and the cast net: its netting, lead line and cords are shaders of their own)
			this._heldNet = this.game.net.meshes.map( ( m ) => [ m, m.parent ] );
			for ( const [ m ] of this._heldNet ) m.removeFromParent();
			// ((M9) and the rain, (M11) its drips, and the lightning: nothing to draw until it rains; (M13) and
			// a hurricane's flying debris; (M14) and a blow's litter)
			this._heldWeather = [ this.rain.mesh, this.rain.splash, this.drips.mesh, this.lightning.mesh, this.flying.mesh, this.litter.mesh ].map( ( m ) => [ m, m.parent ] );
			for ( const [ m ] of this._heldWeather ) m.removeFromParent();

			// ((M15) and what M15 added about the island, none of it where you start but the signposts: the lighthouse,
			// the harbour lights, the wreck, the turtles, the island's far shape, the signs. Theirs were nine more
			// programs, and the load back past what v1.10.0 failed All the Spaces' checks at: 5.4 s to 9 s)
			// ((v2.1.5) and the wake: only ever behind a boat under way, and the boat you start in waits too)
			const landmarks = /^(Lighthouse|LighthouseGlare|HarbourLights|HarbourGlare|Wreck|Turtles|FarIsland|Signpost|ShelterSign|StormChart|BoardedUp|AnchorRode|Spray|Wake)/;
			this._heldLandmarks = scene.children.filter( ( c ) => landmarks.test( c.name ) ).map( ( m ) => [ m, m.parent ] );
			for ( const [ m ] of this._heldLandmarks ) m.removeFromParent();

		}

		// places the camera, the LOD grids and the sky for the compile. ((M22) With a graphics card nothing's drawn yet: drawn
		// here, each program was asked for and waited on before the next, the whole island's one after another on one core)
		this._placing = ! this.cpuGL;
		this.frame( 0 );
		this._placing = false;
		part( 'placed' );
		if ( this._late ) this.uploadLate();
		// (with the near detail it hid: compiled now, not the first time it shows)
		const near = ( this.nearDetail || [] ).filter( ( d ) => ! d.o.visible );
		for ( const d of near ) d.o.visible = true;
		if ( this.cpuGL ) await renderer.compileAsync( scene, camera );
		else renderer.compile( scene, camera );
		for ( const d of near ) d.o.visible = false;
		part( 'shaders asked for' );
		// ((M22) with a graphics card what's held back's asked for too, behind the rest, and not waited for: it's made, or nearly, by
		// the time the first frame's drawn)
		// ((M22) every one that's in the world waited for, long or not: on a slow compiler's first visit one still being made after the
		// start may hold the frames up till it is (docs/load-time.md). What's held back's made after, one at a time: prepareLate)
		const needed = this.cpuGL ? null : new Set( renderer.info.programs );
		if ( ! this.cpuGL ) asking = this.programs.paused = false;
		await this.sky.compiled;
		if ( ! this.cpuGL ) {

			await clouds;
			drawn.push( ...toDraw.map( ( draw ) => draw() ) );
			await this.programs.ready( needed );
			for ( const { mesh } of this._early ) mesh.material.dispose();
			this._early = null;
			part( 'shaders made' );
			await Promise.all( drawn );
			part( 'bakes' );

		}

		// a shader's first use asks the GPU for its uniforms and attributes, which waits for all the
		// drawing queued before it: seconds on a device that draws on its CPU. Every one is used here,
		// before the game starts (the sky's passes would otherwise first run mid-game)
		for ( const p of needed || renderer.info.programs ) {

			p.getUniforms();
			p.getAttributes();

		}

		if ( full ) {

			renderer.setPixelRatio( full.ratio );
			renderer.setSize( full.size.x, full.size.y, false );

		} else this.frame( 1 / 60 );
		part( 'first frame' );

	}

	start() {

		this._settleAt = performance.now() + 5000; // (resolution follows frames once the start has settled)
		this.stage.loop( ( dt ) => {

			// (the stage's first step can be negative: it starts counting after the frame it is given
			// began, a second earlier after a slow start)
			dt = Math.max( 0, dt );
			// a frame given to a bake (frameSlot): nothing else is drawn, its time goes to the next
			if ( this._slots.length ) {

				this._slotOwed += dt;
				this._slots.shift()();
				return;

			}

			dt += this._slotOwed;
			this._slotOwed = 0;
			if ( this.cpuGL ) this.pacedFrame( dt );
			else {

				this.adaptResolution();
				this.frame( dt );

			}

		} );
		this._started = true;
		if ( this.programs ) this.programs.started = true;
		this.hud.showHint( this.input.lastDevice );
		// (on a device that draws on its CPU, one after another, so their garbage doesn't pile up: the
		// island's held-back parts appear, the plants grow, then the catch card's shaders, (M14) the cover map
		// and the rocks' overhangs made finer (a few milliseconds after each frame, on every device), then Joe
		// and Marta (their loading is the high point of script memory: before the animals and the debris
		// add theirs), then the animals and the debris, then the scanned debris, with pauses between;
		// last, once that loading's garbage is collected (settle), the reef, its fish and the specks;
		// then, on every device, the whale)
		const revealed = this._late ? new Promise( ( done ) => this._revealed = done ) : null;
		this.lateReady();
		Promise.resolve( revealed ).then( () => this.cpuGL && this.plantsGrow() ).then( () => this.prepareLate() ).then( () => this.checkShaderLimits() ).then( () => this.buildCover() ).then( () => this.rocks.refineOverhangs() ).then( () => this.cpuGL && this.settle( 45000, BEFORE_PEOPLE ) ).then( () => this.loadCharacters() )
			.then( () => this.cpuGL && this.settle() ).then( () => this.cpuGL && this.lifeAndDebris() ).then( () => this.letGoOfTheBuild() ).then( () => this.cpuGL && this.settle() ).then( () => this.scansArrive() )
			.then( () => this.cpuGL && this.settle() ).then( () => this.cpuGL && this.reefGrows() )
			.then( () => this.cpuGL && this.settle() ).then( () => this.whaleArrives() ).then( () => this.airArrives() );
		const begin = () => this.audio.resume().then( ( on ) => {

			if ( on ) for ( const type of GESTURES ) removeEventListener( type, begin, true );

		} );
		for ( const type of GESTURES ) addEventListener( type, begin, true );

	}

	frame( dt ) {

		const s = this.settings;
		G.dt.value = dt;
		G.time.value += dt;
		// (in company, the waves' time everyone's: the same sea under all of you)
		if ( this.together ) this.together.syncWaves();
		if ( s.timeSpeed !== 0 ) Object.assign( s, timeOf( advance( s.timeOfDay, s.day, s.timeSpeed, dt ) ) );
		if ( this.together ) this.together.syncClock( s );
		// (the hour you're at, in your save now and again: you come back to it)
		if ( ( this._clockSaveT -= dt ) <= 0 ) this.saveClock();
		// (Salt Life) the weather, before anything it moves (the boat, the sky)
		this.weather.update( dt, s.day, s.timeOfDay, this.weatherPick(), this.camera, s.weatherSince );
		// ((M13) a hurricane's rain and spray in the air: the spray thinner inland, away from the sea it's torn off)
		const lw = this.weather.live, spray = lw.sprayHaze > 0 ? lw.sprayHaze * ( 1 - SPRAY_INLAND[ 2 ] * smoothstep( SPRAY_INLAND[ 0 ], SPRAY_INLAND[ 1 ], - this.terrainData.coastDistance( this.camera.position.x, this.camera.position.z ).d ) ) : 0;
		// (heavier, and the world gone for a moment, as a sheet of rain drives past: Rain.sheet)
		this.sky.haze = ( lw.rainHaze + spray ) * ( 1 + SHEET_HAZE * ( this.rain.sheet - 0.375 ) );
		// ((M13) in the shelter's room you're out of the weather; your boat on her cradle is in your way)
		const pp = this.player.position;
		this.player.sheltered = insideRoom( this.village.shelter && this.village.shelter.inside, pp.x, pp.y + 0.9, pp.z );
		if ( this.village.cradleHull ) this.village.cradleHull.solid = !! this.boatCtl.hauled && this.boat.id === 'lobster' || this.state.fleet.lobster?.hauled === true;
		// ((M14) the village's loose shutters swinging in the wind, all shut for a hurricane)
		if ( this.village.shutters ) this.village.shutters.update( dt, this.player.windAt, G.windDir.value, !! this.weather.target.boarded );
		// (M12) a westerly's swell on its way: its shore field, solved off the page
		if ( this.weather.target.west > 0 && ! this._westField && this._started ) this.solveWestField();
		// ((M14) and the north shore's sea, once it has one: most days, a little after the start)
		if ( this.weather.target.north > 0.02 && ! this._northField && this._started ) this.solveNorthField();
		// ((M15) and the bank's, out at sea, once you're near it)
		if ( this._started ) this.bankSea();
		// ((M17) the tide's: the island's own swell's field at high water, solved once, after the start, and again once
		// a hurricane's surge has had its place)
		if ( this._started && ! this._tideField && ! this._surgeKey ) this.solveTideField();
		// ((M13) a hurricane's surge: its field solved before it comes, at its highest, dropped once it's gone)
		if ( this._started ) {

			const h = this.weather.hurricane;
			const n = this.weather.news;
			this.solveSurgeField( h && h.peak > SURGE_FIELD_FROM && ( ( n && n.stage !== 'outlook' ) || h.r < SURGE_FIELD_NEAR ) ? h : null );

		}
		// ((M13) the island's animals in the weather: game/WildlifeWeather.js)
		if ( ! ( ( this._wildNewsT -= dt ) > 0 ) ) {

			this._wildNewsT = 2;
			this._wildNews = wildlifeNews( islandTime( s.day, s.timeOfDay ), this.weatherPick(), s.weatherSince );

		}

		const mood = this.wildMood = wildlifeMood( this.weather.live, this._wildNews, islandTime( s.day, s.timeOfDay ), G.wet.value, this.wildMood );
		if ( this.whale ) {

			this.whale.brain.surfacing = mood.whaleSurface;
			this.whale.brain.away = mood.whaleAway;

		}

		if ( this.fish ) this.fish.setWeather( mood.sharksAway );
		// ((M13) what the last hurricane's done, and its mending, from the clock (game/StormDamage.js):
		// the roofs' sheets, the pier's boards, the palms' fronds, the wrack and sand, the birds at the wrack)
		if ( ! ( ( this._damageT -= dt ) > 0 ) ) {

			const T = islandTime( s.day, s.timeOfDay );
			const D = this.damage = damageAt( T, this.weatherPick(), s.weatherSince, this.damage );
			// ((M14) ten times a second while its winds blow: what it tears off goes as it does)
			this._damageT = D.storm && D.after < 0 ? 0.1 : 1;
			this.village.setDamage( D );
			// ((M14) Joe's roof, Marta's sign, and the sheets off them and the roofs, flying)
			this.stand.setDamage( D );
			this.chandlery.setDamage( D, this._signLamp );
			this.flyingSheets.set( D, T );
			this.terrain.setStorm( D );
			vegUniforms.vegStrip.value = D.strip;
			// (its line of wrack, made once it's left one, with the debris's materials)
			if ( ! this.stormWrack && this.debris && D.wrack > 0 ) this.stormWrack = new StormWrack( { terrain: this.terrainData, nature: this.debris.materials.nature, wood: this.village.materials.wood, parent: this.scene, lite: this.tier !== 'high', keep: this.village.footprints } );
			if ( this.stormWrack ) this.stormWrack.set( D );
			if ( this.wildlife ) {

				this.wildlife.birds.setWrack( D.wrackH, D.feed );
				this.wildlife.shorebirds.wrack = D.feed > 0.3 ? D.wrackH : null;

			}

		}

		// (M9) the lightning, before the sky its flash lights
		const wx = this.weather.live, cv = this.renderer.domElement;
		this.lightning.setViewport( cv.width, cv.height );
		// ((M12) from up the blow's track, from the clock: everyone's strikes in the same place, (and at the same
		// moment: as the weather is, not as it's easing here, which isn't everyone's); (M15) the island's own
		// storm's about the island, wherever you are, and the showers' about you
		this.lightning.update( this.weather.island.thunder, this.camera, this.weather.track, this.sky.clouds.base, wx.visibility, Date.now(), this.weather.cells );
		this.rain.flash.value = this.sky.flashFill; // ((M12) the light about you: none from a storm on the horizon)
		this.spray.uniforms.sprayGrey.value = this.sky.overcast; // ((M14) the spray lit as the sky is)
		if ( wx.thunder > 0 && this.audio ) this.audio.thunderReady();

		// ---- player / boat (boat physics first so the cameras follow this frame's pose)
		const input = this.input;
		input.update( dt );
		// (the wheel before anyone else reads the keys: Q, and while it's open the view's turns are its)
		this.wheel.update( dt, this.player, this.game );
		this.game.hands.input( input ); // ((M22) and the orders menu its keys, while it's up)
		// L: the flashlight; at the helm, the boat's searchlight
		if ( input.hit( 'KeyL' ) ) {

			// ((guest work) at someone else's helm: her searchlight, switched on her owner's game, if she has one)
			const theirs = this.player.mode === 'boat' && this.player.riding && this.together ? this.together.theirSearchlight() : null;
			if ( theirs ) this.together.askRig( { k: 'spot' } );
			else if ( this.player.mode === 'boat' && ! this.player.riding && this.boat.searchlight ) {

				this.searchlight = ! this.searchlight;
				this.hud.toast( this.searchlight ? 'Searchlight on' : 'Searchlight off' );

			} else this.hud.toast( this.localLights.toggleFlashlight() ? 'Flashlight on' : 'Flashlight off' );

		}

		// H at the helm: the horn, for as long as it's held (everyone hears it). ((M17) From the boat it's sounded on: at someone
		// else's helm, hers, as the others hear it: Together._hornAt)
		const hornOn = this.player.boat, hornM = hornOn.model;
		const horn = this.player.mode === 'boat' && ! hornM.seated && ( input.down( 'KeyH' ) || input.down( 'Horn' ) );
		if ( horn !== !! this._horn ) {

			if ( horn ) this._horn = this.audio.hornStart( hornOn.toWorld( hornM.hornAt || _hornAt, new THREE.Vector3() ) ) || true;
			else {

				if ( this._horn !== true ) this.audio.hornStop( this._horn );
				this._horn = null;

			}

			if ( this.together ) this.together.horn( horn );

		} else if ( this._horn && this._horn !== true ) this.audio.hornMove( this._horn, hornOn.toWorld( hornM.hornAt || _hornAt, _c3 ) );

		if ( input.hit( 'KeyM' ) ) {

			this.audio.setMuted( ! this.audio.muted );
			this.hud.toast( this.audio.muted ? 'Sound off' : 'Sound on' );

		}
		// (where the others are now, before the player: the boat you may be riding in)
		if ( this.together ) this.together.track( dt );
		// ((M17) in company, a frame of a slow game is the water's whole time since the last, as the waves go by it, up to ten
		// seconds (a few milliseconds of her steps a second of it): BoatController.catchUp. Alone, or past that (joining, a jump),
		// the frame's own)
		const span = G.time.value - ( this._boatT ?? G.time.value - dt );
		if ( span > dt + 1e-3 && span < CATCH_UP && this.together && this.together.others.size ) this.boatCtl.catchUp( span );
		else this.boatCtl.update( dt );
		this._boatT = G.time.value;
		this.player.update( dt );
		this.game.update( dt );
		if ( this.together ) this.together.update( dt );
		this.releaseMasks();
		this.sky.day = s.day; // ((M17) the moon's phase and place go by the island's day)
		this.sky.update( s.timeOfDay, s.sunAzimuth, this.camera );

		// ---- water
		// ((M17) the wakes' far arms, from the boats' tracks as they are now: the same to the CPU's heights and the sea's)
		this.wake.track( this.together, this.camera.position );
		this.query.setCamera( this.camera.position.x, this.camera.position.z );
		this.boatCtl.queueQueries();
		this.query.update();
		const h = this.query.cpu[ 0 ];
		this.cameraWaterHeight = Number.isFinite( h ) ? h : 0;
		G.cameraWaterHeight.value = this.cameraWaterHeight;
		const under = this.camera.position.y < this.cameraWaterHeight - LENS_REACH;
		G.cameraUnderwater.value = under ? 1 : 0;
		if ( under ) {

			// under water: the light is green-blue and gone within a few tens of metres
			// ((M9) and dimmer under a grey sky; (M10) after a blow, silty and closer in)
			const murk = G.murk.value;
			_c.copy( UNDERWATER ).lerp( SILT, 0.7 * murk ).multiplyScalar( ( 0.15 + 0.85 * ( 1 - G.night.value ) ) * ( 1 - 0.5 * this.sky.overcast ) );
			this.scene.fog.color.copy( _c );
			this.scene.fog.near = 0;
			this.scene.fog.far = 28 + ( MURK_FAR - 28 ) * murk;

		} else {

			this.scene.fog.near = this.sky.fogNear;
			this.scene.fog.far = this.sky.fogFar;

		}

		// (Salt Life) the far plane just past the fog under water: the island beyond it isn't drawn
		// (its culling drops it), the sky dome is the fog there (Sky)
		const far = under ? 32 : 12000;
		if ( this.camera.far !== far ) {

			this.camera.far = far;
			this.camera.updateProjectionMatrix();

		}

		// (and the plants aren't drawn: instanced, they ignore the far plane, and from under the
		// surface nothing above it shows)
		if ( this.vegetation.ready ) this.vegetation.group.visible = ! under;

		// ---- world
		// ((v2.10.0) from above the sea, no seabed too deep to be seen through it)
		this.terrain.update( this.camera, this.camera.position.y > this.cameraWaterHeight + 0.6 ? this.waves.reachOf( ...this.waves.sea ) : null );
		this.village.update( dt );
		this.village.updateSight( dt, this.camera, this._groundAt || ( this._groundAt = ( x, z ) => this.terrainData.heightAt( x, z ) ) );
		if ( this.tier === 'low' ) this.farSight( dt );
		this.rocks.update( this.camera );
		if ( this.debris ) this.debris.update( this.camera );
		// ((M15) beachcombing's finds and the north beach's wrack line, once the beach's debris materials are made)
		if ( ! this.beachcomb && this.debris ) this.beachcomb = new Beachcombing( { terrain: this.terrainData, materials: { nature: this.debris.materials.nature, wood: this.village.materials.wood, hard: this.village.materials.hard, roofMetal: this.village.materials.roofMetal, net: this.village.materials.net }, parent: this.scene, lite: this.tier === 'low', keep: this.village.footprints } );
		if ( this.beachcomb ) this.beachcomb.update( this.camera );
		if ( this.stormWrack ) this.stormWrack.update( this.camera ); // ((M13) a hurricane's line of wrack, near you)
		this.flyingSheets.update( islandTime( s.day, s.timeOfDay ) ); // ((M14) the sheets it's torn off, flying and lying)
		// ((M15) the lighthouse's light: lit from dusk, its flash as it's seen from here)
		this.lighthouse.update( this.camera, this.sky.visibility, this.renderer.domElement.height );
		this.harbourLights.update( this.camera, this.sky.visibility, this.renderer.domElement.height );
		this.turtles.update( dt, this.camera, this.settings.timeOfDay, this.settings.day, this );
		this.farIsland.update( this.camera );
		// ((M15) the reefs: the bay's, and the windward one once you're near it)
		if ( this.reefs ) {

			this.northReefNear();
			this.rocks.overhangsNear( this.camera.position.x, this.camera.position.z );
			for ( const r of this.reefs.list ) r.update( this.camera );

		}
		if ( this.whale ) {

			this.whale.update( dt, this.camera );
			this.whaleWater.update( this.whale, dt, this.spray );

		}

		if ( this.fish ) {

			this.fish.viewHeight = this.renderer.domElement.height;
			this.fish.lit = lampsLit( this.settings.timeOfDay ); // (Salt Life: the tarpon gather under the pier's lamps)
			this.fish.islandT = islandTime( this.settings.day, this.settings.timeOfDay ); // ((M22) the tide's flow, at the wreck)
			this.fish.hour = this.settings.timeOfDay; // (Salt Life: the lobsters come out after dark)
			this.fish.setSurf( this.shore.surf ); // (M10: the breakers, and the runners in them; (M12) both swells')
			this.fish.update( dt, this.camera.position );
			this.fish.cull( this.camera );

		}
		if ( this.snow ) this.snow.update( this.camera, under, this.renderer.domElement.height, this.localLights && this.localLights.flashlight );
		if ( this.puffs ) this.puffs.update( dt, this.camera, under, this.localLights && this.localLights.flashlight );
		this.vegetation.update( dt, this.camera );
		if ( this.wildlife ) {

			this.wildlife.viewHeight = this.renderer.domElement.height;
			this.wildlife.birds.mood = this.wildlife.shorebirds.mood = this.wildlife.crabs.mood = this.wildMood;
			this.wildlife.update( dt, this.camera, this.player );

		}
		this.boatSpray.update( dt );
		this.stormSpray.update( dt, this.camera );
		this.whitecapSpray.update( dt, this.camera );
		this.spray.update( dt, this.camera, this.renderer.domElement.height );
		this.rain.update( dt, this.camera, this.cameraWaterHeight, this.renderer.domElement.height );
		this.flying.update( dt, this.camera, this.cameraWaterHeight );
		this.litter.update( dt, this.camera, this.cameraWaterHeight );
		if ( this.motes ) this.motes.update( dt, this.camera, this.cameraWaterHeight, this.renderer.domElement.height );
		this.water.detail.update( dt, this.camera );
		this.shore.update( G.time.value ); // (Salt Life: the waves' clock, for the GPU)
		this.water.update( this.camera );
		this.findsHere();
		this.boat.update( dt );
		// (the boat you're aboard: yours, or riding along, the one you're on as it's drawn here)
		const p = this.player, aboard = p.riding ? _ride.compose( p.boat.position, p.boat.quaternion, _one ) : this.boat.group.matrixWorld;
		// (M9) no rain under the wheelhouse roof
		this.rain.setShelter( _shelter.multiplyMatrices( this.boat.shelterAt( p.deckPos ), _c4.copy( aboard ).invert() ) );
		wetSurfaces.update( this.camera, _shelter ); // (M11: nor is anything wet under it, or under a cover)
		this.rain.setDeck( aboard, this.boat.rainTops ); // (M10: the splashes on her cockpit's sole; (M12) her roof, foredeck and gear)
		// ((M12) and on the rocks about you; (M14) none under a rock's overhang or in its lee, nor anything wet
		// there: the rocks about you drawn again as you go, while it rains or anything's wet, once its passes
		// are made (buildCover: the cover map's, and its peeling pass))
		const cam = this.camera.position;
		if ( ( G.rain.value > 0.002 || G.wet.value > 0.001 ) && this.rocks && this.rockCover.prepared ) {

			const list = this._rockList || ( this._rockList = [] );
			this.rockCover.update( this.renderer, cam.x, cam.z, ( x0, z0, x1, z1 ) => this.rocks.around( x0, z0, x1, z1, list ) );

		}
		this.drips.update( dt, this.camera, this.cameraWaterHeight, this.renderer.domElement.height, aboard ); // (M11)
		this.updateInstruments( dt );
		this.boatLamps.set( { underway: this.boatCtl.driven || ! ( this.boatCtl.moored || this.boatCtl.anchor || this.boatCtl.beached ), spot: this.searchlight } );
		this.localLights.update( this.camera, dt );
		cloudShadows.update( this.camera );
		this.wake.update( dt );
		this.updateAudio( dt );

		// ---- render
		if ( this.nearDetail ) this.updateNearDetail();
		// ((M15) in a sea cave the eye adapts to its dark as to dusk's: as far as the light's less where you are and
		// where you're looking (a few metres on: looking into it from its mouth, you're looking into its dark), up
		// to 12 x, slower into the dark than back out)
		const eye = this.camera.position, ahead = this.camera.getWorldDirection( this._caveDir || ( this._caveDir = new THREE.Vector3() ) );
		const at = this._caveAt || ( this._caveAt = new THREE.Vector3() );
		const caveHere = this.rocks.caveLevel( eye );
		let caveSeen = caveHere;
		for ( const d of [ 2, 5, 9 ] ) caveSeen = Math.min( caveSeen, this.rocks.caveLevel( at.copy( ahead ).multiplyScalar( d ).add( eye ) ) );
		const caveT = Math.min( 12, Math.max( 1, 1 / Math.max( 0.3 * caveHere + 0.7 * caveSeen, 0.01 ) ) );
		this.caveAdapt = this.caveAdapt === undefined ? caveT : this.caveAdapt + ( caveT - this.caveAdapt ) * ( 1 - Math.exp( - dt * ( caveT > this.caveAdapt ? 0.8 : 2 ) ) );
		this.renderer.toneMappingExposure = s.exposure * this.sky.adaptation * this.caveAdapt * this.toneK;
		// (while the catch card is up its fish portrait is drawn in place of the world: FishPortrait)
		const portrait = this.game && this.game.portrait;
		if ( portrait && portrait.active ) portrait.render( this.renderer, () => this.drawWorld() );
		else this.drawWorld();

		this.touch.update( this.player, this.game );
		this.hud.update( dt, { player: this.player, device: input.lastDevice } );
		// the HUD makes room for the touch controls while they're shown (game-ui.css, style.css); its
		// wording follows the input last used (a keyboard on a tablet, say)
		const html = document.documentElement;
		if ( html.classList.contains( 'is-touch' ) !== this.touch.active ) html.classList.toggle( 'is-touch', this.touch.active );
		input.endFrame();

	}

	// WebGL drawn on the CPU: a frame begins only once the last one has been drawn (asked without
	// waiting; its time is carried over meanwhile), and never straight after one, so the page answers
	// in between (showing a frame holds it up for as long as the frame took to draw). Left to queue up
	// there, frames come slower, and the page stops answering while the queue drains, for many seconds;
	// waiting for each frame instead would leave the page no time to answer either
	// a few seconds between the stages after the start on a device that draws on its CPU: the page's
	// thread is mostly idle while frames are drawn, and the garbage collector catches up then (so the
	// stages' garbage doesn't pile up: script memory); none with a graphics card
	pause( ms = 3000 ) {

		return this.cpuGL ? new Promise( ( resolve ) => setTimeout( resolve, ms ) ) : Promise.resolve();

	}

	// (CPU WebGL) waits for the garbage of the loading so far to be collected before the next big
	// stage: until the script heap falls back from its high point (where the browser reports it; a
	// pause where it doesn't), at least 3 s, at most `ms`. All the Spaces' checks measure its peak. ((M15) On the low
	// tier until it's down to SETTLED: a quarter off was no longer enough to take the reef on top of)
	settle( ms = 45000, mark = SETTLED ) {

		performance.mark( 'world: settle' );
		const mem = performance.memory;
		if ( ! this.cpuGL ) return Promise.resolve();
		if ( ! mem ) return this.pause();
		return new Promise( ( resolve ) => {

			const t0 = performance.now();
			let high = mem.usedJSHeapSize;
			const tick = () => {

				const used = mem.usedJSHeapSize, t = performance.now() - t0;
				high = Math.max( high, used );
				if ( ( t > 3000 && ( this.tier === 'low' ? used < mark : used < high * 0.75 ) ) || t > ms ) resolve();
				else setTimeout( tick, 250 );

			};

			setTimeout( tick, 250 );

		} );

	}

	// A promise that resolves at the start of a frame that draws nothing else, for the plants' bakes:
	// All the Spaces' checks count every triangle drawn between two frames as one frame's, and a
	// bake with the world came to over the low tier's 300k. (Before the loop runs: the next task.)
	frameSlot() {

		if ( ! this._started ) return new Promise( ( resolve ) => setTimeout( resolve, 0 ) );
		return new Promise( ( resolve ) => this._slots.push( resolve ) );

	}

	pacedFrame( dt ) {

		const gl = this.renderer.getContext();
		if ( this._drawn ) {

			if ( this._rest || gl.clientWaitSync( this._drawn, 0, 0 ) === gl.TIMEOUT_EXPIRED ) {

				this._rest = false;
				this._owed += dt;
				return;

			}

			gl.deleteSync( this._drawn );
			this._drawn = null;

		}

		// programs waiting for their first use (useNewPrograms): this tick instead of a frame, so that
		// asking the GPU about them waits for no drawing (they're used as soon as this returns)
		if ( this._uses.length ) {

			for ( const use of this._uses.splice( 0 ) ) use();
			this._owed += dt;
			return;

		}

		// (whenever the stage has sized the canvas again)
		const canvas = this.renderer.domElement;
		if ( canvas.width * canvas.height > CPU_PIXELS * 1.05 ) this.fitCpuPixels();
		this.revealLate();
		this.frame( Math.min( 0.1, dt + this._owed ) );
		this._owed = 0;
		this._drawn = gl.fenceSync( gl.SYNC_GPU_COMMANDS_COMPLETE, 0 );
		if ( this._afterDraw ) {

			this._afterDraw();
			this._afterDraw = null;

		}
		this._rest = true;
		gl.flush();

	}

	// (WebGL drawn on the CPU) the geometry of the parts held back from the loading frame goes to the
	// GPU while loading all the same, drawn once into a 1×1 target in a plain material (all of it:
	// culling and the near detail's hiding off): their CPU copies are freed then (ReleaseAfterUpload),
	// not after the start on top of the plants being made
	uploadLate() {

		const r = this.renderer, scene = this.scene;
		const target = new THREE.WebGLRenderTarget( 1, 1 ), plain = new THREE.MeshBasicMaterial();
		const restore = [];
		for ( const group of this._late ) for ( const root of group ) {

			root.traverse( ( o ) => {

				restore.push( [ o, o.visible, o.frustumCulled ] );
				o.visible = true;
				o.frustumCulled = false;

			} );

		}

		scene.overrideMaterial = plain;
		r.setRenderTarget( target );
		r.render( scene, this.camera );
		r.setRenderTarget( null );
		scene.overrideMaterial = null;
		for ( const [ o, visible, culled ] of restore ) {

			o.visible = visible;
			o.frustumCulled = culled;

		}

		// (hidden, and out of the scene until their shaders are made after the start: lateReady; the
		// fish on the racks and the stall, held out already, come back with prepareLate's)
		this._lateHeld = [];
		for ( const group of this._late ) for ( const root of group ) {

			root.visible = false;
			if ( ! root.parent ) continue;
			this._lateHeld.push( [ root, root.parent ] );
			root.removeFromParent();

		}

		target.dispose();
		plain.dispose();

	}

	// (WebGL drawn on the CPU) the parts held back from the loading frame: the village's textures baked (a
	// set a frame) and their shaders made after the start, not as part of the load (the village's, the
	// rocks', the stalls' and the traders' are six of the island's biggest, and the bake's nine programs
	// seconds more), then back in the scene, still hidden, for revealLate
	async lateReady() {

		await this.fullSea();
		const held = this._lateHeld;
		if ( held ) {

			await this.village.textures.bake( this.renderer, this.bakeSlots() );
			await this.readyToDraw( held.map( ( [ root ] ) => root ) );
			for ( const [ root, parent ] of held ) parent.add( root );
			this._lateHeld = null;

		}

		this.checkBakes();

	}

	// (a bake after the start on a device that draws on its CPU: a set a frame, its programs first used in ticks that
	// draw nothing; with a graphics card all at once)
	bakeSlots() {

		return this.cpuGL ? { slot: () => this.frameSlot(), ready: () => this.useNewPrograms() } : {};

	}

	// ((v2.2.1) the village's baked textures looked at once they're made (with a graphics card, while the island loaded;
	// on the CPU, just now), and again each time the page comes back on screen: any set that came out empty is baked
	// again (VillageTextures.ensure). An iPhone drew all the village's wood flat black, a visit through, its bake lost)
	checkBakes() {

		const check = () => this.village.textures.ensure( this.renderer, this.bakeSlots() ).catch( ( e ) => console.warn( 'village textures', e ) );
		check();
		document.addEventListener( 'visibilitychange', () => {

			if ( ! document.hidden ) check();

		} );

	}

	// ((v2.1.5) WebGL drawn on the CPU) the whole sea for the plain one the load drew (WaterSurface's plain): its
	// shader made and first used in ticks that draw nothing (readyToDraw), then drawn in the next frame, and the GPU
	// let finish that frame (where the driver builds its pipeline: 1.7 s on four cores here) before the island's
	// held-back parts are made ready and shown (lateReady), so that their first draws don't come in the same frame
	async fullSea() {

		const w = this.water;
		if ( ! w.plainMaterial ) return;
		await this.readyToDraw( new THREE.Mesh( w.mesh.geometry, w.material ) );
		w.full();
		await new Promise( ( resolve ) => this._afterDraw = resolve );
		await this.gpuCaughtUp();

	}

	// (WebGL drawn on the CPU) the parts held back from the loading frame, a group per drawn frame, once
	// their shaders are made (lateReady)
	revealLate() {

		if ( this._lateHeld ) return;
		const group = this._late && this._late.shift();
		if ( group ) for ( const o of group ) o.visible = true;
		else if ( this._late ) {

			this._late = null;
			if ( this._revealed ) this._revealed();

		}

	}

	// what's held in the hand, by what holds it: the rod and its line and bobber ((M14) and a float lost
	// with its line), the speargun (its bands, shaft and line), the lobster diver's tickle stick and net
	// (on a device that draws on its CPU, out of the scene until prepareLate)
	heldTools() {

		const { rod, gun, tools } = this.game;
		return [
			[ rod, [ rod.rodMesh, rod.lineMesh, rod.bobberMesh, rod.lostMesh, rod.lostLine ] ],
			[ gun, [ gun.gunMesh, gun.bandMesh, gun.shaftMesh, gun.lineMesh, gun.floatMesh ] ], // ((M19) and the blue-water gun's float)
			[ tools, [ tools.stickMesh, tools.netMesh ] ],
		];

	}

	// shaders not needed at the start, compiled and first used after it: the catch card's fish portrait
	// (its studio light and the blurred backdrop), the other players' figures, and on a device that
	// draws on its CPU the rod and its line, the speargun and the lobster gear, the skinned fish, the
	// cast net, the rain and the lightning (held back while loading: every shader compiled then is load
	// time). All are compiled, then their programs first used (useNewPrograms: once the GPU has made
	// them all, on a device that draws on its CPU), then they're shown: out of the scene, or held back,
	// until then (three compiles a mesh's material whether it's visible or not)
	// (M22) With a graphics card the driver makes programs in the background, several at once: each part of the island's are
	// asked for as soon as it's there, while the processor goes on with the rest, not all of them at the end of the load.
	// (Everything a program's text goes by has to be as it will be by then: the lights are, from the sky on; the sky's
	// reflections, Environment.ahead; what lights a material and wets it, here.) What's been asked for
	// costs next to nothing to ask for again
	askForShaders() {

		if ( this.cpuGL ) return;
		this.lightUp( this.scene );
		this.renderer.compile( this.scene, this.camera );

	}

	// (M22) and before there's anything to draw, the three that take a slow compiler longest: core/EarlyShaders.js
	askEarly() {

		this._early = earlyStandIns( { tier: this.tier, coverage: true, cover: this.cover, rocks: this.rockCover, ground: this.terrainData } );
		for ( const { mesh, sea, cheap } of this._early ) {

			const m = mesh.material;
			if ( sea ) {

				if ( this.cloudShadows ) useCloudShadows( m );

			} else this.lightOne( m, cheap || this.tier === 'low' );
			this.renderer.compile( mesh, this.camera, this.scene );

		}

	}

	// (M22) and the shadows', which three otherwise makes, and waits for, as the first are drawn: what's drawn into the map
	// in a material of its own (the plants), and three's own for the rest, by materials like it (three finds the program made
	// already by what it's made of)
	askForShadows() {

		if ( ! this.sky.sun.castShadow ) return;
		const plain = this._plainDepth || ( this._plainDepth = {} ), asked = new Set(), casts = [];
		this.scene.traverse( ( o ) => {

			if ( ! o.isMesh || ! o.castShadow || Array.isArray( o.material ) ) return;
			// (as three sets it to draw with)
			const M = o.material, side = M.shadowSide ?? [ THREE.BackSide, THREE.FrontSide, THREE.DoubleSide ][ M.side ];
			const own = o.customDepthMaterial, key = own || `${ side } ${ !! o.isInstancedMesh } ${ !! o.isSkinnedMesh } ${ ! o.geometry.attributes.normal }`;
			if ( asked.has( key ) ) return;
			asked.add( key );
			const m = own || ( plain[ key ] ||= new THREE.MeshDepthMaterial() );
			m.side = side;
			if ( own ) m.alphaTest = M.alphaToCoverage ? 0.5 : M.alphaTest;
			casts.push( Object.create( o, { material: { value: m } } ) ); // (it, in its shadow's material)

		} );
		const r = this.renderer, was = r.getRenderTarget(), fog = this.scene.fog;
		r.setRenderTarget( this._shadowLike || ( this._shadowLike = new THREE.WebGLRenderTarget( 1, 1 ) ) );
		this.scene.fog = null; // (there's none in a shadow)
		r.compile( { traverse: ( f ) => casts.forEach( f ), traverseVisible() {} }, this.camera, this.scene );
		this.scene.fog = fog;
		r.setRenderTarget( was );

	}

	// (M22) a mesh made in play, in the scene from the first, not drawn till its programs are made (by its layer, so whoever has it can
	// show it and hide it meanwhile). scene, camera, target: those it's drawn with, if not the world's
	offstage( mesh, scene = this.scene, camera = this.camera, target = null ) {

		const r = this.renderer, was = r.getRenderTarget();
		if ( scene === this.scene ) this.lightUp( mesh );
		if ( target ) r.setRenderTarget( target );
		r.compile( mesh, camera, scene );
		r.setRenderTarget( was );
		const programs = this.programs.of( mesh );
		if ( ! this._started || this.programs.made( programs ) ) return;
		mesh.layers.disableAll();
		this.programs.ready( programs ).then( () => mesh.layers.enable( 0 ) );

	}

	// (M22) on high the world's drawn into the post chain's buffer (PostChain), not onto the canvas, and a program's made for
	// the one or the other (its tone mapping and its colours' encoding are in its text). Compiled as if for the canvas, every
	// one made ahead was made over again at its first draw
	compileForTheChain() {

		const r = this.renderer, compile = r.compile, like = new THREE.WebGLRenderTarget( 1, 1, { type: THREE.HalfFloatType } );
		r.compile = ( root, camera, into = null ) => {

			if ( ( into || root ) !== this.scene || r.getRenderTarget() ) return compile.call( r, root, camera, into );
			r.setRenderTarget( like );
			try {

				return compile.call( r, root, camera, into );

			} finally {

				r.setRenderTarget( null );

			}

		};

	}

	// (M22) with a graphics card, what isn't in your hands or falling as the game starts waits out of the scene, its programs
	// made just after the start (prepareLate), as on a device that draws on its CPU: the speargun, the lobster
	// diver's gear, the cast net, and the weather's when it's dry and still
	holdForLater() {

		// (but the rod: it's the first thing you'd take out)
		for ( const [ held, meshes ] of this.heldTools().slice( 1 ) ) {

			held.holdBack = true;
			for ( const m of meshes ) m.removeFromParent();

		}

		// (and the wreck and the turtles' beach, the other side of the mountain from the village, if you're not starting by them)
		const from = this.player.position, box = new THREE.Box3(), at = new THREE.Vector3(), scene = this.scene;
		this._heldLandmarks = [];
		for ( const c of this._far ) {

			if ( box.setFromObject( c ).getCenter( at ).distanceTo( from ) > 400 ) this._heldLandmarks.push( [ c, scene ] );
			else scene.add( c );

		}

		this._heldNet = this.game.net.meshes.map( ( m ) => [ m, m.parent ] );
		const s = this.settings, w = weatherAt( islandTime( s.day, s.timeOfDay ), this.weatherPick(), s.weatherSince );
		this._heldWeather = [ ...( w.rain > 0 || w.thunder > 0 ? [] : [ this.rain.mesh, this.rain.splash, this.drips.mesh, this.lightning.mesh ] ), ...( w.wind > 8.5 ? [] : [ this.flying.mesh, this.litter.mesh ] ) ].map( ( m ) => [ m, m.parent ] );
		for ( const [ m ] of [ ...this._heldNet, ...( this._heldWeather || [] ) ] ) m.removeFromParent();

	}

	async prepareLate() {

		if ( ! this.game ) return;
		const r = this.renderer, game = this.game;
		if ( ! this.cpuGL ) await game.portrait.askForStudio( r, this.programs )();
		await game.portrait.compile( r, this.scene.environment );
		await this.together.compile( r, this.camera, this.scene );
		// (the wanted slate on Joe's counter and the stalls' "Closed" boards: the records board's program,
		// compiled just now)
		for ( const m of [ game.wanted.mesh, ...game.signs.map( ( s ) => s.mesh ) ] ) if ( ! m.parent ) this.scene.add( m );
		const late = []; // [ what's compiled, what's done once it is ]
		if ( this._heldReef ) late.push( [ [ this._heldReef ], () => this.scene.add( this._heldReef ) ] );
		if ( ! this.boatLamps.group.parent ) {

			late.push( [ [ this.boatLamps.group ], () => this.boat.group.add( this.boatLamps.group ) ] );

		}

		for ( const [ held, meshes ] of this.heldTools() ) if ( held.holdBack ) {

			late.push( [ meshes, () => {

				for ( const m of meshes ) if ( ! m.parent ) this.scene.add( m );
				held.holdBack = false;

			} ] );

		}

		// ((M17) the moon's disc: the sky's whole program, held while loading on a device that draws on its CPU (Sky's holdMoon))
		if ( this.sky.moonDome ) {

			late.push( [ [ this.sky.moonDome ], () => this.sky.showMoon() ] );

		}

		// ((v2.1.2) the boat you started in, if she's still the one you're in: one taken out meanwhile is in the scene already)
		const boat = ( this._heldBoat || [] ).filter( ( [ m ] ) => m === this.boat.group );
		this._heldBoat = null;
		for ( const [ m, parent ] of [ ...boat, ...( this._heldFish || [] ), ...( this._heldNet || [] ), ...( this._heldWeather || [] ), ...( this._heldLandmarks || [] ) ] ) {

			late.push( [ [ m ], () => parent.add( m ) ] );

		}

		this._heldFish = null;
		this._heldNet = null;
		this._heldWeather = null;
		this._heldLandmarks = null;
		// ((M22) the puff a shaft throws up where it strikes: fx/Puffs.js)
		const puffs = new Puffs();
		late.push( [ [ puffs.mesh ], () => {

			this.scene.add( puffs.mesh );
			this.puffs = puffs;

		} ] );
		// ((M22) with a graphics card each in as soon as it's made, one after another: core/Programs.js)
		for ( const [ roots, show ] of late ) {

			if ( ! this.cpuGL ) for ( const root of roots ) this.lightUp( root );
			for ( const root of roots ) await r.compileAsync( root, this.camera, this.scene );
			if ( ! this.cpuGL ) show();

		}

		if ( ! this.cpuGL ) return;
		await this.useNewPrograms();
		for ( const [ , show ] of late ) show();

	}

	// (M11) the cover map (world/Cover.js), once the stalls are in: the village's merged meshes by what
	// they're made of, Joe's stand under its tin roof, Marta's open table. Its pass is made and first
	// used as the rest are (readyToDraw's way), and drawn in frames of its own (frameSlot). Then the
	// drips find its eaves
	async buildCover() {

		const r = this.renderer;
		try {

			await Promise.all( [ this.stand.ready, this.chandlery.ready ] ).catch( () => {} );
			const meshes = ( root, kind ) => {

				const out = [];
				if ( root ) root.traverse( ( o ) => o.isMesh && out.push( { mesh: o, kind } ) );
				return out;

			};
			const parts = [ ...this.village.coverParts(), ...meshes( this.stand.group, COVER.TIN ), ...meshes( this.chandlery.group, COVER.WOOD ) ];
			const prepare = async ( scene, camera ) => {

				await r.compileAsync( scene, camera );
				await this.useNewPrograms();

			};
			await this.cover.build( r, parts, { slot: () => this.frameSlot(), prepare } );
			// ((M14) and the rock cover's peeling pass, the same way: the rest of it is the cover map's)
			await this.rockCover.prepare( r, prepare );
			performance.mark( 'world: cover' );
			// the drips off the eaves it shows, and off the palms (onto the ground, the sea or a cover)
			const ground = this.terrainData, palms = this.vegetation.records ? this.vegetation.records.palms : [];
			const groundAt = ( x, z ) => Math.max( ground.heightAt( x, z ), G.seaLevel.value );
			this.drips.setPoints( eavePoints( this.cover, groundAt ).concat( palmPoints( palms, groundAt, this.cover ) ) );

		} catch ( e ) {

			console.warn( 'cover', e );

		}

	}

	// Joe and Marta, animated (Character.js), after the start: two models of a few MB with shaders of
	// their own. Low-powered devices get their textures at 512² rather than 1024² (-512.glb). Each is
	// readied before it's drawn: its shaders compiled and first used, its textures uploaded (on a
	// device that draws on its CPU a shader's first use waits for all the drawing queued before it).
	async loadCharacters() {

		if ( ! this.game ) return;
		performance.mark( 'world: characters' );
		// ((M15) those far off loaded when you first come near them: Pearl at the fish camp, Game)
		for ( const v of this.game.vendors ) if ( ! v.lazy ) await this.loadVendorCharacter( v );
		this._peopleIn = true; // ((M21) the sportfisher's deck hand waits for them: rigs/Mate.js)

	}

	// a person's glTF as this device has it. Low-powered devices: the copy with its textures at 512² (-512.glb). The others: at
	// 1024², the islanders' (player-*: the other players, the deck hand, Pearl's boatman) compressed for the graphics card, as
	// there can be four of them on top of the traders; where that can't be, their 512² copy (docs/download.md)
	async loadPersonModel( url ) {

		if ( /\/villager-[^/]*$/.test( url ) ) return this.loadVillagerModel( url );
		if ( /\/gestures\.glb$/.test( url ) ) return gltfLoader().loadAsync( url ); // ((M22) no one's: what the islanders do at a catch)
		const small = url.replace( /\.glb$/, '-512.glb' );
		if ( this.tier === 'low' ) return gltfLoader().loadAsync( small );
		if ( ! /\/player-[^/]*$/.test( url ) ) return gltfLoader().loadAsync( url );
		try {

			const { loadCompressed } = await import( './core/CompressedTextures.js' );
			return await loadCompressed( url, this.renderer );

		} catch ( e ) {

			console.warn( `${ url }: the 512² copy instead`, e );
			return gltfLoader().loadAsync( small );

		}

	}

	// (M22) a villager's: one file for every tier, compressed (tools/characters/villagers.sh). Where that can't be used, they're not
	// seen (Folk.js). On low at half the size, the finest level of each texture left off, as there can be four of them on top of the traders
	async loadVillagerModel( url ) {

		const { loadCompressed, coarser } = await import( './core/CompressedTextures.js' ), gltf = await loadCompressed( url, this.renderer );
		return this.tier === 'low' ? coarser( gltf ) : gltf;

	}

	// (M16) someone built as the traders are, from one of the islanders' models (tools/characters/players.sh): readied as
	// they are, its shape on the GPU alone (PearlsBoat's man)
	async loadPerson( url, clips = null ) {

		const c = new Character( await this.loadPersonModel( url ), { clips } ), r = this.renderer;
		this.lightPerson( c.group );
		for ( const t of c.textures() ) r.initTexture( t );
		await r.compileAsync( c.group, this.camera, this.scene );
		await this.useNewPrograms();
		c.group.traverse( ( o ) => o.isSkinnedMesh && ! o.boundingSphere && o.computeBoundingSphere() );
		releaseGeometries( c.group );
		return c;

	}

	// a trader's skinned character swapped in for their stand-in (Vendor.loadCharacter): the device's copy (low:
	// 512² textures), its programs readied; on a low-powered device drawn only near the camera, like the stand-in
	async loadVendorCharacter( v ) {

		if ( ! this._characterLoad ) {

			const r = this.renderer;
			this._characterLoad = async ( url, clips = null ) => {

				const c = new Character( await this.loadPersonModel( url ), { clips } );
				this.lightPerson( c.group );
				for ( const t of c.textures() ) r.initTexture( t );
				await r.compileAsync( c.group, this.camera, this.scene );
				await this.useNewPrograms();
				return c;

			};

		}

		try {

			const c = await v.loadCharacter( this._characterLoad );
			// ((M15) as much of the sand's light as reaches them where they stand: Pearl's sand's in the cliff's shadow)
			const open = v.characterSpec && v.characterSpec.open;
			if ( c && open !== undefined ) for ( const m of c.materials ) if ( m.userData.groundBounceOpen ) m.userData.groundBounceOpen.value = open;
			if ( c && this.nearDetail ) c.group.traverse( ( o ) => {

				if ( ! o.isMesh ) return;
				if ( ! o.geometry.boundingSphere ) o.geometry.computeBoundingSphere();
				this.nearDetail.push( { o, dist: 60 } );

			} );
			// ((M16) a person's shape on the GPU alone, as the village's: and one that comes after letGoOfTheBuild)
			if ( c ) {

				c.group.traverse( ( o ) => o.isSkinnedMesh && ! o.boundingSphere && o.computeBoundingSphere() );
				releaseGeometries( c.group );

			}

		} catch ( e ) {

			console.warn( `${ v.name }: the character didn't load; the stand-in stays`, e );

		}

	}

	// the local lights (night) in every lit material under `root`: Lambert only (cheap) for the ground,
	// the rocks and the plants, and on low-powered devices everywhere but the boat (the full BRDF: wet
	// wood and metal glinting under the lamps). Not the sea (its own shading). (With a graphics card
	// the plants are lit during loading, before the boat exists.)
	lightUp( root ) {

		const lit = this._lit || ( this._lit = new WeakSet() );
		const cheapRoots = [ this.terrain, this.rocks, this.vegetation, this.debris ].map( ( x ) => x && ( x === this.terrain ? x.mesh : x.group ) );
		const boat = this.boat ? this.boat.group : null;
		// ((M14) the village's materials are never under a rock: Wet's rocks)
		const village = new Set( Object.values( this.village.materials || {} ) );
		// ((M22) what the beach's debris are made of too is lit as they are: with a graphics card they always came to be lit
		// first, by them, before the village was)
		const shared = this.cpuGL ? [] : [ 'wood', 'hard', 'net' ].map( ( k ) => this.village.materials[ k ] );
		const visit = ( o, cheap ) => {

			if ( cheapRoots.includes( o ) ) cheap = true;
			else if ( o === boat || o.userData.boatCopy ) cheap = false; // ((M14) and the others' copies of her: Together)
			if ( o.isMesh ) for ( const m of [ o.material ].flat() ) {

				if ( ! m || lit.has( m ) || ! ( m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial ) ) continue;
				if ( m.name === 'Water' || m.name === 'fishingLine' ) continue;
				lit.add( m );
				this.lightOne( m, cheap || shared.includes( m ), ! village.has( m ) );

			}

			for ( const c of o.children ) visit( c, cheap );

		};
		visit( root, this.tier === 'low' );

	}

	lightOne( m, cheap, rocks = true ) {

		useLocalLights( m, { cheap } );
		if ( this.cloudShadows ) useCloudShadows( m );
		useWet( m, { rocks } ); // (M9: darker and glossier in the rain)

	}

	// (M15) a person's materials under `root` lit as everything's (lightUp), and by the sunlit sand about them, as
	// someone on a beach is (GroundBounce): the traders, the other players
	lightPerson( root ) {

		this.lightUp( root );
		root.traverse( ( o ) => {

			if ( o.isMesh ) for ( const m of [ o.material ].flat() ) if ( m ) useGroundBounce( m );

		} );

	}

	// the island's animals (after the plants: hermit crabs live by the palms; the ghost crabs' burrows
	// need the sand mask, freed afterwards): gulls, terns, pelicans, frigatebirds and sanderlings,
	// ghost and hermit crabs (wildlife/). Their shaders are compiled and first used here, not mid-game
	async lifeArrives() {

		if ( this.wildlife ) return;
		performance.mark( 'world: life' );
		this.wildlife = new Wildlife( {
			scene: this.scene, terrain: this.terrainData, shore: this.shore, village: this.village, colliders: this.colliders,
			vegetation: this.vegetation, boat: this.boatCtl, boatModel: this.boat, query: this.query, spray: this.spray,
			// (mid: its triangles are mostly spent on the island already)
			castShadow: this.tier === 'high',
		} );
		this.wildlife.birds.onSplash = ( x, y, z, k ) => this.audio.birdSplash( x, y, z, k );
		// (birds and crabs smaller than this many pixels aren't drawn)
		this.wildlife.minPx = this.tier === 'low' ? 1.5 : 0.75;
		const meshes = [ this.wildlife.birdBatch.mesh, this.wildlife.birdBatch.farMesh, this.wildlife.critterBatch.mesh, this.wildlife.critterBatch.farMesh, this.wildlife.blobs.mesh ];
		await this.readyOffstage( meshes );
		// the spray's shader too (the birds dive): drawn once, empty, in a frame of its own
		const spray = this.spray.mesh;
		spray.visible = true;
		await this.readyToDraw( spray, () => {

			spray.visible = false;

		} );
		await this.firstDraws( [ spray ] );

	}

	// the beach debris and the village's clutter (world/Debris.js, made in a worker; after the plants
	// and the rocks, kept clear of their trunks; it reads the island's masks, freed afterwards)
	async debrisLands() {

		if ( this.debris ) return;
		performance.mark( 'world: debris' );
		const handed = this._debrisHanded;
		this._debrisHanded = null;
		this.debris = await Debris.create( {
			scene: this.scene, terrain: this.terrainData, ground: this.terrain, village: this.village, vegetation: this.vegetation,
			rocks: this.rocks, colliders: this.colliders, tier: this.tier, loader: gltfLoader(), show: false, handed,
		} );
		// (the areas out of range are hidden at once: frames go on while the shaders compile)
		await this.readyOffstage( this.debris.group, () => this.debris.update( this.camera ) );

	}

	// the reef (world/Reef.js, laid out in a worker; it reads the island's seagrass mask): its
	// shaders readied with its meshes shown for the compile (they're hidden until the culling picks
	// them); the swimmer then climbs over it
	async reefGrows() {

		if ( this.reef ) return;
		performance.mark( 'world: reef' );
		const reef = await Reef.create( { scene: this.scene, terrain: this.terrainData, ground: this.terrain, tier: this.tier, data: this._reefLayout } );
		this._reefLayout = null;
		this._reefLaid = true; // (the seagrass mask may go: releaseMasks)
		this.releaseMasks();
		reef.shadowsFrom( this.sky.sun );
		const meshes = [];
		reef.group.traverse( ( o ) => o.isMesh && meshes.push( o ) );
		for ( const m of meshes ) m.visible = true;
		// ((M22) with a graphics card its programs after the start: from where you begin the water hides it, or it's out of sight)
		if ( ! this.cpuGL && ! this._started ) {

			for ( const m of meshes ) m.visible = false;
			reef.group.removeFromParent();
			this._heldReef = reef.group;

		} else await this.readyToDraw( reef.group, () => {

			for ( const m of meshes ) m.visible = false;

		} );
		await this.firstDraws( [ reef.batches.hard, reef.batches.soft ].map( ( b ) => b.meshes.find( ( m ) => m.layers.isEnabled( 0 ) ) ) );
		this.reef = reef;
		// ((M15) the reefs the swimmer and the fish stand on: the bay's now, the windward one once it's laid out)
		const reefs = this.reefs = { list: [ reef ], floorHeightAt: ( x, z ) => {

			let g = - Infinity;
			for ( const r of reefs.list ) g = Math.max( g, r.floorHeightAt( x, z ) );
			return g;

		} };
		this.player.reef = reefs;
		this.player.steel = () => this.steel;
		await this.pause();
		await this.fishSwim();

	}

	// (M22) the wreck's steel, as it's drawn (world/wreck/WreckSteel.js): it comes with the windward reef, and goes with it on low
	get steel() {

		return this.northReef ? this.northReef.steel : null;

	}

	// (M15) the windward reef (world/Reef.js, its own layout: ReefLayout's REEF_SITES.north), laid out in a worker
	// once you come within NORTH_REEF.near of it, and drawn as the bay's is (hidden until its culling picks
	// it); on low, let go again past NORTH_REEF.far. Its fish are there from the start (fishSwim)
	northReefNear() {

		const c = this.camera.position, R = WORLD.northReef.center, d = Math.hypot( c.x - R.x, c.z - R.z );
		if ( ! this.northReef && ! this._northReefP && d < NORTH_REEF.near ) {

			this._northReefP = Reef.create( { scene: this.scene, terrain: this.terrainData, ground: this.terrain, tier: this.tier, site: 'north' } ).then( ( reef ) => {

				this._northReefP = null;
				reef.shadowsFrom( this.sky.sun );
				this.northReef = reef;
				this.reefs.list.push( reef );
				// ((M22) and what lies about the wreck, on it)
				if ( this.wreck && reef.debris ) this.wreck.setDebris( reef.debris );
				reef.debris = null;
				if ( this.wreck ) releaseGeometries( this.wreck.group );

			}, ( e ) => {

				console.warn( 'the windward reef', e );
				this._northReefP = null;
				this._northReefFailed = true;

			} );

		} else if ( this.northReef && this.tier === 'low' && d > NORTH_REEF.far ) {

			this.reefs.list = this.reefs.list.filter( ( r ) => r !== this.northReef );
			this.northReef.dispose();
			this.northReef = null;
			if ( this.wreck ) this.wreck.setDebris( null );

		}

	}

	// the reef's fish, the bait ball, the rays and the turtle, the bay's tarpon, jacks, mullet and fry,
	// the pier's snappers and grunts (world/Fish.js): they keep to the reef's floor and its coral heads
	async fishSwim() {

		if ( this.fish || ! this.reef ) return;
		performance.mark( 'world: fish' );
		const reef = this.reef;
		const fish = new FishSchools( {
			parent: this.scene, terrain: this.terrainData, ground: this.terrain, tier: this.tier,
			floorAt: ( x, z ) => this.reefs.floorHeightAt( x, z ), center: WORLD.reef.center, radius: WORLD.reef.radius + 10,
			anchors: reef.anchors, shoreField: this.shoreField,
			// ((M15) and the windward reef's: its coral heads from its habitat, before it's laid out)
			north: { center: WORLD.northReef.center, radius: WORLD.northReef.radius, anchors: ReefLayout.heads( this.terrainData, 'north' ), wreck: wreckSpots() },
		} );
		// (their models are made in a worker: fish/FishModels.js)
		fish.setModels( await fishModelsAsync( fish.modelNames ) );
		for ( const m of fish.batch.meshes ) m.visible = true;
		await this.readyToDraw( fish.group, () => {

			for ( const m of fish.batch.meshes ) m.visible = false;

		} );
		await this.firstDraws( [ fish.batch.meshes[ 0 ] ] );
		this.fish = fish;
		fish.spray = this.spray; // (leaping mullet)
		// ((M17) the flats' tails and bolts, heard)
		fish.onTail = ( x, y, z, out, permit ) => this.audio.tailSplash( x, y, z, out, permit );
		fish.onBolt = ( x, y, z, n ) => this.audio.schoolBolt( x, y, z, n );
		await this.pause();
		// and the specks drifting in the water around the swimmer (fx/MarineSnow.js)
		const snow = new MarineSnow( { waves: this.waves, tier: this.tier } );
		this.scene.add( snow.mesh );
		snow.mesh.visible = true;
		await this.readyToDraw( snow.mesh, () => {

			snow.mesh.visible = false;

		} );
		await this.firstDraws( [ snow.mesh ] );
		this.snow = snow;

	}

	// the humpback (world/marine/Whale.js): its loop through the bay, its breaths at the surface in
	// view of the beach and the pier, its dives; its marks on the water (ocean/WhaleWater.js) and
	// the pilot fish around it. After the start everywhere (its model and maps are 1-5 MB), drawn
	// once its maps are up and its shader is ready
	async whaleArrives() {

		if ( this.whale ) return;
		performance.mark( 'world: whale' );
		const whale = new Whale( { scene: this.scene, terrain: this.terrainData, ground: this.terrain, query: this.query, spray: this.spray, tier: this.tier } );
		try {

			await whale.load();

		} catch ( e ) {

			console.warn( 'the whale did not load', e );
			return;

		}

		const meshes = whale.meshes.filter( Boolean );
		for ( const t of [ whale.albedoTex, whale.heightTex ] ) this.renderer.initTexture( t );
		for ( const m of meshes ) m.visible = true;
		await this.readyToDraw( whale.group, () => {

			for ( const m of meshes ) m.visible = false;

		} );
		await this.firstDraws( [ meshes[ meshes.length - 1 ] ] );
		this.whale = whale;
		this.whaleWater = new WhaleWater();
		if ( this.fish ) this.fish.setWhale( whale );

	}

	// specks in the air around the camera, lit when the sun shines through them: dust and pollen, salt
	// near the surf, seed tufts, gnats over the plants (fx/AirMotes.js). Not on low-powered devices
	async airArrives() {

		if ( this.motes || this.tier === 'low' ) return;
		const motes = new AirMotes( { terrain: this.terrain, tier: this.tier } );
		motes.setRoom( roomMatrix( this.village.shelter && this.village.shelter.inside ) ); // ((M13) none in the shelter)
		await this.readyToDraw( motes.mesh );
		this.scene.add( motes.mesh );
		await this.firstDraws( [ motes.mesh ] );
		this.motes = motes;

	}

	// the photoscanned logs, branches and shells (debris/ScannedDebris.js), after Joe and Marta (their
	// loading's garbage and theirs don't pile up), drawn once their shaders are ready
	async scansArrive() {

		const scanned = this.debris && this.debris.scanned;
		if ( ! scanned || scanned.promise ) return;
		try {

			await scanned.load();
			performance.mark( 'world: scans' );
			for ( const t of scanned.textures || [] ) this.renderer.initTexture( t );
			await this.readyToDraw( this.debris.group );
			scanned.show();

		} catch ( e ) {

			console.warn( 'the scanned debris did not load', e );

		}

	}

	// lit (lightUp), its shaders compiled and their uniforms and attributes looked up (root: one, or
	// several, all compiled before the one wait). then: called once the programs are made
	// (compileAsync makes them at once, then waits for them to finish)
	async readyToDraw( root, then = null ) {

		const r = this.renderer, roots = [ root ].flat();
		for ( const o of roots ) this.lightUp( o );
		// ((M22) while loading, with a graphics card: asked for and no more. The load's end waits for every program there is, and
		// these would have been waited for behind all that's been asked for before them)
		if ( ! this.cpuGL && ! this._started ) {

			for ( const o of roots ) r.compile( o, this.camera, this.scene );
			if ( then ) then();
			return;

		}

		const compiled = Promise.all( roots.map( ( o ) => r.compileAsync( o, this.camera, this.scene ) ) );
		if ( then ) then();
		await compiled;
		await this.useNewPrograms();

	}

	// readyToDraw for what's in the scene already, and shown: out of it meanwhile, so that no frame
	// draws it first (a frame would first use its programs, or make an unlit one before lightUp)
	async readyOffstage( root, then = null ) {

		const roots = [ root ].flat(), parents = roots.map( ( o ) => o.parent );
		for ( const o of roots ) o.removeFromParent();
		await this.readyToDraw( roots, then );
		roots.forEach( ( o, i ) => parents[ i ] && parents[ i ].add( o ) );

	}

	// The programs made since the last call, used once (their uniforms and attributes looked up), so
	// a frame doesn't first use them. A first use asks the GPU, and waits for everything queued before
	// it, the program's own linking too: seconds on a device that draws on its CPU, the page frozen
	// all that time (All the Spaces' checks fail a creation that stops answering for 20 s there, and
	// their machine is slower than most). There it's done once the GPU has caught up (gpuCaughtUp),
	// in a tick of the paced frames that draws nothing (pacedFrame), so the asking is quick and the
	// page answers meanwhile
	async useNewPrograms() {

		if ( this.cpuGL && this._started ) {

			await this.gpuCaughtUp();
			await new Promise( ( resolve ) => this._uses.push( resolve ) );

		}

		// ((M22) but not one that's still being made, with a graphics card, for someone else who's waiting for it: asked about, it
		// held up the page till it was, one to three seconds just after the start)
		if ( this.programs ) return this.programs.use( [ ...this.renderer.info.programs ].filter( ( p ) => this.programs.made( [ p ] ) ) );
		for ( const p of this.renderer.info.programs ) {

			p.getUniforms();
			p.getAttributes();

		}

	}

	// (CPU WebGL) resolves once the GPU has done everything asked of it so far: a fence, looked at
	// without waiting (as pacedFrame does) every few milliseconds, so the page goes on answering
	gpuCaughtUp() {

		const gl = this.renderer.getContext();
		const sync = gl.fenceSync( gl.SYNC_GPU_COMMANDS_COMPLETE, 0 );
		if ( ! sync ) return Promise.resolve();
		gl.flush();
		return new Promise( ( resolve ) => {

			const look = () => {

				if ( gl.clientWaitSync( sync, 0, 0 ) === gl.TIMEOUT_EXPIRED ) {

					setTimeout( look, 20 );
					return;

				}

				gl.deleteSync( sync );
				resolve();

			};

			setTimeout( look, 20 );

		} );

	}

	// the plants: scattered over the island, built and baked (in slices). (After the start, on a
	// device that draws on its CPU: their shaders made and first used before they're drawn)
	async plantsGrow() {

		await this.vegetation.init();
		releaseGeometries( this.vegetation.group, { instanced: true } ); // ((M16) their shapes on the GPU alone)
		this.plantsPlaced();
		if ( this._started ) await this.readyOffstage( this.vegetation.group );
		else this.lightUp( this.vegetation.group );

	}

	// (M17) what only the plants' placing and building read, let go as soon as they're placed, not with the rest of
	// the build after the animals and the debris (letGoOfTheBuild, releaseMasks): on a CPU's WebGL those come minutes
	// after the start, all through All the Spaces' checks. The plants' records but for what the drips, the crabs and
	// the debris read (Vegetation.slimRecords); the gully, rubble and scarp masks (read by the ground's maps, the rocks
	// and the plants, all made by now); and there the village's shapes (releaseParts: the debris and a storm's wrack
	// make what they need, the same). Some 9 MB of script memory while the late stages and the checks' boats overlap
	plantsPlaced() {

		this.vegetation.slimRecords();
		const T = this.terrainData;
		T.letGoOfTheFlats(); // ((M17) what the flats' cut changed: read by the rocks' and the plants' placing alone)
		// ((M17) and the ground's detail texture's data, kept from the load only for the plants to sample: on the GPU
		// first, if it isn't yet)
		this.renderer.initTexture( this.terrain.detailTexture );
		releaseDetailData();
		for ( const k of [ 'gully', 'rubble', 'scarp' ] ) {

			if ( T._masksBefore ) T._masksBefore.delete( T[ k ] );
			T[ k ] = null;

		}

		// (with a graphics card the debris come next, at the load, and use the village's shapes)
		if ( this.cpuGL ) releaseParts();
		this.handDebris();

	}

	// (M19) the debris' input (Debris.handOff) handed to their worker now, and the crabs' beach cut out of the sand, so the
	// island's rock, sand and path masks can go (releaseMasks) as soon as the plants are placed. On a CPU's WebGL the
	// debris come minutes later (lifeAndDebris), and the masks were held all through the late stages until then: some
	// 6 MB of script memory at their high point. The worker's copy isn't the page's
	handDebris() {

		const T = this.terrainData;
		// (not before the game's colliders are there for them to keep clear of: with a graphics card the plants come first,
		// and the debris straight after the game, as before)
		if ( this.debris || this._debrisHanded || ! T.sand || ! this.game ) return;
		this._debrisHanded = Debris.handOff( { terrain: T, village: this.village, vegetation: this.vegetation, rocks: this.rocks, colliders: this.colliders, tier: this.tier } );
		T.crabSand = maskWindow( T, T.sand, CRAB_BEACH, CRAB_BEACH.half );
		// (with no worker to hold them, its input holds the masks: they go after the debris, as before)
		this._masksHanded = !! this._debrisHanded.worker;
		this.releaseMasks();

	}

	// the animals and the debris: after the plants, the sea and the boat (the birds perch on it, the
	// sanderlings follow the swash), and before the island's masks are freed. With a graphics card at
	// the end of loading, on a device that draws on its CPU after the start (start())
	async lifeAndDebris() {

		if ( ! this.wreck ) this.wreck = new Wreck( { scene: this.scene, colliders: this.colliders } );
		releaseGeometries( this.wreck.group ); // ((M16) as the village's)
		await this.lifeArrives();
		await this.pause();
		await this.debrisLands();
		this._plantsGrown = true;
		this.releaseMasks();

	}

	// (M16) what only the building read, once the plants, the drips, the animals and the debris are done with it:
	// every plant's record and the village's shapes, some 7 MB of script memory
	letGoOfTheBuild() {

		this.vegetation.releaseRecords();
		releaseParts();

	}

	// the island's masks are read only while it's being made (the ground's maps, the rocks and the
	// plants placed on it) and by the minimap's picture of it; then only its heights are
	releaseMasks() {

		const T = this.terrainData;
		// ((M19) or as soon as the debris have theirs: handDebris)
		if ( ! ( this._plantsGrown || this._masksHanded ) || ! this.game || ! this.game.minimap || ! this.game.minimap._bake.done ) return;
		if ( T.rock !== null ) {

			// ((M15) what the bites keep of them: the sand that isn't rock, at 4 m (the beaches' wash: Game.sandAt))
			T.beach = beachMask( T );
			// ((M16) what the cuts changed in each with it: it's keyed by the mask, so it held them until the reef's laid)
			for ( const k of [ 'rock', 'sand', 'path', 'gully', 'rubble', 'scarp' ] ) {

				if ( T._masksBefore ) T._masksBefore.delete( T[ k ] );
				T[ k ] = null;

			}

		}

		// ((M15) what the turtle beach's cut changed in them, kept by the mask (TerrainData.uncut): it held them all)
		if ( T.rock === null && T.seagrass === null && T._masksBefore ) T._masksBefore.clear();

		// (the seagrass meadows: once the reef is laid out on them; (M15) the windward reef's window of them kept,
		// for when it's laid out)
		if ( this._reefLaid && T.seagrass ) {

			T.seagrassWin = maskWindow( T, T.seagrass, WORLD.northReef.center, 140 );
			T.grass = grassMask( T ); // ((M16) what a lobster trap's set on: TrapWork.bottom)
			T.seagrass = null;

		}

	}

	// the soundscape follows the camera, the shore, the wind, the time of day and the boat
	updateAudio( dt ) {

		const a = this.audio;
		if ( ! a.enabled ) return;
		const cam = this.camera, p = cam.position;
		cam.getWorldDirection( _fwd );
		_up.set( 0, 1, 0 ).applyQuaternion( cam.quaternion );
		const h = this.cameraWaterHeight ?? 0;
		const coast = this.terrainData.coastDistance( p.x, p.z ).d;
		// ((M14) and the north shore's sea, near it: the bay's surf heard as it always was elsewhere)
		const amp = Math.max( this.shore.surf, this.shore.northNear( p.x, p.z ) ), pier = WORLD.pier, boat = this.boatCtl;
		// (the boat you hear: yours, or the one you ride in, or someone's going by: together/)
		const theirs = this.together ? this.together.boatSound() : null;
		// (M10) yours runs once it's caught (Hull: taking the helm cranks her, and she can stall)
		const engine = theirs ? theirs.active : boat.driven && boat.engineOn;
		if ( engine !== this._engineHeard ) {

			if ( engine ) a.engineStart();
			else if ( this._engineHeard !== undefined ) a.engineStop();
			this._engineHeard = engine;

		}

		// ((M16) Pearl's boat going by)
		a.passingOutboard( this.game && this.game.camp && this.game.camp.boat ? this.game.camp.boat.sound : null );
		// (M10) aboard someone else's boat, the skipper's starter as it turns her over (yours: Game.updateHull)
		const crank = theirs ? theirs.crank | 0 : 0;
		if ( crank && ! this._crankHeard ) a.crank( crank === 2 );
		this._crankHeard = crank;
		// (M11) what the rain falls on about you (five times a second, while it rains), and the drips seen
		// landing near you
		this._rainOnT = ( this._rainOnT || 0 ) - dt;
		if ( G.rain.value > 0.002 && this._rainOnT <= 0 ) {

			this._rainOnT = 0.2;
			this._rainOn = surroundings( this.cover, ( x, z ) => this.terrainData.heightAt( x, z ), G.seaLevel.value, p.x, p.y, p.z, this._rainOn, this.rockCover );

		}

		for ( const l of this.drips.landed ) a.drip( l.x, l.y, l.z, l.on );
		// ((M14) the roofs' sheets a hurricane tears off: each as it goes, and as it hits)
		for ( const h of this.flyingSheets.heard ) {

			if ( h.what === 'tear' ) a.sheetTear( h.x, h.y, h.z );
			else a.sheetHit( h.x, h.y, h.z, h.what, h.speed );

		}

		// (M15) out at sea (four times a second): the surf that's heard there, how grown the wind's sea is, how big
		// the sea is against a fair day's open sea, and the bottom under you
		this._seaHeardT = ( this._seaHeardT || 0 ) - dt;
		if ( this._seaHeardT <= 0 ) {

			this._seaHeardT = 0.25;
			const B = SEABED.bank, line = this._surfLine || ( this._surfLine = new SurfLine( this.terrainData, { bank: { x: B.x, z: B.z, size: BANK.size } } ) );
			const q = this._seaHeard = line.heard( p.x, p.z, this.shore.trains, this._seaHeard || {}, this.shore.params.gamma ), live = this.weather.live, w = this.waves;
			q.grown = w.windGrownAt( p.x, p.z );
			q.big = live ? w.reachOf( seaSwell( live.swell, live.blow ), live.windSea * q.grown ) / w.reachOf( 1, 1 ) : 1;
			q.bottom = G.seaLevel.value - this.terrainData.heightAt( p.x, p.z );

		}

		a.update( dt, {
			listener: { position: p, forward: _fwd, up: _up },
			sea: this._seaHeard,
			underwater: p.y < h ? 1 : 0,
			depthBelowSurface: Math.max( 0, h - p.y ),
			surfIntensity: amp / 0.6, // ((M13) past 1 in a hurricane's surf: SoundScape)
			inside: this.player.sheltered, // ((M13) in the shelter: the storm through its walls)
			radio: !! ( this.weather.target && this.weather.target.boarded ), // ((M14) its radio on, the island boarded up for a hurricane)
			distanceToShore: Math.abs( coast ),
			coastDistance: coast,
			waveHeight: amp * 2,
			windSpeed: G.windSpeed.value,
			windDir: G.windDir.value,
			gust: this.weather.gustAt( p.x, p.z ), // (M9: the cat's paws on the sea, as the boat feels them)
			rain: G.rain.value, // (M9: and the rain; on the boat it drums on her)
			rainOn: this._rainOn, // (M11: on what it falls on about you)
			songbirds: this.wildMood ? this.wildMood.song : 1, // ((M13) the island's birds in the weather)
			gulls: this.wildMood ? this.wildMood.gull : 1,
			aboard: this.player.mode === 'boat' || this.player.mode === 'deck',
			theirKayak: this.together ? this.together.kayakHeard( theirs ) : null, // ((M19) another player's kayak by you)
			daylight: 1 - G.night.value,
			nearPier: Math.abs( p.x - pier.x ) < 12 && p.z > pier.zStart - 5 && p.z < pier.zEnd + 8,
			flats: !! ( this.game && this.game.flats && this.game.flats.near( p.x, p.z ) ), // ((M17) their tails' and bolts' sounds ready)
			boat: theirs ? { active: theirs.active, rpm: theirs.rpm, speed: theirs.speed, position: theirs.position, listenerInside: false, sound: theirs.id } : {
				sound: engineOf( this.boat.id, this.boat.fitted && this.boat.fitted.twin ), // ((M16) her own engine)
				active: boat.driven && !! boat.handling.engine, rpm: boat.rpm, throttle: boat.throttle, speed: boat.velocity.length(),
				position: this.boat.group.position, listenerInside: this.player.mode === 'boat' && this.player.camMode === 'first' && ! this.boat.seated && ! this.player.atHelm?.open,
			},
			// (M10) her hull: yours, or (M11) the one you ride in, as her skipper hears it (hullHeard)
			hull: theirs ? theirs.hull || null : this.game ? this.hullHeard() : null,
		} );

	}

	// (M11) her instruments, while you're aboard her (riding along in someone else's, yours are ashore):
	// her engine, revs, speed, heading and fuel; the depth under her, and the fish when she has a finder
	// (Game's sonar); where she is, on the minimap's chart
	updateInstruments( dt ) {

		const p = this.player, b = this.boatCtl, g = this.game;
		// ((M12) riding along: the skipper's, on their dash; yours on standby until you're back)
		const ride = p.riding && this.together ? this.together.ridden() : null;
		this.dashOn( ride ? ride.group : null );
		// (on the low tier others' boats have no dash to show it on)
		if ( ride && g && ( p.mode === 'deck' || p.mode === 'boat' ) && this.tier !== 'low' ) return this.instruments.update( dt, this.riddenReading( ride, dt ) );
		// ((M16) nor is there anything to read them on in a kayak)
		if ( ! g || p.riding || ( p.mode !== 'boat' && p.mode !== 'deck' ) || ! this.boat.materials.display ) return this.instruments.update( dt, null );
		const r = this._reading || ( this._reading = {} ), f = b.forward( _fwdB ), x = b.position.x, z = b.position.z;
		const map = g.minimap;
		r.engine = g.hull.engine;
		r.rpm = b.rpm;
		r.speed = b.speed;
		r.heading = Math.atan2( f.x, - f.z );
		r.fuel = g.state.stats.fuelL > 0 ? g.state.fuelL / g.state.stats.fuelL : 0;
		r.depth = Math.max( 0, G.seaLevel.value - this.terrainData.heightAt( x, z ) );
		r.finder = !! g.state.stats.finder;
		r.fish = g._sonar ? g._sonar.fish : 0;
		r.x = x;
		r.z = z;
		this.chartReading( r, map );
		r.fuelL = g.state.fuelL;
		r.speedMul = g.state.stats.speedMul || 1;
		r.twin = !! g.state.stats.twin; // ((M17) her burn as she's fitted)
		r.alert = this.weatherAlert();
		// ((M15) the VHF, overhead: Radio.js)
		r.vhf = g.radio ? g.radio.reading : null;
		r.night = G.night.value;
		// ((M14) her radar, swept with her array; at the helm, ← → its range, as the panels aren't up)
		if ( p.mode === 'boat' && g.quietKeys && g.quietKeys() && ( this.input.hit( 'ArrowLeft' ) || this.input.hit( 'ArrowRight' ) ) ) this.radar.step( this.input.hit( 'ArrowRight' ) ? 1 : - 1 );
		// ((M17) and Z, the plotter's: Instruments.stepRange)
		if ( p.mode === 'boat' && g.state.stats.plotter && g.quietKeys && g.quietKeys() && this.input.hit( 'KeyZ' ) ) g.toast( this.instruments.stepRange(), 1600 );
		r.radar = this.sweepRadar( dt, r, this.boat.radarBearing );
		r.scan = g.bottom.reading; // ((M22) her sounder in its bottom mode: BottomMode.js)
		// ((M19) a boat whose plotter's split with her radar's picture, the console with her dome: Instruments)
		r.split = !! this.boat.splitRadar && !! g.state.stats.radar;
		this.instruments.update( dt, r );

	}

	// (M14) the radar of the boat you're aboard sweeping as her array turns (beam: its bearing from her bow):
	// the land, the rain about her, the sea's clutter, the other boats
	sweepRadar( dt, r, beam ) {

		const live = this.weather.live, sea = live ? Math.min( 1, Math.max( 0, ( ( live.windSea || 1 ) - 0.8 ) / 2 ) ) : 0;
		this.radar.update( dt, { x: r.x, z: r.z, heading: r.heading, beam, sea, rainAt: this._rainAt || ( this._rainAt = ( x, z ) => this.weather.rainAt( x, z ) ), boats: this.together ? this.together.boatsAbout( this._radarBoats ) : this._radarBoats } );
		return this.radar;

	}

	// (M12) the dash of the boat you're riding in (ride: Together.ridden()): the engine's revs and the
	// starter from the skipper's pose, its fuel and fish finder as they send them (none: on empty, no
	// finder), its speed and heading as it goes; the depth under it and the chart where it is, here
	riddenReading( ride, dt = 1 / 60 ) {

		const p = this.player, c = ride.cur, d = c.dash, r = this._ridden || ( this._ridden = {} );
		const f = p.boat.forward( _fwdB ), x = p.boat.position.x, z = p.boat.position.z, map = this.game.minimap;
		r.engine = c.crank ? 'cranking' : c.rpm > 0.02 ? 'running' : 'off';
		r.rpm = c.rpm;
		r.speed = ride.speed;
		r.heading = Math.atan2( f.x, - f.z );
		r.fuel = d ? d.fuel : 0;
		r.depth = Math.max( 0, G.seaLevel.value - this.terrainData.heightAt( x, z ) );
		r.finder = !! ( d && d.finder );
		r.fish = d ? d.fish : 0;
		r.x = x;
		r.z = z;
		this.chartReading( r, map );
		r.fuelL = null; // (theirs: only how full, from their pose)
		r.alert = this.weatherAlert();
		// ((M14) and their radar, as their array turns)
		const arr = ride.group && ride.group.userData.radar;
		r.radar = this.sweepRadar( dt, r, arr ? ( ( - arr.rotation.y ) % ( Math.PI * 2 ) + Math.PI * 2 ) % ( Math.PI * 2 ) : 0 );
		r.scan = this.game.bottom.reading; // ((M22) as you have it, aboard her)
		// ((M19) hers split with her radar as her fit says: the console with her dome)
		r.split = c.boatId === 'console' && c.fit !== null && !! fitStats( 'console', c.fit ).radar;
		return r;

	}

	// (M15) the plotter's chart: the minimap's sheets (once the island's is baked), your chart (Chart.js) and its
	// names, and how far out the minimap shows (the plotter's range follows it)
	chartReading( r, map ) {

		// ((M16) a boat with no plotter has only her sounder)
		r.chart = map && map._bake && map._bake.done && ( this.player.riding || this.game.state.stats.plotter ) ? map : null;
		r.boat = this.game.state.boat;
		r.log = this.game.state.chart;
		r.night = G.night.value; // ((M15) the compass's lamp)
		r.names = NAMES;
		r.view = map ? map.radiusM : 0;

	}

	// (M13) the weather alert on the dash's plotter: a hurricane watched for or warned of ('' none)
	weatherAlert() {

		const n = this.weather && this.weather.news;
		return n && n.stage !== 'outlook' ? `HURRICANE ${ n.stage === 'watch' ? 'WATCH' : 'WARNING' }` : '';

	}

	// (M12) which boat's dash shows the readings: the one you're riding in (its group), or yours (null);
	// the other's on standby
	dashOn( group ) {

		if ( group === this._dashOn ) return;
		const ins = this.instruments, swap = ( root, material ) => root && root.traverse( ( c ) => c.name === 'boat-display' && ( c.material = material ) );
		swap( this._dashOn, ins.standby );
		this._dashOn = group;
		swap( this.boat.group, group ? ins.standby : ins.material );
		swap( group, ins.material );

	}

	// (M10) your boat's hull as it's heard aboard: the bilge as a share of what reaches the engine, the pump,
	// the keel scraping, the wear, and how hard she's working (her roll and pitch); (M11) sent to whoever
	// rides along (Together)
	hullHeard() {

		const h = this.game.hull, out = this._hullHeard || ( this._hullHeard = {} );
		out.flood = h.bilge / h.floodL;
		out.pump = h.pumping;
		out.scrape = h.scrape || 0;
		out.wear = h.wear;
		out.motion = Math.min( 1, Math.max( 0, ( this.boatCtl.angular.length() - 0.05 ) / 0.4 ) );
		return out;

	}

	// the canvas's resolution follows how long frames take (this.resolution), from the stage's for the
	// screen (which it sets again when the screen turns or resizes). Held while the catch card's fish is
	// drawn in place of the world, and a second after: those frames say nothing of the world's, and each
	// new size has the card copy the world's frame again (FishPortrait). ((v2.10.0) On high, once its samples have been
	// given up: post/Smoothing.js)
	adaptResolution() {

		const now = performance.now(), ms = this._lastTick ? now - this._lastTick : 0;
		this._lastTick = now;
		const r = this.renderer, ratio = r.getPixelRatio();
		if ( ratio !== this._ratio ) this._fullRatio = ratio; // the stage sized it again
		const size = r.getSize( _size );
		this.resolution.fit( size.x * size.y * this._fullRatio * this._fullRatio );
		const portrait = this.game && this.game.portrait;
		if ( portrait && portrait.active ) {

			this._settleAt = Math.max( this._settleAt, now + 1000 );
			this._ratio = ratio;
			return;

		}

		if ( ms > 0 && now > this._settleAt && ( ! this.smoothing || this.smoothing.frame( ms, now, this.resolution.scale >= 1 ) ) ) this.resolution.frame( ms, now );
		const want = this._fullRatio * this.resolution.scale;
		if ( Math.abs( want - ratio ) > 1e-4 ) r.setPixelRatio( want );
		this._ratio = r.getPixelRatio();

	}

	// WebGL drawn on the CPU: the canvas's resolution brought down to CPU_PIXELS (the stage sizes it
	// for the screen; its dynamic resolution doesn't see paced frames)
	fitCpuPixels() {

		const r = this.renderer, size = r.getSize( _size ), ratio = r.getPixelRatio();
		const pixels = size.x * size.y * ratio * ratio;
		if ( pixels > CPU_PIXELS ) r.setPixelRatio( ratio * Math.sqrt( CPU_PIXELS / pixels ) );

	}

	// (M22) low: the sea caves and the wreck, on the far coasts, left out while the mountain's between you and all of them, as the
	// village is from the north shore (Village.updateSight): from the beach and the pier they were 80,000 triangles of what a
	// phone drew, and past its budget
	farSight( dt ) {

		if ( ( this._farSightT = ( this._farSightT || 0 ) - dt ) > 0 ) return;
		this._farSightT = 0.5;
		const c = this.camera.position, ground = this._groundAt || ( this._groundAt = ( x, z ) => this.terrainData.heightAt( x, z ) );
		const hidden = ( box ) => hiddenBox( ground, c.x, c.y, c.z, box );
		this.rocks.updateSight( hidden );
		const w = this.wreck;
		// (and what's too small to see from here of the village and what's lying about it: world/SmallThings.js)
		for ( const list of [ this.village.meshes, this.debris ? this.debris.meshes : [] ] ) for ( const m of list ) {

			const cuts = m.userData.cuts;
			if ( cuts ) m.geometry.drawRange.count = drawnAt( cuts.sizes, m.geometry.boundingBox.distanceToPoint( c ), cuts.all );

		}

		if ( w ) w.group.visible = ! hidden( w.sightBox || ( w.sightBox = new THREE.Box3().setFromObject( w.group ) ) );

	}

	// low-powered devices: small detail (the boat's fittings and gear, the stalls) only near the camera,
	// for their triangle budget; ((M14) what's not to be shown at all, as a storm's left it, not then
	// either: userData.shown false, Joe's roof's sheets)
	updateNearDetail() {

		const cam = this.camera.position;
		const near = ( o, dist ) => {

			const s = o.geometry.boundingSphere || ( o.geometry.computeBoundingSphere(), o.geometry.boundingSphere );
			_c3.copy( s.center ).applyMatrix4( o.matrixWorld );
			o.visible = o.userData.shown !== false && _c3.distanceTo( cam ) - s.radius * o.matrixWorld.getMaxScaleOnAxis() < dist;

		};

		for ( const d of this.nearDetail ) near( d.o, d.dist );
		// ((v2.1.2) and the boat you're in, from her own list each frame: kept in nearDetail as she's taken out, a swap at the
		// wrong moment on a CPU's WebGL left a lobster boat's fittings drawn at any distance, over low's triangles)
		const M = this.boat;
		if ( M && M.nearDetail ) for ( const k of M.nearDetail ) if ( M.meshes[ k ] ) near( M.meshes[ k ], M.nearDist ?? 70 );

	}

	drawWorld() {

		if ( this._placing ) return; // ((M22) the load's first frame, with a graphics card: only placed)
		// a program's first draw (firstDraws): its mesh shown for this frame, one instance
		const first = this._firsts.shift();
		let was = null;
		if ( first ) {

			const m = first.mesh, g = m.geometry;
			was = [ m.visible, g.instanceCount ];
			m.visible = true;
			if ( g.isInstancedBufferGeometry ) g.instanceCount = 1;

		}

		if ( this.post ) this.post.render();
		else this.renderer.render( this.scene, this.camera );
		if ( first ) {

			first.mesh.visible = was[ 0 ];
			first.mesh.geometry.instanceCount = was[ 1 ];
			first.resolve();

		}

	}

	// (CPU WebGL) where a program is first drawn the driver builds its pipeline: seconds each on
	// SwiftShader, and those of things that come into view together stack into one long freeze.
	// So each mesh here (one per new program, compiled already: readyToDraw) is drawn once, one
	// instance, in a frame of the next few of its own. Resolves once all are drawn
	firstDraws( meshes ) {

		if ( ! this.cpuGL || ! this._started ) return Promise.resolve();
		return Promise.all( meshes.map( ( mesh ) => new Promise( ( resolve ) => this._firsts.push( { mesh, resolve } ) ) ) );

	}

	// (Salt Life) the island's clock from your save: the hour and day you left at, and whether you'd
	// held it (a new player: the first morning). On its own (pnpm dev), ?hour=21 starts at that hour
	loadClock() {

		const s = this.settings;
		let saved = null;
		try {

			saved = JSON.parse( this.store.getItem( CLOCK_KEY ) || 'null' );

		} catch ( e ) { /* none */ }

		if ( saved && Number.isFinite( saved.hour ) ) {

			s.timeOfDay = ( ( saved.hour % 24 ) + 24 ) % 24;
			s.day = Number.isFinite( saved.day ) ? Math.max( 1, Math.floor( saved.day ) ) : 1;
			// ((M15) it went on without you, an island hour a real hour, unless you'd held it. In company the room's
			// is everyone's: Together)
			if ( ! saved.held ) {

				const t = awayClock( s.timeOfDay, s.day, saved.at );
				s.timeOfDay = t.hour;
				s.day = t.day;

			}
			s.timeSpeed = saved.held ? 0 : DAY_RATE;
			this._turnedBack = saved.turtles; // ((M17) a turned-back turtle's night: Turtles' Minding.restore)
			s.weather = isPick( saved.weather ) ? saved.weather : null;
			s.weatherSince = Number.isFinite( saved.since ) ? saved.since : islandTime( s.day, s.timeOfDay );

		}

		const q = this.portal.standalone ? new URLSearchParams( location.search ) : null;
		const asked = q && q.has( 'hour' ) ? Number( q.get( 'hour' ) ) : NaN;
		if ( asked >= 0 && asked < 24 ) s.timeOfDay = asked;
		// ((M12) ?day=53: that day's weather, for trying it)
		const day = q && q.has( 'day' ) ? Number( q.get( 'day' ) ) : NaN;
		if ( day >= 1 ) s.day = Math.floor( day );
		// (?weather=gale: that weather; ?weather=forecast: the day's)
		const weather = q && q.get( 'weather' );
		if ( weather && ( isPick( weather ) || weather === 'forecast' ) ) {

			s.weather = isPick( weather ) ? weather : null;
			// ((M13) ?weather=hurricane: one of your own, coming in from the hour you start at)
			s.weatherSince = islandTime( s.day, s.timeOfDay );

		}
		this.portal.on( 'pause', () => {

			this.saveClock();
			// ((M17) and out now: the store's own flush on a pause came before this, so what saveClock wrote waited its 1.2 s, and a
			// page closed soon after a pause lost where you were: aboard someone else's, in the water by her)
			this.store.flush();
			if ( this.together ) this.together.mineBoat( true );

		} );
		this.portal.onExit( () => {

			this.saveClock();
			return Promise.all( [ this.store.flush(), this.together && this.together.mineBoat( true ) ] );

		} );

	}

	// (M12) a westerly's swell: its shore field (the travel times it's refracted along, round the bay's
	// western arm), solved once one's on its way, in a worker where there is one (a few tenths of a
	// second on a laptop, a few seconds on a phone; never at load), from the island's own field's depths.
	// Then the shore waves cross it with the south's, and the surf's sound hears it break
	solveWestField() {

		if ( this._westField ) return this._westField;
		this._westField = this.solveShoreField( [ SWELL_WEST.x, SWELL_WEST.y ] ).then( ( field ) => {

			this.shore.addField( field );
			this.surfHeard( 1 );
			return field;

		} );
		return this._westField;

	}

	// (M14) the north shore's sea: its shore field (along the trades, Weather.NORTH.dir: onto the island's
	// windward side, round its shoulders; a wind sea's, so none in its lee, the bay: ShoreField.shelter),
	// solved as the westerly's is, once it has a
	// height (most days, a little after the start). Then its waves break there, and are heard
	solveNorthField() {

		if ( this._northField ) return this._northField;
		this._northField = this.solveShoreField( [ NORTH.dir.x, NORTH.dir.y ], 0, true ).then( ( field ) => {

			this.shore.addField( field, 2 );
			this.surfHeard( 2 );
			return field;

		} );
		return this._northField;

	}

	// (M17) the tide's: the island's own swell's field solved at high water (TIDE_FIELDS[ 1 ]; low water's is the
	// load's), as the westerly's is, after the start: the shore waves blend the two by where the sea is between them
	// (ShoreWaves.upperMix). A hurricane's surge takes its place (solveSurgeField), and it's solved again after
	solveTideField() {

		if ( this._tideField ) return this._tideField;
		const level = TIDE_FIELDS[ 1 ];
		this._tideField = this.solveShoreField( [ WORLD.swellDir.x, WORLD.swellDir.y ], level ).then( ( field ) => {

			if ( ! this._surgeKey ) this.shore.setUpperField( field, level );
			return field;

		} );
		return this._tideField;

	}

	// (M13) a hurricane's storm surge: the island's own swell's field solved again at the highest the sea
	// rises (the hurricane's peak, m, (M17) on the tide's high water), as the westerly's is, before it comes; the
	// shore waves blend it in as the sea rises toward it, in high water's place. Dropped once the hurricane's gone
	// (none: null), and high water's solved again (frame)
	solveSurgeField( hurricane ) {

		const key = hurricane ? `${ hurricane.tc }:${ hurricane.peak }` : null, had = this._surgeKey;
		if ( key === had || ( ! key && ! had ) ) return;
		this._surgeKey = key;
		if ( ! key ) {

			// ((M17) only once a surge's had its place: not the first frame's, with high water's on its way)
			this.shore.setUpperField( null );
			this._tideField = null;
			return;

		}

		const level = hurricane.peak + TIDE_FIELDS[ 1 ];
		this.solveShoreField( [ WORLD.swellDir.x, WORLD.swellDir.y ], level ).then( ( field ) => {

			if ( this._surgeKey !== key ) return;
			this.shore.setUpperField( field, level );
			this._tideField = null; // (high water's let go: solved again once the surge's gone)

		} );

	}

	// (M15) what's found out there about you (game/Finds.js, from the island's time: everyone's in the same
	// place): the weedlines and the bait's boils drawn on the sea, the debris floating, the birds working the
	// nearest bait
	// (M15) the next of the checks' spots offshore (game/CheckSpots.js), at the helm; the last brings you back
	nextCheckSpot() {

		// (one at a time: getting into another boat takes a while on a CPU, and the script's keys don't wait)
		this._checkGoing = ( this._checkGoing || Promise.resolve() ).then( () => this._toCheckSpot() ).catch( ( e ) => console.error( e ) );
		return this._checkGoing;

	}

	async _toCheckSpot() {

		const k = this._checkSpot = ( ( this._checkSpot ?? - 1 ) + 1 ) % CHECK_SPOTS.length, spot = CHECK_SPOTS[ k ];
		const p = this.player, b = this.boatCtl, s = this.settings;
		if ( k === 0 && p.mode === 'walk' ) this._checkFrom = { out: { x: p.position.x, z: p.position.z }, g: p.position.y };
		// ((M16) in the boat this stop's for, ashore to get into her)
		if ( spot.boat && spot.boat !== this.boat.id ) {

			if ( p.mode === 'boat' || p.mode === 'deck' ) p.exitBoat( this._checkFrom );
			if ( ! this.state.owns( spot.boat ) ) this.state.addBoat( spot.boat );
			await this.setBoat( spot.boat );

		}

		if ( spot.id === 'home' ) {

			if ( this._checkFrom && ( p.mode === 'boat' || p.mode === 'deck' ) ) p.exitBoat( this._checkFrom );
			b.reset();
			return;

		}

		if ( p.mode !== 'boat' ) {

			p.boardBoat();
			p.takeHelm();

		}

		b.moored = b.beached = false;
		const at = checkSpotAt( spot, islandTime( s.day, s.timeOfDay ), ( x, z ) => - this.terrainData.heightAt( x, z ) );
		// (the chase camera with her, or it spends the checks' few frames catching up)
		p.camPos.x += at.x - b.position.x;
		p.camPos.z += at.z - b.position.z;
		b.position.set( at.x, b.position.y, at.z );
		b.velocity.set( 0, 0, 0 );
		b.angular.set( 0, 0, 0 );

	}

	// (M15) In a driven browser (All the Spaces' checks), which allows far more on its CPU than a graphics card does: an
	// error for a shader past the 16 textures a stage many GPUs allow. It wouldn't link on those, and what it draws just
	// isn't there, with nothing to show for it where the checks run: the sea on laptops, in v1.11.0. tools/gpu-limits.mjs
	// has the rest of the limits.
	checkShaderLimits() {

		if ( ! navigator.webdriver ) return;
		const gl = this.renderer.getContext(), samplers = SAMPLERS( gl );
		for ( const p of this.renderer.info.programs ) {

			const src = {};
			for ( const s of gl.getAttachedShaders( p.program ) ) src[ gl.getShaderParameter( s, gl.SHADER_TYPE ) === gl.VERTEX_SHADER ? 'v' : 'f' ] = gl.getShaderSource( s );
			const count = { v: 0, f: 0 };
			for ( let i = 0, n = gl.getProgramParameter( p.program, gl.ACTIVE_UNIFORMS ); i < n; i ++ ) {

				const u = gl.getActiveUniform( p.program, i );
				if ( ! samplers.has( u.type ) ) continue;
				const name = new RegExp( `\\b${ u.name.replace( /\[0\]$/, '' ).split( '.' ).pop() }\\b` );
				for ( const k of [ 'v', 'f' ] ) if ( name.test( src[ k ] ) ) count[ k ] += u.size;

			}

			if ( count.v > GPU_TEXTURES || count.f > GPU_TEXTURES ) console.error( `A shader a graphics card won't link: ${ p.name || p.cacheKey.slice( 0, 40 ) } has ${ count.f } fragment and ${ count.v } vertex textures, and many allow ${ GPU_TEXTURES }` );

		}

	}

	findsHere() {

		const s = this.settings, c = this.camera.position;
		const depthAt = this._depthAt || ( this._depthAt = ( x, z ) => - this.terrainData.heightAt( x, z ) );
		const T = islandTime( s.day, s.timeOfDay );
		const f = this.finds = findsAbout( T, c.x, c.z, FIND_RANGE, this.finds || { weed: [], debris: [], bait: [] }, depthAt, hurricaneWake( T, this.weatherPick(), s.weatherSince ) );
		this.water.setFinds( f, this.camera, this.sky.fogFar * 1.1 );
		this.flotsam.update( f.debris, this.camera );
		if ( this.fish ) this.fish.setFinds( f, c, s.timeOfDay ); // ((M16) the far water's fish, about what's found there)
		if ( this.wildlife ) {

			let best = null, bd = Infinity;
			for ( const b of f.bait ) {

				const d = Math.hypot( b.x - c.x, b.z - c.z );
				if ( d < bd && d < FIND_BIRDS ) {

					bd = d;
					best = b;

				}

			}

			this.wildlife.birds.work( best );

		}

	}

	// (M15) the bank's waves, out at sea (SEABED.bank: its rim and its sandbar break in a swell): its sea, the
	// biggest out there (the south's swell, or the trades' sea from the north, by the power each carries, H^2
	// T: the other takes over at a third more), and once you're within BANK.near of it, its shore field for
	// that sea, solved as the westerly's is over a square of its own round it; solved again when the other
	// takes over
	bankSea() {

		const shore = this.shore, live = this.weather.live, c = this.camera.position;
		if ( ! shore || ! live ) return;
		const south = FAIR_AMPLITUDE * ( live.swell ?? 1 ), north = live.north || 0;
		const ps = live.period || 9, pn = live.northPeriod || 5;
		const ratio = ( north * north * pn ) / Math.max( 1e-6, south * south * ps );
		const fromNorth = this._bankKey === 'north' ? ratio > 0.75 : ratio > 1.33;
		const key = fromNorth ? 'north' : 'south';
		shore.setBankSea( fromNorth ? north : south, fromNorth ? pn : ps );
		const B = SEABED.bank;
		if ( this._bankKey === key || Math.hypot( c.x - B.x, c.z - B.z ) > BANK.near ) return;
		this._bankKey = key;
		const dir = fromNorth ? [ NORTH.dir.x, NORTH.dir.y ] : [ WORLD.swellDir.x, WORLD.swellDir.y ];
		this.solveShoreField( dir, 0, false, this.bankGround() ).then( ( field ) => {

			if ( this._bankKey !== key ) return;
			shore.setBank( field, [ B.x, B.z ] );
			shore.setBankSea( fromNorth ? north : south, fromNorth ? pn : ps );
			this.surfHeard( 3 );

		} ).catch( ( e ) => console.warn( 'Shore: the bank\'s field', e && e.message ) );

	}

	// (M15) the seabed's depths over the bank's square (BANK: its size, and its field's cells a side, fewer on
	// low), for its shore field
	bankGround() {

		if ( this._bankGround ) return this._bankGround;
		const B = SEABED.bank, res = BANK.res[ this.tier ] ?? BANK.res.low, size = BANK.size, h = size / res;
		const origin = B.x - size / 2, originZ = B.z - size / 2, depth = new Float32Array( res * res );
		for ( let j = 0; j < res; j ++ ) for ( let i = 0; i < res; i ++ ) depth[ j * res + i ] = - this.terrainData.heightAt( origin + ( i + 0.5 ) * h, originZ + ( j + 0.5 ) * h );
		return ( this._bankGround = { depth, res, size, origin, originZ } );

	}

	// (M12) another shore field from the island's own field's depths (swellDir: where its swell travels;
	// (M13) at the sea level seaLevel; (M14) a wind sea's, its lee taken out), in a worker where there is
	// one, else on the page; (M15) or over another square's depths, `over` ({ depth, res, size, origin,
	// originZ }: the bank's)
	solveShoreField( swellDir, seaLevel = 0, lee = false, over = null, keep = false ) {

		const home = this.shoreField;
		const ground = over || { depth: home.depth, res: home.res, size: home.size, origin: home.origin, level: home.seaLevel, calm: this.terrainData.flatsCalm };
		return new Promise( ( resolve, reject ) => {

			const worker = classicWorker( ShoreWorker );
			worker.onmessage = ( e ) => {

				worker.terminate();
				if ( e.data.error ) reject( new Error( e.data.error ) );
				else resolve( e.data.field );

			};

			worker.onerror = ( e ) => {

				worker.terminate();
				reject( e );

			};

			worker.postMessage( { ground, swellDir, seaLevel, lee, keep } );

		} ).catch( ( e ) => {

			console.warn( 'Shore: a swell\'s field solved on the page (no worker)', e && e.message );
			const field = computeShoreField( fieldGround( ground ), { res: ground.res, swellDir, seaLevel } );
			if ( lee ) shelter( field, swellDir );
			if ( ! keep ) delete field.depth; // ((M16) as the worker's: only the island's own are solved from)
			return field;

		} );

	}

	// (M12) the west swell's waves to the surf's sound, once both are here; (M14) or the north shore's (slot 2);
	// (M15) or the bank's (slot 3), whenever its field's given
	surfHeard( slot ) {

		const train = this.shore && this.shore.trains[ slot ], P = this.shore && this.shore.params;
		if ( ! train || ! this.audio ) return;
		const value = ( get ) => ( { get value() {

			return get();

		} } );
		this.audio.addShore( {
			shore: { amplitude: value( () => train.amplitude ), variation: value( () => P.variation ), period: value( () => train.period ), gamma: value( () => P.gamma ), enabled: value( () => P.enabled ), time: G.time,
				phase: ( t, T ) => train.phase( t, T ), timeOf: ( s, T ) => train.timeOf( s, T ) },
			field: train.field,
		}, slot );

	}

	// (M15) what brought a day's finds in (game/Beachcomb.js): how big the north sea was the night before
	// (0..1 of a breezy day's 1.5 m), (M16) how big the sea in the bay (0 to 1 from a fair day's surf up), and a hurricane's
	// wrack that day
	beachDays( d ) {

		const c = this._beachDays || ( this._beachDays = new Map() ), s = this.settings, key = `${ d }:${ this.weatherPick() }:${ s.weatherSince }`;
		if ( ! c.has( key ) ) {

			if ( c.size > 32 ) c.clear();
			const w = weatherAt( islandTime( d, 2 ), this.weatherPick(), s.weatherSince ), D = damageAt( islandTime( d, 7 ), this.weatherPick(), s.weatherSince );
			c.set( key, { north: Math.min( 1, ( w.north || 0 ) / 1.5 ), lee: Math.min( 1, Math.max( 0, ( w.surf - 0.34 ) / 0.26 ) ), storm: D.wrack > 0.3 } );

		}

		return c.get( key );

	}

	// (M17) a creek's current at ( x, z ) (m/s, into out), or null off them: its tables worked out a few milliseconds at a time
	// the first time you're on one
	creekAt( x, z, out ) {

		const c = this.creeks;
		if ( ! c.near( x, z ) || ! c.build( 2 ) ) return null;
		return c.at( x, z, G.seaLevel.value, this.weather.tideRate, out );

	}

	// (Salt Life) the weather you picked (null: the day's); in company, the one picked for everyone here
	// (Together's shared 'weather', adopted into the settings)
	weatherPick() {

		return this.settings.weather || null;

	}

	// the hour and day you're at, into your save (written a moment later, with the rest of it); and the
	// weather you picked (none: the day's), (M13) and when, for a hurricane of your own; (M15) when (at: the clock
	// goes on from there while you're away), and your boat
	// (M16) Into another of your boats, while you're ashore: she's built and the one you were in is let go, so only the
	// boat you're in is ever in memory. Everything that holds something of the boat takes the new one here; what asks
	// app.boat, boatCtl.model or boatCtl.handling each time needs nothing. False when you're aboard or she isn't yours
	async setBoat( id ) {

		const old = this.boat, p = this.player, st = this.state;
		if ( old.id === id ) return true;
		if ( ! st.owns( id ) || p.mode === 'deck' || p.mode === 'boat' || p.riding ) return false;
		const model = await loadBoat( id, this.tier );
		if ( this.boat !== old || p.mode === 'deck' || p.mode === 'boat' || p.riding ) {

			model.dispose();
			return false;

		}

		st.selectBoat( id );
		const lights = this.localLights, parent = old.group.parent;
		for ( const l of this._boatLights ) lights.remove( l );
		this.boatLamps.removeLight( lights );
		this.boatLamps.group.removeFromParent();
		this.boatLamps.dispose();
		if ( parent ) parent.remove( old.group );
		if ( this.nearDetail ) {

			const gone = new Set( Object.values( old.meshes ) );
			this.nearDetail = this.nearDetail.filter( ( d ) => ! gone.has( d.o ) );

		}

		this.boat = model;
		// (on a CPU's WebGL she may still be held out of the scene, just after the start: the new boat waits in her place)
		const held = this._lateHeld && this._lateHeld.find( ( h ) => h[ 0 ] === old.group );
		for ( const group of this._late || [] ) if ( group.includes( old.group ) ) group[ group.indexOf( old.group ) ] = model.group;
		if ( held ) {

			held[ 0 ] = model.group;
			model.group.visible = false;

		} else ( parent || this.scene ).add( model.group );

		this.lightUp( model.group );
		model.group.traverse( ( o ) => {

			if ( o.isMesh ) o.castShadow = o.castShadow && this.tier !== 'low';

		} );
		this.lightUp( model.group );
		this.boatCtl.setModel( model );
		this.boatCtl.reset();
		this.boatCtl.apply();
		this.instruments.fit( model.materials.display, model.gauges );
		this._dashOn = null;
		this.drips.setBoat( model.dripPoints() );
		this.boatSpray.setModel( model );
		this._boatLights = addBoatLights( lights, model );
		this.boatLamps = new BoatLamps( model );
		this.boatLamps.addLight( lights );
		model.group.add( this.boatLamps.group );
		if ( this.nearDetail ) for ( const k of model.nearDetail ) if ( model.meshes[ k ] ) {

			model.meshes[ k ].geometry.computeBoundingSphere();
			this.nearDetail.push( { o: model.meshes[ k ], dist: model.nearDist ?? 70 } );

		}

		if ( this.wildlife && this.wildlife.birds ) this.wildlife.birds.boatModel = model;
		const kept = this.together && this.together.boatChanged( old );
		this.game.boatChanged();
		// (her hold, her fuel, her gear: the HUD and the panels drawn again for her. selectBoat only saves, and the bar at the
		// top kept the boat you'd left until something else changed, a catch or a bait on the hook)
		st.emit();
		if ( ! kept ) old.dispose();
		return true;

	}

	saveClock() {

		this._clockSaveT = 30;
		const s = this.settings, held = s.timeSpeed === 0;
		const turtles = this.turtles && this.turtles.minding.kept( s.timeOfDay, s.day ); // ((M17) a turned-back turtle's night)
		const text = JSON.stringify( { hour: Math.round( s.timeOfDay * 1000 ) / 1000, day: s.day, held, ...( held ? {} : { at: Date.now() } ), ...( s.weather ? { weather: s.weather } : {} ), ...( s.weather === 'hurricane' ? { since: s.weatherSince } : {} ), ...( turtles ? { turtles } : {} ) } );
		if ( this.store && text !== this._clockSaved ) this.store.setItem( CLOCK_KEY, text );
		this._clockSaved = text;
		this.saveBoat();

	}

	// (M15) where your boat lies, her heading, her anchor, and whether you're aboard, into your save
	saveBoat() {

		const b = this.boatCtl, p = this.player, s = this.settings;
		if ( ! this._pickedUp || ! this.store ) return;
		const dock = b.berth.position;
		// (as stepping ashore makes her fast: Player.exitBoat)
		const moored = b.moored || ( ! b.anchor && ! b.hauled && Math.hypot( b.position.x - dock.x, b.position.z - dock.z ) < 14 && b.speed < 1.5 );
		const aboard = p.riding ? null : p.mode === 'deck' ? 'deck' : p.mode === 'boat' ? 'helm' : null;
		// ((M17) and where: on her deck, at her upper helm, in the water by her, or aboard someone else's: Away.boatLeft)
		const on = aboard === 'deck' ? stoodOf( p ) : null, helm = aboard === 'helm' && p.atHelm && p.atHelm.upper ? 'upper' : null;
		const swim = aboard ? null : swimBy( p, b ), ride = aboard || swim || ! this.together ? null : this.together.rideLeft();
		// ((M16) drawn up on the sand, she's as fast as at the dock)
		// ((M19) no anchor saved with her on the sand)
		// ((M19) staked, by her pole or her Power-Poles: kept held where she is, as at anchor where the pole went in (the stake's not
		// kept itself: she comes back on her anchor there))
		const held = b.anchor || ( b.stake ? new THREE.Vector3( b.stake.x, this.terrainData.heightAt( b.stake.x, b.stake.z ), b.stake.z ) : this.game && this.game.hands ? this.game.hands.anchorage() : null ); // ((M22) or as a hired hand'd leave her)
		this.store.setItem( BOAT_KEY, JSON.stringify( boatLeft( { x: b.position.x, z: b.position.z, heading: b.getYaw(), anchor: b.beached ? null : held, sock: b.sock, moored: moored || b.beached, aboard, on, helm, swim, ride, T: islandTime( s.day, s.timeOfDay ), at: Date.now(), boat: this.boat.id } ) ) );
		if ( this.together ) this.together.mineBoat();

	}

	// (M15) Picking up where you left off (game/Away.js): your boat where you left her, as whatever's happened since
	// has left her (your own reckoning from the island's weather, and the group's save if she was out on everyone's
	// sea), its fee paid, and you aboard if you were and she's still where you left her. Told once you're here
	pickUp() {

		const s = this.settings, st = this.state, b = this.boatCtl, p = this.player, g = this.game;
		this._pickedUp = true;
		const boats = cleanBoats( this._boatsRead ), mine = boats[ this.portal.me.id ] || null;
		this.together.setBoats( boats, !! mine );
		const left = leftOf( this.store.getItem( BOAT_KEY ) );
		if ( ! left ) return;
		left.hauled = st.hauled;
		const T = islandTime( s.day, s.timeOfDay ), dock = b.berth.position, pick = this.weatherPick(), since = s.weatherSince;
		const depth = ( x, z ) => Math.max( 0, G.seaLevel.value - this.terrainData.heightAt( x, z ) );
		const away = ! ( Date.now() - left.at < BACK_MS );
		// ((M16) a record of another boat than the one you're in: you'd got into this one, so she's at her berth)
		if ( left.boat !== st.boat ) Object.assign( left, { x: dock.x, z: dock.z, heading: b.berth.heading, anchor: null, sock: false, moored: true, aboard: null, swim: null } );
		// ((M22) moored where her berth was before they were laid out afresh: she's at the one she has now)
		if ( left.moored && atOldBerth( st.boat, left.x, left.z ) ) Object.assign( left, { x: dock.x, z: dock.z, heading: b.berth.heading } );
		const story = withRecord( awayOf( left, away ? T : left.T, { dock, pick, since, depth, haul: FLEET[ st.boat ].haul, ...ableEnv( st.boat ) } ), away ? mine : null, dock );
		const paid = st.payTow( story.fee ), towed = story.tows.length > 0;
		if ( story.wear > 0 ) {

			st.hull = Math.min( 1, st.hull + story.wear );
			st.save();
			g._wearSaved = st.hull;

		}

		const fish = g.daysOut.awayHours( story.hours );
		const yaw = new THREE.Vector3( 0, 1, 0 );
		if ( story.where === 'cradle' ) {

			st.hauled = true;
			st.save();
			b.setHauled( g.cradle );

		} else if ( towed ) b.reset();
		else if ( story.where !== 'dock' || Math.hypot( left.x - dock.x, left.z - dock.z ) > 0.5 ) {

			b.position.set( story.x, G.seaLevel.value, story.z );
			b.quaternion.setFromAxisAngle( yaw, story.heading );
			b.liftClear();
			b.velocity.set( 0, 0, 0 );
			b.angular.set( 0, 0, 0 );
			b.moored = story.where === 'dock';
			if ( b.moored ) {

				b.mooring.anchor.set( story.x, 0, story.z );
				b.mooring.heading = story.heading;

			}

			b.anchor = story.anchor ? new THREE.Vector3( story.anchor.x, this.terrainData.heightAt( story.anchor.x, story.anchor.z ), story.anchor.z ) : null;
			b.sock = !! story.sock;
			b.hasWater = false;
			// ((M20) afloat where she was left, at anchor or adrift: a kayak's start lays her on her sand at home (KayakModel.atHome),
			// and left so, M19's "drawn up on the sand, no anchor out" (Game.updateAnchor) let go the anchor she was left at, and she
			// drifted off. Aground or on her sand she's kept lying there, as before: docs/m20/checks.md)
			if ( story.where === 'anchor' || story.where === 'adrift' ) b.beached = b.beaching = false;
			b.apply();
			if ( b.moored && b.model.rest ) b.model.rest( b, story.x, story.z );

		}

		if ( left.aboard && ! towed && ! b.hauled ) {

			p.boardBoat();
			// ((M17) where you were on her: her upper helm, where you stood. Put back in her seat or at her wheel isn't taking it:
			// her anchor stays down, Game.updateAnchor)
			if ( left.aboard === 'helm' ) p.takeHelm( left.helm === 'upper' && b.model.towerHelm ? b.model.towerHelm : undefined );
			else if ( left.on && p.mode === 'deck' ) standBack( p, left.on, b.model );
			g._wasDriven = b.driven;

		} else if ( left.swim && ! towed && ! b.hauled ) {

			// ((M17) in the water far out: by her still)
			const at = besideHer( b.position.x, b.position.z, b.getYaw(), left.swim );
			intoWater( p, at, this.terrainData.heightAt( at.x, at.z ), G.seaLevel.value );

		} else if ( left.ride ) this.together.rejoin( left.ride ); // ((M17) aboard someone else's, or in the water by her)

		// ((M16) and the boats you weren't in, each at her own berth: game/Away.js)
		let others = [];
		if ( away ) {

			const fleet = Object.fromEntries( Object.entries( st.fleet ).filter( ( [ id ] ) => id !== st.boat ) );
			const stories = othersAway( fleet, left.T, T, { berth: berthOf, haul: ( id ) => FLEET[ id ].haul, pick, since } ), names = {};
			for ( const [ id, o ] of Object.entries( stories ) ) {

				const r = st.fleet[ id ];
				names[ id ] = st.boatName( id );
				o.paid = st.payTow( o.fee );
				r.hull = Math.min( 1, r.hull + o.wear );
				if ( o.where === 'cradle' ) r.hauled = true;

			}

			others = tellOthers( stories, names );
			st.save();
			g.awayTold = { story, paid, hull: st.hull, fish, from: left, others };

		}
		this.together.mineBoat( true );

	}

}

const CLOCK_KEY = 'saltlife.clock';
const SETTLED = 75 * 1048576; // (M15) bytes of script memory: settle ((M16) a little over what's left once the load's garbage is gone, as 100 was)
const BEFORE_PEOPLE = 90 * 1048576; // (M16) settle's, before Joe and Marta, who are little to take on: the load's garbage needn't have gone, and they come when they did
const GPU_TEXTURES = 16; // (M15) a stage, in many GPUs: checkShaderLimits
const SAMPLERS = ( gl ) => new Set( [ gl.SAMPLER_2D, gl.SAMPLER_3D, gl.SAMPLER_CUBE, gl.SAMPLER_2D_ARRAY, gl.SAMPLER_2D_SHADOW, gl.SAMPLER_CUBE_SHADOW, gl.SAMPLER_2D_ARRAY_SHADOW, gl.INT_SAMPLER_2D, gl.UNSIGNED_INT_SAMPLER_2D ] );
const BOAT_KEY = 'saltlife.boat';
const timeOf = ( t ) => ( { timeOfDay: t.hour, day: t.day } );

// drawsOnCpu, asked of a throwaway context (let go of straight away)
function probeCpuGL() {

	const gl = document.createElement( 'canvas' ).getContext( 'webgl2' );
	if ( ! gl ) return false;
	const cpu = drawsOnCpu( gl );
	gl.getExtension( 'WEBGL_lose_context' )?.loseContext();
	return cpu;

}

// whether WebGL draws on the CPU here (SwiftShader, llvmpipe, Microsoft's basic renderer)
function drawsOnCpu( gl ) {

	let name = gl.getParameter( gl.RENDERER ) || '';
	// (Chrome names only "WebKit WebGL" there)
	if ( /webkit webgl/i.test( name ) ) {

		const info = gl.getExtension( 'WEBGL_debug_renderer_info' );
		if ( info ) name = gl.getParameter( info.UNMASKED_RENDERER_WEBGL ) || name;

	}

	return /swiftshader|llvmpipe|softpipe|software|basic render/i.test( name );

}

function saveErrorText( e ) {

	if ( e && e.name === 'BridgeError' && e.code === 'too-big' ) return 'Couldn\'t save: too much to keep';
	if ( e && /newer version|somewhere else/.test( e.message ) ) return 'Your progress was saved on another device. Rejoin to carry on.';
	return 'Couldn\'t save just now';

}
