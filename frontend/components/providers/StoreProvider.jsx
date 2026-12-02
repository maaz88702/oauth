'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { apiFetch } from '@/lib/api';
import { normalizeMongoProduct } from '@/lib/catalog';

const StoreContext = createContext(null);
const CART_KEY = 'luma-cart';

const readStoredCart = () => {
  if (typeof window === 'undefined') return [];

  try {
    const value = JSON.parse(window.localStorage.getItem(CART_KEY) || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};

const userIdOf = (value) => value?.id || value?._id || null;

const mergeCarts = (primary, secondary) => {
  const result = [...primary];

  secondary.forEach((item) => {
    const index = result.findIndex((current) => current.id === item.id);

    if (index === -1) {
      result.push(item);
      return;
    }

    result[index] = {
      ...result[index],
      quantity: Math.max(Number(result[index].quantity) || 1, Number(item.quantity) || 1),
      cartId: result[index].cartId || item.cartId
    };
  });

  return result;
};

export function StoreProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cart, setCart] = useState([]);
  const [cartReady, setCartReady] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const hydratedRef = useRef(false);
  const toastTimerRef = useRef(null);

  const notify = useCallback((message, type = 'success') => {
    const id = Date.now();

    setToast({ id, message, type });

    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }

    toastTimerRef.current = window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3600);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const { ok, data } = await apiFetch('/api/users/me');
      setUser(ok && data?.user ? data.user : null);
      return ok && data?.user ? data.user : null;
    } catch {
      setUser(null);
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const loadSession = async () => {
      try {
        const { ok, data } = await apiFetch('/api/users/me');

        if (active) {
          setUser(ok && data?.user ? data.user : null);
        }
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setAuthLoading(false);
      }
    };

    void loadSession();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setCart(readStoredCart());
      setCartReady(true);
      hydratedRef.current = true;
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;

    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
      } catch {
        notify('Your browser could not save the cart.', 'error');
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, [cart, notify]);

  useEffect(() => {
    const userId = userIdOf(user);

    if (!userId) return undefined;

    let active = true;

    const loadBackendCart = async () => {
      try {
        const { ok, data } = await apiFetch('/api/cart');

        if (!ok || !active || !Array.isArray(data)) return;

        const backendItems = data
          .map((entry) => {
            const product = entry?.product_id;

            if (!product || typeof product !== 'object') return null;

            return {
              ...normalizeMongoProduct(product),
              quantity: Number(entry.quantity) || 1,
              cartId: entry._id
            };
          })
          .filter(Boolean);

        if (backendItems.length === 0) return;

        setCart((current) => mergeCarts(backendItems, current));
      } catch {
        return;
      }
    };

    void loadBackendCart();

    return () => {
      active = false;
    };
  }, [user]);

  useEffect(
    () => () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    },
    []
  );

  const syncCartItem = useCallback(
    async (item, quantity, cartId) => {
      const userId = userIdOf(user);

      if (!userId || item.source !== 'mongo') return;

      try {
        if (cartId) {
          const { ok } = await apiFetch(`/api/cart/${encodeURIComponent(cartId)}`, {
            method: 'PATCH',
            body: JSON.stringify({ quantity })
          });

          if (!ok) return;
          return;
        }

        const result = await apiFetch('/api/cart', {
          method: 'POST',
          body: JSON.stringify({ user_id: userId, product_id: item.id, quantity })
        });

        const newId = result.data?.newCart?._id || result.data?.newCart?.id;

        if (result.ok && newId) {
          setCart((current) =>
            current.map((currentItem) =>
              currentItem.id === item.id && !currentItem.cartId
                ? { ...currentItem, cartId: newId }
                : currentItem
            )
          );
        }
      } catch {
        return;
      }
    },
    [user]
  );

  const addToCart = useCallback(
    (product, quantity = 1) => {
      const amount = Math.max(1, Number.parseInt(quantity, 10) || 1);
      const existing = cart.find((item) => item.id === product.id);

      if (existing) {
        const nextQuantity = Number(existing.quantity) + amount;

        setCart((current) =>
          current.map((item) =>
            item.id === product.id ? { ...item, quantity: nextQuantity } : item
          )
        );
        void syncCartItem(existing, nextQuantity, existing.cartId);
      } else {
        const newItem = { ...product, quantity: amount };

        setCart((current) => [...current, newItem]);
        void syncCartItem(newItem, amount);
      }

      setCartOpen(true);
      notify(`${product.name} added to your bag`);
    },
    [cart, notify, syncCartItem]
  );

  const updateQuantity = useCallback(
    (id, quantity) => {
      const item = cart.find((current) => current.id === id);
      const nextQuantity = Math.max(1, Number.parseInt(quantity, 10) || 1);

      if (!item || item.quantity === nextQuantity) return;

      setCart((current) =>
        current.map((currentItem) =>
          currentItem.id === id ? { ...currentItem, quantity: nextQuantity } : currentItem
        )
      );
      void syncCartItem(item, nextQuantity, item.cartId);
    },
    [cart, syncCartItem]
  );

  const removeFromCart = useCallback(
    (id) => {
      const item = cart.find((current) => current.id === id);

      if (!item) return;

      setCart((current) => current.filter((currentItem) => currentItem.id !== id));
      notify(`${item.name} removed from your bag`, 'info');

      if (item.cartId && item.source === 'mongo') {
        void apiFetch(`/api/cart/${encodeURIComponent(item.cartId)}`, { method: 'DELETE' }).catch(
          () => null
        );
      }
    },
    [cart, notify]
  );

  const clearCart = useCallback(async () => {
    const removals = cart
      .filter((item) => item.cartId && item.source === 'mongo')
      .map((item) =>
        apiFetch(`/api/cart/${encodeURIComponent(item.cartId)}`, { method: 'DELETE' }).catch(
          () => null
        )
      );

    setCart([]);
    await Promise.allSettled(removals);
  }, [cart]);

  const signOut = useCallback(async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      return;
    }

    setUser(null);
    notify('You have been signed out', 'info');
  }, [notify]);

  const cartCount = useMemo(
    () => cart.reduce((total, item) => total + (Number(item.quantity) || 0), 0),
    [cart]
  );

  const subtotal = useMemo(
    () =>
      cart.reduce(
        (total, item) => total + (Number(item.price) || 0) * (Number(item.quantity) || 0),
        0
      ),
    [cart]
  );

  const value = useMemo(
    () => ({
      user,
      userId: userIdOf(user),
      authLoading,
      setUser,
      refreshUser,
      signOut,
      cart,
      cartReady,
      cartCount,
      subtotal,
      cartOpen,
      setCartOpen,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      notify,
      toast,
      setToast
    }),
    [
      user,
      authLoading,
      refreshUser,
      signOut,
      cart,
      cartReady,
      cartCount,
      subtotal,
      cartOpen,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      notify,
      toast
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const context = useContext(StoreContext);

  if (!context) {
    throw new Error('useStore must be used inside StoreProvider');
  }

  return context;
}
