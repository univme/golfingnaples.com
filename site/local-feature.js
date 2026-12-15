/* Retire time-sensitive homepage features; their course directory entries remain. */
for (const feature of document.querySelectorAll('[data-feature-until]')) {
  const expires = Date.parse(feature.dataset.featureUntil);
  if (Number.isFinite(expires) && Date.now() >= expires) feature.hidden = true;
}
