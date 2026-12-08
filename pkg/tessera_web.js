/*! (c) 2026 Tessera. All rights reserved. Preview build: no copying, modification or reverse engineering. See NOTICE.txt. */
// Picks the viewer build: the light one where WebGPU really works, else the one with the WebGL2 fallback.
// `?backend=gl` forces the latter.
async function hasWebGPU() {
  if (new URLSearchParams(location.search).get('backend') === 'gl') {
    // the full build would still take WebGPU: hide it
    Object.defineProperty(navigator, 'gpu', { value: undefined, configurable: true });
    return false;
  }
  try {
    const device = await (await navigator.gpu?.requestAdapter())?.requestDevice();
    device?.destroy();
    return !!device;
  } catch {
    return false;
  }
}

const pkg = await ((await hasWebGPU()) ? import('./webgpu/tessera_web.js') : import('./webgl/tessera_web.js'));
export default pkg.default;
export const Viewer = pkg.Viewer;
