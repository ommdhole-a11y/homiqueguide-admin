export const REGIONS = ['India', 'UK', 'US'];
export const PROPERTY_TYPES = ['Apartment', 'Villa', 'House', 'Commercial', 'Land'];
export const PROPERTY_STATUSES = ['Active', 'Pending', 'Sold', 'Draft'];
export const LEAD_INTERESTS = ['buying', 'selling', 'renting', 'investing'];
export const LEAD_STATUSES = ['New', 'Contacted', 'Qualified', 'Closed', 'Lost'];
export const FAQ_CATEGORIES = ['General', 'Buying', 'Selling', 'Renting', 'Legal', 'Financing'];
export const PAGE_TYPES = [
  'City Landing',
  'Property Type',
  'Neighborhood',
  'Investment Guide',
  'Market Report',
];
export const TEMPLATE_VARIABLES = [
  '{{city}}',
  '{{property_type}}',
  '{{region}}',
  '{{neighborhood}}',
  '{{price_range}}',
  '{{year}}',
];

export function formatPrice(price, region) {
  const currencyMap = { India: 'INR', UK: 'GBP', US: 'USD' };
  const currency = currencyMap[region] || 'USD';
  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(price);
}
