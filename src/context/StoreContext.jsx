import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import { DEFAULT_STORE_STATE } from '../../shared/defaultStoreState';
import { computePromotionMetrics } from '../data/products';

const StoreContext = createContext(null);

export const StoreProvider = ({ children }) => {
  const [storeState, setStoreState] = useState(DEFAULT_STORE_STATE);
  const [storageConfigured, setStorageConfigured] = useState(true);
  const [storageMode, setStorageMode] = useState('unknown');
  const [authConfigured, setAuthConfigured] = useState(true);
  const [isStoreLoaded, setIsStoreLoaded] = useState(false);

  const [isOwnerAuthenticated, setIsOwnerAuthenticated] = useState(false);
  const [isOwnerModalOpen, setIsOwnerModalOpen] = useState(false);

  const refreshStoreState = useCallback(async () => {
    try {
      const res = await fetch('/api/store-state', {
        cache: 'no-store',
        credentials: 'same-origin',
      });
      if (!res.ok) {
        return null;
      }
      const data = await res.json();
      if (data && data.state) {
        setStoreState(data.state);
        setStorageConfigured(Boolean(data.storageConfigured));
        setStorageMode(data.storageMode || 'unknown');
        setAuthConfigured(Boolean(data.authConfigured));
        setIsStoreLoaded(true);
        return data.state;
      }
      return null;
    } catch {
      setIsStoreLoaded(true);
      return null;
    }
  }, []);

  const checkOwnerSession = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/session', {
        cache: 'no-store',
        credentials: 'same-origin',
      });
      if (!res.ok) return false;
      const data = await res.json();
      setIsOwnerAuthenticated(Boolean(data.authenticated));
      setAuthConfigured(Boolean(data.authConfigured));
      setStorageConfigured(Boolean(data.storageConfigured));
      setStorageMode(data.storageMode || 'unknown');
      return Boolean(data.authenticated);
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refreshStoreState();
  }, [refreshStoreState]);

  const openOwnerModal = useCallback(() => {
    setIsOwnerModalOpen(true);
    checkOwnerSession();
  }, [checkOwnerSession]);

  const closeOwnerModal = useCallback(() => {
    setIsOwnerModalOpen(false);
  }, []);

  const ownerLogin = useCallback(async (password) => {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || 'Login failed.');
    }
    setIsOwnerAuthenticated(true);
    return true;
  }, []);

  const ownerLogout = useCallback(async () => {
    try {
      await fetch('/api/admin/logout', {
        method: 'POST',
        credentials: 'same-origin',
      });
    } finally {
      setIsOwnerAuthenticated(false);
    }
  }, []);

  const saveStoreState = useCallback(async (nextState) => {
    const res = await fetch('/api/admin/store-state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(nextState),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      setIsOwnerAuthenticated(false);
    }
    if (!res.ok) {
      throw new Error(data.error || 'Failed to save changes.');
    }
    if (data && data.state) {
      setStoreState(data.state);
      return data.state;
    }
    return nextState;
  }, []);

  const unavailableSet = useMemo(
    () => new Set(storeState.unavailableProductIds || []),
    [storeState.unavailableProductIds]
  );

  const isProductAvailable = useCallback(
    (productId, latestUnavailableIds = null) => {
      if (Array.isArray(latestUnavailableIds)) {
        return !latestUnavailableIds.includes(productId);
      }
      return !unavailableSet.has(productId);
    },
    [unavailableSet]
  );

  const activePromotions = useMemo(() => {
    return (storeState.promotions || [])
      .filter((p) => p.isActive)
      .map((p) => computePromotionMetrics(p, storeState.unavailableProductIds))
      .filter(Boolean);
  }, [storeState.promotions, storeState.unavailableProductIds]);

  const value = useMemo(
    () => ({
      storeState,
      unavailableProductIds: storeState.unavailableProductIds || [],
      businessStatus: storeState.businessStatus || DEFAULT_STORE_STATE.businessStatus,
      deliveryConfig: storeState.deliveryConfig || DEFAULT_STORE_STATE.deliveryConfig,
      promotions: storeState.promotions || [],
      activePromotions,
      storageConfigured,
      storageMode,
      authConfigured,
      isStoreLoaded,
      isOwnerAuthenticated,
      isOwnerModalOpen,
      isProductAvailable,
      refreshStoreState,
      openOwnerModal,
      closeOwnerModal,
      checkOwnerSession,
      ownerLogin,
      ownerLogout,
      saveStoreState,
    }),
    [
      storeState,
      activePromotions,
      storageConfigured,
      storageMode,
      authConfigured,
      isStoreLoaded,
      isOwnerAuthenticated,
      isOwnerModalOpen,
      isProductAvailable,
      refreshStoreState,
      openOwnerModal,
      closeOwnerModal,
      checkOwnerSession,
      ownerLogin,
      ownerLogout,
      saveStoreState,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useStore = () => {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return ctx;
};
