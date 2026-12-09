// Same loader with a wrong path: importScripts throws, so the worker must report init-error.
self.Module = { onRuntimeInitialized() { self.postMessage({ type: 'ready' }); } };
try {
  importScripts('/vendor/opencv-DOES-NOT-EXIST.js');
} catch (err) {
  self.postMessage({ type: 'init-error', message: `${err.name}: ${err.message}` });
}
