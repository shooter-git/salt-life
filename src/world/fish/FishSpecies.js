// Anatomy of the fish species, normalized to a total length of 1 (snout tip to the tip of the
// tail fin). The geometry (FishGeometry.js) and the skin shader (FishMaterial.js) read these.
//
//  pattern: skin pattern id in the shader (see PATTERN)
//  body: fraction of the total length up to the base of the tail fin
//  top / bot / wid: dorsal height, ventral depth and half width of the body over u (0 snout ..
//    1 base of the tail fin), [ u, value ] pairs
//  sec: cross-section exponent (2 ellipse, > 2 boxier, < 2 more pointed at back and belly)
//  mouth: { corner: u of the mouth corner, y: its height, tip: height of the lips at the snout,
//    protrude: how far the lower jaw reaches beyond the upper one, from: (M16) u of the lower jaw's tip on a
//    billfish, the upper jaw running on ahead of it as the bill: tip is then the lips' height there }
//  eye: { u, y, r }; opercle: u of the edge of the gill cover at mid-height
//  scales: scale size (0: none visible), scaleVis: how strongly they show
//  lateral: height fraction of the lateral line (0 mid-flank .. 1 back), arch: its rise at the front
//  dorsal / anal: fin segments { from, to, rays, spiny, h: [ [ t, height ], ... ] over the
//    segment, rake: [ first, last ] angle of the rays from the vertical (rad), notch: membrane
//    dip between the rays (fraction of the ray length) }
//  pectoral: { u, y, len, base, rays, shape ('rounded' | 'pointed' | 'falcate' | 'shark'), spread (out
//    from the flank, rad; [ first, last ] ray: a fan), notch (membrane dip between the ray tips; default
//    0.035) }. (Salt Life) 'shark': a stiff fin on a long base along the flank (base: its length in u),
//    the leading edge longest, swept back to a short trailing edge (round: a broad, rounded one)
//  pelvic: { u, len, rays; (M16) alpha: [ first, last ] ray's angle down from the body, taper, base: the
//    length of its root along the belly, in u, spread: long ribbons, a billfish's }
//  (M16) pectoral droop: held this far down from the flank (rad); a fin segment's fold: how far it's lowered
//    on a dead fish
//  caudal: { shape: 'forked' | 'lunate' | 'rounded' | 'truncate' | 'heterocercal', len, span, fork
//    (length of the middle rays relative to the lobes), rays }. (Salt Life) 'heterocercal': a shark's,
//    the long upper lobe swept up and back over a shorter lower one (lower: its height and lowerLen
//    its length, relative to the upper's)
//  finlets: { from, to, dorsal, ventral } (tunas)
//  iris: eye colour (sRGB hex); irid: iridescence (0 .. 1); metal: silvery guanine reflection
//  (Salt Life) scaleVis -1: a shark's skin, no gill cover (five gill slits instead: FishMaterial)

export const PATTERN = {
	silverside: 0, chromis: 1, grunt: 2, yellowtail: 3, tang: 4, sergeant: 5, wrasse: 6, parrot: 7,
	angel: 8, barracuda: 9, redSnapper: 10, grouper: 11, tuna: 12, mahi: 13, mullet: 14, needlefish: 15,
	jack: 16, tarpon: 17, stingray: 18, eagleRay: 19, turtle: 20,
	// (Salt Life) for the speargun: the spearfisher's fish of the reef
	hogfish: 21, blackGrouper: 22, muttonSnapper: 23, lionfish: 24,
	// (Salt Life) the flats, the piles and the deep ledges; the sharks; the spiny lobster
	bonefish: 25, goliathGrouper: 26, cuberaSnapper: 27, silkSnapper: 28, graySnapper: 29, whiteMullet: 30,
	reefShark: 31, blacktipShark: 32, nurseShark: 33, lobster: 34,
	// (M15) the surf's and the creeks': pompano, permit, snook
	pompano: 35, permit: 36, snook: 37,
	// (M16) the far water's and the flats': the wahoo, the billfish, the yellowfin, the redfish and the trout
	wahoo: 38, sailfish: 39, whiteMarlin: 40, blueMarlin: 41, swordfish: 42, yellowfin: 43, redfish: 44, trout: 45,
	// (M17) the flats': the lemon shark
	lemonShark: 46,
	// (M22) the giants': the bluefin (one of the big pelagics, though it's not beside the others here: FishMaterial's PELAGIC)
	bluefin: 47,
	// (M22) and the crab boat's golden crab, only ever seen out of the water
	goldenCrab: 48,
};

const spiny = ( from, to, rays, h, rake, notch = 0.16 ) => ( { from, to, rays, spiny: true, h, rake, notch } );
const soft = ( from, to, rays, h, rake, notch = 0.015 ) => ( { from, to, rays, spiny: false, h, rake, notch } );

export const SPECIES = {

	// Atlantic silverside / hardhead: slender, big-eyed, a silver band along the flank
	silverside: {
		pattern: PATTERN.silverside, body: 0.83, sec: 2.0,
		top: [ [ 0, 0.003 ], [ 0.03, 0.016 ], [ 0.1, 0.035 ], [ 0.25, 0.058 ], [ 0.45, 0.068 ], [ 0.65, 0.056 ], [ 0.85, 0.034 ], [ 1, 0.026 ] ],
		bot: [ [ 0, 0.003 ], [ 0.03, 0.014 ], [ 0.1, 0.032 ], [ 0.25, 0.055 ], [ 0.45, 0.064 ], [ 0.65, 0.05 ], [ 0.85, 0.03 ], [ 1, 0.024 ] ],
		wid: [ [ 0, 0.003 ], [ 0.05, 0.016 ], [ 0.2, 0.032 ], [ 0.4, 0.036 ], [ 0.7, 0.026 ], [ 1, 0.013 ] ],
		mouth: { corner: 0.07, y: 0.004, tip: 0.006, protrude: 0 },
		eye: { u: 0.1, y: 0.014, r: 0.03 }, opercle: 0.22,
		scales: 0.02, scaleVis: 0.35, lateral: 0.05, arch: 0.1,
		dorsal: [ spiny( 0.47, 0.53, 5, [ [ 0, 0.035 ], [ 1, 0.02 ] ], [ 0.5, 0.7 ], 0.125 ), soft( 0.63, 0.74, 9, [ [ 0, 0.04 ], [ 1, 0.02 ] ], [ 0.6, 0.9 ] ) ],
		anal: [ soft( 0.58, 0.78, 12, [ [ 0, 0.035 ], [ 1, 0.018 ] ], [ 0.6, 0.9 ] ) ],
		pectoral: { u: 0.2, y: 0.02, len: 0.1, base: 0.018, rays: 10, shape: 'pointed', spread: 0.4 },
		pelvic: { u: 0.45, len: 0.05, rays: 5 },
		caudal: { shape: 'forked', len: 0.17, span: 0.1, fork: 0.5, rays: 13 },
		iris: 0xd8d8c0, irid: 0.8, metal: 0.65,
	},

	// blue chromis: deep oval damselfish, deeply forked tail with long lobes
	chromis: {
		pattern: PATTERN.chromis, body: 0.76, sec: 2.1,
		top: [ [ 0, 0.005 ], [ 0.03, 0.03 ], [ 0.08, 0.07 ], [ 0.16, 0.12 ], [ 0.28, 0.158 ], [ 0.42, 0.168 ], [ 0.56, 0.153 ], [ 0.7, 0.118 ], [ 0.84, 0.074 ], [ 1, 0.05 ] ],
		bot: [ [ 0, 0.005 ], [ 0.03, 0.024 ], [ 0.08, 0.054 ], [ 0.16, 0.09 ], [ 0.28, 0.123 ], [ 0.42, 0.133 ], [ 0.56, 0.123 ], [ 0.7, 0.098 ], [ 0.84, 0.064 ], [ 1, 0.045 ] ],
		wid: [ [ 0, 0.005 ], [ 0.05, 0.03 ], [ 0.15, 0.05 ], [ 0.3, 0.058 ], [ 0.5, 0.053 ], [ 0.7, 0.04 ], [ 0.9, 0.024 ], [ 1, 0.02 ] ],
		mouth: { corner: 0.06, y: 0.0, tip: 0.004, protrude: 0 },
		eye: { u: 0.15, y: 0.05, r: 0.033 }, opercle: 0.27,
		scales: 0.028, scaleVis: 0.6, lateral: 0.55, arch: 0.15,
		dorsal: [ spiny( 0.3, 0.6, 12, [ [ 0, 0.05 ], [ 0.3, 0.075 ], [ 1, 0.07 ] ], [ 0.35, 0.5 ] ), soft( 0.6, 0.87, 11, [ [ 0, 0.08 ], [ 0.5, 0.085 ], [ 1, 0.035 ] ], [ 0.6, 1.1 ] ) ],
		anal: [ spiny( 0.56, 0.62, 2, [ [ 0, 0.04 ], [ 1, 0.06 ] ], [ 0.4, 0.5 ], 0.1 ), soft( 0.62, 0.86, 11, [ [ 0, 0.08 ], [ 0.4, 0.085 ], [ 1, 0.035 ] ], [ 0.6, 1.1 ] ) ],
		pectoral: { u: 0.3, y: - 0.01, len: 0.17, base: 0.035, rays: 17, shape: 'pointed', spread: 0.45 },
		pelvic: { u: 0.33, len: 0.12, rays: 6 },
		caudal: { shape: 'forked', len: 0.24, span: 0.19, fork: 0.35, rays: 17 },
		iris: 0x4a6a98, irid: 0.15, metal: 0.15,
	},

	// French / bluestriped grunts: robust, sloping head, forked tail
	grunt: {
		pattern: PATTERN.grunt, body: 0.81, sec: 2.2,
		top: [ [ 0, 0.005 ], [ 0.03, 0.026 ], [ 0.08, 0.055 ], [ 0.16, 0.093 ], [ 0.28, 0.13 ], [ 0.42, 0.143 ], [ 0.56, 0.135 ], [ 0.7, 0.105 ], [ 0.84, 0.068 ], [ 1, 0.048 ] ],
		bot: [ [ 0, 0.005 ], [ 0.03, 0.02 ], [ 0.08, 0.042 ], [ 0.16, 0.072 ], [ 0.28, 0.1 ], [ 0.42, 0.11 ], [ 0.56, 0.103 ], [ 0.7, 0.083 ], [ 0.84, 0.058 ], [ 1, 0.045 ] ],
		wid: [ [ 0, 0.005 ], [ 0.05, 0.028 ], [ 0.15, 0.05 ], [ 0.3, 0.06 ], [ 0.5, 0.056 ], [ 0.7, 0.042 ], [ 0.9, 0.026 ], [ 1, 0.021 ] ],
		mouth: { corner: 0.1, y: - 0.012, tip: - 0.006, protrude: 0 },
		eye: { u: 0.14, y: 0.048, r: 0.026 }, opercle: 0.28,
		scales: 0.02, scaleVis: 0.5, lateral: 0.45, arch: 0.15,
		dorsal: [ spiny( 0.31, 0.6, 12, [ [ 0, 0.05 ], [ 0.25, 0.085 ], [ 1, 0.045 ] ], [ 0.3, 0.55 ], 0.175 ), soft( 0.6, 0.84, 15, [ [ 0, 0.055 ], [ 0.5, 0.06 ], [ 1, 0.03 ] ], [ 0.6, 0.95 ] ) ],
		anal: [ spiny( 0.62, 0.67, 3, [ [ 0, 0.03 ], [ 1, 0.055 ] ], [ 0.4, 0.5 ], 0.1 ), soft( 0.67, 0.84, 8, [ [ 0, 0.065 ], [ 1, 0.03 ] ], [ 0.6, 0.9 ] ) ],
		pectoral: { u: 0.31, y: - 0.02, len: 0.16, base: 0.03, rays: 16, shape: 'pointed', spread: 0.4 },
		pelvic: { u: 0.34, len: 0.1, rays: 6 },
		caudal: { shape: 'forked', len: 0.19, span: 0.14, fork: 0.55, rays: 17 },
		iris: 0xc8a040, irid: 0.25, metal: 0.25,
	},

	// yellowtail snapper: slender, fusiform, very deeply forked tail
	yellowtail: {
		pattern: PATTERN.yellowtail, body: 0.77, sec: 2.1,
		top: [ [ 0, 0.004 ], [ 0.03, 0.02 ], [ 0.08, 0.045 ], [ 0.16, 0.074 ], [ 0.28, 0.099 ], [ 0.42, 0.108 ], [ 0.56, 0.099 ], [ 0.7, 0.077 ], [ 0.85, 0.051 ], [ 1, 0.037 ] ],
		bot: [ [ 0, 0.004 ], [ 0.03, 0.016 ], [ 0.08, 0.035 ], [ 0.16, 0.058 ], [ 0.28, 0.079 ], [ 0.42, 0.089 ], [ 0.56, 0.082 ], [ 0.7, 0.063 ], [ 0.85, 0.044 ], [ 1, 0.034 ] ],
		wid: [ [ 0, 0.004 ], [ 0.05, 0.02 ], [ 0.14, 0.036 ], [ 0.28, 0.047 ], [ 0.45, 0.047 ], [ 0.65, 0.038 ], [ 0.85, 0.026 ], [ 1, 0.017 ] ],
		mouth: { corner: 0.1, y: - 0.008, tip: - 0.003, protrude: 0.003 },
		eye: { u: 0.12, y: 0.038, r: 0.022 }, opercle: 0.26,
		scales: 0.016, scaleVis: 0.45, lateral: 0.42, arch: 0.12,
		dorsal: [ spiny( 0.33, 0.6, 10, [ [ 0, 0.04 ], [ 0.3, 0.06 ], [ 1, 0.04 ] ], [ 0.35, 0.55 ], 0.15 ), soft( 0.6, 0.83, 13, [ [ 0, 0.045 ], [ 1, 0.025 ] ], [ 0.6, 0.95 ] ) ],
		anal: [ spiny( 0.62, 0.66, 3, [ [ 0, 0.025 ], [ 1, 0.04 ] ], [ 0.4, 0.5 ], 0.1 ), soft( 0.66, 0.82, 9, [ [ 0, 0.05 ], [ 1, 0.025 ] ], [ 0.6, 0.9 ] ) ],
		pectoral: { u: 0.3, y: - 0.015, len: 0.15, base: 0.025, rays: 15, shape: 'pointed', spread: 0.4 },
		pelvic: { u: 0.34, len: 0.09, rays: 6 },
		caudal: { shape: 'forked', len: 0.23, span: 0.165, fork: 0.36, rays: 17 },
		iris: 0xd8a830, irid: 0.35, metal: 0.3,
	},

	// blue tang: disc-shaped surgeonfish, small mouth, long dorsal and anal fins, lunate tail
	tang: {
		pattern: PATTERN.tang, body: 0.8, sec: 2.0,
		top: [ [ 0, 0.006 ], [ 0.03, 0.04 ], [ 0.08, 0.1 ], [ 0.16, 0.16 ], [ 0.28, 0.21 ], [ 0.42, 0.232 ], [ 0.56, 0.22 ], [ 0.7, 0.17 ], [ 0.84, 0.095 ], [ 1, 0.042 ] ],
		bot: [ [ 0, 0.006 ], [ 0.03, 0.035 ], [ 0.08, 0.085 ], [ 0.16, 0.14 ], [ 0.28, 0.19 ], [ 0.42, 0.215 ], [ 0.56, 0.205 ], [ 0.7, 0.16 ], [ 0.84, 0.09 ], [ 1, 0.04 ] ],
		wid: [ [ 0, 0.005 ], [ 0.05, 0.025 ], [ 0.15, 0.04 ], [ 0.3, 0.046 ], [ 0.5, 0.043 ], [ 0.7, 0.033 ], [ 0.9, 0.02 ], [ 1, 0.015 ] ],
		mouth: { corner: 0.04, y: 0.006, tip: 0.006, protrude: 0 },
		eye: { u: 0.17, y: 0.085, r: 0.026 }, opercle: 0.27,
		scales: 0.0, scaleVis: 0.0, lateral: 0.75, arch: 0.1,
		dorsal: [ spiny( 0.22, 0.4, 9, [ [ 0, 0.04 ], [ 1, 0.07 ] ], [ 0.4, 0.5 ], 0.125 ), soft( 0.4, 0.9, 26, [ [ 0, 0.07 ], [ 0.6, 0.085 ], [ 1, 0.045 ] ], [ 0.55, 0.95 ] ) ],
		anal: [ spiny( 0.45, 0.52, 3, [ [ 0, 0.03 ], [ 1, 0.06 ] ], [ 0.4, 0.5 ], 0.1 ), soft( 0.52, 0.9, 24, [ [ 0, 0.07 ], [ 0.6, 0.08 ], [ 1, 0.045 ] ], [ 0.55, 0.95 ] ) ],
		pectoral: { u: 0.3, y: 0.0, len: 0.15, base: 0.03, rays: 16, shape: 'pointed', spread: 0.45 },
		pelvic: { u: 0.3, len: 0.07, rays: 5 },
		caudal: { shape: 'lunate', len: 0.2, span: 0.19, fork: 0.55, rays: 16 },
		iris: 0x2a3a78, irid: 0.1, metal: 0.05,
	},

	// sergeant major: deep damselfish, forked tail
	sergeant: {
		pattern: PATTERN.sergeant, body: 0.79, sec: 2.1,
		top: [ [ 0, 0.005 ], [ 0.03, 0.032 ], [ 0.08, 0.075 ], [ 0.16, 0.13 ], [ 0.28, 0.175 ], [ 0.42, 0.19 ], [ 0.56, 0.176 ], [ 0.7, 0.138 ], [ 0.84, 0.085 ], [ 1, 0.055 ] ],
		bot: [ [ 0, 0.005 ], [ 0.03, 0.026 ], [ 0.08, 0.06 ], [ 0.16, 0.103 ], [ 0.28, 0.143 ], [ 0.42, 0.155 ], [ 0.56, 0.143 ], [ 0.7, 0.113 ], [ 0.84, 0.073 ], [ 1, 0.05 ] ],
		wid: [ [ 0, 0.005 ], [ 0.05, 0.03 ], [ 0.15, 0.05 ], [ 0.3, 0.057 ], [ 0.5, 0.052 ], [ 0.7, 0.04 ], [ 0.9, 0.024 ], [ 1, 0.02 ] ],
		mouth: { corner: 0.06, y: - 0.004, tip: 0.0, protrude: 0 },
		eye: { u: 0.15, y: 0.055, r: 0.03 }, opercle: 0.28,
		scales: 0.026, scaleVis: 0.55, lateral: 0.6, arch: 0.15,
		dorsal: [ spiny( 0.3, 0.6, 13, [ [ 0, 0.05 ], [ 0.3, 0.07 ], [ 1, 0.065 ] ], [ 0.35, 0.5 ] ), soft( 0.6, 0.86, 13, [ [ 0, 0.075 ], [ 0.5, 0.08 ], [ 1, 0.035 ] ], [ 0.6, 1.0 ] ) ],
		anal: [ spiny( 0.56, 0.62, 2, [ [ 0, 0.04 ], [ 1, 0.06 ] ], [ 0.4, 0.5 ], 0.1 ), soft( 0.62, 0.85, 12, [ [ 0, 0.075 ], [ 0.5, 0.078 ], [ 1, 0.035 ] ], [ 0.6, 1.0 ] ) ],
		pectoral: { u: 0.3, y: - 0.01, len: 0.16, base: 0.035, rays: 18, shape: 'rounded', spread: 0.45 },
		pelvic: { u: 0.33, len: 0.11, rays: 6 },
		caudal: { shape: 'forked', len: 0.21, span: 0.17, fork: 0.6, rays: 17 },
		iris: 0xc0b060, irid: 0.1, metal: 0.15,
	},

	// bluehead wrasse: slender cigar shape, continuous low dorsal fin, truncate tail
	wrasse: {
		pattern: PATTERN.wrasse, body: 0.84, sec: 2.0,
		top: [ [ 0, 0.004 ], [ 0.03, 0.02 ], [ 0.08, 0.042 ], [ 0.18, 0.07 ], [ 0.32, 0.088 ], [ 0.5, 0.09 ], [ 0.68, 0.075 ], [ 0.85, 0.05 ], [ 1, 0.042 ] ],
		bot: [ [ 0, 0.004 ], [ 0.03, 0.018 ], [ 0.08, 0.038 ], [ 0.18, 0.063 ], [ 0.32, 0.08 ], [ 0.5, 0.082 ], [ 0.68, 0.068 ], [ 0.85, 0.046 ], [ 1, 0.04 ] ],
		wid: [ [ 0, 0.004 ], [ 0.05, 0.022 ], [ 0.15, 0.038 ], [ 0.3, 0.045 ], [ 0.5, 0.043 ], [ 0.7, 0.034 ], [ 0.9, 0.022 ], [ 1, 0.018 ] ],
		mouth: { corner: 0.07, y: - 0.004, tip: 0.0, protrude: 0 },
		eye: { u: 0.13, y: 0.03, r: 0.02 }, opercle: 0.25,
		scales: 0.02, scaleVis: 0.35, lateral: 0.55, arch: 0.25,
		dorsal: [ spiny( 0.28, 0.5, 8, [ [ 0, 0.03 ], [ 1, 0.035 ] ], [ 0.5, 0.6 ], 0.075 ), soft( 0.5, 0.85, 13, [ [ 0, 0.038 ], [ 1, 0.03 ] ], [ 0.6, 0.8 ] ) ],
		anal: [ soft( 0.56, 0.84, 14, [ [ 0, 0.03 ], [ 1, 0.028 ] ], [ 0.6, 0.8 ] ) ],
		pectoral: { u: 0.24, y: 0.0, len: 0.12, base: 0.024, rays: 13, shape: 'rounded', spread: 0.5 },
		pelvic: { u: 0.28, len: 0.06, rays: 5 },
		caudal: { shape: 'truncate', len: 0.16, span: 0.1, fork: 0.88, rays: 13 },
		iris: 0xd06a40, irid: 0.15, metal: 0.1,
	},

	// stoplight / queen parrotfish: robust, blunt beaked head, large scales, lunate tail
	parrot: {
		pattern: PATTERN.parrot, body: 0.82, sec: 2.2,
		top: [ [ 0, 0.012 ], [ 0.02, 0.035 ], [ 0.06, 0.068 ], [ 0.12, 0.098 ], [ 0.22, 0.128 ], [ 0.36, 0.143 ], [ 0.5, 0.14 ], [ 0.64, 0.118 ], [ 0.78, 0.088 ], [ 0.9, 0.066 ], [ 1, 0.058 ] ],
		bot: [ [ 0, 0.012 ], [ 0.02, 0.03 ], [ 0.06, 0.055 ], [ 0.12, 0.083 ], [ 0.22, 0.108 ], [ 0.36, 0.123 ], [ 0.5, 0.12 ], [ 0.64, 0.103 ], [ 0.78, 0.078 ], [ 0.9, 0.06 ], [ 1, 0.055 ] ],
		wid: [ [ 0, 0.01 ], [ 0.04, 0.038 ], [ 0.12, 0.062 ], [ 0.25, 0.077 ], [ 0.45, 0.075 ], [ 0.65, 0.06 ], [ 0.85, 0.04 ], [ 1, 0.029 ] ],
		mouth: { corner: 0.06, y: - 0.018, tip: - 0.012, protrude: 0 },
		eye: { u: 0.13, y: 0.052, r: 0.018 }, opercle: 0.27,
		scales: 0.034, scaleVis: 0.75, lateral: 0.55, arch: 0.3,
		dorsal: [ spiny( 0.28, 0.55, 9, [ [ 0, 0.035 ], [ 1, 0.04 ] ], [ 0.5, 0.6 ], 0.075 ), soft( 0.55, 0.84, 10, [ [ 0, 0.045 ], [ 1, 0.035 ] ], [ 0.6, 0.8 ] ) ],
		anal: [ spiny( 0.6, 0.64, 2, [ [ 0, 0.025 ], [ 1, 0.035 ] ], [ 0.5, 0.6 ], 0.075 ), soft( 0.64, 0.83, 9, [ [ 0, 0.04 ], [ 1, 0.032 ] ], [ 0.6, 0.8 ] ) ],
		pectoral: { u: 0.26, y: 0.0, len: 0.13, base: 0.03, rays: 13, shape: 'rounded', spread: 0.5 },
		pelvic: { u: 0.3, len: 0.07, rays: 5 },
		caudal: { shape: 'lunate', len: 0.18, span: 0.14, fork: 0.62, rays: 15 },
		iris: 0xd09030, irid: 0.1, metal: 0.05,
	},

	// French angelfish: tall disc, trailing dorsal and anal filaments, rounded tail
	angel: {
		pattern: PATTERN.angel, body: 0.82, sec: 2.0,
		top: [ [ 0, 0.006 ], [ 0.03, 0.045 ], [ 0.08, 0.11 ], [ 0.16, 0.18 ], [ 0.28, 0.24 ], [ 0.42, 0.262 ], [ 0.56, 0.25 ], [ 0.7, 0.205 ], [ 0.84, 0.13 ], [ 1, 0.06 ] ],
		bot: [ [ 0, 0.006 ], [ 0.03, 0.04 ], [ 0.08, 0.1 ], [ 0.16, 0.165 ], [ 0.28, 0.225 ], [ 0.42, 0.25 ], [ 0.56, 0.24 ], [ 0.7, 0.198 ], [ 0.84, 0.125 ], [ 1, 0.058 ] ],
		wid: [ [ 0, 0.005 ], [ 0.05, 0.025 ], [ 0.15, 0.04 ], [ 0.3, 0.046 ], [ 0.5, 0.043 ], [ 0.7, 0.034 ], [ 0.9, 0.02 ], [ 1, 0.016 ] ],
		mouth: { corner: 0.05, y: 0.004, tip: 0.006, protrude: 0 },
		eye: { u: 0.18, y: 0.075, r: 0.026 }, opercle: 0.3,
		scales: 0.03, scaleVis: 0.9, lateral: 0.7, arch: 0.1,
		dorsal: [ spiny( 0.34, 0.5, 9, [ [ 0, 0.035 ], [ 1, 0.07 ] ], [ 0.4, 0.55 ], 0.1 ), soft( 0.5, 0.95, 20, [ [ 0, 0.09 ], [ 0.7, 0.16 ], [ 0.85, 0.2 ], [ 1, 0.06 ] ], [ 0.7, 1.2 ] ) ],
		anal: [ spiny( 0.5, 0.58, 3, [ [ 0, 0.03 ], [ 1, 0.06 ] ], [ 0.4, 0.55 ], 0.1 ), soft( 0.58, 0.95, 18, [ [ 0, 0.09 ], [ 0.7, 0.15 ], [ 0.85, 0.19 ], [ 1, 0.06 ] ], [ 0.7, 1.2 ] ) ],
		pectoral: { u: 0.33, y: 0.0, len: 0.15, base: 0.035, rays: 18, shape: 'rounded', spread: 0.4 },
		pelvic: { u: 0.32, len: 0.14, rays: 6 },
		caudal: { shape: 'rounded', len: 0.18, span: 0.14, fork: 1, rays: 17 },
		iris: 0xd0a020, irid: 0.05, metal: 0.05,
	},

	// great barracuda: very elongate, pointed head with an underbite, two far-apart dorsal fins
	barracuda: {
		pattern: PATTERN.barracuda, body: 0.87, sec: 2.0,
		top: [ [ 0, 0.002 ], [ 0.03, 0.012 ], [ 0.08, 0.025 ], [ 0.16, 0.041 ], [ 0.28, 0.057 ], [ 0.42, 0.064 ], [ 0.58, 0.063 ], [ 0.72, 0.054 ], [ 0.85, 0.04 ], [ 0.95, 0.03 ], [ 1, 0.028 ] ],
		bot: [ [ 0, 0.002 ], [ 0.03, 0.014 ], [ 0.08, 0.028 ], [ 0.16, 0.044 ], [ 0.28, 0.057 ], [ 0.42, 0.063 ], [ 0.58, 0.061 ], [ 0.72, 0.051 ], [ 0.85, 0.038 ], [ 0.95, 0.028 ], [ 1, 0.026 ] ],
		wid: [ [ 0, 0.002 ], [ 0.04, 0.014 ], [ 0.12, 0.028 ], [ 0.25, 0.039 ], [ 0.45, 0.044 ], [ 0.65, 0.039 ], [ 0.85, 0.028 ], [ 1, 0.018 ] ],
		mouth: { corner: 0.14, y: - 0.006, tip: - 0.002, protrude: 0.012 },
		eye: { u: 0.12, y: 0.018, r: 0.012 }, opercle: 0.24,
		scales: 0.008, scaleVis: 0.25, lateral: 0.2, arch: 0.05,
		dorsal: [ spiny( 0.44, 0.5, 5, [ [ 0, 0.055 ], [ 1, 0.03 ] ], [ 0.35, 0.6 ], 0.1 ), soft( 0.74, 0.8, 9, [ [ 0, 0.05 ], [ 1, 0.02 ] ], [ 0.55, 0.9 ] ) ],
		anal: [ soft( 0.75, 0.81, 9, [ [ 0, 0.045 ], [ 1, 0.02 ] ], [ 0.55, 0.9 ] ) ],
		pectoral: { u: 0.3, y: - 0.015, len: 0.08, base: 0.016, rays: 12, shape: 'pointed', spread: 0.35 },
		pelvic: { u: 0.47, len: 0.05, rays: 6 },
		caudal: { shape: 'forked', len: 0.13, span: 0.1, fork: 0.55, rays: 17 },
		iris: 0xb8c0b0, irid: 0.5, metal: 0.55,
	},

	// red snapper: deep, pointed snout, big lips, slightly forked tail
	redSnapper: {
		pattern: PATTERN.redSnapper, body: 0.82, sec: 2.15,
		top: [ [ 0, 0.004 ], [ 0.02, 0.02 ], [ 0.06, 0.045 ], [ 0.12, 0.075 ], [ 0.2, 0.11 ], [ 0.3, 0.145 ], [ 0.42, 0.162 ], [ 0.55, 0.155 ], [ 0.68, 0.125 ], [ 0.8, 0.09 ], [ 0.9, 0.062 ], [ 1, 0.05 ] ],
		bot: [ [ 0, 0.004 ], [ 0.02, 0.018 ], [ 0.06, 0.035 ], [ 0.12, 0.06 ], [ 0.2, 0.09 ], [ 0.3, 0.115 ], [ 0.42, 0.132 ], [ 0.55, 0.128 ], [ 0.68, 0.1 ], [ 0.8, 0.07 ], [ 0.9, 0.054 ], [ 1, 0.048 ] ],
		wid: [ [ 0, 0.004 ], [ 0.03, 0.02 ], [ 0.1, 0.042 ], [ 0.2, 0.058 ], [ 0.35, 0.066 ], [ 0.5, 0.062 ], [ 0.65, 0.05 ], [ 0.8, 0.034 ], [ 0.92, 0.024 ], [ 1, 0.02 ] ],
		mouth: { corner: 0.11, y: - 0.012, tip: - 0.004, protrude: 0.004 },
		eye: { u: 0.135, y: 0.058, r: 0.022 }, opercle: 0.29,
		scales: 0.018, scaleVis: 0.7, lateral: 0.45, arch: 0.15,
		dorsal: [ spiny( 0.34, 0.62, 10, [ [ 0, 0.045 ], [ 0.3, 0.085 ], [ 1, 0.065 ] ], [ 0.3, 0.5 ], 0.175 ), soft( 0.62, 0.86, 14, [ [ 0, 0.075 ], [ 0.4, 0.078 ], [ 1, 0.035 ] ], [ 0.6, 0.95 ] ) ],
		anal: [ spiny( 0.64, 0.68, 3, [ [ 0, 0.03 ], [ 1, 0.05 ] ], [ 0.4, 0.5 ], 0.1 ), soft( 0.68, 0.84, 8, [ [ 0, 0.075 ], [ 1, 0.035 ] ], [ 0.6, 0.9 ] ) ],
		pectoral: { u: 0.34, y: - 0.02, len: 0.19, base: 0.034, rays: 16, shape: 'pointed', spread: 0.35 },
		pelvic: { u: 0.38, len: 0.11, rays: 6 },
		caudal: { shape: 'forked', len: 0.18, span: 0.13, fork: 0.78, rays: 17 },
		iris: 0xc83020, irid: 0.3, metal: 0.25,
	},

	// Nassau grouper: robust, big head and mouth, notched spiny dorsal, rounded tail
	grouper: {
		pattern: PATTERN.grouper, body: 0.84, sec: 2.2,
		top: [ [ 0, 0.006 ], [ 0.03, 0.03 ], [ 0.08, 0.06 ], [ 0.15, 0.094 ], [ 0.25, 0.128 ], [ 0.38, 0.148 ], [ 0.52, 0.146 ], [ 0.66, 0.126 ], [ 0.8, 0.094 ], [ 0.92, 0.07 ], [ 1, 0.06 ] ],
		bot: [ [ 0, 0.006 ], [ 0.03, 0.03 ], [ 0.08, 0.06 ], [ 0.15, 0.09 ], [ 0.25, 0.12 ], [ 0.38, 0.137 ], [ 0.52, 0.134 ], [ 0.66, 0.11 ], [ 0.8, 0.08 ], [ 0.92, 0.063 ], [ 1, 0.058 ] ],
		wid: [ [ 0, 0.006 ], [ 0.04, 0.035 ], [ 0.12, 0.064 ], [ 0.25, 0.079 ], [ 0.4, 0.081 ], [ 0.6, 0.07 ], [ 0.8, 0.05 ], [ 1, 0.03 ] ],
		mouth: { corner: 0.16, y: - 0.022, tip: - 0.01, protrude: 0.008 },
		eye: { u: 0.14, y: 0.07, r: 0.019 }, opercle: 0.33,
		scales: 0.011, scaleVis: 0.4, lateral: 0.55, arch: 0.2,
		dorsal: [ spiny( 0.3, 0.6, 11, [ [ 0, 0.04 ], [ 0.3, 0.07 ], [ 1, 0.055 ] ], [ 0.3, 0.45 ], 0.21 ), soft( 0.6, 0.85, 17, [ [ 0, 0.065 ], [ 0.5, 0.075 ], [ 1, 0.03 ] ], [ 0.55, 0.9 ] ) ],
		anal: [ spiny( 0.64, 0.68, 3, [ [ 0, 0.025 ], [ 1, 0.04 ] ], [ 0.4, 0.5 ], 0.125 ), soft( 0.68, 0.84, 8, [ [ 0, 0.065 ], [ 0.5, 0.07 ], [ 1, 0.035 ] ], [ 0.55, 0.9 ] ) ],
		pectoral: { u: 0.33, y: - 0.02, len: 0.16, base: 0.04, rays: 17, shape: 'rounded', spread: 0.4 },
		pelvic: { u: 0.35, len: 0.12, rays: 6 },
		caudal: { shape: 'rounded', len: 0.16, span: 0.11, fork: 1, rays: 15 },
		iris: 0x9a8a60, irid: 0.05, metal: 0.0,
	},

	// blackfin tuna: torpedo, narrow keeled tail stalk, finlets, sickle pectorals, lunate tail
	tuna: {
		pattern: PATTERN.tuna, body: 0.84, sec: 2.0,
		top: [ [ 0, 0.003 ], [ 0.03, 0.02 ], [ 0.08, 0.045 ], [ 0.15, 0.075 ], [ 0.26, 0.105 ], [ 0.38, 0.118 ], [ 0.5, 0.115 ], [ 0.62, 0.095 ], [ 0.74, 0.065 ], [ 0.86, 0.035 ], [ 0.95, 0.02 ], [ 1, 0.018 ] ],
		bot: [ [ 0, 0.003 ], [ 0.03, 0.018 ], [ 0.08, 0.04 ], [ 0.15, 0.065 ], [ 0.26, 0.092 ], [ 0.38, 0.105 ], [ 0.5, 0.102 ], [ 0.62, 0.085 ], [ 0.74, 0.058 ], [ 0.86, 0.032 ], [ 0.95, 0.018 ], [ 1, 0.016 ] ],
		wid: [ [ 0, 0.003 ], [ 0.04, 0.025 ], [ 0.12, 0.055 ], [ 0.25, 0.08 ], [ 0.4, 0.088 ], [ 0.55, 0.08 ], [ 0.7, 0.058 ], [ 0.85, 0.035 ], [ 0.95, 0.03 ], [ 1, 0.02 ] ],
		mouth: { corner: 0.085, y: - 0.008, tip: - 0.003, protrude: 0.003 },
		eye: { u: 0.1, y: 0.03, r: 0.022 }, opercle: 0.26,
		scales: 0.0, scaleVis: 0.0, lateral: 0.3, arch: 0.2,
		dorsal: [ spiny( 0.3, 0.47, 13, [ [ 0, 0.07 ], [ 0.3, 0.06 ], [ 1, 0.015 ] ], [ 0.45, 0.8 ], 0.1 ), soft( 0.52, 0.6, 12, [ [ 0, 0.1 ], [ 0.5, 0.05 ], [ 1, 0.015 ] ], [ 0.75, 1.1 ] ) ],
		anal: [ soft( 0.56, 0.63, 12, [ [ 0, 0.09 ], [ 0.5, 0.045 ], [ 1, 0.012 ] ], [ 0.75, 1.1 ] ) ],
		pectoral: { u: 0.3, y: 0.0, len: 0.2, base: 0.03, rays: 12, shape: 'falcate', spread: 0.3 },
		pelvic: { u: 0.32, len: 0.06, rays: 5 },
		caudal: { shape: 'lunate', len: 0.16, span: 0.25, fork: 0.25, rays: 19 },
		finlets: { from: 0.64, to: 0.95, dorsal: 8, ventral: 7 },
		iris: 0xc0a040, irid: 0.9, metal: 0.55,
	},

	// mahi-mahi (dolphinfish): blunt forehead, a dorsal fin along the whole back, forked tail
	mahi: {
		pattern: PATTERN.mahi, body: 0.83, sec: 2.0,
		top: [ [ 0, 0.016 ], [ 0.005, 0.075 ], [ 0.013, 0.12 ], [ 0.03, 0.148 ], [ 0.07, 0.16 ], [ 0.18, 0.154 ], [ 0.32, 0.134 ], [ 0.48, 0.112 ], [ 0.64, 0.088 ], [ 0.8, 0.06 ], [ 0.92, 0.036 ], [ 1, 0.026 ] ],
		bot: [ [ 0, 0.01 ], [ 0.03, 0.045 ], [ 0.08, 0.072 ], [ 0.15, 0.09 ], [ 0.3, 0.096 ], [ 0.45, 0.09 ], [ 0.6, 0.078 ], [ 0.75, 0.06 ], [ 0.9, 0.035 ], [ 1, 0.022 ] ],
		wid: [ [ 0, 0.008 ], [ 0.04, 0.034 ], [ 0.15, 0.05 ], [ 0.3, 0.052 ], [ 0.5, 0.045 ], [ 0.7, 0.035 ], [ 0.9, 0.02 ], [ 1, 0.015 ] ],
		mouth: { corner: 0.075, y: - 0.03, tip: - 0.02, protrude: 0.004 },
		eye: { u: 0.085, y: 0.012, r: 0.017 }, opercle: 0.22,
		scales: 0.007, scaleVis: 0.2, lateral: 0.25, arch: 0.25,
		dorsal: [ soft( 0.07, 0.97, 44, [ [ 0, 0.075 ], [ 0.08, 0.105 ], [ 0.3, 0.08 ], [ 0.8, 0.055 ], [ 1, 0.03 ] ], [ 0.35, 0.9 ] ) ],
		anal: [ soft( 0.5, 0.97, 24, [ [ 0, 0.055 ], [ 0.2, 0.06 ], [ 1, 0.03 ] ], [ 0.5, 0.9 ] ) ],
		pectoral: { u: 0.2, y: - 0.02, len: 0.11, base: 0.022, rays: 16, shape: 'pointed', spread: 0.4 },
		pelvic: { u: 0.22, len: 0.08, rays: 6 },
		caudal: { shape: 'forked', len: 0.17, span: 0.17, fork: 0.3, rays: 17 },
		iris: 0x8a8a50, irid: 0.6, metal: 0.25,
	},

	// striped mullet: robust, blunt head, small mouth, two widely spaced dorsal fins, forked tail
	mullet: {
		pattern: PATTERN.mullet, body: 0.82, sec: 2.15,
		top: [ [ 0, 0.008 ], [ 0.03, 0.03 ], [ 0.08, 0.055 ], [ 0.16, 0.08 ], [ 0.28, 0.1 ], [ 0.42, 0.107 ], [ 0.56, 0.1 ], [ 0.7, 0.082 ], [ 0.84, 0.058 ], [ 1, 0.044 ] ],
		bot: [ [ 0, 0.008 ], [ 0.03, 0.028 ], [ 0.08, 0.05 ], [ 0.16, 0.072 ], [ 0.28, 0.088 ], [ 0.42, 0.093 ], [ 0.56, 0.086 ], [ 0.7, 0.07 ], [ 0.84, 0.05 ], [ 1, 0.04 ] ],
		wid: [ [ 0, 0.008 ], [ 0.04, 0.036 ], [ 0.12, 0.06 ], [ 0.25, 0.072 ], [ 0.42, 0.072 ], [ 0.6, 0.06 ], [ 0.8, 0.04 ], [ 1, 0.024 ] ],
		mouth: { corner: 0.055, y: - 0.004, tip: 0.0, protrude: 0 },
		eye: { u: 0.1, y: 0.024, r: 0.02 }, opercle: 0.25,
		scales: 0.024, scaleVis: 0.6, lateral: 0.3, arch: 0.0,
		dorsal: [ spiny( 0.44, 0.52, 4, [ [ 0, 0.06 ], [ 1, 0.035 ] ], [ 0.35, 0.6 ], 0.125 ), soft( 0.66, 0.74, 9, [ [ 0, 0.06 ], [ 1, 0.025 ] ], [ 0.55, 0.9 ] ) ],
		anal: [ soft( 0.62, 0.72, 11, [ [ 0, 0.055 ], [ 1, 0.025 ] ], [ 0.55, 0.9 ] ) ],
		pectoral: { u: 0.27, y: 0.03, len: 0.13, base: 0.022, rays: 16, shape: 'pointed', spread: 0.45 },
		pelvic: { u: 0.4, len: 0.08, rays: 6 },
		caudal: { shape: 'forked', len: 0.18, span: 0.13, fork: 0.6, rays: 15 },
		iris: 0xc8b890, irid: 0.5, metal: 0.55,
	},

	// Atlantic needlefish / houndfish: long toothed beak, dorsal and anal fins far back
	needlefish: {
		pattern: PATTERN.needlefish, body: 0.9, sec: 2.0,
		top: [ [ 0, 0.0015 ], [ 0.1, 0.0035 ], [ 0.17, 0.007 ], [ 0.22, 0.017 ], [ 0.28, 0.026 ], [ 0.4, 0.032 ], [ 0.6, 0.034 ], [ 0.78, 0.03 ], [ 0.9, 0.02 ], [ 1, 0.014 ] ],
		bot: [ [ 0, 0.0015 ], [ 0.1, 0.0035 ], [ 0.17, 0.007 ], [ 0.22, 0.016 ], [ 0.28, 0.024 ], [ 0.4, 0.03 ], [ 0.6, 0.032 ], [ 0.78, 0.028 ], [ 0.9, 0.019 ], [ 1, 0.013 ] ],
		wid: [ [ 0, 0.0015 ], [ 0.1, 0.003 ], [ 0.18, 0.008 ], [ 0.24, 0.02 ], [ 0.4, 0.026 ], [ 0.7, 0.024 ], [ 0.9, 0.016 ], [ 1, 0.012 ] ],
		mouth: { corner: 0.2, y: 0.0, tip: 0.0, protrude: 0.006 },
		eye: { u: 0.235, y: 0.008, r: 0.012 }, opercle: 0.3,
		scales: 0.0, scaleVis: 0.0, lateral: - 0.7, arch: 0.0,
		dorsal: [ soft( 0.76, 0.9, 14, [ [ 0, 0.04 ], [ 0.2, 0.035 ], [ 1, 0.018 ] ], [ 0.6, 0.95 ] ) ],
		anal: [ soft( 0.73, 0.89, 18, [ [ 0, 0.04 ], [ 0.2, 0.035 ], [ 1, 0.018 ] ], [ 0.6, 0.95 ] ) ],
		pectoral: { u: 0.33, y: 0.006, len: 0.06, base: 0.01, rays: 12, shape: 'pointed', spread: 0.35 },
		pelvic: { u: 0.62, len: 0.04, rays: 6 },
		caudal: { shape: 'forked', len: 0.1, span: 0.06, fork: 0.75, rays: 15 },
		iris: 0xd0d8c8, irid: 0.6, metal: 0.55,
	},

	// bar jack: compressed, pointed snout, sickle pectorals, deeply forked tail
	jack: {
		// (Salt Life: a crevalle jack, as the catch table has it: deeper, with a blunt, steep head)
		pattern: PATTERN.jack, body: 0.78, sec: 2.0,
		top: [ [ 0, 0.005 ], [ 0.03, 0.034 ], [ 0.08, 0.074 ], [ 0.16, 0.112 ], [ 0.28, 0.137 ], [ 0.42, 0.142 ], [ 0.56, 0.124 ], [ 0.7, 0.088 ], [ 0.84, 0.045 ], [ 0.94, 0.024 ], [ 1, 0.02 ] ],
		bot: [ [ 0, 0.005 ], [ 0.03, 0.024 ], [ 0.08, 0.055 ], [ 0.16, 0.088 ], [ 0.28, 0.117 ], [ 0.42, 0.125 ], [ 0.56, 0.11 ], [ 0.7, 0.078 ], [ 0.84, 0.04 ], [ 0.94, 0.022 ], [ 1, 0.019 ] ],
		wid: [ [ 0, 0.004 ], [ 0.05, 0.022 ], [ 0.15, 0.04 ], [ 0.3, 0.048 ], [ 0.5, 0.044 ], [ 0.7, 0.032 ], [ 0.88, 0.02 ], [ 1, 0.016 ] ],
		mouth: { corner: 0.09, y: - 0.006, tip: - 0.002, protrude: 0.002 },
		eye: { u: 0.12, y: 0.03, r: 0.024 }, opercle: 0.26,
		scales: 0.008, scaleVis: 0.2, lateral: 0.35, arch: 0.45,
		dorsal: [ spiny( 0.34, 0.46, 8, [ [ 0, 0.045 ], [ 0.3, 0.05 ], [ 1, 0.02 ] ], [ 0.4, 0.7 ], 0.15 ), soft( 0.47, 0.84, 27, [ [ 0, 0.075 ], [ 0.15, 0.06 ], [ 1, 0.025 ] ], [ 0.55, 1.05 ] ) ],
		anal: [ spiny( 0.54, 0.57, 2, [ [ 0, 0.02 ], [ 1, 0.03 ] ], [ 0.5, 0.6 ], 0.15 ), soft( 0.58, 0.84, 24, [ [ 0, 0.065 ], [ 0.15, 0.05 ], [ 1, 0.022 ] ], [ 0.55, 1.05 ] ) ],
		pectoral: { u: 0.29, y: 0.0, len: 0.2, base: 0.024, rays: 19, shape: 'falcate', spread: 0.35 },
		pelvic: { u: 0.31, len: 0.07, rays: 6 },
		caudal: { shape: 'forked', len: 0.22, span: 0.19, fork: 0.25, rays: 17 },
		iris: 0xc8c0a0, irid: 0.7, metal: 0.5,
	},

	// tarpon: big silver scales, upturned mouth with the lower jaw jutting, dorsal filament
	tarpon: {
		pattern: PATTERN.tarpon, body: 0.8, sec: 2.05,
		top: [ [ 0, 0.004 ], [ 0.03, 0.02 ], [ 0.08, 0.045 ], [ 0.16, 0.075 ], [ 0.28, 0.1 ], [ 0.42, 0.11 ], [ 0.56, 0.102 ], [ 0.7, 0.08 ], [ 0.84, 0.052 ], [ 1, 0.036 ] ],
		bot: [ [ 0, 0.004 ], [ 0.03, 0.022 ], [ 0.08, 0.05 ], [ 0.16, 0.078 ], [ 0.28, 0.098 ], [ 0.42, 0.105 ], [ 0.56, 0.098 ], [ 0.7, 0.077 ], [ 0.84, 0.05 ], [ 1, 0.034 ] ],
		wid: [ [ 0, 0.004 ], [ 0.05, 0.025 ], [ 0.15, 0.044 ], [ 0.3, 0.052 ], [ 0.5, 0.05 ], [ 0.7, 0.04 ], [ 0.88, 0.026 ], [ 1, 0.018 ] ],
		mouth: { corner: 0.13, y: 0.004, tip: 0.018, protrude: 0.014 },
		eye: { u: 0.09, y: 0.028, r: 0.022 }, opercle: 0.22,
		scales: 0.05, scaleVis: 1.0, lateral: 0.05, arch: 0.05,
		dorsal: [ soft( 0.45, 0.56, 13, [ [ 0, 0.07 ], [ 0.6, 0.06 ], [ 0.93, 0.05 ], [ 1, 0.2 ] ], [ 0.45, 0.95 ] ) ],
		anal: [ soft( 0.64, 0.78, 20, [ [ 0, 0.07 ], [ 0.3, 0.05 ], [ 1, 0.02 ] ], [ 0.5, 0.95 ] ) ],
		pectoral: { u: 0.24, y: - 0.06, len: 0.13, base: 0.02, rays: 13, shape: 'pointed', spread: 0.5 },
		pelvic: { u: 0.43, len: 0.08, rays: 9 },
		caudal: { shape: 'forked', len: 0.2, span: 0.17, fork: 0.35, rays: 19 },
		iris: 0xc0c0b0, irid: 0.3, metal: 0.8,
	},

	// (Salt Life) hogfish: a big wrasse, deep and compressed, with a long pig's snout; the first three
	// dorsal spines long streamers, the soft dorsal, the anal fin and the tail's corners drawn out
	hogfish: {
		pattern: PATTERN.hogfish, body: 0.8, sec: 2.0,
		top: [ [ 0, 0.004 ], [ 0.03, 0.012 ], [ 0.08, 0.03 ], [ 0.13, 0.068 ], [ 0.2, 0.13 ], [ 0.28, 0.172 ], [ 0.38, 0.186 ], [ 0.5, 0.18 ], [ 0.62, 0.16 ], [ 0.74, 0.122 ], [ 0.87, 0.078 ], [ 1, 0.056 ] ],
		bot: [ [ 0, 0.004 ], [ 0.03, 0.011 ], [ 0.08, 0.026 ], [ 0.13, 0.05 ], [ 0.2, 0.088 ], [ 0.28, 0.12 ], [ 0.38, 0.136 ], [ 0.5, 0.134 ], [ 0.62, 0.12 ], [ 0.74, 0.098 ], [ 0.87, 0.066 ], [ 1, 0.052 ] ],
		wid: [ [ 0, 0.004 ], [ 0.05, 0.015 ], [ 0.14, 0.032 ], [ 0.28, 0.048 ], [ 0.45, 0.05 ], [ 0.65, 0.041 ], [ 0.85, 0.028 ], [ 1, 0.02 ] ],
		mouth: { corner: 0.055, y: - 0.008, tip: - 0.004, protrude: 0.003 },
		eye: { u: 0.16, y: 0.052, r: 0.017 }, opercle: 0.3,
		scales: 0.022, scaleVis: 0.55, lateral: 0.72, arch: 0.15,
		dorsal: [ spiny( 0.27, 0.31, 3, [ [ 0, 0.19 ], [ 0.5, 0.21 ], [ 1, 0.17 ] ], [ 0.35, 0.5 ], 0.72 ), spiny( 0.32, 0.55, 11, [ [ 0, 0.05 ], [ 1, 0.05 ] ], [ 0.5, 0.6 ], 0.1 ), soft( 0.55, 0.86, 11, [ [ 0, 0.06 ], [ 0.7, 0.085 ], [ 1, 0.11 ] ], [ 0.6, 1.0 ] ) ],
		anal: [ spiny( 0.58, 0.62, 3, [ [ 0, 0.03 ], [ 1, 0.045 ] ], [ 0.5, 0.6 ], 0.1 ), soft( 0.62, 0.85, 10, [ [ 0, 0.06 ], [ 0.7, 0.085 ], [ 1, 0.11 ] ], [ 0.6, 1.0 ] ) ],
		pectoral: { u: 0.31, y: 0.0, len: 0.13, base: 0.03, rays: 15, shape: 'rounded', spread: 0.45 },
		pelvic: { u: 0.34, len: 0.08, rays: 6 },
		caudal: { shape: 'lunate', len: 0.19, span: 0.16, fork: 0.7, rays: 14 },
		iris: 0xc87830, irid: 0.1, metal: 0.05,
	},

	// black grouper: longer and slimmer than the Nassau grouper, a big jaw, the tail squared off
	blackGrouper: {
		pattern: PATTERN.blackGrouper, body: 0.84, sec: 2.15,
		top: [ [ 0, 0.005 ], [ 0.03, 0.026 ], [ 0.08, 0.052 ], [ 0.15, 0.082 ], [ 0.25, 0.11 ], [ 0.38, 0.124 ], [ 0.52, 0.122 ], [ 0.66, 0.105 ], [ 0.8, 0.08 ], [ 0.92, 0.062 ], [ 1, 0.055 ] ],
		bot: [ [ 0, 0.005 ], [ 0.03, 0.028 ], [ 0.08, 0.055 ], [ 0.15, 0.082 ], [ 0.25, 0.105 ], [ 0.38, 0.116 ], [ 0.52, 0.112 ], [ 0.66, 0.094 ], [ 0.8, 0.07 ], [ 0.92, 0.056 ], [ 1, 0.052 ] ],
		wid: [ [ 0, 0.005 ], [ 0.04, 0.03 ], [ 0.12, 0.056 ], [ 0.25, 0.07 ], [ 0.4, 0.071 ], [ 0.6, 0.06 ], [ 0.8, 0.043 ], [ 1, 0.027 ] ],
		mouth: { corner: 0.155, y: - 0.02, tip: - 0.006, protrude: 0.01 },
		eye: { u: 0.13, y: 0.058, r: 0.016 }, opercle: 0.32,
		scales: 0.009, scaleVis: 0.35, lateral: 0.6, arch: 0.2,
		dorsal: [ spiny( 0.3, 0.58, 11, [ [ 0, 0.035 ], [ 0.25, 0.055 ], [ 1, 0.045 ] ], [ 0.3, 0.45 ], 0.2 ), soft( 0.58, 0.85, 16, [ [ 0, 0.055 ], [ 0.5, 0.065 ], [ 1, 0.03 ] ], [ 0.55, 0.9 ] ) ],
		anal: [ spiny( 0.65, 0.68, 3, [ [ 0, 0.022 ], [ 1, 0.035 ] ], [ 0.4, 0.5 ], 0.12 ), soft( 0.68, 0.84, 11, [ [ 0, 0.06 ], [ 0.5, 0.068 ], [ 1, 0.03 ] ], [ 0.55, 0.9 ] ) ],
		pectoral: { u: 0.33, y: - 0.02, len: 0.15, base: 0.036, rays: 17, shape: 'rounded', spread: 0.4 },
		pelvic: { u: 0.35, len: 0.11, rays: 6 },
		caudal: { shape: 'truncate', len: 0.15, span: 0.11, fork: 0.94, rays: 15 },
		iris: 0x8a7a50, irid: 0.05, metal: 0.0,
	},

	// mutton snapper: a snapper with a sloping head, a pointed anal fin and a lightly forked tail
	muttonSnapper: {
		pattern: PATTERN.muttonSnapper, body: 0.8, sec: 2.15,
		top: [ [ 0, 0.004 ], [ 0.02, 0.018 ], [ 0.06, 0.04 ], [ 0.12, 0.068 ], [ 0.2, 0.1 ], [ 0.3, 0.13 ], [ 0.42, 0.143 ], [ 0.55, 0.136 ], [ 0.68, 0.11 ], [ 0.8, 0.08 ], [ 0.9, 0.056 ], [ 1, 0.046 ] ],
		bot: [ [ 0, 0.004 ], [ 0.02, 0.016 ], [ 0.06, 0.032 ], [ 0.12, 0.055 ], [ 0.2, 0.08 ], [ 0.3, 0.102 ], [ 0.42, 0.115 ], [ 0.55, 0.112 ], [ 0.68, 0.088 ], [ 0.8, 0.063 ], [ 0.9, 0.049 ], [ 1, 0.044 ] ],
		wid: [ [ 0, 0.004 ], [ 0.03, 0.019 ], [ 0.1, 0.039 ], [ 0.2, 0.053 ], [ 0.35, 0.059 ], [ 0.5, 0.055 ], [ 0.65, 0.045 ], [ 0.8, 0.031 ], [ 0.92, 0.022 ], [ 1, 0.018 ] ],
		mouth: { corner: 0.11, y: - 0.012, tip: - 0.004, protrude: 0.004 },
		eye: { u: 0.14, y: 0.054, r: 0.02 }, opercle: 0.29,
		scales: 0.017, scaleVis: 0.6, lateral: 0.45, arch: 0.15,
		dorsal: [ spiny( 0.34, 0.6, 10, [ [ 0, 0.04 ], [ 0.3, 0.07 ], [ 1, 0.05 ] ], [ 0.3, 0.5 ], 0.17 ), soft( 0.6, 0.86, 14, [ [ 0, 0.06 ], [ 0.4, 0.065 ], [ 1, 0.03 ] ], [ 0.6, 0.95 ] ) ],
		anal: [ spiny( 0.64, 0.67, 3, [ [ 0, 0.03 ], [ 1, 0.05 ] ], [ 0.4, 0.5 ], 0.1 ), soft( 0.67, 0.83, 8, [ [ 0, 0.08 ], [ 0.3, 0.1 ], [ 1, 0.03 ] ], [ 0.65, 1.0 ] ) ],
		pectoral: { u: 0.33, y: - 0.02, len: 0.19, base: 0.032, rays: 16, shape: 'pointed', spread: 0.35 },
		pelvic: { u: 0.37, len: 0.1, rays: 6 },
		caudal: { shape: 'forked', len: 0.19, span: 0.135, fork: 0.72, rays: 17 },
		iris: 0xc84028, irid: 0.25, metal: 0.2,
	},

	// red lionfish: a stout body under a crest of long, separate venomous spines; the pectorals huge
	// fans reaching the tail; long pelvic fins; a rounded tail
	lionfish: {
		pattern: PATTERN.lionfish, body: 0.78, sec: 2.1,
		top: [ [ 0, 0.008 ], [ 0.03, 0.03 ], [ 0.08, 0.065 ], [ 0.16, 0.105 ], [ 0.26, 0.13 ], [ 0.38, 0.135 ], [ 0.52, 0.12 ], [ 0.66, 0.095 ], [ 0.8, 0.068 ], [ 0.92, 0.05 ], [ 1, 0.045 ] ],
		bot: [ [ 0, 0.008 ], [ 0.03, 0.03 ], [ 0.08, 0.058 ], [ 0.16, 0.088 ], [ 0.26, 0.105 ], [ 0.38, 0.108 ], [ 0.52, 0.098 ], [ 0.66, 0.08 ], [ 0.8, 0.058 ], [ 0.92, 0.046 ], [ 1, 0.042 ] ],
		wid: [ [ 0, 0.006 ], [ 0.04, 0.03 ], [ 0.12, 0.055 ], [ 0.25, 0.066 ], [ 0.4, 0.062 ], [ 0.6, 0.048 ], [ 0.8, 0.032 ], [ 1, 0.022 ] ],
		mouth: { corner: 0.1, y: - 0.006, tip: 0.0, protrude: 0.006 },
		eye: { u: 0.13, y: 0.062, r: 0.024 }, opercle: 0.3,
		scales: 0.01, scaleVis: 0.15, lateral: 0.6, arch: 0.15,
		dorsal: [ spiny( 0.2, 0.6, 13, [ [ 0, 0.25 ], [ 0.25, 0.33 ], [ 0.6, 0.29 ], [ 1, 0.13 ] ], [ 0.25, 0.75 ], 0.8 ), soft( 0.62, 0.86, 11, [ [ 0, 0.12 ], [ 0.5, 0.13 ], [ 1, 0.06 ] ], [ 0.6, 1.0 ] ) ],
		anal: [ spiny( 0.62, 0.66, 3, [ [ 0, 0.05 ], [ 1, 0.08 ] ], [ 0.5, 0.6 ], 0.3 ), soft( 0.66, 0.84, 7, [ [ 0, 0.12 ], [ 0.5, 0.13 ], [ 1, 0.06 ] ], [ 0.6, 1.0 ] ) ],
		pectoral: { u: 0.3, y: - 0.02, len: 0.42, base: 0.06, rays: 14, shape: 'rounded', spread: [ 1.3, 0.3 ], notch: 0.3 },
		pelvic: { u: 0.32, len: 0.2, rays: 6 },
		caudal: { shape: 'rounded', len: 0.2, span: 0.12, fork: 1, rays: 13 },
		iris: 0x9a2a1a, irid: 0.05, metal: 0.0,
	},

	// (Salt Life) bonefish: a silver torpedo, the conical snout overhanging a small mouth set low under
	// it, one dorsal fin at mid-back, a deeply forked tail
	bonefish: {
		pattern: PATTERN.bonefish, body: 0.8, sec: 2.0,
		top: [ [ 0, 0.004 ], [ 0.03, 0.016 ], [ 0.08, 0.036 ], [ 0.16, 0.06 ], [ 0.28, 0.084 ], [ 0.42, 0.095 ], [ 0.56, 0.088 ], [ 0.7, 0.068 ], [ 0.85, 0.045 ], [ 1, 0.034 ] ],
		bot: [ [ 0, 0.004 ], [ 0.03, 0.018 ], [ 0.08, 0.038 ], [ 0.16, 0.058 ], [ 0.28, 0.076 ], [ 0.42, 0.085 ], [ 0.56, 0.08 ], [ 0.7, 0.062 ], [ 0.85, 0.042 ], [ 1, 0.032 ] ],
		wid: [ [ 0, 0.004 ], [ 0.05, 0.022 ], [ 0.15, 0.042 ], [ 0.3, 0.055 ], [ 0.45, 0.058 ], [ 0.65, 0.046 ], [ 0.85, 0.03 ], [ 1, 0.018 ] ],
		mouth: { corner: 0.055, y: - 0.022, tip: - 0.004, protrude: - 0.012 },
		eye: { u: 0.1, y: 0.018, r: 0.019 }, opercle: 0.23,
		scales: 0.016, scaleVis: 0.45, lateral: 0.12, arch: 0.05,
		dorsal: [ soft( 0.36, 0.52, 16, [ [ 0, 0.085 ], [ 0.2, 0.08 ], [ 1, 0.02 ] ], [ 0.35, 0.9 ] ) ],
		anal: [ soft( 0.76, 0.84, 8, [ [ 0, 0.045 ], [ 1, 0.018 ] ], [ 0.55, 0.9 ] ) ],
		pectoral: { u: 0.27, y: - 0.045, len: 0.11, base: 0.018, rays: 16, shape: 'pointed', spread: 0.4 },
		pelvic: { u: 0.52, len: 0.07, rays: 9 },
		caudal: { shape: 'forked', len: 0.21, span: 0.15, fork: 0.32, rays: 19 },
		iris: 0xd8d0b0, irid: 0.55, metal: 0.65,
	},

	// goliath grouper: a huge, heavy grouper, the head broad and flat between small eyes, a low spiny
	// dorsal running into the soft one, broad rounded pectorals and tail
	goliathGrouper: {
		pattern: PATTERN.goliathGrouper, body: 0.83, sec: 2.3,
		top: [ [ 0, 0.008 ], [ 0.03, 0.035 ], [ 0.08, 0.07 ], [ 0.15, 0.105 ], [ 0.25, 0.138 ], [ 0.38, 0.156 ], [ 0.52, 0.158 ], [ 0.66, 0.14 ], [ 0.8, 0.105 ], [ 0.92, 0.078 ], [ 1, 0.07 ] ],
		bot: [ [ 0, 0.008 ], [ 0.03, 0.036 ], [ 0.08, 0.07 ], [ 0.15, 0.104 ], [ 0.25, 0.132 ], [ 0.38, 0.148 ], [ 0.52, 0.146 ], [ 0.66, 0.125 ], [ 0.8, 0.09 ], [ 0.92, 0.07 ], [ 1, 0.065 ] ],
		wid: [ [ 0, 0.008 ], [ 0.04, 0.045 ], [ 0.12, 0.08 ], [ 0.25, 0.098 ], [ 0.4, 0.1 ], [ 0.6, 0.086 ], [ 0.8, 0.06 ], [ 1, 0.034 ] ],
		mouth: { corner: 0.15, y: - 0.022, tip: - 0.008, protrude: 0.012 },
		eye: { u: 0.12, y: 0.062, r: 0.012 }, opercle: 0.31,
		scales: 0.008, scaleVis: 0.3, lateral: 0.6, arch: 0.2,
		dorsal: [ spiny( 0.3, 0.55, 11, [ [ 0, 0.03 ], [ 0.3, 0.045 ], [ 1, 0.04 ] ], [ 0.35, 0.5 ], 0.18 ), soft( 0.55, 0.86, 16, [ [ 0, 0.06 ], [ 0.5, 0.07 ], [ 1, 0.035 ] ], [ 0.55, 0.95 ] ) ],
		anal: [ spiny( 0.64, 0.67, 3, [ [ 0, 0.02 ], [ 1, 0.035 ] ], [ 0.4, 0.5 ], 0.12 ), soft( 0.67, 0.84, 8, [ [ 0, 0.065 ], [ 0.5, 0.072 ], [ 1, 0.035 ] ], [ 0.55, 0.9 ] ) ],
		pectoral: { u: 0.32, y: - 0.03, len: 0.17, base: 0.045, rays: 19, shape: 'rounded', spread: 0.45 },
		pelvic: { u: 0.34, len: 0.11, rays: 6 },
		caudal: { shape: 'rounded', len: 0.15, span: 0.12, fork: 1, rays: 15 },
		iris: 0x6a5a38, irid: 0.03, metal: 0.0,
	},

	// cubera snapper: the biggest of the snappers, heavy-bodied, thick-lipped, with a rounded anal fin
	cuberaSnapper: {
		pattern: PATTERN.cuberaSnapper, body: 0.81, sec: 2.2,
		top: [ [ 0, 0.005 ], [ 0.02, 0.022 ], [ 0.06, 0.048 ], [ 0.12, 0.08 ], [ 0.2, 0.11 ], [ 0.3, 0.13 ], [ 0.42, 0.138 ], [ 0.55, 0.132 ], [ 0.68, 0.108 ], [ 0.8, 0.08 ], [ 0.9, 0.06 ], [ 1, 0.052 ] ],
		bot: [ [ 0, 0.005 ], [ 0.02, 0.02 ], [ 0.06, 0.04 ], [ 0.12, 0.066 ], [ 0.2, 0.09 ], [ 0.3, 0.106 ], [ 0.42, 0.115 ], [ 0.55, 0.11 ], [ 0.68, 0.088 ], [ 0.8, 0.066 ], [ 0.9, 0.054 ], [ 1, 0.05 ] ],
		wid: [ [ 0, 0.005 ], [ 0.03, 0.024 ], [ 0.1, 0.048 ], [ 0.2, 0.064 ], [ 0.35, 0.072 ], [ 0.5, 0.068 ], [ 0.65, 0.055 ], [ 0.8, 0.038 ], [ 0.92, 0.026 ], [ 1, 0.022 ] ],
		mouth: { corner: 0.125, y: - 0.014, tip: - 0.004, protrude: 0.006 },
		eye: { u: 0.13, y: 0.056, r: 0.016 }, opercle: 0.3,
		scales: 0.014, scaleVis: 0.55, lateral: 0.45, arch: 0.15,
		dorsal: [ spiny( 0.33, 0.6, 10, [ [ 0, 0.04 ], [ 0.3, 0.075 ], [ 1, 0.055 ] ], [ 0.3, 0.5 ], 0.17 ), soft( 0.6, 0.85, 14, [ [ 0, 0.065 ], [ 0.4, 0.068 ], [ 1, 0.03 ] ], [ 0.6, 0.95 ] ) ],
		anal: [ spiny( 0.64, 0.67, 3, [ [ 0, 0.03 ], [ 1, 0.05 ] ], [ 0.4, 0.5 ], 0.1 ), soft( 0.67, 0.83, 8, [ [ 0, 0.07 ], [ 0.5, 0.075 ], [ 1, 0.045 ] ], [ 0.6, 0.85 ] ) ],
		pectoral: { u: 0.33, y: - 0.022, len: 0.16, base: 0.034, rays: 16, shape: 'pointed', spread: 0.38 },
		pelvic: { u: 0.37, len: 0.1, rays: 6 },
		caudal: { shape: 'forked', len: 0.18, span: 0.13, fork: 0.85, rays: 17 },
		iris: 0xa04030, irid: 0.15, metal: 0.1,
	},

	// silk snapper: a red snapper's shape, a little slimmer, with a big yellow eye
	silkSnapper: {
		pattern: PATTERN.silkSnapper, body: 0.81, sec: 2.15,
		top: [ [ 0, 0.004 ], [ 0.02, 0.019 ], [ 0.06, 0.042 ], [ 0.12, 0.07 ], [ 0.2, 0.1 ], [ 0.3, 0.13 ], [ 0.42, 0.145 ], [ 0.55, 0.138 ], [ 0.68, 0.112 ], [ 0.8, 0.082 ], [ 0.9, 0.058 ], [ 1, 0.047 ] ],
		bot: [ [ 0, 0.004 ], [ 0.02, 0.017 ], [ 0.06, 0.033 ], [ 0.12, 0.056 ], [ 0.2, 0.082 ], [ 0.3, 0.105 ], [ 0.42, 0.118 ], [ 0.55, 0.114 ], [ 0.68, 0.09 ], [ 0.8, 0.064 ], [ 0.9, 0.05 ], [ 1, 0.045 ] ],
		wid: [ [ 0, 0.004 ], [ 0.03, 0.019 ], [ 0.1, 0.04 ], [ 0.2, 0.054 ], [ 0.35, 0.061 ], [ 0.5, 0.057 ], [ 0.65, 0.046 ], [ 0.8, 0.032 ], [ 0.92, 0.022 ], [ 1, 0.019 ] ],
		mouth: { corner: 0.105, y: - 0.011, tip: - 0.004, protrude: 0.004 },
		eye: { u: 0.135, y: 0.052, r: 0.026 }, opercle: 0.29,
		scales: 0.017, scaleVis: 0.65, lateral: 0.45, arch: 0.15,
		dorsal: [ spiny( 0.34, 0.61, 10, [ [ 0, 0.04 ], [ 0.3, 0.075 ], [ 1, 0.058 ] ], [ 0.3, 0.5 ], 0.17 ), soft( 0.61, 0.86, 14, [ [ 0, 0.066 ], [ 0.4, 0.068 ], [ 1, 0.032 ] ], [ 0.6, 0.95 ] ) ],
		anal: [ spiny( 0.64, 0.68, 3, [ [ 0, 0.028 ], [ 1, 0.046 ] ], [ 0.4, 0.5 ], 0.1 ), soft( 0.68, 0.84, 8, [ [ 0, 0.07 ], [ 1, 0.032 ] ], [ 0.6, 0.9 ] ) ],
		pectoral: { u: 0.34, y: - 0.02, len: 0.19, base: 0.032, rays: 16, shape: 'pointed', spread: 0.35 },
		pelvic: { u: 0.38, len: 0.1, rays: 6 },
		caudal: { shape: 'forked', len: 0.19, span: 0.14, fork: 0.65, rays: 17 },
		iris: 0xf0c020, irid: 0.35, metal: 0.25,
	},

	// gray (mangrove) snapper: a slimmer, darker snapper with a pointed snout and two canines in front
	graySnapper: {
		pattern: PATTERN.graySnapper, body: 0.81, sec: 2.15,
		top: [ [ 0, 0.004 ], [ 0.02, 0.019 ], [ 0.06, 0.042 ], [ 0.12, 0.068 ], [ 0.2, 0.095 ], [ 0.3, 0.117 ], [ 0.42, 0.128 ], [ 0.55, 0.123 ], [ 0.68, 0.1 ], [ 0.8, 0.075 ], [ 0.9, 0.054 ], [ 1, 0.045 ] ],
		bot: [ [ 0, 0.004 ], [ 0.02, 0.017 ], [ 0.06, 0.033 ], [ 0.12, 0.054 ], [ 0.2, 0.077 ], [ 0.3, 0.095 ], [ 0.42, 0.105 ], [ 0.55, 0.101 ], [ 0.68, 0.081 ], [ 0.8, 0.06 ], [ 0.9, 0.047 ], [ 1, 0.043 ] ],
		wid: [ [ 0, 0.004 ], [ 0.03, 0.019 ], [ 0.1, 0.038 ], [ 0.2, 0.05 ], [ 0.35, 0.055 ], [ 0.5, 0.052 ], [ 0.65, 0.042 ], [ 0.8, 0.03 ], [ 0.92, 0.021 ], [ 1, 0.018 ] ],
		mouth: { corner: 0.11, y: - 0.01, tip: - 0.003, protrude: 0.005 },
		eye: { u: 0.13, y: 0.048, r: 0.019 }, opercle: 0.29,
		scales: 0.016, scaleVis: 0.6, lateral: 0.45, arch: 0.15,
		dorsal: [ spiny( 0.33, 0.6, 10, [ [ 0, 0.04 ], [ 0.3, 0.068 ], [ 1, 0.05 ] ], [ 0.3, 0.5 ], 0.17 ), soft( 0.6, 0.85, 14, [ [ 0, 0.058 ], [ 0.4, 0.06 ], [ 1, 0.028 ] ], [ 0.6, 0.95 ] ) ],
		anal: [ spiny( 0.63, 0.67, 3, [ [ 0, 0.028 ], [ 1, 0.045 ] ], [ 0.4, 0.5 ], 0.1 ), soft( 0.67, 0.83, 8, [ [ 0, 0.06 ], [ 0.4, 0.062 ], [ 1, 0.03 ] ], [ 0.6, 0.85 ] ) ],
		pectoral: { u: 0.33, y: - 0.02, len: 0.17, base: 0.03, rays: 16, shape: 'pointed', spread: 0.38 },
		pelvic: { u: 0.36, len: 0.1, rays: 6 },
		caudal: { shape: 'forked', len: 0.18, span: 0.13, fork: 0.8, rays: 17 },
		iris: 0xb04a28, irid: 0.2, metal: 0.15,
	},

	// white mullet: a slimmer, silverier mullet, the pectoral set high with a dark spot at its base
	whiteMullet: {
		pattern: PATTERN.whiteMullet, body: 0.82, sec: 2.1,
		top: [ [ 0, 0.007 ], [ 0.03, 0.026 ], [ 0.08, 0.048 ], [ 0.16, 0.07 ], [ 0.28, 0.088 ], [ 0.42, 0.094 ], [ 0.56, 0.088 ], [ 0.7, 0.072 ], [ 0.84, 0.052 ], [ 1, 0.04 ] ],
		bot: [ [ 0, 0.007 ], [ 0.03, 0.024 ], [ 0.08, 0.044 ], [ 0.16, 0.064 ], [ 0.28, 0.078 ], [ 0.42, 0.083 ], [ 0.56, 0.077 ], [ 0.7, 0.062 ], [ 0.84, 0.045 ], [ 1, 0.036 ] ],
		wid: [ [ 0, 0.007 ], [ 0.04, 0.03 ], [ 0.12, 0.05 ], [ 0.25, 0.06 ], [ 0.42, 0.06 ], [ 0.6, 0.05 ], [ 0.8, 0.034 ], [ 1, 0.02 ] ],
		mouth: { corner: 0.05, y: - 0.004, tip: 0.0, protrude: 0 },
		eye: { u: 0.1, y: 0.021, r: 0.021 }, opercle: 0.25,
		scales: 0.022, scaleVis: 0.55, lateral: 0.3, arch: 0.0,
		dorsal: [ spiny( 0.44, 0.52, 4, [ [ 0, 0.055 ], [ 1, 0.032 ] ], [ 0.35, 0.6 ], 0.125 ), soft( 0.66, 0.74, 9, [ [ 0, 0.056 ], [ 1, 0.024 ] ], [ 0.55, 0.9 ] ) ],
		anal: [ soft( 0.62, 0.72, 11, [ [ 0, 0.052 ], [ 1, 0.024 ] ], [ 0.55, 0.9 ] ) ],
		pectoral: { u: 0.27, y: 0.028, len: 0.13, base: 0.02, rays: 16, shape: 'pointed', spread: 0.45 },
		pelvic: { u: 0.4, len: 0.075, rays: 6 },
		caudal: { shape: 'forked', len: 0.18, span: 0.13, fork: 0.55, rays: 15 },
		iris: 0xd0c098, irid: 0.55, metal: 0.6,
	},

	// Caribbean reef shark: a grey torpedo with a short rounded snout, the big first dorsal over the
	// pectorals' trailing edge, a long upper tail lobe. No gill cover: five gill slits. (The dorsals are
	// listed second fin first, so the farthest level of detail keeps the first)
	reefShark: {
		pattern: PATTERN.reefShark, body: 0.74, sec: 2.0,
		top: [ [ 0, 0.004 ], [ 0.02, 0.018 ], [ 0.06, 0.038 ], [ 0.14, 0.06 ], [ 0.26, 0.078 ], [ 0.4, 0.086 ], [ 0.55, 0.08 ], [ 0.7, 0.06 ], [ 0.85, 0.036 ], [ 0.95, 0.022 ], [ 1, 0.018 ] ],
		bot: [ [ 0, 0.004 ], [ 0.02, 0.016 ], [ 0.06, 0.034 ], [ 0.14, 0.055 ], [ 0.26, 0.072 ], [ 0.4, 0.08 ], [ 0.55, 0.074 ], [ 0.7, 0.054 ], [ 0.85, 0.032 ], [ 0.95, 0.02 ], [ 1, 0.017 ] ],
		wid: [ [ 0, 0.004 ], [ 0.03, 0.022 ], [ 0.1, 0.05 ], [ 0.22, 0.068 ], [ 0.38, 0.074 ], [ 0.55, 0.066 ], [ 0.72, 0.046 ], [ 0.88, 0.026 ], [ 1, 0.016 ] ],
		mouth: { corner: 0.085, y: - 0.028, tip: - 0.012, protrude: - 0.012 },
		eye: { u: 0.08, y: 0.012, r: 0.009 }, opercle: 0.22,
		scales: 0, scaleVis: - 1, lateral: 0.35, arch: 0.05,
		dorsal: [ soft( 0.86, 0.9, 4, [ [ 0, 0.03 ], [ 1, 0.008 ] ], [ 0.7, 1.35 ], 0 ), spiny( 0.38, 0.52, 9, [ [ 0, 0.11 ], [ 0.35, 0.075 ], [ 1, 0.012 ] ], [ 0.6, 1.4 ], 0 ) ],
		anal: [ soft( 0.85, 0.9, 4, [ [ 0, 0.026 ], [ 1, 0.007 ] ], [ 0.7, 1.35 ], 0 ) ],
		pectoral: { u: 0.29, y: - 0.045, len: 0.17, base: 0.09, rays: 9, shape: 'shark', spread: [ 1.15, 0.3 ], notch: 0 },
		pelvic: { u: 0.64, len: 0.05, rays: 5 },
		caudal: { shape: 'heterocercal', len: 0.27, span: 0.16, fork: 0.22, lower: 0.55, lowerLen: 0.45, rays: 15 },
		iris: 0x4a5a40, irid: 0, metal: 0,
	},

	// blacktip shark: slimmer, the snout long and pointed, black tips on the fins
	blacktipShark: {
		pattern: PATTERN.blacktipShark, body: 0.75, sec: 2.0,
		top: [ [ 0, 0.003 ], [ 0.03, 0.014 ], [ 0.08, 0.03 ], [ 0.16, 0.05 ], [ 0.28, 0.068 ], [ 0.42, 0.076 ], [ 0.56, 0.07 ], [ 0.7, 0.052 ], [ 0.85, 0.031 ], [ 0.95, 0.019 ], [ 1, 0.016 ] ],
		bot: [ [ 0, 0.003 ], [ 0.03, 0.012 ], [ 0.08, 0.027 ], [ 0.16, 0.046 ], [ 0.28, 0.063 ], [ 0.42, 0.07 ], [ 0.56, 0.064 ], [ 0.7, 0.047 ], [ 0.85, 0.028 ], [ 0.95, 0.018 ], [ 1, 0.015 ] ],
		wid: [ [ 0, 0.003 ], [ 0.04, 0.018 ], [ 0.12, 0.042 ], [ 0.25, 0.058 ], [ 0.4, 0.064 ], [ 0.56, 0.057 ], [ 0.72, 0.04 ], [ 0.88, 0.023 ], [ 1, 0.014 ] ],
		mouth: { corner: 0.09, y: - 0.024, tip: - 0.01, protrude: - 0.014 },
		eye: { u: 0.085, y: 0.01, r: 0.008 }, opercle: 0.21,
		scales: 0, scaleVis: - 1, lateral: 0.35, arch: 0.05,
		dorsal: [ soft( 0.86, 0.9, 4, [ [ 0, 0.026 ], [ 1, 0.007 ] ], [ 0.7, 1.35 ], 0 ), spiny( 0.37, 0.5, 9, [ [ 0, 0.12 ], [ 0.35, 0.08 ], [ 1, 0.012 ] ], [ 0.55, 1.4 ], 0 ) ],
		anal: [ soft( 0.85, 0.9, 4, [ [ 0, 0.026 ], [ 1, 0.007 ] ], [ 0.7, 1.35 ], 0 ) ],
		pectoral: { u: 0.28, y: - 0.04, len: 0.18, base: 0.085, rays: 9, shape: 'shark', spread: [ 1.12, 0.28 ], notch: 0 },
		pelvic: { u: 0.63, len: 0.05, rays: 5 },
		caudal: { shape: 'heterocercal', len: 0.27, span: 0.17, fork: 0.22, lower: 0.6, lowerLen: 0.48, rays: 15 },
		iris: 0x5a6a50, irid: 0, metal: 0,
	},

	// nurse shark: a broad, flattened head with a small mouth at the front, two rounded dorsals of
	// about one size far back, broad rounded pectorals, a long tail with hardly a lower lobe
	nurseShark: {
		pattern: PATTERN.nurseShark, body: 0.72, sec: 2.4,
		top: [ [ 0, 0.008 ], [ 0.02, 0.022 ], [ 0.06, 0.038 ], [ 0.14, 0.055 ], [ 0.26, 0.068 ], [ 0.4, 0.074 ], [ 0.55, 0.068 ], [ 0.7, 0.052 ], [ 0.85, 0.034 ], [ 0.95, 0.024 ], [ 1, 0.02 ] ],
		bot: [ [ 0, 0.008 ], [ 0.02, 0.02 ], [ 0.06, 0.032 ], [ 0.14, 0.045 ], [ 0.26, 0.055 ], [ 0.4, 0.06 ], [ 0.55, 0.056 ], [ 0.7, 0.045 ], [ 0.85, 0.03 ], [ 0.95, 0.022 ], [ 1, 0.018 ] ],
		wid: [ [ 0, 0.01 ], [ 0.03, 0.04 ], [ 0.1, 0.066 ], [ 0.22, 0.08 ], [ 0.38, 0.082 ], [ 0.55, 0.07 ], [ 0.72, 0.05 ], [ 0.88, 0.03 ], [ 1, 0.02 ] ],
		mouth: { corner: 0.06, y: - 0.03, tip: - 0.02, protrude: - 0.006 },
		eye: { u: 0.08, y: 0.022, r: 0.006 }, opercle: 0.17,
		scales: 0, scaleVis: - 1, lateral: 0.3, arch: 0.05,
		dorsal: [ spiny( 0.61, 0.7, 7, [ [ 0, 0.075 ], [ 0.4, 0.07 ], [ 1, 0.012 ] ], [ 0.5, 1.3 ], 0 ), soft( 0.78, 0.86, 6, [ [ 0, 0.06 ], [ 0.4, 0.055 ], [ 1, 0.01 ] ], [ 0.5, 1.3 ], 0 ) ],
		anal: [ soft( 0.8, 0.87, 5, [ [ 0, 0.045 ], [ 1, 0.01 ] ], [ 0.6, 1.3 ], 0 ) ],
		pectoral: { u: 0.25, y: - 0.04, len: 0.15, base: 0.1, rays: 9, shape: 'shark', round: true, spread: [ 1.1, 0.45 ], notch: 0 },
		pelvic: { u: 0.56, len: 0.07, rays: 6 },
		caudal: { shape: 'heterocercal', len: 0.28, span: 0.07, fork: 0.32, lower: 0.35, lowerLen: 0.38, rays: 13 },
		iris: 0x6a5020, irid: 0, metal: 0,
	},

	// (M17) lemon shark: stocky, the snout short, broad and rounded (shorter than the mouth is wide: brevirostris), the
	// eyes small; the first dorsal set well back, behind the pectorals, and the second nearly as big as the first, over
	// the anal fin (the kind's mark: FLMNH); broad, sickle-shaped pectorals; a plain yellow-brown back over a pale
	// yellowish belly, no tips or markings. After photographs of them on the Bahamas' flats and over sand (Bimini's
	// nursery, Tiger Beach): docs/m17/sight.md. (Dorsals second fin first, as the others')
	lemonShark: {
		pattern: PATTERN.lemonShark, body: 0.74, sec: 2.05,
		top: [ [ 0, 0.008 ], [ 0.02, 0.024 ], [ 0.06, 0.044 ], [ 0.14, 0.064 ], [ 0.26, 0.08 ], [ 0.4, 0.087 ], [ 0.55, 0.082 ], [ 0.7, 0.064 ], [ 0.85, 0.04 ], [ 0.95, 0.025 ], [ 1, 0.02 ] ],
		bot: [ [ 0, 0.008 ], [ 0.02, 0.02 ], [ 0.06, 0.038 ], [ 0.14, 0.058 ], [ 0.26, 0.074 ], [ 0.4, 0.082 ], [ 0.55, 0.076 ], [ 0.7, 0.057 ], [ 0.85, 0.035 ], [ 0.95, 0.022 ], [ 1, 0.018 ] ],
		wid: [ [ 0, 0.01 ], [ 0.03, 0.034 ], [ 0.1, 0.058 ], [ 0.22, 0.072 ], [ 0.38, 0.077 ], [ 0.55, 0.069 ], [ 0.72, 0.049 ], [ 0.88, 0.028 ], [ 1, 0.018 ] ],
		mouth: { corner: 0.075, y: - 0.028, tip: - 0.016, protrude: - 0.008 },
		eye: { u: 0.075, y: 0.016, r: 0.0075 }, opercle: 0.2,
		scales: 0, scaleVis: - 1, lateral: 0.35, arch: 0.05,
		dorsal: [ soft( 0.76, 0.84, 7, [ [ 0, 0.082 ], [ 0.4, 0.06 ], [ 1, 0.012 ] ], [ 0.6, 1.35 ], 0 ), spiny( 0.41, 0.56, 9, [ [ 0, 0.132 ], [ 0.35, 0.088 ], [ 1, 0.012 ] ], [ 0.55, 1.35 ], 0 ) ],
		anal: [ soft( 0.76, 0.83, 6, [ [ 0, 0.07 ], [ 0.4, 0.05 ], [ 1, 0.01 ] ], [ 0.6, 1.35 ], 0 ) ],
		pectoral: { u: 0.27, y: - 0.048, len: 0.2, base: 0.1, rays: 9, shape: 'shark', spread: [ 1.12, 0.3 ], notch: 0 },
		pelvic: { u: 0.6, len: 0.06, rays: 5 },
		caudal: { shape: 'heterocercal', len: 0.25, span: 0.17, fork: 0.24, lower: 0.62, lowerLen: 0.5, rays: 15 },
		iris: 0x7a6a30, irid: 0, metal: 0,
	},

	// rays and the turtle: geometry from CreatureGeometry.js; these entries only feed the skin table
	stingray: { pattern: PATTERN.stingray, body: 1, eye: { u: 0.3, y: 0.05, r: 0.012 }, opercle: 0.4, mouth: { corner: 0.1, y: - 0.03, tip: - 0.03 }, lateral: 0, arch: 0, scales: 0, scaleVis: 0, iris: 0x606040, irid: 0, metal: 0 },
	eagleRay: { pattern: PATTERN.eagleRay, body: 1, eye: { u: 0.2, y: 0.05, r: 0.014 }, opercle: 0.3, mouth: { corner: 0.1, y: - 0.03, tip: - 0.03 }, lateral: 0, arch: 0, scales: 0, scaleVis: 0, iris: 0x404040, irid: 0, metal: 0 },
	turtle: { pattern: PATTERN.turtle, body: 1, eye: { u: 0.1, y: 0.04, r: 0.013 }, opercle: 0.2, mouth: { corner: 0.05, y: 0.0, tip: 0.0 }, lateral: 0, arch: 0, scales: 0, scaleVis: 0, iris: 0x302010, irid: 0, metal: 0 },
	// (M15) Florida pompano: a small jack of the surf, deep and compressed, the head blunt and rounded over a
	// small low mouth; short separate dorsal spines, the soft dorsal and the anal fin each with a high front
	// lobe; a slender tail stalk and a deeply forked tail
	pompano: {
		pattern: PATTERN.pompano, body: 0.76, sec: 2.0,
		top: [ [ 0, 0.006 ], [ 0.03, 0.045 ], [ 0.08, 0.092 ], [ 0.16, 0.138 ], [ 0.28, 0.168 ], [ 0.4, 0.175 ], [ 0.54, 0.152 ], [ 0.68, 0.106 ], [ 0.82, 0.052 ], [ 0.93, 0.023 ], [ 1, 0.018 ] ],
		bot: [ [ 0, 0.006 ], [ 0.03, 0.032 ], [ 0.08, 0.07 ], [ 0.16, 0.112 ], [ 0.28, 0.145 ], [ 0.42, 0.155 ], [ 0.56, 0.132 ], [ 0.7, 0.088 ], [ 0.84, 0.044 ], [ 0.94, 0.02 ], [ 1, 0.017 ] ],
		wid: [ [ 0, 0.004 ], [ 0.05, 0.022 ], [ 0.15, 0.04 ], [ 0.3, 0.047 ], [ 0.5, 0.043 ], [ 0.7, 0.031 ], [ 0.88, 0.017 ], [ 1, 0.014 ] ],
		mouth: { corner: 0.06, y: - 0.012, tip: - 0.008, protrude: 0 },
		eye: { u: 0.1, y: 0.042, r: 0.021 }, opercle: 0.24,
		scales: 0.006, scaleVis: 0.15, lateral: 0.35, arch: 0.3,
		dorsal: [ spiny( 0.32, 0.4, 6, [ [ 0, 0.028 ], [ 1, 0.02 ] ], [ 0.35, 0.6 ], 0.45 ), soft( 0.42, 0.82, 24, [ [ 0, 0.11 ], [ 0.12, 0.08 ], [ 0.35, 0.036 ], [ 1, 0.024 ] ], [ 0.55, 1.05 ] ) ],
		anal: [ spiny( 0.5, 0.53, 2, [ [ 0, 0.018 ], [ 1, 0.024 ] ], [ 0.5, 0.6 ], 0.3 ), soft( 0.53, 0.82, 22, [ [ 0, 0.1 ], [ 0.12, 0.07 ], [ 0.35, 0.03 ], [ 1, 0.022 ] ], [ 0.55, 1.05 ] ) ],
		pectoral: { u: 0.27, y: - 0.01, len: 0.15, base: 0.022, rays: 18, shape: 'pointed', spread: 0.35 },
		pelvic: { u: 0.3, len: 0.05, rays: 6 },
		caudal: { shape: 'forked', len: 0.24, span: 0.21, fork: 0.2, rays: 17 },
		iris: 0xc8c4a8, irid: 0.6, metal: 0.6,
	},

	// (M15) permit: the pompano's big cousin, deeper still, its soft dorsal and anal fins drawn out in tall
	// black sickles and its tail's long lobes dark
	permit: {
		pattern: PATTERN.permit, body: 0.74, sec: 2.0,
		top: [ [ 0, 0.006 ], [ 0.03, 0.05 ], [ 0.08, 0.11 ], [ 0.16, 0.168 ], [ 0.28, 0.203 ], [ 0.4, 0.21 ], [ 0.54, 0.18 ], [ 0.68, 0.12 ], [ 0.82, 0.055 ], [ 0.94, 0.024 ], [ 1, 0.019 ] ],
		bot: [ [ 0, 0.006 ], [ 0.03, 0.038 ], [ 0.08, 0.088 ], [ 0.16, 0.14 ], [ 0.28, 0.178 ], [ 0.42, 0.19 ], [ 0.56, 0.16 ], [ 0.7, 0.1 ], [ 0.84, 0.046 ], [ 0.94, 0.021 ], [ 1, 0.018 ] ],
		wid: [ [ 0, 0.004 ], [ 0.05, 0.02 ], [ 0.15, 0.036 ], [ 0.3, 0.042 ], [ 0.5, 0.038 ], [ 0.7, 0.028 ], [ 0.88, 0.016 ], [ 1, 0.013 ] ],
		mouth: { corner: 0.06, y: - 0.014, tip: - 0.009, protrude: 0 },
		eye: { u: 0.1, y: 0.05, r: 0.02 }, opercle: 0.24,
		scales: 0.006, scaleVis: 0.15, lateral: 0.35, arch: 0.35,
		dorsal: [ spiny( 0.3, 0.38, 6, [ [ 0, 0.03 ], [ 1, 0.022 ] ], [ 0.35, 0.6 ], 0.45 ), soft( 0.4, 0.8, 20, [ [ 0, 0.17 ], [ 0.1, 0.125 ], [ 0.3, 0.04 ], [ 1, 0.025 ] ], [ 0.6, 1.1 ] ) ],
		anal: [ spiny( 0.48, 0.51, 2, [ [ 0, 0.02 ], [ 1, 0.026 ] ], [ 0.5, 0.6 ], 0.3 ), soft( 0.51, 0.8, 18, [ [ 0, 0.155 ], [ 0.1, 0.11 ], [ 0.3, 0.035 ], [ 1, 0.022 ] ], [ 0.6, 1.1 ] ) ],
		pectoral: { u: 0.27, y: - 0.008, len: 0.16, base: 0.024, rays: 19, shape: 'pointed', spread: 0.35 },
		pelvic: { u: 0.3, len: 0.05, rays: 6 },
		caudal: { shape: 'forked', len: 0.26, span: 0.27, fork: 0.15, rays: 17 },
		iris: 0xb8b8a0, irid: 0.5, metal: 0.65,
	},

	// (M15) common snook: long and pike-like, the head's profile low and a little concave down to a long
	// snout with the lower jaw jutting past the upper; two separate dorsal fins; the black lateral line
	// running straight down the flank and on out through the tail
	snook: {
		pattern: PATTERN.snook, body: 0.8, sec: 2.05,
		top: [ [ 0, 0.003 ], [ 0.03, 0.011 ], [ 0.08, 0.025 ], [ 0.16, 0.05 ], [ 0.28, 0.077 ], [ 0.42, 0.09 ], [ 0.56, 0.088 ], [ 0.7, 0.07 ], [ 0.84, 0.05 ], [ 0.94, 0.04 ], [ 1, 0.037 ] ],
		bot: [ [ 0, 0.003 ], [ 0.03, 0.014 ], [ 0.08, 0.03 ], [ 0.16, 0.05 ], [ 0.28, 0.068 ], [ 0.42, 0.075 ], [ 0.56, 0.07 ], [ 0.7, 0.055 ], [ 0.84, 0.04 ], [ 0.94, 0.033 ], [ 1, 0.03 ] ],
		wid: [ [ 0, 0.003 ], [ 0.04, 0.016 ], [ 0.12, 0.03 ], [ 0.25, 0.042 ], [ 0.45, 0.046 ], [ 0.65, 0.04 ], [ 0.85, 0.028 ], [ 1, 0.02 ] ],
		mouth: { corner: 0.13, y: - 0.004, tip: 0.0, protrude: 0.012 },
		eye: { u: 0.1, y: 0.022, r: 0.016 }, opercle: 0.27,
		scales: 0.012, scaleVis: 0.45, lateral: 0.05, arch: 0.05,
		dorsal: [ spiny( 0.36, 0.5, 8, [ [ 0, 0.05 ], [ 0.25, 0.075 ], [ 1, 0.03 ] ], [ 0.3, 0.6 ], 0.18 ), soft( 0.56, 0.74, 10, [ [ 0, 0.06 ], [ 0.4, 0.055 ], [ 1, 0.03 ] ], [ 0.55, 0.9 ] ) ],
		anal: [ spiny( 0.66, 0.69, 3, [ [ 0, 0.025 ], [ 0.5, 0.05 ], [ 1, 0.04 ] ], [ 0.4, 0.5 ], 0.1 ), soft( 0.69, 0.78, 6, [ [ 0, 0.06 ], [ 1, 0.03 ] ], [ 0.55, 0.85 ] ) ],
		pectoral: { u: 0.29, y: - 0.025, len: 0.1, base: 0.018, rays: 15, shape: 'pointed', spread: 0.4 },
		pelvic: { u: 0.33, len: 0.08, rays: 6 },
		caudal: { shape: 'forked', len: 0.19, span: 0.15, fork: 0.5, rays: 17 },
		iris: 0xd0c070, irid: 0.3, metal: 0.45,
	},

	// (M16) The far water's fish, each shaped after photographs side by side (docs/m16/fish.md). Their tables' u
	// are of the body up to the tail's root, the fractions read off the photographs as fractions of the whole
	// fish's length.

	// wahoo: a long steel-blue spindle with a beak of a snout, a low first dorsal running a third of its length
	// from over the pectoral, a small second one, finlets to a narrow keeled tail stalk
	wahoo: {
		pattern: PATTERN.wahoo, body: 0.92, sec: 2.0,
		top: [ [ 0, 0.002 ], [ 0.033, 0.006 ], [ 0.1, 0.018 ], [ 0.185, 0.036 ], [ 0.27, 0.045 ], [ 0.41, 0.05 ], [ 0.54, 0.048 ], [ 0.71, 0.04 ], [ 0.87, 0.028 ], [ 0.98, 0.014 ], [ 1, 0.012 ] ],
		bot: [ [ 0, 0.002 ], [ 0.033, 0.007 ], [ 0.1, 0.02 ], [ 0.185, 0.04 ], [ 0.27, 0.05 ], [ 0.41, 0.054 ], [ 0.54, 0.05 ], [ 0.71, 0.04 ], [ 0.87, 0.026 ], [ 0.98, 0.012 ], [ 1, 0.01 ] ],
		wid: [ [ 0, 0.002 ], [ 0.055, 0.008 ], [ 0.13, 0.022 ], [ 0.27, 0.035 ], [ 0.43, 0.038 ], [ 0.65, 0.032 ], [ 0.87, 0.02 ], [ 0.96, 0.012 ], [ 0.985, 0.02 ], [ 1, 0.012 ] ],
		mouth: { corner: 0.08, y: - 0.006, tip: - 0.001, protrude: 0.004 },
		eye: { u: 0.103, y: 0.008, r: 0.0098 }, opercle: 0.185,
		scales: 0.004, scaleVis: 0.05, lateral: 0.3, arch: 0.3,
		dorsal: [ soft( 0.587, 0.652, 13, [ [ 0, 0.045 ], [ 0.4, 0.03 ], [ 1, 0.014 ] ], [ 0.7, 1.0 ] ), spiny( 0.255, 0.576, 25, [ [ 0, 0.034 ], [ 0.2, 0.034 ], [ 1, 0.02 ] ], [ 0.6, 0.85 ], 0.06 ) ],
		anal: [ soft( 0.614, 0.685, 13, [ [ 0, 0.04 ], [ 0.4, 0.026 ], [ 1, 0.012 ] ], [ 0.7, 1.0 ] ) ],
		pectoral: { u: 0.207, y: - 0.012, len: 0.06, base: 0.012, rays: 20, shape: 'pointed', spread: 0.3, fan: 0.5, droop: 0.1 },
		pelvic: { u: 0.27, len: 0.03, rays: 6 },
		caudal: { shape: 'lunate', len: 0.1, span: 0.125, fork: 0.25, sweep: 2.8, notch: 0.006, rays: 19 },
		finlets: { from: 0.67, to: 0.985, dorsal: 9, ventral: 9 },
		iris: 0x9a9a88, irid: 0.5, metal: 0.4,
	},

	// sailfish: the slenderest of them, the bill long and thin, its great dorsal fin the sail, dark and spotted,
	// highest behind its middle and falling away sharply; the belly fins two long ribbons
	sailfish: {
		pattern: PATTERN.sailfish, body: 0.865, sec: 2.0,
		top: [ [ 0, 0.0012 ], [ 0.08, 0.003 ], [ 0.162, 0.0055 ], [ 0.2, 0.0095 ], [ 0.237, 0.021 ], [ 0.27, 0.036 ], [ 0.312, 0.047 ], [ 0.382, 0.053 ], [ 0.486, 0.052 ], [ 0.636, 0.045 ], [ 0.786, 0.032 ], [ 0.9, 0.02 ], [ 0.983, 0.011 ], [ 1, 0.01 ] ],
		bot: [ [ 0, 0.0012 ], [ 0.08, 0.003 ], [ 0.162, 0.0055 ], [ 0.2, 0.014 ], [ 0.237, 0.03 ], [ 0.27, 0.045 ], [ 0.312, 0.056 ], [ 0.382, 0.061 ], [ 0.486, 0.06 ], [ 0.636, 0.048 ], [ 0.786, 0.033 ], [ 0.9, 0.019 ], [ 0.983, 0.011 ], [ 1, 0.01 ] ],
		wid: [ [ 0, 0.001 ], [ 0.162, 0.0055 ], [ 0.237, 0.02 ], [ 0.312, 0.036 ], [ 0.42, 0.042 ], [ 0.6, 0.036 ], [ 0.8, 0.024 ], [ 0.95, 0.012 ], [ 0.985, 0.017 ], [ 1, 0.011 ] ],
		mouth: { from: 0.162, corner: 0.217, y: - 0.011, tip: - 0.005, protrude: 0 },
		eye: { u: 0.237, y: 0.009, r: 0.0098 }, opercle: 0.298,
		scales: 0.005, scaleVis: 0.06, lateral: 0.15, arch: 0.1,
		dorsal: [ soft( 0.873, 0.925, 7, [ [ 0, 0.026 ], [ 1, 0.01 ] ], [ 0.7, 1.05 ] ), { ...soft( 0.318, 0.832, 44, [ [ 0, 0.09 ], [ 0.06, 0.15 ], [ 0.2, 0.165 ], [ 0.45, 0.185 ], [ 0.62, 0.205 ], [ 0.78, 0.175 ], [ 0.88, 0.1 ], [ 0.95, 0.04 ], [ 1, 0.02 ] ], [ 0.5, 0.18 ], 0.03 ), fold: 0.06, jag: 0.07 } ],
		anal: [ soft( 0.694, 0.752, 13, [ [ 0, 0.042 ], [ 0.25, 0.046 ], [ 1, 0.012 ] ], [ 0.65, 1.05 ] ), soft( 0.867, 0.925, 7, [ [ 0, 0.024 ], [ 1, 0.01 ] ], [ 0.7, 1.05 ] ) ],
		pectoral: { u: 0.3, y: - 0.03, len: 0.13, base: 0.016, rays: 19, shape: 'falcate', spread: 0.2, droop: 0.12, fan: 0.4 },
		pelvic: { u: 0.335, len: 0.19, rays: 2, alpha: [ - 0.5, - 0.535 ], taper: 0.1, base: 0.004, spread: 0.08 },
		caudal: { shape: 'lunate', len: 0.135, span: 0.145, fork: 0.17, sweep: 5, notch: 0.006, rays: 23 },
		iris: 0xa8a890, irid: 0.25, metal: 0.28,
	},

	// white marlin: slight, the tips of its dorsal, pectoral and anal fins rounded where the blue's are pointed,
	// the low dorsal spotted
	whiteMarlin: {
		pattern: PATTERN.whiteMarlin, body: 0.865, sec: 2.0,
		top: [ [ 0, 0.0014 ], [ 0.07, 0.0034 ], [ 0.142, 0.006 ], [ 0.175, 0.01 ], [ 0.22, 0.022 ], [ 0.266, 0.043 ], [ 0.312, 0.055 ], [ 0.382, 0.061 ], [ 0.486, 0.06 ], [ 0.636, 0.05 ], [ 0.786, 0.034 ], [ 0.9, 0.02 ], [ 0.983, 0.011 ], [ 1, 0.01 ] ],
		bot: [ [ 0, 0.0014 ], [ 0.07, 0.0034 ], [ 0.142, 0.006 ], [ 0.175, 0.015 ], [ 0.22, 0.032 ], [ 0.266, 0.05 ], [ 0.312, 0.062 ], [ 0.382, 0.069 ], [ 0.486, 0.068 ], [ 0.636, 0.054 ], [ 0.786, 0.035 ], [ 0.9, 0.019 ], [ 0.983, 0.011 ], [ 1, 0.01 ] ],
		wid: [ [ 0, 0.0012 ], [ 0.142, 0.006 ], [ 0.22, 0.02 ], [ 0.3, 0.038 ], [ 0.42, 0.045 ], [ 0.6, 0.04 ], [ 0.8, 0.026 ], [ 0.95, 0.013 ], [ 0.985, 0.018 ], [ 1, 0.012 ] ],
		mouth: { from: 0.142, corner: 0.2, y: - 0.012, tip: - 0.0055, protrude: 0 },
		eye: { u: 0.226, y: 0.01, r: 0.0098 }, opercle: 0.296,
		scales: 0.005, scaleVis: 0.06, lateral: 0.15, arch: 0.1,
		dorsal: [ soft( 0.84, 0.895, 8, [ [ 0, 0.028 ], [ 1, 0.012 ] ], [ 0.7, 1.05 ] ), soft( 0.385, 0.805, 30, [ [ 0, 0.034 ], [ 0.5, 0.027 ], [ 1, 0.016 ] ], [ 0.72, 0.95 ], 0.03 ), { ...soft( 0.318, 0.39, 14, [ [ 0, 0.09 ], [ 0.2, 0.122 ], [ 0.45, 0.112 ], [ 0.8, 0.06 ], [ 1, 0.04 ] ], [ 0.55, 0.7 ], 0.02 ), fold: 0.08 } ],
		anal: [ soft( 0.684, 0.75, 13, [ [ 0, 0.05 ], [ 0.3, 0.056 ], [ 0.6, 0.042 ], [ 1, 0.012 ] ], [ 0.6, 0.95 ] ), soft( 0.84, 0.895, 8, [ [ 0, 0.026 ], [ 1, 0.012 ] ], [ 0.7, 1.05 ] ) ],
		pectoral: { u: 0.298, y: - 0.033, len: 0.125, base: 0.018, rays: 19, shape: 'pointed', spread: 0.2, droop: 0.1, fan: 0.3 },
		pelvic: { u: 0.335, len: 0.135, rays: 2, alpha: [ - 0.52, - 0.56 ], taper: 0.1, base: 0.004, spread: 0.08 },
		caudal: { shape: 'lunate', len: 0.135, span: 0.14, fork: 0.18, sweep: 5, notch: 0.006, rays: 23 },
		iris: 0xa8a890, irid: 0.25, metal: 0.28,
	},

	// blue marlin: the great one: deep through the shoulders with a hump at the nape, its bill stout, the dorsal's
	// peak pointed and swept back and falling sharply to a low fin, the tail stalk slim and double-keeled
	blueMarlin: {
		pattern: PATTERN.blueMarlin, body: 0.865, sec: 2.05,
		top: [ [ 0, 0.0015 ], [ 0.069, 0.0038 ], [ 0.145, 0.0068 ], [ 0.173, 0.011 ], [ 0.22, 0.027 ], [ 0.266, 0.05 ], [ 0.312, 0.066 ], [ 0.382, 0.076 ], [ 0.486, 0.074 ], [ 0.636, 0.062 ], [ 0.786, 0.044 ], [ 0.9, 0.027 ], [ 0.983, 0.013 ], [ 1, 0.012 ] ],
		bot: [ [ 0, 0.0015 ], [ 0.069, 0.0038 ], [ 0.145, 0.0068 ], [ 0.173, 0.017 ], [ 0.22, 0.036 ], [ 0.266, 0.057 ], [ 0.312, 0.073 ], [ 0.382, 0.084 ], [ 0.486, 0.086 ], [ 0.636, 0.078 ], [ 0.786, 0.054 ], [ 0.9, 0.031 ], [ 0.983, 0.014 ], [ 1, 0.012 ] ],
		wid: [ [ 0, 0.0014 ], [ 0.145, 0.0075 ], [ 0.22, 0.024 ], [ 0.3, 0.045 ], [ 0.4, 0.056 ], [ 0.55, 0.054 ], [ 0.7, 0.042 ], [ 0.85, 0.026 ], [ 0.95, 0.016 ], [ 0.985, 0.022 ], [ 1, 0.014 ] ],
		mouth: { from: 0.145, corner: 0.214, y: - 0.014, tip: - 0.006, protrude: 0 },
		eye: { u: 0.237, y: 0.012, r: 0.0095 }, opercle: 0.3,
		scales: 0.005, scaleVis: 0.06, lateral: 0.15, arch: 0.1,
		dorsal: [ soft( 0.84, 0.89, 8, [ [ 0, 0.03 ], [ 1, 0.012 ] ], [ 0.7, 1.05 ] ), soft( 0.385, 0.775, 28, [ [ 0, 0.022 ], [ 0.5, 0.015 ], [ 1, 0.01 ] ], [ 0.72, 0.95 ], 0.03 ), { ...soft( 0.312, 0.39, 14, [ [ 0, 0.105 ], [ 0.14, 0.14 ], [ 0.42, 0.075 ], [ 1, 0.026 ] ], [ 0.5, 0.95 ], 0.02 ), fold: 0.08 } ],
		anal: [ soft( 0.676, 0.746, 13, [ [ 0, 0.055 ], [ 0.22, 0.062 ], [ 0.6, 0.03 ], [ 1, 0.012 ] ], [ 0.62, 1.05 ] ), soft( 0.834, 0.89, 8, [ [ 0, 0.028 ], [ 1, 0.012 ] ], [ 0.7, 1.05 ] ) ],
		pectoral: { u: 0.302, y: - 0.04, len: 0.15, base: 0.02, rays: 19, shape: 'falcate', spread: 0.22, droop: 0.1, fan: 0.4 },
		pelvic: { u: 0.335, len: 0.1, rays: 2, alpha: [ - 0.55, - 0.6 ], taper: 0.1, base: 0.004, spread: 0.08 },
		caudal: { shape: 'lunate', len: 0.135, span: 0.15, fork: 0.18, sweep: 5, notch: 0.006, rays: 23 },
		iris: 0xa8a890, irid: 0.25, metal: 0.28,
	},

	// swordfish: a third of it the sword, broad and flat where a marlin's bill is round; a huge eye; no scales and
	// no belly fins; a tall stiff crescent of a dorsal, the pectorals held down, the tail stalk with one great keel
	swordfish: {
		pattern: PATTERN.swordfish, body: 0.855, sec: 2.0,
		top: [ [ 0, 0.0012 ], [ 0.117, 0.002 ], [ 0.234, 0.0035 ], [ 0.316, 0.0055 ], [ 0.363, 0.014 ], [ 0.404, 0.032 ], [ 0.456, 0.056 ], [ 0.515, 0.072 ], [ 0.585, 0.078 ], [ 0.678, 0.072 ], [ 0.795, 0.05 ], [ 0.912, 0.028 ], [ 1, 0.012 ] ],
		bot: [ [ 0, 0.0012 ], [ 0.117, 0.002 ], [ 0.234, 0.0035 ], [ 0.316, 0.006 ], [ 0.34, 0.011 ], [ 0.386, 0.026 ], [ 0.456, 0.055 ], [ 0.515, 0.073 ], [ 0.585, 0.078 ], [ 0.678, 0.072 ], [ 0.795, 0.05 ], [ 0.912, 0.028 ], [ 1, 0.012 ] ],
		wid: [ [ 0, 0.002 ], [ 0.117, 0.006 ], [ 0.234, 0.01 ], [ 0.316, 0.016 ], [ 0.386, 0.026 ], [ 0.456, 0.046 ], [ 0.585, 0.062 ], [ 0.795, 0.04 ], [ 0.93, 0.02 ], [ 0.985, 0.032 ], [ 1, 0.016 ] ],
		mouth: { from: 0.316, corner: 0.39, y: - 0.014, tip: - 0.0055, protrude: 0 },
		eye: { u: 0.404, y: 0.012, r: 0.0165 }, opercle: 0.474,
		scales: 0.0, scaleVis: 0.0, lateral: 0.1, arch: 0.05,
		dorsal: [ soft( 0.915, 0.935, 4, [ [ 0, 0.014 ], [ 1, 0.006 ] ], [ 0.7, 1.05 ] ), { ...soft( 0.5, 0.6, 14, [ [ 0, 0.15 ], [ 0.1, 0.135 ], [ 0.25, 0.085 ], [ 0.5, 0.04 ], [ 1, 0.01 ] ], [ 0.72, 1.15 ], 0.012 ), fold: 0.05 } ],
		anal: [ soft( 0.76, 0.83, 12, [ [ 0, 0.1 ], [ 0.12, 0.085 ], [ 0.35, 0.04 ], [ 1, 0.008 ] ], [ 0.72, 1.15 ], 0.012 ), soft( 0.915, 0.935, 4, [ [ 0, 0.012 ], [ 1, 0.005 ] ], [ 0.7, 1.05 ] ) ],
		pectoral: { u: 0.48, y: - 0.055, len: 0.17, base: 0.03, rays: 18, shape: 'falcate', spread: 0.3, droop: 0.75, fan: 0.55 },
		caudal: { shape: 'lunate', len: 0.145, span: 0.115, fork: 0.25, sweep: 2.6, notch: 0.006, rays: 21 },
		iris: 0x3c5478, irid: 0.1, metal: 0.12,
	},

	// yellowfin tuna: deep and clean-lined, its second dorsal and anal fins long yellow scythes, a gold band along
	// the flank, yellow finlets edged black
	yellowfin: {
		pattern: PATTERN.yellowfin, body: 0.855, sec: 2.0,
		top: [ [ 0, 0.003 ], [ 0.023, 0.016 ], [ 0.07, 0.04 ], [ 0.14, 0.068 ], [ 0.234, 0.094 ], [ 0.35, 0.108 ], [ 0.444, 0.112 ], [ 0.585, 0.1 ], [ 0.725, 0.07 ], [ 0.865, 0.038 ], [ 0.96, 0.018 ], [ 1, 0.012 ] ],
		bot: [ [ 0, 0.003 ], [ 0.023, 0.014 ], [ 0.07, 0.034 ], [ 0.14, 0.062 ], [ 0.234, 0.09 ], [ 0.35, 0.108 ], [ 0.444, 0.115 ], [ 0.585, 0.1 ], [ 0.725, 0.068 ], [ 0.865, 0.035 ], [ 0.96, 0.017 ], [ 1, 0.011 ] ],
		wid: [ [ 0, 0.003 ], [ 0.058, 0.03 ], [ 0.14, 0.056 ], [ 0.29, 0.08 ], [ 0.444, 0.088 ], [ 0.64, 0.072 ], [ 0.82, 0.042 ], [ 0.95, 0.024 ], [ 0.98, 0.032 ], [ 1, 0.016 ] ],
		mouth: { corner: 0.075, y: - 0.009, tip: - 0.003, protrude: 0.003 },
		eye: { u: 0.08, y: 0.026, r: 0.0165 }, opercle: 0.22,
		scales: 0.0, scaleVis: 0.0, lateral: 0.3, arch: 0.2,
		dorsal: [ spiny( 0.327, 0.515, 13, [ [ 0, 0.07 ], [ 0.3, 0.06 ], [ 1, 0.015 ] ], [ 0.45, 0.8 ], 0.1 ), { ...soft( 0.538, 0.63, 14, [ [ 0, 0.17 ], [ 0.12, 0.115 ], [ 0.4, 0.04 ], [ 1, 0.015 ] ], [ 0.85, 1.15 ] ), fold: 0.08 } ],
		anal: [ { ...soft( 0.585, 0.665, 13, [ [ 0, 0.16 ], [ 0.12, 0.105 ], [ 0.4, 0.035 ], [ 1, 0.012 ] ], [ 0.85, 1.15 ] ), fold: 0.08 } ],
		pectoral: { u: 0.234, y: 0.0, len: 0.17, base: 0.024, rays: 12, shape: 'falcate', spread: 0.3, fan: 0.5, droop: 0.05 },
		pelvic: { u: 0.26, len: 0.055, rays: 5 },
		caudal: { shape: 'lunate', len: 0.145, span: 0.155, fork: 0.2, sweep: 3.2, notch: 0.006, rays: 19 },
		finlets: { from: 0.68, to: 0.96, dorsal: 8, ventral: 8 },
		iris: 0x8a8460, irid: 0.4, metal: 0.4,
	},

	// (M22) bluefin tuna: the great barrel of them, its head a quarter of it, deepest under the middle of the first dorsal and
	// tapering away from there, the eye small; the pectorals short (under 80% of the head: ICCAT's manual), the second dorsal
	// taller than the first and curved, but nothing like a yellowfin's scythes, a stout tail and a black keel each side of its stalk
	bluefin: {
		pattern: PATTERN.bluefin, body: 0.875, sec: 2.0,
		top: [ [ 0, 0.004 ], [ 0.012, 0.0129 ], [ 0.03, 0.0249 ], [ 0.055, 0.0393 ], [ 0.085, 0.0546 ], [ 0.12, 0.0704 ], [ 0.16, 0.0858 ], [ 0.205, 0.0998 ], [ 0.255, 0.1117 ], [ 0.31, 0.1187 ], [ 0.37, 0.1231 ], [ 0.43, 0.1226 ], [ 0.49, 0.1192 ], [ 0.55, 0.1126 ], [ 0.61, 0.1021 ], [ 0.67, 0.0881 ], [ 0.73, 0.0727 ], [ 0.79, 0.0562 ], [ 0.85, 0.0398 ], [ 0.9, 0.0267 ], [ 0.95, 0.0155 ], [ 1, 0.011 ] ],
		bot: [ [ 0, 0.004 ], [ 0.012, 0.0129 ], [ 0.03, 0.0249 ], [ 0.055, 0.0393 ], [ 0.085, 0.0547 ], [ 0.12, 0.0708 ], [ 0.16, 0.0873 ], [ 0.205, 0.1024 ], [ 0.255, 0.115 ], [ 0.31, 0.1223 ], [ 0.37, 0.1266 ], [ 0.43, 0.1258 ], [ 0.49, 0.1209 ], [ 0.55, 0.1129 ], [ 0.61, 0.1009 ], [ 0.67, 0.086 ], [ 0.73, 0.0698 ], [ 0.79, 0.0527 ], [ 0.85, 0.0368 ], [ 0.9, 0.0246 ], [ 0.95, 0.0145 ], [ 1, 0.0105 ] ],
		wid: [ [ 0, 0.004 ], [ 0.012, 0.0124 ], [ 0.03, 0.024 ], [ 0.055, 0.0362 ], [ 0.085, 0.0478 ], [ 0.12, 0.059 ], [ 0.16, 0.069 ], [ 0.205, 0.0774 ], [ 0.255, 0.0836 ], [ 0.31, 0.087 ], [ 0.37, 0.089 ], [ 0.43, 0.0881 ], [ 0.49, 0.0855 ], [ 0.55, 0.0806 ], [ 0.61, 0.0724 ], [ 0.67, 0.0634 ], [ 0.73, 0.053 ], [ 0.79, 0.0426 ], [ 0.85, 0.0318 ], [ 0.9, 0.0252 ], [ 0.93, 0.0274 ], [ 0.965, 0.033 ], [ 1, 0.017 ] ],
		mouth: { corner: 0.105, y: - 0.016, tip: - 0.004, protrude: 0.003 },
		eye: { u: 0.118, y: 0.015, r: 0.0125 }, opercle: 0.292,
		scales: 0.0, scaleVis: 0.0, lateral: 0.34, arch: 0.28,
		dorsal: [ spiny( 0.322, 0.565, 14, [ [ 0, 0.088 ], [ 0.12, 0.078 ], [ 0.4, 0.042 ], [ 1, 0.012 ] ], [ 0.35, 0.85 ], 0.1 ), { ...soft( 0.578, 0.668, 16, [ [ 0, 0.14 ], [ 0.08, 0.108 ], [ 0.22, 0.066 ], [ 0.5, 0.034 ], [ 1, 0.016 ] ], [ 0.8, 1.12 ] ), fold: 0.05 } ],
		anal: [ { ...soft( 0.635, 0.712, 15, [ [ 0, 0.125 ], [ 0.08, 0.095 ], [ 0.22, 0.058 ], [ 0.5, 0.03 ], [ 1, 0.013 ] ], [ 0.88, 1.15 ] ), fold: 0.05 } ],
		pectoral: { u: 0.315, y: 0.004, len: 0.15, base: 0.027, rays: 14, shape: 'falcate', spread: 0.3, fan: 0.75, droop: 0.08 },
		pelvic: { u: 0.33, len: 0.07, rays: 6 },
		caudal: { shape: 'lunate', len: 0.125, span: 0.16, fork: 0.35, sweep: 2.6, notch: 0.006, rays: 21 },
		finlets: { from: 0.7, to: 0.965, dorsal: 9, ventral: 8 },
		iris: 0xa8a27c, irid: 0.5, metal: 0.42,
	},

	// redfish (red drum): heavy-shouldered, its mouth set low under a blunt snout for rooting on the bottom, a
	// squared tail with the black spot at its root; big scales the colour of a new penny
	redfish: {
		pattern: PATTERN.redfish, body: 0.84, sec: 2.15,
		top: [ [ 0, 0.01 ], [ 0.02, 0.03 ], [ 0.06, 0.055 ], [ 0.12, 0.085 ], [ 0.2, 0.105 ], [ 0.3, 0.118 ], [ 0.42, 0.116 ], [ 0.56, 0.094 ], [ 0.7, 0.066 ], [ 0.84, 0.04 ], [ 0.94, 0.029 ], [ 1, 0.027 ] ],
		bot: [ [ 0, 0.008 ], [ 0.02, 0.03 ], [ 0.06, 0.055 ], [ 0.12, 0.085 ], [ 0.2, 0.105 ], [ 0.3, 0.116 ], [ 0.42, 0.112 ], [ 0.56, 0.094 ], [ 0.7, 0.066 ], [ 0.84, 0.038 ], [ 0.94, 0.027 ], [ 1, 0.025 ] ],
		wid: [ [ 0, 0.008 ], [ 0.05, 0.035 ], [ 0.15, 0.06 ], [ 0.3, 0.07 ], [ 0.5, 0.064 ], [ 0.7, 0.044 ], [ 0.9, 0.024 ], [ 1, 0.018 ] ],
		mouth: { corner: 0.1, y: - 0.028, tip: - 0.018, protrude: 0 },
		eye: { u: 0.085, y: 0.028, r: 0.016 }, opercle: 0.29,
		scales: 0.015, scaleVis: 0.55, lateral: 0.4, arch: 0.12,
		dorsal: [ spiny( 0.31, 0.52, 10, [ [ 0, 0.075 ], [ 0.25, 0.11 ], [ 1, 0.03 ] ], [ 0.3, 0.55 ], 0.16 ), soft( 0.53, 0.9, 24, [ [ 0, 0.06 ], [ 0.5, 0.065 ], [ 1, 0.03 ] ], [ 0.6, 0.95 ] ) ],
		anal: [ spiny( 0.7, 0.73, 2, [ [ 0, 0.025 ], [ 1, 0.04 ] ], [ 0.4, 0.5 ], 0.1 ), soft( 0.73, 0.84, 8, [ [ 0, 0.06 ], [ 0.4, 0.065 ], [ 1, 0.03 ] ], [ 0.55, 0.9 ] ) ],
		pectoral: { u: 0.31, y: - 0.03, len: 0.12, base: 0.03, rays: 17, shape: 'pointed', spread: 0.4 },
		pelvic: { u: 0.36, len: 0.1, rays: 6 },
		caudal: { shape: 'truncate', len: 0.16, span: 0.095, fork: 0.9, rays: 17 },
		iris: 0xc0a050, irid: 0.25, metal: 0.18,
	},

	// spotted seatrout: long and soft-bodied, the lower jaw jutting, round black spots over the back and on out
	// through the second dorsal and the tail
	trout: {
		pattern: PATTERN.trout, body: 0.83, sec: 2.05,
		top: [ [ 0, 0.006 ], [ 0.03, 0.024 ], [ 0.08, 0.05 ], [ 0.16, 0.072 ], [ 0.28, 0.09 ], [ 0.42, 0.096 ], [ 0.56, 0.088 ], [ 0.7, 0.066 ], [ 0.84, 0.042 ], [ 0.94, 0.031 ], [ 1, 0.029 ] ],
		bot: [ [ 0, 0.006 ], [ 0.03, 0.026 ], [ 0.08, 0.05 ], [ 0.16, 0.07 ], [ 0.28, 0.086 ], [ 0.42, 0.09 ], [ 0.56, 0.08 ], [ 0.7, 0.06 ], [ 0.84, 0.038 ], [ 0.94, 0.028 ], [ 1, 0.026 ] ],
		wid: [ [ 0, 0.004 ], [ 0.05, 0.022 ], [ 0.15, 0.038 ], [ 0.3, 0.046 ], [ 0.5, 0.043 ], [ 0.7, 0.034 ], [ 0.88, 0.022 ], [ 1, 0.018 ] ],
		mouth: { corner: 0.13, y: - 0.008, tip: 0.0, protrude: 0.008 },
		eye: { u: 0.11, y: 0.022, r: 0.016 }, opercle: 0.29,
		scales: 0.014, scaleVis: 0.45, lateral: 0.42, arch: 0.15,
		dorsal: [ spiny( 0.345, 0.5, 10, [ [ 0, 0.07 ], [ 0.2, 0.1 ], [ 1, 0.02 ] ], [ 0.3, 0.6 ], 0.16 ), soft( 0.53, 0.9, 26, [ [ 0, 0.055 ], [ 0.5, 0.055 ], [ 1, 0.03 ] ], [ 0.6, 0.95 ] ) ],
		anal: [ spiny( 0.74, 0.76, 2, [ [ 0, 0.02 ], [ 1, 0.03 ] ], [ 0.4, 0.5 ], 0.1 ), soft( 0.76, 0.85, 10, [ [ 0, 0.05 ], [ 1, 0.025 ] ], [ 0.55, 0.9 ] ) ],
		pectoral: { u: 0.3, y: - 0.022, len: 0.11, base: 0.024, rays: 16, shape: 'rounded', spread: 0.4 },
		pelvic: { u: 0.35, len: 0.1, rays: 6 },
		caudal: { shape: 'truncate', len: 0.17, span: 0.09, fork: 0.84, rays: 17 },
		iris: 0xd8a040, irid: 0.5, metal: 0.45,
	},

	// (Salt Life) the spiny lobster (creature: its geometry is CreatureGeometry.lobsterGeometry)
	lobster: { pattern: PATTERN.lobster, creature: 'lobster', body: 1, eye: { u: 0.03, y: 0.05, r: 0.012 }, opercle: 0.2, mouth: { corner: 0.05, y: 0.0, tip: 0.0 }, lateral: 0, arch: 0, scales: 0, scaleVis: - 1, iris: 0x101010, irid: 0, metal: 0 },
	// (M22) the golden crab (CreatureGeometry.crabGeometry: 1 its shell's width)
	goldenCrab: { pattern: PATTERN.goldenCrab, creature: 'crab', body: 1, eye: { u: 0.03, y: 0.05, r: 0.012 }, opercle: 0.2, mouth: { corner: 0.05, y: 0.0, tip: 0.0 }, lateral: 0, arch: 0, scales: 0, scaleVis: - 1, iris: 0x101010, irid: 0, metal: 0 },

};

// Skin colours (sRGB): back, flank, belly, fins, fin edges; the shader adds the species'
// markings (stripes, bars, spots) on top.
export const SKIN = {
	silverside: { back: 0x6d8a7a, flank: 0xc4ccce, belly: 0xe6eaea, fin: 0xa8b4ae, edge: 0x98a4a0, rough: 0.3 },
	chromis: { back: 0x173a78, flank: 0x2764b8, belly: 0x5588c4, fin: 0x2d62b0, edge: 0x0c1424, rough: 0.4 },
	grunt: { back: 0xa88a2c, flank: 0xdcbc3a, belly: 0xe6ddb0, fin: 0xd8ac30, edge: 0xc89a24, rough: 0.4 },
	yellowtail: { back: 0x566a92, flank: 0x9ea6be, belly: 0xefe6e4, fin: 0xdcc676, edge: 0xe2c040, rough: 0.35 },
	tang: { back: 0x12296c, flank: 0x2242a0, belly: 0x2a4aa8, fin: 0x243f96, edge: 0x6aa2dc, rough: 0.45 },
	sergeant: { back: 0xc4ac3c, flank: 0xc6cabc, belly: 0xe6e6dc, fin: 0xaaaa98, edge: 0x8a8a80, rough: 0.4 },
	wrasse: { back: 0xd4bc1e, flank: 0xe4cc3c, belly: 0xeeeed4, fin: 0xdcca96, edge: 0xc8b070, rough: 0.4 },
	parrot: { back: 0x1d6a4c, flank: 0x2e9a7a, belly: 0x6cbc9c, fin: 0x3c9a7a, edge: 0xcc7a5a, rough: 0.4 },
	angel: { back: 0x0e0e12, flank: 0x121216, belly: 0x16161a, fin: 0x0e0e12, edge: 0x2c2410, rough: 0.45 },
	barracuda: { back: 0x36464c, flank: 0xb4bcc0, belly: 0xe6eaec, fin: 0x5a6464, edge: 0x2c3434, rough: 0.3 },
	redSnapper: { back: 0xb83a3c, flank: 0xd86a6a, belly: 0xeeccc4, fin: 0xcc3c34, edge: 0xb82c24, rough: 0.33 },
	grouper: { back: 0x7a6248, flank: 0xb49c7c, belly: 0xd8ccb4, fin: 0x6e5a40, edge: 0x3c3024, rough: 0.4 },
	tuna: { back: 0x0e1628, flank: 0x66748a, belly: 0xd6dade, fin: 0x1e2630, edge: 0x161a22, rough: 0.28 },
	mahi: { back: 0x125c6a, flank: 0xcdb52a, belly: 0xefe29a, fin: 0x2c5c9c, edge: 0x1c4c9c, rough: 0.3 },
	mullet: { back: 0x485856, flank: 0xb4bcbe, belly: 0xe6eaea, fin: 0x848c8c, edge: 0x6c7474, rough: 0.33 },
	needlefish: { back: 0x36766c, flank: 0xb4cccc, belly: 0xeef2f2, fin: 0x76968e, edge: 0x46666c, rough: 0.3 },
	jack: { back: 0x4c6a68, flank: 0xc4c6b0, belly: 0xe8e0b4, fin: 0x9a967a, edge: 0x5a5a48, rough: 0.3 },
	tarpon: { back: 0x364c5c, flank: 0xd4dadc, belly: 0xeef0f2, fin: 0x86949c, edge: 0x4c565c, rough: 0.28 },
	stingray: { back: 0x6c604c, flank: 0x7a6c56, belly: 0xd8d6d0, fin: 0x4c4236, edge: 0x8a7c66, rough: 0.5 },
	eagleRay: { back: 0x14181e, flank: 0x1c2028, belly: 0xe0e2e2, fin: 0x101418, edge: 0x2a2e36, rough: 0.35 },
	turtle: { back: 0x3e3220, flank: 0x86683a, belly: 0xc8b884, fin: 0x4a4238, edge: 0x9a9280, rough: 0.45 },
	hogfish: { back: 0x9a5848, flank: 0xd09078, belly: 0xecd4c0, fin: 0xc8846c, edge: 0x8a4434, rough: 0.4 },
	blackGrouper: { back: 0x383a30, flank: 0x5a5a4a, belly: 0xa49e8c, fin: 0x34362e, edge: 0x141410, rough: 0.4 },
	muttonSnapper: { back: 0x6a7652, flank: 0xc89c84, belly: 0xf0d8d0, fin: 0xd0704c, edge: 0x8a3c2c, rough: 0.34 },
	lionfish: { back: 0xd8c4b4, flank: 0xeee0d2, belly: 0xf4ece4, fin: 0xe8d8c8, edge: 0x7a2418, rough: 0.45 },
	bonefish: { back: 0x5e7c7a, flank: 0xc8d0d2, belly: 0xeef0f0, fin: 0xa8b4b0, edge: 0x7a8a88, rough: 0.28 },
	goliathGrouper: { back: 0x5a5236, flank: 0x8a7e56, belly: 0xb8ad8a, fin: 0x5c5438, edge: 0x2e2a1c, rough: 0.45 },
	cuberaSnapper: { back: 0x4a3a36, flank: 0x7a5e56, belly: 0xb89a90, fin: 0x5a4642, edge: 0x2a2020, rough: 0.36 },
	silkSnapper: { back: 0xc0505a, flank: 0xe08a8c, belly: 0xf2d4d0, fin: 0xd88a6a, edge: 0xe0b030, rough: 0.33 },
	graySnapper: { back: 0x4a4a3c, flank: 0x8a8070, belly: 0xc8bcb0, fin: 0x7a5a48, edge: 0x2c2420, rough: 0.36 },
	whiteMullet: { back: 0x3e5a60, flank: 0xc0c8ca, belly: 0xeceeee, fin: 0x9aa4a6, edge: 0x5c6668, rough: 0.3 },
	reefShark: { back: 0x5e6460, flank: 0x8a8e88, belly: 0xe4e2da, fin: 0x5a605c, edge: 0x2c302e, rough: 0.55 },
	blacktipShark: { back: 0x6e6c60, flank: 0x9c9a8c, belly: 0xeeece4, fin: 0x6a685c, edge: 0x101010, rough: 0.55 },
	nurseShark: { back: 0x8a6a3a, flank: 0x9a7a48, belly: 0xc4a87a, fin: 0x86663a, edge: 0x6a5030, rough: 0.6 },
	lemonShark: { back: 0x7a6c46, flank: 0x9a8c5e, belly: 0xe2dbbd, fin: 0x786a44, edge: 0x5e5236, rough: 0.55 },
	lobster: { back: 0x8a4a2a, flank: 0xb8784a, belly: 0xd8c09a, fin: 0x6a4a5a, edge: 0xe0c070, rough: 0.4 },
	goldenCrab: { back: 0x9a5224, flank: 0xc98644, belly: 0xe2c698, fin: 0xb4703a, edge: 0xd29a5c, rough: 0.45 },
	pompano: { back: 0x56707e, flank: 0xd2d6d4, belly: 0xe6d488, fin: 0xb8a04a, edge: 0x5e6458, rough: 0.27 },
	permit: { back: 0x36424c, flank: 0xc6cac8, belly: 0xe2e0d6, fin: 0x2a2e32, edge: 0x101214, rough: 0.27 },
	snook: { back: 0x6a6a48, flank: 0xc4c4b2, belly: 0xe8e8e0, fin: 0xcfb452, edge: 0x4c4a36, rough: 0.32 },
	wahoo: { back: 0x12283e, flank: 0xa8b4bc, belly: 0xdce0e2, fin: 0x2a3e50, edge: 0x141c24, rough: 0.27 },
	sailfish: { back: 0x14264e, flank: 0xd0d6dc, belly: 0xf2f4f6, fin: 0x1e3a72, edge: 0x101c3c, rough: 0.3 },
	whiteMarlin: { back: 0x254c68, flank: 0xd0d8da, belly: 0xf4f6f6, fin: 0x2e506c, edge: 0x182a38, rough: 0.3 },
	blueMarlin: { back: 0x13264e, flank: 0xc8d0d8, belly: 0xf0f2f4, fin: 0x1e3058, edge: 0x101a34, rough: 0.3 },
	swordfish: { back: 0x1a2029, flank: 0x50586a, belly: 0xd0d0cc, fin: 0x30343e, edge: 0x101014, rough: 0.6 },
	yellowfin: { back: 0x0c1428, flank: 0x808c9c, belly: 0xe0e4e8, fin: 0xd8b028, edge: 0x7a6a20, rough: 0.27 },
	bluefin: { back: 0x0b1730, flank: 0x76828f, belly: 0xdadfe2, fin: 0x3a2a22, edge: 0x14110f, rough: 0.27 },
	redfish: { back: 0x6e4420, flank: 0xb4803c, belly: 0xece2d0, fin: 0x9a5420, edge: 0x4a2c18, rough: 0.36 },
	trout: { back: 0x5e5e50, flank: 0xb4b4ac, belly: 0xece8e0, fin: 0xc0aa60, edge: 0x6a6040, rough: 0.32 },
};
