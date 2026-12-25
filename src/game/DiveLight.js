// (M22) The flashlight as a diver's light, pure (no three.js): under the sea after dark it comes on by itself, whiter and wider
// than ashore (the water takes the red out of it within a few metres), and goes off again when you're out of the water. L
// still turns it on and off, and one you've turned off stays off till you turn it on. Nothing new to draw: it's LocalLights'
// flashlight, one of the four lights low has.
//   const d = new DiveLight( flashlight )          LocalLights.flashlight ({ on, intensity, color, cosInner, cosOuter, … })
//   d.update( dt, { under, night } ) -> 'on' | 'off' | null       what it did just now, for the player to be told

const DARK = 0.4; // of full night: dusk's last light under water
const DIVE = { color: [ 1, 0.9, 0.78 ], intensity: 72, inner: Math.cos( 13 * Math.PI / 180 ), outer: Math.cos( 42 * Math.PI / 180 ) };
const UP = 6; // s out of the water before it's put out (a breath at the surface isn't getting out)

export class DiveLight {

	constructor( light ) {

		this.light = light;
		this.k = 0; // how far it's a diver's (0 ashore .. 1)
		this.ashore = { color: [ light.color.r, light.color.g, light.color.b ], intensity: light.intensity, inner: light.cosInner, outer: light.cosOuter };
		this.mine = false; // it's on because of this
		this.kept = false; // you've turned it off under water: left off
		this.out = 0;

	}

	update( dt, { under, night } ) {

		const L = this.light, dark = night > DARK;
		let did = null;
		this.out = under ? 0 : this.out + dt;
		if ( under && dark && ! L.on ) {

			// (off though it had been put on: you did that)
			if ( this.mine ) {

				this.mine = false;
				this.kept = true;

			} else if ( ! this.kept ) {

				L.on = true;
				L.primed = false;
				this.mine = true;
				did = 'on';

			}

		} else if ( L.on && ! this.mine ) this.kept = false;
		if ( this.mine && ( this.out > UP || ! dark ) ) {

			did = L.on ? 'off' : null;
			L.on = this.mine = false;

		}

		const to = under ? 1 : 0;
		if ( this.k !== to ) {

			this.k = Math.abs( to - this.k ) < 0.01 ? to : this.k + ( to - this.k ) * ( 1 - Math.exp( - dt * 4 ) );
			const mix = ( a, b ) => a + ( b - a ) * this.k, A = this.ashore;
			L.color.r = mix( A.color[ 0 ], DIVE.color[ 0 ] );
			L.color.g = mix( A.color[ 1 ], DIVE.color[ 1 ] );
			L.color.b = mix( A.color[ 2 ], DIVE.color[ 2 ] );
			L.intensity = mix( A.intensity, DIVE.intensity );
			L.cosInner = mix( A.inner, DIVE.inner );
			L.cosOuter = mix( A.outer, DIVE.outer );

		}

		return did;

	}

}
