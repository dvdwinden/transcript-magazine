// Postage, in euro cents, by destination and parcel size. Single source for
// both the checkout function and the site's order form (src/_data/shipping.js).
//
// Prices are MyParcel's PostNL rates (December 2026) plus 21% VAT, rounded up
// to the next 25 cents. A copy weighs about 150 g, so 1–2 copies plus the
// envelope fall in the 200–349 g letterbox band.
//
// 1–2 copies, letterbox parcel with Track & Trace (200–349 g):
//   NL €3.92 → €4.75
//   EU & UK flat rate from the dearest checked: UK €8.33 → €10.25
//   (Spain €8.18, France €7.68, Germany €6.93)
// 3 copies to the EU, small parcel Europe: €8.72 → €10.75
// 3+ copies otherwise (4+ to the EU), parcel:
//   NL €8.00 → €9.75   EU (Spain, dearest checked) €14.95 → €18.25
//   UK €17.07 → €20.75

// Most copies of one issue in a single order; bigger orders go by email
export const MAX_COPIES_PER_ISSUE = 3;

// Orders up to this many copies go as a letterbox parcel
export const SMALL_MAX_COPIES = 2;

// Orders up to this many copies go as a small parcel where a region has one
// (only the EU); more go as a parcel
export const MEDIUM_MAX_COPIES = 3;

const EU_WITHOUT_NL = [
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE',
  'IT', 'LV', 'LT', 'LU', 'MT', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE',
];

export const REGIONS = {
  nl: {
    label: 'Netherlands',
    countries: ['NL'],
    small: { name: 'Letterbox parcel, PostNL', amount: 475 },
    large: { name: 'Parcel, PostNL', amount: 975 },
  },
  eu: {
    label: 'EU',
    countries: EU_WITHOUT_NL,
    small: { name: 'Letterbox parcel, PostNL', amount: 1025 },
    medium: { name: 'Small parcel, PostNL', amount: 1075 },
    large: { name: 'Parcel, PostNL', amount: 1825 },
  },
  uk: {
    label: 'UK',
    countries: ['GB'],
    small: { name: 'Letterbox parcel, PostNL', amount: 1025 },
    large: { name: 'Parcel, PostNL', amount: 2075 },
  },
};

// 'small', 'medium' or 'large'. The order form in base.njk mirrors this.
export function sizeFor(region, copies) {
  if (copies <= SMALL_MAX_COPIES) return 'small';
  if (copies <= MEDIUM_MAX_COPIES && region.medium) return 'medium';
  return 'large';
}

export function postageFor(regionId, copies) {
  const region = REGIONS[regionId];
  if (!region) return null;
  return region[sizeFor(region, copies)];
}

export default { MAX_COPIES_PER_ISSUE, SMALL_MAX_COPIES, MEDIUM_MAX_COPIES, REGIONS };
