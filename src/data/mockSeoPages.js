export const PAGE_TYPES = ['City Landing', 'Property Type', 'Neighborhood', 'Investment Guide', 'Market Report'];
export const TEMPLATE_VARIABLES = ['{{city}}', '{{property_type}}', '{{region}}', '{{neighborhood}}', '{{price_range}}', '{{year}}'];

export const mockSeoPages = [
  {
    id: '1',
    pageType: 'City Landing',
    region: 'India',
    slugPattern: 'properties-in-{{city}}',
    metaTitleTemplate: 'Properties for Sale in {{city}} | HomiqueGuide India',
    metaDescriptionTemplate: 'Browse verified properties in {{city}}. Find apartments, villas, and commercial spaces with expert guidance from HomiqueGuide.',
    contentBodyTemplate: 'Explore the best {{property_type}} listings in {{city}}. Our curated selection includes premium properties across prime locations with transparent pricing and end-to-end support.',
  },
  {
    id: '2',
    pageType: 'Property Type',
    region: 'UK',
    slugPattern: '{{property_type}}-for-sale-{{city}}',
    metaTitleTemplate: '{{property_type}} for Sale in {{city}} | HomiqueGuide UK',
    metaDescriptionTemplate: 'Find {{property_type}} properties for sale in {{city}}. Compare listings, view market trends, and connect with local experts.',
    contentBodyTemplate: 'Discover top {{property_type}} options in {{city}} and surrounding areas. From first-time buyers to seasoned investors, HomiqueGuide helps you find the right property.',
  },
  {
    id: '3',
    pageType: 'Neighborhood',
    region: 'US',
    slugPattern: '{{neighborhood}}-real-estate-{{city}}',
    metaTitleTemplate: '{{neighborhood}} Real Estate in {{city}} | HomiqueGuide US',
    metaDescriptionTemplate: 'Explore {{neighborhood}} real estate in {{city}}. View homes, market data, and neighborhood insights for {{year}}.',
    contentBodyTemplate: '{{neighborhood}} offers a vibrant community with diverse housing options. Browse current listings ranging from {{price_range}} and learn why this area is in demand.',
  },
  {
    id: '4',
    pageType: 'Investment Guide',
    region: 'India',
    slugPattern: 'invest-in-{{property_type}}-{{city}}',
    metaTitleTemplate: 'Invest in {{property_type}} in {{city}} | HomiqueGuide',
    metaDescriptionTemplate: 'Complete investment guide for {{property_type}} in {{city}}. ROI analysis, market trends, and expert recommendations.',
    contentBodyTemplate: 'Looking to invest in {{property_type}} in {{city}}? Our {{year}} guide covers market trends, expected returns, and the best neighborhoods for investment.',
  },
  {
    id: '5',
    pageType: 'Market Report',
    region: 'UK',
    slugPattern: '{{city}}-property-market-{{year}}',
    metaTitleTemplate: '{{city}} Property Market Report {{year}} | HomiqueGuide UK',
    metaDescriptionTemplate: 'Latest {{city}} property market report for {{year}}. Price trends, demand analysis, and forecasts from HomiqueGuide experts.',
    contentBodyTemplate: 'Our comprehensive {{year}} market report for {{city}} covers average prices, transaction volumes, and forecasts for {{property_type}} across the region.',
  },
];
