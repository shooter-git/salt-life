// (M22) Every legend beside an ordinary one of its kind, as the catch card's studio draws them, on one sheet (docs/m22/legends.md):
//   node --import ./tools/on-gpu.mjs tools/fish-look/legends.mjs <out.png> [ kind ... ]   with the dev server on PORT (5206); LITE=1 the low tier's
import { FISH } from '../../src/game/FishTable.js';
import { LOOKS } from '../../src/world/fish/LegendLooks.js';
const { chromium } = await import( process.env.PLAYWRIGHT || '/home/shooter/Documents/Emmalee/all-the-spaces/node_modules/playwright/index.mjs' );

const PORT = process.env.PORT || 5206, [ out, ...want ] = process.argv.slice( 2 ), W = 460, H = 200;
const names = await import( '../../src/game/Legends.js' ).then( ( m ) => m.LEGENDS, () => ( {} ) );
const kinds = ( want.length ? want : Object.keys( LOOKS ) ).filter( ( k ) => FISH[ k ] );
const b = await chromium.launch( { args: [ '--use-angle=swiftshader' ] } ), page = await b.newPage( { viewport: { width: W, height: H } } );
page.on( 'console', ( m ) => m.type() === 'error' && console.log( m.text().slice( 0, 600 ) ) );
page.on( 'pageerror', ( e ) => console.log( String( e ).slice( 0, 400 ) ) );
const cells = [];
for ( const k of kinds ) for ( const legend of [ false, true ] ) {

	await page.goto( `http://127.0.0.1:${ PORT }/tools/fish-look/index.html?fish=${ FISH[ k ].model }&w=${ W }&h=${ H }&fill=${ FISH[ k ].model === 'goldenCrab' ? 0.34 : FISH[ k ].model === 'lobster' ? 0.7 : 0.9 }${ legend ? `&legend=${ k }` : '' }${ process.env.LITE ? '&lite=1' : '' }` );
	await page.waitForFunction( () => window.__done || document.querySelector( 'canvas' ) );
	await page.waitForTimeout( 60 );
	cells.push( `<figure><img src="data:image/png;base64,${ ( await page.screenshot() ).toString( 'base64' ) }"><figcaption>${ legend ? `<b>${ names[ k ]?.name || 'legend' }</b>` : FISH[ k ].name }</figcaption></figure>` );

}

await page.setViewportSize( { width: want.length ? W * 2 + 16 : W * 4 + 32, height: 400 } );
await page.setContent( `<style>body{margin:4px;background:#1b232b;font:14px sans-serif;color:#cfd8de;display:grid;grid-template-columns:repeat(${ want.length ? 2 : 4 },${ W }px);gap:4px}figure{margin:0;position:relative}img{display:block}figcaption{position:absolute;left:8px;top:6px}b{color:#ffd66e}</style>${ cells.join( '' ) }` );
await page.waitForTimeout( 300 );
await page.screenshot( { path: out, fullPage: true } );
await b.close();
