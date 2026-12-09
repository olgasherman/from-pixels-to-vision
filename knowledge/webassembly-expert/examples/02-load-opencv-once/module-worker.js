// Started with new Worker(url, { type: 'module' }). importScripts is not allowed in module workers.
try {
  importScripts('/vendor/opencv-4.13.0.js');
  self.postMessage({ type: 'ready' });
} catch (err) {
  self.postMessage({ type: 'init-error', message: `${err.name}: ${err.message}` });
}
