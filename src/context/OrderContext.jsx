import { createContext, useContext, useState, useMemo, useCallback } from 'react';
import { formatNaira, getOrderKey } from '../data/products';

const OrderContext = createContext(null);

export const OrderProvider = ({ children }) => {
  const [orderItems, setOrderItems] = useState([]);
  const [isOrderOpen, setIsOrderOpen] = useState(false);

  const openOrder = useCallback(() => setIsOrderOpen(true), []);
  const closeOrder = useCallback(() => setIsOrderOpen(false), []);

  const addToOrder = useCallback((product, selectedOption = null) => {
    const optionId = selectedOption ? selectedOption.id : null;
    const orderKey = getOrderKey(product.id, optionId);

    setOrderItems((prev) => {
      const existing = prev.find((item) => item.orderKey === orderKey);
      if (existing) {
        return prev.map((item) =>
          item.orderKey === orderKey
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      const unitPrice = selectedOption
        ? selectedOption.unitPrice
        : typeof product.unitPrice === 'number'
          ? product.unitPrice
          : null;

      const displayName = selectedOption
        ? `${product.name} (${selectedOption.label})`
        : product.unitLabel
          ? `${product.name} (${product.unitLabel})`
          : product.name;

      return [
        ...prev,
        {
          orderKey,
          productId: product.id,
          name: product.name,
          displayName,
          optionLabel: selectedOption ? selectedOption.label : product.unitLabel || null,
          image: product.image,
          unitPrice,
          priceDisplay: selectedOption
            ? formatNaira(selectedOption.unitPrice)
            : product.price,
          orderType: product.orderType || null,
          quantity: 1,
        },
      ];
    });
  }, []);

  const incrementQuantity = useCallback((orderKey) => {
    setOrderItems((prev) =>
      prev.map((item) =>
        item.orderKey === orderKey
          ? { ...item, quantity: item.quantity + 1 }
          : item
      )
    );
  }, []);

  const decrementQuantity = useCallback((orderKey) => {
    setOrderItems((prev) =>
      prev.map((item) =>
        item.orderKey === orderKey && item.quantity > 1
          ? { ...item, quantity: item.quantity - 1 }
          : item
      )
    );
  }, []);

  const removeFromOrder = useCallback((orderKey) => {
    setOrderItems((prev) => prev.filter((item) => item.orderKey !== orderKey));
  }, []);

  const clearOrder = useCallback(() => {
    setOrderItems([]);
  }, []);

  const summary = useMemo(() => {
    const totalItemsCount = orderItems.reduce((sum, item) => sum + item.quantity, 0);
    const pricedTotal = orderItems.reduce(
      (sum, item) =>
        typeof item.unitPrice === 'number' ? sum + item.unitPrice * item.quantity : sum,
      0
    );
    const customItemsCount = orderItems.filter(
      (item) => typeof item.unitPrice !== 'number'
    ).length;

    return {
      totalItemsCount,
      pricedTotal,
      customItemsCount,
      hasCustomPriceItems: customItemsCount > 0,
    };
  }, [orderItems]);

  const value = useMemo(
    () => ({
      orderItems,
      isOrderOpen,
      openOrder,
      closeOrder,
      addToOrder,
      incrementQuantity,
      decrementQuantity,
      removeFromOrder,
      clearOrder,
      ...summary,
    }),
    [
      orderItems,
      isOrderOpen,
      openOrder,
      closeOrder,
      addToOrder,
      incrementQuantity,
      decrementQuantity,
      removeFromOrder,
      clearOrder,
      summary,
    ]
  );

  return <OrderContext.Provider value={value}>{children}</OrderContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useOrder = () => {
  const ctx = useContext(OrderContext);
  if (!ctx) {
    throw new Error('useOrder must be used within an OrderProvider');
  }
  return ctx;
};
