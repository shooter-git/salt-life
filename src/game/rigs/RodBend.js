// (M22) The blank's curve, once for the graphics card and once for here (docs/m22/rod.md): the rod's vertex shader (FishingRod's
// createRodMaterial) bends every point of a rod by ROD_BEND, and bendPoint is the same line for line, for whatever's drawn from a
// rod (its line) and for the tests. Change one, change the other.
//   rodFit: x where the blank bends from, y its length; rodBend: xyz the way it's bent (rod space, across it), w how far (its
//   tip's deflection over rodShape.y); rodShape: x the curve's exponent (a fast action's high: only the tip bends)
//
// The blank leans over by turn * s^(p - 1), s of the way along it, and each point's where that leads from its root: so its length's
// its own however far it's bent (before M22 it was pushed aside and dropped by a guess, which drew it out by as much as a tenth with
// a big fish on), and what stands on it turns with it: the guides stay square to the blank, the line in them. Summed at Gauss' four
// points.
export const ROD_BEND = /* glsl */`
	float span = rodFit.y - rodFit.x;
	float s = clamp( ( P.y - rodFit.x ) / span, 0.0, 1.0 );
	float q = rodShape.x - 1.0;
	float lean = rodBend.w * rodShape.y * rodShape.x / span * pow( max( s, 1e-5 ), q );
	vec4 leans = lean * pow( vec4( 0.0694318442, 0.3300094782, 0.6699905218, 0.9305681558 ), vec4( q ) );
	vec4 parts = span * s * vec4( 0.1739274226, 0.3260725774, 0.3260725774, 0.1739274226 );
	float past = max( P.y - rodFit.y, 0.0 );
	float cl = cos( lean ); float sl = sin( lean );
	float across = dot( P.xz, rodBend.xz );
	P.xz += rodBend.xz * ( dot( parts, sin( leans ) ) + past * sl + across * ( cl - 1.0 ) );
	P.y = min( P.y, rodFit.x ) + dot( parts, cos( leans ) ) + past * cl - across * sl;
	float nAcross = dot( Nn.xz, rodBend.xz );
	Nn = normalize( vec3( Nn.xz + rodBend.xz * ( nAcross * ( cl - 1.0 ) + Nn.y * sl ), Nn.y * cl - nAcross * sl ).xzy );
`;
const AT = [ 0.0694318442, 0.3300094782, 0.6699905218, 0.9305681558 ], OF = [ 0.1739274226, 0.3260725774, 0.3260725774, 0.1739274226 ];

// a point of the rod (rod space, a Vector3) bent -> itself
export function bendPoint( P, rodFit, rodBend, rodShape ) {

	const span = rodFit.y - rodFit.x, s = Math.min( 1, Math.max( 0, ( P.y - rodFit.x ) / span ) ), q = rodShape.x - 1;
	const lean = rodBend.w * rodShape.y * rodShape.x / span * Math.pow( Math.max( s, 1e-5 ), q ), past = Math.max( P.y - rodFit.y, 0 );
	const c = Math.cos( lean ), n = Math.sin( lean ), across = P.x * rodBend.x + P.z * rodBend.z;
	let out = past * n + across * ( c - 1 ), y = Math.min( P.y, rodFit.x ) + past * c - across * n;
	for ( let i = 0; i < 4; i ++ ) {

		const l = lean * Math.pow( AT[ i ], q );
		out += span * s * OF[ i ] * Math.sin( l );
		y += span * s * OF[ i ] * Math.cos( l );

	}

	P.x += rodBend.x * out;
	P.z += rodBend.z * out;
	P.y = y;
	return P;

}
