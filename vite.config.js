import { defineConfig } from 'vite';

// eecircuit-engine embeds ngspice's WebAssembly as a data: URL. Artifact pages
// (and strict CSPs generally) block fetching data: URLs, so at build time we pull
// the binary out into assets/spice.wasm and point the engine at that file.
function externalSpiceWasm() {
  let wasm = null;
  return {
    name: 'external-spice-wasm',
    apply: 'build',
    transform(code, id) {
      if (!id.includes('eecircuit-engine')) return null;
      const re = /"data:application\/wasm;base64,([A-Za-z0-9+/=]+)"/g;
      let found = false;
      const out = code.replace(re, (_, b64) => {
        if (!wasm) wasm = Buffer.from(b64, 'base64');
        found = true;
        return '"spice.wasm"';
      });
      if (!found) this.error('eecircuit-engine: embedded wasm not found; check the package version');
      return { code: out, map: null };
    },
    generateBundle() {
      if (wasm) this.emitFile({ type: 'asset', fileName: 'assets/spice.wasm', source: wasm });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [externalSpiceWasm()],
  build: { chunkSizeWarningLimit: 30000, target: 'es2022' },
});
