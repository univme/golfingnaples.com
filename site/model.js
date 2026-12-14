export function matchesCourse(course, { query = '', area = '', setting = '', access = '', savedOnly = false, saved = [] } = {}) {
  const terms = query.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim().split(/\s+/).filter(Boolean);
  const text = `${course.name} ${course.area} ${course.access} ${course.setting} ${course.description}`.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  const inArea = !area || course.area === area || (area === 'naples' && /Naples/.test(course.area)) || (area === 'marco' && ['Marco Island','Marco gateway'].includes(course.area));
  return terms.every(term => text.includes(term)) && inArea && (!access || course.access === access) && (!setting || course.setting === setting) && (!savedOnly || saved.includes(course.id));
}
export function readSaved(storage, validIds) {
  try { const value = JSON.parse(storage.getItem('golfing-naples-shortlist') || '[]'); return Array.isArray(value) ? [...new Set(value.filter(id => typeof id === 'string' && validIds.includes(id)))] : []; } catch { return []; }
}
