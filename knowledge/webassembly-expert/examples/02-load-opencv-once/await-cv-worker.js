// Tests the research warning (docs/01 §1.2): `await cv` on this build's legacy thenable.
// The page terminates this worker if it never answers.
self.Module = {
  async onRuntimeInitialized() {
    self.postMessage({ type: 'ready' });
    await cv;                                   // ✗ the pattern to avoid
    self.postMessage({ type: 'await-finished' });
  },
};
importScripts('/vendor/opencv-4.13.0.js');
