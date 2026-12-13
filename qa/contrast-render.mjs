// Runs inside Chromium. Include below-fold copy, expanded answers and modal text.
export function inspectContrast() {
  const issues = [];
  const scope = document.querySelector('dialog[open]') || document.body;
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  const channels = value => value.match(/[\d.]+/g)?.map(Number) || [];
  const luminance = rgb => rgb.slice(0, 3).reduce((sum, value, i) => {
    const s = value / 255;
    return sum + [.2126, .7152, .0722][i] * (s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4);
  }, 0);
  // Only painted pixels count. A picture frame may clip its image.
  function paintedImage(img) {
    const r = img.getBoundingClientRect();
    const frame = img.closest('picture');
    if (!frame || !['hidden','clip'].includes(getComputedStyle(frame).overflow)) return r;
    const box = frame.getBoundingClientRect();
    return {left:Math.max(r.left,box.left),top:Math.max(r.top,box.top),
            right:Math.min(r.right,box.right),bottom:Math.min(r.bottom,box.bottom)};
  }
  const photos = [...scope.querySelectorAll('img')].map(paintedImage);
  for (let node; (node = walker.nextNode());) {
    const el = node.parentElement;
    const label = node.textContent.trim();
    if (!label || el.closest('script,style,svg,[aria-hidden=true]') || !el.checkVisibility({visibilityProperty:true})) continue;
    // Photo-backed text is measured pixel by pixel in hero-contrast.mjs.
    if (!document.body.classList.contains('missing') && el.closest('.hero,header:not(.past-hero)')) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const boxes = [...range.getClientRects()].filter(r => r.width && r.height);
    if (!boxes.length) continue;
    const style = getComputedStyle(el);
    let bg;
    let backing;
    for (let p = el; p; p = p.parentElement) {
      const layer = getComputedStyle(p);
      if (layer.backgroundImage.includes('url(')) issues.push('Background image behind ' + label);
      const rgba = channels(layer.backgroundColor);
      if (rgba.length === 3 || rgba[3] === 1) { bg = rgba; backing = p; break; }
    }
    if (!bg) { issues.push('Missing opaque background: ' + label); continue; }
    // If a photograph intersects the text, the opaque panel must paint above it.
    if (boxes.some(r => photos.some(i => r.left < i.right && r.right > i.left && r.top < i.bottom && r.bottom > i.top))) {
      if ([...scope.querySelectorAll('img')].some(img => {
        const i = paintedImage(img);
        return backing.contains(img) && boxes.some(r => r.left < i.right && r.right > i.left && r.top < i.bottom && r.bottom > i.top);
      })) issues.push('Photograph behind text: ' + label);
    }
    const [low, high] = [luminance(channels(style.color)), luminance(bg)].sort((a,b) => a-b);
    const ratio = (high + .05) / (low + .05);
    const size = parseFloat(style.fontSize);
    const needs = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700) ? 3 : 4.5;
    if (ratio < needs) issues.push(label + ' contrast ' + ratio.toFixed(2) + ' needs ' + needs);
  }
  return issues;
}
