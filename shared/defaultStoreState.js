export const DEFAULT_STORE_STATE = {
  unavailableProductIds: [],
  businessStatus: {
    isAcceptingOrders: true,
    closureNotice: '',
    reopeningNotice: '',
    openingHours: '',
  },
  deliveryConfig: {
    mode: 'confirm', // 'confirm' | 'flat' | 'zones'
    flatFee: 0,
    zones: [], // [{ id, area, fee }]
    note: '',
  },
  promotions: [], // [{ id, title, description, items: [{ productId, optionId, quantity }], promoPrice, isActive }]
  updatedAt: null,
};
