import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/src/context/AuthContext';
import type { CartItem } from '@/src/types';

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  memberDiscount: number;
  addItem: (item: Omit<CartItem, 'id'>) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  removeItem: (itemId: string) => void;
  clearCart: () => void;
}

function getCartStorageKey(userId?: string) {
  return `freshfit_cart_v2_${userId || 'guest'}`;
}

const CartContext = createContext<CartContextValue>({
  items: [],
  itemCount: 0,
  subtotal: 0,
  memberDiscount: 0,
  addItem: () => {},
  updateQuantity: () => {},
  removeItem: () => {},
  clearCart: () => {},
});

function readStoredCart(storageKey: string): CartItem[] {
  try {
    const raw = localStorage.getItem(storageKey);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user, membership } = useAuth();
  const storageKey = getCartStorageKey(user?.id);
  const [items, setItems] = useState<CartItem[]>(() => readStoredCart(storageKey));

  // Reload the active user's separate cart whenever user switches
  useEffect(() => {
    setItems(readStoredCart(storageKey));
  }, [storageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {
      // ignore quota limits
    }
  }, [items, storageKey]);

  const addItem = useCallback((item: Omit<CartItem, 'id'>) => {
    setItems((prev) => {
      const idx = prev.findIndex(
        (i) =>
          i.itemType === item.itemType &&
          i.saladId === item.saladId &&
          i.customSaladId === item.customSaladId &&
          (i.customSummary || '') === (item.customSummary || '') &&
          (i.notes || '') === (item.notes || '')
      );
      if (idx >= 0) {
        return prev.map((c, i) =>
          i === idx ? { ...c, quantity: c.quantity + item.quantity } : c
        );
      }
      return [
        ...prev,
        {
          ...item,
          id: `cart_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        },
      ];
    });
  }, []);

  const updateQuantity = useCallback((itemId: string, quantity: number) => {
    setItems((prev) =>
      prev
        .map((item) => (item.id === itemId ? { ...item, quantity } : item))
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeItem = useCallback((itemId: string) => {
    setItems((prev) => prev.filter((item) => item.id !== itemId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    localStorage.removeItem(storageKey);
  }, [storageKey]);

  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = Number(
    items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0).toFixed(2)
  );
  const discountRate =
    membership && membership.status === 'active' ? membership.plan.discountPercent / 100 : 0;
  const memberDiscount = Number((subtotal * discountRate).toFixed(2));

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        memberDiscount,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
