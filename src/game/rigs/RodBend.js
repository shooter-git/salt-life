// (M22) The blank's curve, once for the graphics card and once for here (docs/m22/rod.md): the rod's vertex shader (FishingRod's
// createRodMaterial) bends every point of a rod by ROD_BEND, and bendPoint is the same line for line, for whatever's drawn from a
// rod (its line) and for the tests. Change one, change the other.
//   rodFit: x where the blank bends from, y its length; rodBend: xyz the way it's bent (rod space, across it), w how far (its
//   tip's deflection over rodShape.y); rodShape: x the curve's exponent (a fast action's high: only the tip bends)
export const ROD_BEND = /* glsl */`
	float span = rodFit.y - rodFit.x;
	float s = clamp( ( P.y - rodFit.x ) / span, 0.0, 1.0 );
	float pw = rodShape.x;
	float lat = rodBend.w * rodShape.y * pow( s, pw );
	float slope = rodBend.w * rodShape.y * pw * pow( max( s, 1e-4 ), pw - 1.0 ) / span;
	float drop = 0.5 * lat * lat / ( max( P.y - rodFit.x, 0.0 ) + 0.06 );
	P = P + rodBend.xyz * lat - vec3( 0.0, drop, 0.0 );
	Nn = normalize( Nn - vec3( 0.0, slope * dot( Nn, rodBend.xyz ), 0.0 ) );
`;

// a point of the rod (rod space, a Vector3) bent -> itself
export function bendPoint( P, rodFit, rodBend, rodShape ) {

	const s = Math.min( 1, Math.max( 0, ( P.y - rodFit.x ) / ( rodFit.y - rodFit.x ) ) ), lat = rodBend.w * rodShape.y * Math.pow( s, rodShape.x );
	const drop = 0.5 * lat * lat / ( Math.max( P.y - rodFit.x, 0 ) + 0.06 );
	P.x += rodBend.x * lat;
	P.y -= drop;
	P.z += rodBend.z * lat;
	return P;

}
