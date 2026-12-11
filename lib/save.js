// Saving an exported file. Inside a Claude artifact this uses the downloads
// capability; on an ordinary web page (Cloudflare Pages) it uses a plain download
// link. Either way, failures come back as a sentence to show the viewer.

// Keep only characters that are safe in a file name.
export function safeFilename(name) {
  return String(name).replace(/[^\w.-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 120) || 'export';
}

export function createSaver() {
  const inArtifact = !!(typeof window !== 'undefined' && window.claude && window.claude.use);
  let dl = null, ready = !inArtifact;
  if (inArtifact) {
    window.claude.use('downloads').then(d => { dl = d; }, () => { dl = null; }).finally(() => { ready = true; });
  }
  // Resolves to a message for the viewer.
  async function save(filename, blob) {
    const name = safeFilename(filename);
    if (!inArtifact) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      return 'Saved.';
    }
    if (!ready) return 'Getting saving ready. Try again in a moment.';
    if (!dl) return 'Saving files is not available in this view. Long-press the picture (or right-click) and save the image.';
    try { await dl.save({ filename: name, data: blob }); return 'Saved.'; }
    catch (err) {
      const c = err && err.code;
      if (c === 'declined') return 'Not saved.';
      if (c === 'rate_limited') return 'One save at a time. Try again in a moment.';
      return 'Saving is not available here. Long-press the picture (or right-click) and save the image.';
    }
  }
  return { save };
}
