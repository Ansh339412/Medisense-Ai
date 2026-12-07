/**
 * Safely constructs a DOM node for the search-center popup using textContent only.
 * Never interpolates untrusted strings into HTML.
 */
export function createCenterPopupNode(locationLabel: string): HTMLDivElement {
  const wrapper = document.createElement('div');
  const title = document.createElement('strong');
  title.textContent = 'Search center';
  const br = document.createElement('br');
  const label = document.createElement('span');
  label.textContent = locationLabel;
  wrapper.append(title, br, label);
  return wrapper;
}

/**
 * Safely constructs a DOM node for a healthcare facility popup using textContent only.
 * Treats all provider-supplied fields as untrusted text.
 */
export function createFacilityPopupNode(
  name: string,
  categoryLabel: string,
  distanceKm: number
): HTMLDivElement {
  const wrapper = document.createElement('div');
  wrapper.style.minWidth = '160px';

  const title = document.createElement('strong');
  title.textContent = name;

  const br = document.createElement('br');

  const meta = document.createElement('span');
  meta.style.color = '#475569';
  meta.style.fontSize = '12px';
  meta.textContent = `${categoryLabel} • ~${distanceKm} km`;

  wrapper.append(title, br, meta);
  return wrapper;
}
