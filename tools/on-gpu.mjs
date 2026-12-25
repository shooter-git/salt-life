// (M22) Any of the tools here on the machine's own graphics card, where they ask for SwiftShader (the CPU): loaded ahead of
// one, it puts ANGLE's EGL back end in place of SwiftShader's in every browser the tool starts.
//   node --import ./tools/on-gpu.mjs tools/lobster/look.mjs ...
// Many times quicker, for looking at things. Not for what's judged on the CPU: the checks, the ready times, script memory,
// and the programs built by ready all stay on SwiftShader. The game still takes a driven browser to draw on its CPU
// (App.cpuGL): ?gpupath in the page's address has it take the card's path too.
//   ON_GPU_ANGLE   another of ANGLE's back ends (vulkan)
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SPACES = process.env.ALL_THE_SPACES || fileURLToPath( new URL( '../../all-the-spaces', import.meta.url ) );
const { chromium } = await import( join( SPACES, 'node_modules/playwright/index.mjs' ) );
const launch = chromium.launch.bind( chromium );
chromium.launch = ( options = {} ) => launch( { ...options, args: [ ...( options.args || [] ).filter( ( a ) => ! /swiftshader/.test( a ) ), `--use-angle=${ process.env.ON_GPU_ANGLE || 'gl-egl' }`, '--ignore-gpu-blocklist', '--enable-gpu' ] } );
