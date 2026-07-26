import { createContext, useContext, useState, useCallback } from 'react';
import { REGIONS } from '../data/constants';

const RegionContext = createContext(null);

const REGION_STORAGE_KEY = 'homique_admin_region';

export function RegionProvider({ children }) {
  const [region, setRegionState] = useState(() => {
    const saved = localStorage.getItem(REGION_STORAGE_KEY);
    return saved && REGIONS.includes(saved) ? saved : 'All';
  });

  const setRegion = useCallback((newRegion) => {
    setRegionState(newRegion);
    localStorage.setItem(REGION_STORAGE_KEY, newRegion);
  }, []);

  const filterByRegion = useCallback(
    (items) => {
      if (region === 'All') return items;
      return items.filter((item) => item.region === region);
    },
    [region]
  );

  return (
    <RegionContext.Provider value={{ region, setRegion, filterByRegion, regions: REGIONS }}>
      {children}
    </RegionContext.Provider>
  );
}

export function useRegion() {
  const context = useContext(RegionContext);
  if (!context) {
    throw new Error('useRegion must be used within RegionProvider');
  }
  return context;
}
