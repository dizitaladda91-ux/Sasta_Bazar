import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { preloadProductImages } from '../utils/imagePreloader';

export function useProducts(params = {}) {
  const key = JSON.stringify(params);
  const [state, setState] = useState({ products: [], loading: true, error: '' });

  useEffect(() => {
    let active = true;
    let latestRequest = 0;
    const requestParams = JSON.parse(key);
    const enabled = requestParams.enabled !== false;
    delete requestParams.enabled;
    if (!enabled) {
      setState({ products: [], loading: false, error: '' });
      return () => { active = false; };
    }
    const loadProducts = (showLoading = false) => {
      const requestId = ++latestRequest;
      if (showLoading) setState((current) => ({ ...current, loading: true, error: '' }));
      api.getProducts(requestParams)
        .then((products) => {
          if (active && requestId === latestRequest) {
            setState({ products, loading: false, error: '' });
            preloadProductImages(products);
          }
        })
        .catch((error) => active && requestId === latestRequest && setState((current) => ({
          products: current.products, loading: false, error: error.message
        })));
    };
    loadProducts(true);
    const refreshCatalog = () => {
      if (document.visibilityState === 'visible') loadProducts();
    };
    const handleStorage = (event) => {
      if (event.key === 'sb:catalog-updated') refreshCatalog();
    };
    window.addEventListener('sb:catalog-changed', refreshCatalog);
    window.addEventListener('focus', refreshCatalog);
    window.addEventListener('storage', handleStorage);
    document.addEventListener('visibilitychange', refreshCatalog);
    return () => {
      active = false;
      window.removeEventListener('sb:catalog-changed', refreshCatalog);
      window.removeEventListener('focus', refreshCatalog);
      window.removeEventListener('storage', handleStorage);
      document.removeEventListener('visibilitychange', refreshCatalog);
    };
  }, [key]);

  return state;
}
