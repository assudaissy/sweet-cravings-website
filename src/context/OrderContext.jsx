import { createContext, useContext, useState, useMemo, useCallback } from 'react';
import { formatNaira, getOrderKey } from '../data/products';
import { useStore } from './StoreContext';
import { useToast } from './ToastContext';

const OrderContext = createContext(null);

export const OrderProvider = ({ children }) => {
  const [orderItems, setOrderItems] = useState([]);
  const [isOrderOpen, setIsOrderOpen] = useState(false);

  const { isProductAvailable, businessStatus } = useStore();
  const { showToast } = useToast();

  const openOrder = useCallback(() => setIsOrderOpen(true), []);
  const closeOrder = useCallback(() => setIsOrderOpen(false), []);

  const addToOrder = useCallback(
    (product, selectedOption = null) => {
      if (!businessStatus.isAcceptingOrders) {
        showToast(
          'Sweet Cravings is temporarily closed and not accepting new orders right now.',
          'warning'
        );
        return false;
      }

      if (!isProductAvailable(product.id)) {
        showToast(`${product.name} is currently unavailable.`, 'warning');
        return false;
      }

      const optionId = selectedOption ? selectedOption.id : null;
      const orderKey = getOrderKey(product.id, optionId);
      const displayName = selectedOption
        ? `${product.name} (${selectedOption.label})`
        : product.unitLabel
          ? `${product.name} (${product.unitLabel})`
          : product.name;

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

        return [
          ...prev,
          {
            orderKey,
            productId: product.id,
            name: product.name,
            displayName,
            optionLabel: selectedOption
              ? selectedOption.label
              : product.unitLabel || null,
            image: product.image,
            unitPrice,
            priceDisplay: selectedOption
              ? formatNaira(selectedOption.unitPrice)
              : product.price,
            orderType: product.orderType || null,
            isCombo: false,
            quantity: 1,
          },
        ];
      });

      showToast(`Added ${displayName} to your order.`, 'success');
      return true;
    },
    [businessStatus.isAcceptingOrders, isProductAvailable, showToast]
  );

  const addComboToOrder = useCallback(
    (promoMetrics) => {
      if (!businessStatus.isAcceptingOrders) {
        showToast(
          'Sweet Cravings is temporarily closed and not accepting new orders right now.',
          'warning'
        );
        return false;
      }

      if (!promoMetrics || promoMetrics.hasUnavailableItem) {
        showToast(
          'This combo contains an item that is currently unavailable.',
          'warning'
        );
        return false;
      }

      const orderKey = `combo__${promoMetrics.id}`;
      const includedProductIds = promoMetrics.resolvedItems.map((r) => r.product.id);

      setOrderItems((prev) => {
        const existing = prev.find((item) => item.orderKey === orderKey);
        if (existing) {
          return prev.map((item) =>
            item.orderKey === orderKey
              ? { ...item, quantity: item.quantity + 1 }
              : item
          );
        }

        return [
          ...prev,
          {
            orderKey,
            productId: orderKey,
            includedProductIds,
            name: promoMetrics.title,
            displayName: promoMetrics.title,
            optionLabel: null,
            image: promoMetrics.primaryImage,
            unitPrice:
              typeof promoMetrics.effectivePrice === 'number'
                ? promoMetrics.effectivePrice
                : null,
            priceDisplay:
              typeof promoMetrics.effectivePrice === 'number'
                ? formatNaira(promoMetrics.effectivePrice)
                : 'Quotation required',
            isCombo: true,
            comboSummary: promoMetrics.comboSummary,
            quantity: 1,
          },
        ];
      });

      showToast(`Added combo "${promoMetrics.title}" to your order.`, 'success');
      return true;
    },
    [businessStatus.isAcceptingOrders, showToast]
  );

  const incrementQuantity = useCallback(
    (orderKey) => {
      setOrderItems((prev) =>
        prev.map((item) => {
          if (item.orderKey !== orderKey) return item;
          const nextQty = item.quantity + 1;
          showToast(`Updated ${item.displayName} quantity to ${nextQty}.`, 'info', 1800);
          return { ...item, quantity: nextQty };
        })
      );
    },
    [showToast]
  );

  const decrementQuantity = useCallback(
    (orderKey) => {
      setOrderItems((prev) =>
        prev.map((item) => {
          if (item.orderKey !== orderKey || item.quantity <= 1) return item;
          const nextQty = item.quantity - 1;
          showToast(`Updated ${item.displayName} quantity to ${nextQty}.`, 'info', 1800);
          return { ...item, quantity: nextQty };
        })
      );
    },
    [showToast]
  );

  const removeFromOrder = useCallback(
    (orderKey) => {
      setOrderItems((prev) => {
        const removed = prev.find((item) => item.orderKey === orderKey);
        if (removed) {
          showToast(`Removed ${removed.displayName} from your order.`, 'info', 2200);
        }
        return prev.filter((item) => item.orderKey !== orderKey);
      });
    },
    [showToast]
  );

  const clearOrder = useCallback(() => {
    setOrderItems([]);
    showToast('Cleared all items from your order.', 'info', 2200);
  }, [showToast]);

  const removeUnavailableItems = useCallback(
    (unavailableIds = []) => {
      const set = new Set(unavailableIds);
      setOrderItems((prev) =>
        prev.filter((item) => {
          if (item.isCombo && Array.isArray(item.includedProductIds)) {
            return !item.includedProductIds.some((pid) => set.has(pid));
          }
          return !set.has(item.productId);
        })
      );
      showToast('Removed unavailable items from your order.', 'info', 2400);
    },
    [showToast]
  );

  const isCartItemUnavailable = useCallback(
    (item, latestUnavailableIds = null) => {
      if (item.isCombo && Array.isArray(item.includedProductIds)) {
        return item.includedProductIds.some(
          (pid) => !isProductAvailable(pid, latestUnavailableIds)
        );
      }
      return !isProductAvailable(item.productId, latestUnavailableIds);
    },
    [isProductAvailable]
  );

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
    const unavailableCartItems = orderItems.filter((item) =>
      isCartItemUnavailable(item)
    );

    return {
      totalItemsCount,
      pricedTotal,
      customItemsCount,
      hasCustomPriceItems: customItemsCount > 0,
      unavailableCartItems,
      hasUnavailableInCart: unavailableCartItems.length > 0,
    };
  }, [orderItems, isCartItemUnavailable]);

  const value = useMemo(
    () => ({
      orderItems,
      isOrderOpen,
      openOrder,
      closeOrder,
      addToOrder,
      addComboToOrder,
      incrementQuantity,
      decrementQuantity,
      removeFromOrder,
      clearOrder,
      removeUnavailableItems,
      isCartItemUnavailable,
      ...summary,
    }),
    [
      orderItems,
      isOrderOpen,
      openOrder,
      closeOrder,
      addToOrder,
      addComboToOrder,
      incrementQuantity,
      decrementQuantity,
      removeFromOrder,
      clearOrder,
      removeUnavailableItems,
      isCartItemUnavailable,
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
