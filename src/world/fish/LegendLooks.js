// (M22) How each legend looks (game/Legends.js, docs/m22/legends.md): the one fish of its kind that's its own, drawn with the kind's own
// model, pattern and program. Each look is a row at the foot of the skins' table (FishMaterial.skinTable), and a fish says it's a legend
// by its seed: an ordinary one's is under 0.9, a legend's from there up, which row it is in what's over (seedOf). So the swimming fish,
// the one on the line, the card's and another player's are all the same fish, for one compare a pixel on every other.
//   tint    [ sRGB hex, how much of it ]: over its kind's own pattern, whose light and dark stay
//   fins    [ hex, how much ]
//   patch   [ hex, how much of it's covered ]: blotches, as a fish that's losing its colour, or keeping it, has them
//   spots   0..1: round dark spots beyond what its kind has
//   scars   0..1: old cuts across its flanks, healed pale
//   barnacles 0..1: on its head and back
//   hook    a hook rusted in the corner of its jaw, and a little of the line
//   tail, dorsal  0..1: how much of the tail's upper lobe, and of the fins on its back, is gone (a lobster's `tail`: one feeler)
//   bill    z (its model's, snout 0.5): the bill's broken off there
//   mask    0..1: a dark head      blind: its left eye clouded over      gloss: its roughness, times this
//   shine   times its kind's silver
// Pure (no three.js): the tests read it.
export const LOOKS = {
	silverside: { tint: [ 0xe8c860, 0.45 ], gloss: 0.7, shine: 1.2 },
	mullet: { tint: [ 0x4a5058, 0.55 ], tail: 0.45, scars: 0.7, fins: [ 0x26292c, 0.7 ] },
	whiteMullet: { tint: [ 0xf4f2ea, 0.85 ], fins: [ 0x15171a, 0.75 ], gloss: 0.8 },
	needlefish: { tint: [ 0x3f8f7c, 0.4 ], bill: 0.4, scars: 0.5 },
	sergeant: { tint: [ 0xe0a020, 0.3 ], patch: [ 0xf2efe6, 0.4 ], scars: 0.6, dorsal: 0.45 },
	grunt: { tint: [ 0xb06a2c, 0.5 ], barnacles: 0.3, scars: 0.8, fins: [ 0x5c3a1c, 0.6 ] },
	yellowtail: { tint: [ 0xf0a008, 0.8 ], fins: [ 0xffb400, 0.9 ], gloss: 0.8 },
	chromis: { tint: [ 0xf2f0ea, 0.88 ], fins: [ 0xdfe6f2, 0.8 ] },
	tang: { tint: [ 0xffc400, 0.96 ], fins: [ 0xffd000, 0.95 ] },
	wrasse: { tint: [ 0x8c1c18, 0.6 ], mask: 0.7, scars: 0.6, fins: [ 0x3c0c0c, 0.6 ] },
	parrot: { tint: [ 0xc0506a, 0.42 ], patch: [ 0x2f8f8a, 0.45 ], scars: 1, dorsal: 0.35 },
	angel: { tint: [ 0x1f3f9c, 0.55 ], fins: [ 0xf0b020, 0.7 ] },
	jack: { tint: [ 0x2c3034, 0.62 ], fins: [ 0xd8a818, 0.6 ], scars: 0.7, blind: true },
	barracuda: { tint: [ 0x9aa4ac, 0.3 ], hook: true, scars: 1, spots: 0.35, tail: 0.3 },
	grouper: { tint: [ 0xe2d3b4, 0.5 ], patch: [ 0x5a2c1c, 0.35 ], barnacles: 0.5 },
	redSnapper: { tint: [ 0xb8101c, 0.55 ], hook: true, scars: 0.5, dorsal: 0.3 },
	tuna: { tint: [ 0x101820, 0.5 ], fins: [ 0xf2c430, 0.85 ], scars: 0.6, shine: 1.2 },
	mahi: { tint: [ 0x2f62b8, 0.75 ], patch: [ 0xe8c030, 0.35 ], fins: [ 0x1c2f90, 0.7 ] },
	wahoo: { tint: [ 0x2a2450, 0.68 ], fins: [ 0x101030, 0.7 ], scars: 1, tail: 0.4, dorsal: 0.35 },
	yellowfin: { tint: [ 0xc89a30, 0.35 ], fins: [ 0xffd21e, 0.9 ], scars: 0.7, hook: true },
	bluefin: { tint: [ 0x5a6068, 0.45 ], scars: 1, barnacles: 0.35, tail: 0.25, hook: true },
	sailfish: { tint: [ 0x5a4a9c, 0.35 ], dorsal: 0.6, scars: 0.5 },
	whiteMarlin: { tint: [ 0xe6e8ea, 0.4 ], bill: 0.38, scars: 0.7 },
	blueMarlin: { tint: [ 0x0e1430, 0.62 ], scars: 1, hook: true, barnacles: 0.25 },
	swordfish: { tint: [ 0x8a6a50, 0.45 ], blind: true, scars: 0.8, dorsal: 0.3 },
	tarpon: { tint: [ 0xf0ead8, 0.5 ], scars: 0.5, shine: 1.25, gloss: 0.7, dorsal: 0.25 },
	blackGrouper: { tint: [ 0x1a1614, 0.72 ], barnacles: 0.9, scars: 0.8, mask: 0.4 },
	muttonSnapper: { tint: [ 0xe0607a, 0.6 ], fins: [ 0xd01c30, 0.7 ], gloss: 0.8 },
	lionfish: { tint: [ 0xf4eee6, 0.72 ], fins: [ 0xf8f2ec, 0.55 ] },
	silkSnapper: { tint: [ 0xf0a088, 0.5 ], fins: [ 0xffd040, 0.8 ], blind: true },
	cuberaSnapper: { tint: [ 0x3a2826, 0.65 ], hook: true, scars: 1, mask: 0.4 },
	graySnapper: { tint: [ 0x6c3020, 0.45 ], mask: 0.9, hook: true, tail: 0.25 },
	bonefish: { tint: [ 0xf6f4ee, 0.78 ], fins: [ 0xe8ecec, 0.7 ], shine: 1.2, scars: 0.3 },
	goliathGrouper: { tint: [ 0x8c8a6c, 0.45 ], barnacles: 1, hook: true, scars: 0.8, blind: true },
	pompano: { tint: [ 0xf0dc9c, 0.55 ], fins: [ 0xf0b428, 0.85 ], gloss: 0.6, shine: 1.3 },
	permit: { tint: [ 0x8a7a4a, 0.55 ], fins: [ 0x08090a, 0.95 ], mask: 0.45, scars: 0.5 },
	snook: { tint: [ 0xe0b840, 0.45 ], fins: [ 0xf4c018, 0.8 ], scars: 0.6, tail: 0.2 },
	redfish: { tint: [ 0xc05c24, 0.4 ], spots: 0.9, scars: 0.3 },
	trout: { tint: [ 0x7c6c94, 0.4 ], spots: 0.6, fins: [ 0xf0c040, 0.6 ] },
	lobster: { tint: [ 0x1c4c9a, 0.88 ], barnacles: 0.8, tail: 0.75 },
	goldenCrab: { tint: [ 0xf0e4d0, 0.75 ], barnacles: 0.7 },
};

const IDS = Object.keys( LOOKS );
// a legend's row of the table, from 1; 0 for a kind with none
export const lookIndex = ( species ) => IDS.indexOf( species ) + 1;
// the seed that says so: 0.9 and up, in steps a 32-bit float keeps past the pattern's number before it. ORDINARY: the most any other has
export const LEGEND_SEED = 0.9, LEGEND_STEPS = 1024, ORDINARY = 0.8999;
export const seedOf = ( species ) => LEGEND_SEED + ( lookIndex( species ) + 0.5 ) / LEGEND_STEPS;
// which row a seed is (the shader's own sum: test/legends.mjs): 0 none
export const rowOfSeed = ( s ) => ( s < LEGEND_SEED ? 0 : Math.floor( ( s - LEGEND_SEED ) * LEGEND_STEPS ) );

// the rows, 8 rgba texels each, as numbers (lin( hex ) -> { r, g, b }: the skins' own colours, linear)
export function lookRows( lin, rows = 8 ) {

	const out = new Float32Array( IDS.length * rows * 4 );
	IDS.forEach( ( id, i ) => {

		const K = LOOKS[ id ], rgb = ( c ) => ( c ? [ ...( ( q ) => [ q.r, q.g, q.b ] )( lin( c[ 0 ] ) ), c[ 1 ] ] : [ 0, 0, 0, 0 ] );
		[
			rgb( K.tint ),
			rgb( K.patch ),
			[ K.scars || 0, K.barnacles || 0, K.hook ? 1 : 0, K.spots || 0 ],
			[ K.tail || 0, K.dorsal || 0, K.bill || 0, K.mask || 0 ],
			rgb( K.fins ),
			[ K.gloss || 1, K.shine || 1, K.blind ? 1 : 0, 0 ],
		].forEach( ( r, k ) => out.set( r, ( i * rows + k ) * 4 ) );

	} );
	return out;

}
