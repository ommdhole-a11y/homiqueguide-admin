export const REGIONS = ['India', 'UK', 'US'];

export const PROPERTY_TYPES = ['Apartment', 'Villa', 'House', 'Commercial', 'Land'];
export const PROPERTY_STATUSES = ['Active', 'Pending', 'Sold', 'Draft'];

export const mockProperties = [
  {
    id: '1',
    title: 'Luxury 3BHK in Bandra West',
    location: 'Mumbai, Maharashtra',
    price: 45000000,
    type: 'Apartment',
    status: 'Active',
    region: 'India',
    slug: 'luxury-3bhk-bandra-west-mumbai',
    metaTitle: 'Luxury 3BHK Apartment in Bandra West, Mumbai | HomiqueGuide',
    metaDescription: 'Discover a premium 3BHK apartment in Bandra West with sea views, modern amenities, and excellent connectivity.',
    description: 'Spacious 3BHK apartment featuring panoramic sea views, modular kitchen, and access to premium club facilities.',
  },
  {
    id: '2',
    title: 'Victorian Terrace House',
    location: 'Notting Hill, London',
    price: 1250000,
    type: 'House',
    status: 'Active',
    region: 'UK',
    slug: 'victorian-terrace-notting-hill-london',
    metaTitle: 'Victorian Terrace House in Notting Hill | HomiqueGuide UK',
    metaDescription: 'Elegant Victorian terrace house in Notting Hill with period features and a private garden.',
    description: 'Beautifully restored Victorian terrace with original fireplaces, high ceilings, and a landscaped rear garden.',
  },
  {
    id: '3',
    title: 'Modern Downtown Loft',
    location: 'Manhattan, New York',
    price: 2100000,
    type: 'Apartment',
    status: 'Pending',
    region: 'US',
    slug: 'modern-downtown-loft-manhattan',
    metaTitle: 'Modern Downtown Loft in Manhattan | HomiqueGuide US',
    metaDescription: 'Stylish downtown loft with floor-to-ceiling windows and skyline views in the heart of Manhattan.',
    description: 'Open-concept loft with industrial finishes, chef\'s kitchen, and breathtaking city skyline views.',
  },
  {
    id: '4',
    title: 'Golf Course Villa',
    location: 'Bangalore, Karnataka',
    price: 32000000,
    type: 'Villa',
    status: 'Active',
    region: 'India',
    slug: 'golf-course-villa-bangalore',
    metaTitle: 'Golf Course Villa in Bangalore | HomiqueGuide',
    metaDescription: 'Premium villa overlooking the golf course with private pool and smart home features.',
    description: '4BHK villa with private pool, home automation, and direct access to an 18-hole golf course.',
  },
  {
    id: '5',
    title: 'Suburban Family Home',
    location: 'Austin, Texas',
    price: 875000,
    type: 'House',
    status: 'Sold',
    region: 'US',
    slug: 'suburban-family-home-austin',
    metaTitle: 'Suburban Family Home in Austin, TX | HomiqueGuide US',
    metaDescription: 'Spacious family home in a top-rated school district with large backyard and modern upgrades.',
    description: '4-bedroom family home with open floor plan, updated kitchen, and a spacious backyard perfect for entertaining.',
  },
  {
    id: '6',
    title: 'Canary Wharf Penthouse',
    location: 'London, UK',
    price: 2800000,
    type: 'Apartment',
    status: 'Draft',
    region: 'UK',
    slug: 'canary-wharf-penthouse-london',
    metaTitle: 'Canary Wharf Penthouse | HomiqueGuide UK',
    metaDescription: 'Exclusive penthouse with Thames views and concierge services in Canary Wharf.',
    description: 'Top-floor penthouse featuring wraparound terrace, private elevator, and 24/7 concierge.',
  },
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
