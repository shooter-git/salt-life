// (M22) Math.random from a seed, for `pnpm test`: loaded ahead of each test (run-tests.mjs), so a run's the same every time.
// Tests of what's left to chance (how many of 24 casts are taken) had real chances in them, and one in some hundreds of runs
// failed on nothing (test/sight-play.mjs, on a pull request that changed only docs). A test run by itself still has its own
// luck; this has it as pnpm test does:
//   node --import ./tools/seeded-random.mjs test/sight-play.mjs        (TEST_SEED: another run of luck; 1 without)
let s = ( Number( process.env.TEST_SEED ) || 1 ) >>> 0;
Math.random = () => {

	s = ( s + 0x6D2B79F5 ) >>> 0;
	let t = s;
	t = Math.imul( t ^ ( t >>> 15 ), t | 1 );
	t ^= t + Math.imul( t ^ ( t >>> 7 ), t | 61 );
	return ( ( t ^ ( t >>> 14 ) ) >>> 0 ) / 4294967296;

};
