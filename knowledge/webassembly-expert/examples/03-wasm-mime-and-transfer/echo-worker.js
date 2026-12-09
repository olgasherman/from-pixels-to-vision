// Echo worker: reports what it received, then transfers a buffer back.
self.onmessage = (e) => {
  const { buffer } = e.data;
  const view = new Uint8Array(buffer);
  self.postMessage({ receivedBytes: view.length, first: view[0], buffer }, [buffer]);
};
