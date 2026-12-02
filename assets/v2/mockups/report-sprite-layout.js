// Scene registration is expressed in unflipped 256-unit game coordinates.
const ReportSpriteLayout = (() => {
  let cache = new WeakMap();

  function transformRect([x, y, width, height], [scale, dx, dy]) {
    return [scale*x+dx, scale*y+dy, scale*width, scale*height];
  }

  function registered(art) {
    if (!art || art.reportRegistration) return art;
    const previous = cache.get(art);
    if (previous) return previous;
    const entry = window.ReportSpriteCalibration?.byUrl[art.url];
    if (!entry || entry.frames.length !== art.frames.length) return art;
    const frames = art.frames.map((frame, i) =>
      [...frame.slice(0, 4), ...transformRect(frame.slice(4), entry.frames[i])]);
    const bounds = art.bounds.map((box, i) => transformRect(box, entry.frames[i]));
    const result = {...art, frames, bounds, reportRegistration:entry};
    cache.set(art, result);
    return result;
  }

  function mask(art, index, image, flip) {
    if (!art || !image?.naturalWidth || index < 0) return null;
    const entry = art.reportRegistration;
    const key = "report|" + art.url + "|" + index + "|" + flip;
    const cached = REPORT_MASK.get(key);
    if (cached) return cached;
    const cell = document.createElement("canvas");
    cell.width = cell.height = 256;
    cell.getContext("2d").drawImage(image, ...art.frames[index]);
    const result = reportMask(key, cell, 0, 256, 256, flip, art.bounds[index]);
    if (result) {
      result.seasonalKey = key;
      if (entry?.foot?.[index]) {
        const [x, y] = entry.foot[index];
        result.footX = flip ? 256-x : x;
        result.footY = y;
      }
    }
    return result;
  }

  function shadow(el) {
    const view = originalCelViews.get(el);
    if (!view || (!el.dataset.reportMotion && !view.art?.reportRegistration)) return null;
    return mask(view.art, view.index, view.img, el.classList.contains("flip"));
  }

  // The report sprite editor rewrites table entries in place; drop derived rects and shadow masks.
  function reset(url) {
    cache = new WeakMap();
    if (typeof REPORT_MASK === "undefined") return;
    for (const key of [...REPORT_MASK.keys()])
      if (key.startsWith("report|") && (!url || key.startsWith("report|" + url + "|"))) REPORT_MASK.delete(key);
  }

  return {registered, mask, shadow, reset};
})();
