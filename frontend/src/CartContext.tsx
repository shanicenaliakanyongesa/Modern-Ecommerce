import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { apiRequest } from "./api";
import { useAuth } from "./AuthContext";
import type { Cart } from "./types";

const emptyCart: Cart = { items: [], subtotal: 0, itemCount: 0 };

type CartContextValue = {
  cart: Cart;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  addItem: (productId: string, quantity?: number) => Promise<void>;
  updateItem: (productId: string, quantity: number) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [cart, setCart] = useState<Cart>(emptyCart);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!user) {
      setCart(emptyCart);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    try {
      setCart(await apiRequest<Cart>("/cart"));
      setError(null);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not load your cart.",
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const addItem = useCallback(
    async (productId: string, quantity = 1) => {
      setCart(
        await apiRequest<Cart>("/cart/items", {
          method: "POST",
          body: { productId, quantity },
        }),
      );
      setError(null);
    },
    [],
  );

  const updateItem = useCallback(async (productId: string, quantity: number) => {
    setCart(
      await apiRequest<Cart>(`/cart/items/${encodeURIComponent(productId)}`, {
        method: "PATCH",
        body: { quantity },
      }),
    );
    setError(null);
  }, []);

  const removeItem = useCallback(async (productId: string) => {
    setCart(
      await apiRequest<Cart>(`/cart/items/${encodeURIComponent(productId)}`, {
        method: "DELETE",
      }),
    );
    setError(null);
  }, []);

  const value = useMemo(
    () => ({ cart, loading, error, refresh, addItem, updateItem, removeItem }),
    [cart, loading, error, refresh, addItem, updateItem, removeItem],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within CartProvider.");
  }
  return context;
}
