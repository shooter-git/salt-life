// (M22) The flashlight as a diver's light, pure (no three.js): under the sea after dark it comes on by itself, whiter and wider
// than ashore (the water takes the red out of it within a few metres), and goes off again when you're out of the water. L
// still turns it on and off, and one you've turned off stays off till you turn it on. Nothing new to draw: it's LocalLights'
// flashlight, one of the four lights low has.
//   const d = new DiveLight( flashlight )          LocalLights.flashlight ({ on, intensity, color, cosInner, cosOuter, … })
//   d.update( dt, { under, night, ahead } ) -> 'on' | 'off' | null       what it did just now, for the player to be told; ahead:
//     m to what it falls on: turned down close to, as a diver holds it off a wall, or the wall's white; awash: m to the sea's surface in
//     its beam, from under it or afloat (lightToSurface)

const DARK = 0.4; // of full night: dusk's last light under water
const DIVE = { color: [ 1, 0.9, 0.78 ], intensity: 62, inner: Math.cos( 13 * Math.PI / 180 ), outer: Math.cos( 42 * Math.PI / 180 ) };
const NEAR = [ 0.6, 4, 0.22 ]; // m: from full down to this share of it, right up to something
const LEAST = 0.004; // of it, the most it's turned down for the surface: by the square of how near that is, so it's lit there no more than what's at NEAR's end
const UP = 6; // s out of the water before it's put out (a breath at the surface isn't getting out)

// how far off the sea's surface is in the light's beam (m): the nearest of it the beam's edge meets. Held under your eye by HELD, its
// outer half angle WIDE
const HELD = 0.22, WIDE = 0.73;
export function lightToSurface( camera, waterY ) {

	const e = camera.matrixWorld.elements, up = Math.asin( Math.max( - 1, Math.min( 1, - e[ 9 ] ) ) ), h = waterY - ( camera.position.y - HELD );
	const a = h >= 0 ? up + WIDE : WIDE - up; // (from under it the beam's top edge, from over it the bottom one)
	return a <= 0.02 ? Infinity : Math.max( 0.05, Math.abs( h ) ) / Math.sin( Math.min( a, Math.PI / 2 ) );

}

export class DiveLight {

	constructor( light ) {

		this.light = light;
		this.k = 0; // how far it's a diver's (0 ashore .. 1)
		this.ashore = { color: [ light.color.r, light.color.g, light.color.b ], intensity: light.intensity, inner: light.cosInner, outer: light.cosOuter };
		this.mine = false; // it's on because of this
		this.kept = false; // you've turned it off under water: left off
		this.out = 0;
		this.down = 1; // how far it's turned down for what's near

	}

	update( dt, { under, night, ahead = Infinity, awash = Infinity } ) {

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

		const to = under ? 1 : 0, t = Math.min( 1, Math.max( 0, ( ahead - NEAR[ 0 ] ) / ( NEAR[ 1 ] - NEAR[ 0 ] ) ) ), wet = Math.min( 1, ( awash / NEAR[ 1 ] ) ** 2 ), dim = Math.max( LEAST, ( under ? NEAR[ 2 ] + ( 1 - NEAR[ 2 ] ) * t : 1 ) * wet );
		if ( this.k !== to || this.down !== dim ) {

			this.k = Math.abs( to - this.k ) < 0.01 ? to : this.k + ( to - this.k ) * ( 1 - Math.exp( - dt * 4 ) );
			this.down = Math.abs( dim - this.down ) < 0.005 ? dim : this.down + ( dim - this.down ) * ( 1 - Math.exp( - dt * 7 ) );
			const mix = ( a, b ) => a + ( b - a ) * this.k, A = this.ashore;
			L.color.r = mix( A.color[ 0 ], DIVE.color[ 0 ] );
			L.color.g = mix( A.color[ 1 ], DIVE.color[ 1 ] );
			L.color.b = mix( A.color[ 2 ], DIVE.color[ 2 ] );
			L.intensity = mix( A.intensity, DIVE.intensity ) * this.down;
			L.cosInner = mix( A.inner, DIVE.inner );
			L.cosOuter = mix( A.outer, DIVE.outer );

		}

		return did;

	}

}
