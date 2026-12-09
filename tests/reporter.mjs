// Custom node:test reporter used by run-all.mjs. Emits one machine-readable line per LEAF test.
export default async function* reporter(source) {
  for await (const ev of source) {
    if (ev.type !== 'test:pass' && ev.type !== 'test:fail') continue;
    const d = ev.data;
    if (d.details?.type === 'suite') continue;
    const status = ev.type === 'test:fail' ? 'FAIL' : d.skip ? 'SKIP' : d.todo ? 'TODO' : 'PASS';
    let detail = typeof d.skip === 'string' ? d.skip : '';
    if (status === 'FAIL') detail = String(d.details?.error?.cause?.message ?? d.details?.error?.message ?? '').split('\n').slice(0, 4).join(' | ');
    yield `RESULT\t${status}\t${d.name}\t${Math.round(d.details?.duration_ms ?? 0)}\t${detail.replace(/\t|\n/g, ' ')}\n`;
  }
}
