import { Vector3 } from '../engine/index.js';
import { Avatar } from '../together/Avatar.js';
import { FISH, fishLengthCm, isTrophy } from './FishTable.js';
import { gestureFor, holdOf } from './CatchCheer.js';

// (M22) You, with your fish (stream ROD: docs/m22/rod.md). Ashore and on a deck the game's seen through your own eyes, and the catch
// card covers the view, so your islander's cheer was only ever seen by others. As the card of a catch worth it closes (a first of its
// kind, a new best, a trophy, an island record, a slam) the view's from in front of you for a few seconds: your islander holding the
// fish up as it's held (CatchCheer's holdOf), a cheer for one too big to hold, a wave for one let go. Any button, key or tap, and it's
// back in your own eyes. Not from a kayak's seat, a fighting chair, or in the water.
//   ready( info )    the card's up: your islander's loaded for it (the look the others see you in)
//   start( info )    the card's closed -> whether it's shown
//   update( dt )     each frame, after the rod: the camera put there while it's on
const LONG = 3.4, OFF = 1.95, HIGH = 1.5, SIDE = 0.5, SHOULDER = 1.42; // s; m the camera's in front, up and to a side; a shoulder's height
const _f = new Vector3(), _r = new Vector3(), _a = new Vector3(), _b = new Vector3(), _up = new Vector3( 0, 1, 0 );

export class CatchMoment {

	constructor( game ) {

		this.game = game;
		this.figure = null;
		this.look = null;
		this.on = null; // { t, hold, gesture, fish, L }
		this.reach = { r: new Vector3(), l: new Vector3() };

	}

	worth( info ) {

		return !! info && ( info.newSpecies || info.record || info.islandRecord || !! info.placeRecord || ( info.slams && info.slams.length > 0 ) || isTrophy( info.species, info.kg ) );

	}

	// (on your feet, ashore or on a deck; not sat in a chair)
	get standing() {

		const p = this.game.app.player;
		return ( p.mode === 'walk' || p.mode === 'deck' ) && ! ( p.boat && p.boat.model && p.boat.model.seated && p.mode === 'deck' ) && ! ( this.game.rigs && this.game.rigs.inChair );

	}

	ready( info ) {

		const app = this.game.app, T = app.together;
		if ( ! T || ! this.worth( info ) || ! this.standing || this.look === T.myLook ) return;
		const look = this.look = T.myLook;
		T._loadLook( look ).then( ( gltf ) => {

			if ( ! gltf || this.look !== look ) return;
			if ( ! this.figure ) {

				this.figure = new Avatar( { id: 'me', name: '' } );
				this.figure.group.visible = false;
				app.scene.add( this.figure.group );

			}

			this.figure.setLook( gltf, { shadows: app.tier === 'high' } );
			app.lightPerson( this.figure.group );
			// (their programs ready before they're drawn: the same as any other player's)
			const g = this.figure.group;
			g.visible = true;
			const made = app.renderer.compileAsync( g, app.camera, app.scene );
			g.visible = false;
			made.then( () => this.dressed = look, () => this.dressed = look );

		} );

	}

	start( info ) {

		const app = this.game.app;
		if ( ! this.worth( info ) || ! this.standing || ! this.figure || ! app.together || this.dressed !== app.together.myLook ) return false;
		const hold = info.released ? null : holdOf( info.species, info.kg );
		const M = this.on = { t: 0, hold, gesture: hold ? null : info.released && ! info.record ? 'wave_01' : gestureFor( 'big', info.kg * 1000, this.last ), fish: null, L: FISH[ info.species ] ? fishLengthCm( info.species, info.kg ) / 100 : 0 };
		if ( M.gesture ) this.last = M.gesture;
		app.camera.getWorldDirection( _f ).setY( 0 ).normalize();
		M.f = _f.clone();
		if ( hold ) {

			M.fish = this.game.display.hangingFish( info.species );
			M.fish.scale.setScalar( M.L );
			app.scene.add( M.fish );

		}

		return true;

	}

	end() {

		const M = this.on;
		if ( ! M ) return;
		this.on = null;
		this.figure.group.visible = false;
		if ( M.fish ) {

			this.game.app.scene.remove( M.fish );
			M.fish.geometry.dispose();

		}

	}

	update( dt ) {

		const M = this.on;
		if ( ! M ) return;
		const app = this.game.app, p = app.player, inp = app.input;
		M.t += dt;
		// (the card's own press doesn't count: once that's let go of, anything does)
		const pressed = inp.mouseDown || inp.rightDown;
		if ( ! pressed ) M.free = true;
		if ( M.t > LONG || ! this.standing || ( M.t > 0.1 && ( inp.pressed.size || Math.hypot( inp.move.x, inp.move.y ) > 0.3 || ( pressed && M.free ) ) ) ) return this.end();
		const F = this.figure, g = F.group, f = M.f, r = _r.crossVectors( f, _up );
		g.visible = true;
		g.position.copy( p.position );
		g.rotation.set( 0, Math.atan2( f.x, f.z ), 0 );
		// where their hands go: the fish out in front of them, at the end of their arms; one hand up by its jaw, or both under it
		let reach = null;
		if ( M.hold ) {

			const rise = 0.12 * Math.min( 1, M.t / 0.5 );
			reach = this.reach;
			if ( M.hold === 'one' ) {

				reach.r.copy( p.position ).addScaledVector( f, 0.42 ).addScaledVector( r, 0.32 ).addScaledVector( _up, SHOULDER - 0.05 + rise );
				reach.l.copy( p.position ).addScaledVector( f, 0.08 ).addScaledVector( r, - 0.3 ).addScaledVector( _up, SHOULDER - 0.6 );

			} else {

				const w = Math.min( 0.26, 0.24 * M.L );
				reach.r.copy( p.position ).addScaledVector( f, 0.45 ).addScaledVector( r, w ).addScaledVector( _up, SHOULDER - 0.36 + rise );
				reach.l.copy( p.position ).addScaledVector( f, 0.45 ).addScaledVector( r, - w ).addScaledVector( _up, SHOULDER - 0.36 + rise );

			}

		}

		F.pose( { mode: 'walk', speed: 0, reach }, M.t < dt * 2 ? 0.5 : dt ); // (in the pose from the first)
		if ( M.gesture && ! M.done ) {

			F.once( M.gesture );
			M.done = true;

		}

		g.updateMatrixWorld( true );
		if ( M.fish && F.bones ) {

			F.bones.hand.getWorldPosition( _a );
			const yaw = Math.atan2( f.x, f.z ), sway = 0.12 * Math.sin( M.t * 2.2 ) * Math.exp( - M.t * 0.5 );
			if ( M.hold === 'one' ) {

				M.fish.position.copy( _a ).addScaledVector( f, 0.05 ).addScaledVector( r, 0.05 ).addScaledVector( _up, - 0.03 );
				M.fish.rotation.set( 0, yaw + sway, 0 );

			} else {

				// (across them, its nose to their right: hung from its gills it's turned a quarter, its middle between their hands)
				F.bones.handL.getWorldPosition( _b );
				M.fish.position.copy( _a ).add( _b ).multiplyScalar( 0.5 ).addScaledVector( f, 0.06 ).addScaledVector( _up, 0.045 * M.L ).addScaledVector( r, 0.3 * M.L );
				M.fish.rotation.set( 0, yaw, Math.PI / 2 );
				M.fish.rotation.order = 'YXZ';

			}

		}

		// the view: from in front of them, a little to a side, closing in slowly; over the ground and the sea there
		const c = app.camera, near = OFF - 0.18 * Math.min( 1, M.t / LONG );
		c.position.copy( p.position ).addScaledVector( f, near ).addScaledVector( r, - SIDE ).addScaledVector( _up, HIGH );
		c.position.y = Math.max( c.position.y, this.game.rod.terrain.heightAt( c.position.x, c.position.z ) + 0.5, this.game.rod.waterY + 0.35 );
		c.lookAt( _a.copy( p.position ).addScaledVector( _up, 1.2 ) );
		c.updateMatrixWorld();
		// (the rod in your own eyes' view put by)
		const rod = this.game.rod;
		rod.rodMesh.visible = rod.lineMesh.visible = rod.bobberMesh.visible = false;

	}

}
