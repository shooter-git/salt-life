import { unzlibSync } from 'fflate';

// (M22) A zlib stream undone by the browser's own code, not fflate's, where it has it (DecompressionStream): the island's was
// a second of the load on a laptop. bytes: the stream; size: what it comes to. The same bytes either way
export async function inflate( bytes, size ) {

	if ( typeof DecompressionStream === 'function' ) try {

		const out = new Uint8Array( size );
		const reader = new Blob( [ bytes ] ).stream().pipeThrough( new DecompressionStream( 'deflate' ) ).getReader();
		let at = 0;
		for ( ;; ) {

			const { done, value } = await reader.read();
			if ( done ) break;
			out.set( value, at );
			at += value.length;

		}

		if ( at === size ) return out;

	} catch ( e ) {

		console.warn( 'inflate: by fflate', e && e.message );

	}

	return unzlibSync( bytes, { out: new Uint8Array( size ) } );

}
