export const CFG = window.SITE_CONFIG || {};

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Read a value from the config by dotted path ("me.name", "projects.0.name", "interests.running.pb.10k")
export function get(path, obj = CFG) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

// Replace {path} placeholders with config values
export function fill(text) {
  return String(text ?? '').replace(/\{([^{}]+)\}/g, (m, p) => {
    const v = get(p.trim());
    return v == null ? m : String(v);
  });
}

export function fullName() {
  return `${CFG.me?.name ?? ''} ${CFG.me?.surname ?? ''}`.trim();
}

// Only allow http(s)/mailto links coming from config
export function safeUrl(u) {
  if (!u) return '';
  try {
    const url = new URL(u, location.href);
    return ['http:', 'https:', 'mailto:'].includes(url.protocol) ? url.href : '';
  } catch { return ''; }
}

export function linkify(text) {
  return esc(text).replace(/https?:\/\/[^\s<]+/g, u => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
}
