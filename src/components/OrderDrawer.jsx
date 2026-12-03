import { useState, useEffect, useRef } from 'react';
import {
  BRAND_INFO,
  formatNaira,
  validateCustomerOrderDetails,
  resolveDeliveryFee,
  generateOrderReference,
  createMultiProductWhatsAppLink,
} from '../data/products';
import { useOrder } from '../context/OrderContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import './OrderDrawer.css';

const OrderDrawer = () => {
  const {
    orderItems,
    isOrderOpen,
    closeOrder,
    incrementQuantity,
    decrementQuantity,
    removeFromOrder,
    clearOrder,
    removeUnavailableItems,
    isCartItemUnavailable,
    totalItemsCount,
    pricedTotal,
    hasCustomPriceItems,
    customItemsCount,
    unavailableCartItems,
    hasUnavailableInCart,
  } = useOrder();

  const {
    businessStatus,
    deliveryConfig,
    refreshStoreState,
  } = useStore();
  const { showToast } = useToast();
  const isOnline = useOnlineStatus();
  const drawerBodyRef = useRef(null);

  const [step, setStep] = useState('cart'); // 'cart' | 'review'
  const [orderRef, setOrderRef] = useState('');

  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [fulfilmentMethod, setFulfilmentMethod] = useState('delivery');
  const [selectedZoneId, setSelectedZoneId] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [instructions, setInstructions] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [isCheckingStore, setIsCheckingStore] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOrderOpen) {
        closeOrder();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOrderOpen, closeOrder]);

  useEffect(() => {
    if (isOrderOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOrderOpen]);

  const isEmpty = orderItems.length === 0;
  const isClosed = !businessStatus.isAcceptingOrders;

  useEffect(() => {
    if ((isEmpty || hasUnavailableInCart || isClosed) && step === 'review') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStep('cart');
    }
  }, [isEmpty, hasUnavailableInCart, isClosed, step]);

  const hasZones =
    deliveryConfig.mode === 'zones' &&
    Array.isArray(deliveryConfig.zones) &&
    deliveryConfig.zones.length > 0;

  const deliveryFeeInfo = resolveDeliveryFee(
    deliveryConfig,
    fulfilmentMethod,
    selectedZoneId
  );

  const allItemsFixedPrice = !hasCustomPriceItems;
  const canComputeExactPayable =
    !isEmpty && allItemsFixedPrice && deliveryFeeInfo.confirmed;
  const exactTotalPayable = canComputeExactPayable
    ? pricedTotal + (deliveryFeeInfo.amount || 0)
    : null;

  const clearFieldError = (field) => {
    setFormErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleFulfilmentChange = (method) => {
    setFulfilmentMethod(method);
    if (method === 'pickup') {
      setFormErrors((prev) => {
        const next = { ...prev };
        delete next.deliveryAddress;
        delete next.selectedZoneId;
        return next;
      });
    }
  };

  const handleBrowseMenu = () => {
    closeOrder();
    const menuEl = document.getElementById('menu');
    if (menuEl) {
      menuEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleProceedToReview = async (e) => {
    e.preventDefault();
    if (isEmpty) {
      showToast('Your order is empty. Please add items first.', 'warning');
      return;
    }

    if (isClosed) {
      showToast('Sweet Cravings is temporarily closed and not accepting new orders.', 'warning');
      return;
    }

    if (hasUnavailableInCart) {
      showToast('Please remove unavailable items before reviewing your order.', 'warning');
      return;
    }

    const details = {
      fullName,
      phoneNumber,
      fulfilmentMethod,
      selectedZoneId,
      deliveryAddress,
      landmark,
      instructions,
    };

    const { isValid, errors } = validateCustomerOrderDetails(details, deliveryConfig);
    if (!isValid) {
      setFormErrors(errors);
      showToast('Please complete the required customer & delivery fields.', 'error');
      if (drawerBodyRef.current) {
        const firstErrorEl = drawerBodyRef.current.querySelector('.has-error');
        if (firstErrorEl) {
          firstErrorEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
      return;
    }

    // Recheck live availability & business status before proceeding to final review
    setIsCheckingStore(true);
    const latestState = await refreshStoreState();
    setIsCheckingStore(false);

    if (latestState) {
      if (!latestState.businessStatus?.isAcceptingOrders) {
        showToast('Sweet Cravings is now temporarily closed.', 'warning');
        return;
      }

      const latestUnavailable = latestState.unavailableProductIds || [];
      const newlyUnavailable = orderItems.filter((item) =>
        isCartItemUnavailable(item, latestUnavailable)
      );
      if (newlyUnavailable.length > 0) {
        showToast(
          `${newlyUnavailable[0].displayName} just became unavailable. Please remove it from your cart.`,
          'warning',
          4000
        );
        return;
      }
    }

    setFormErrors({});
    setOrderRef(generateOrderReference());
    setStep('review');
    if (drawerBodyRef.current) {
      drawerBodyRef.current.scrollTop = 0;
    }
    showToast('Order validated. Please review and confirm below.', 'success', 2000);
  };

  const handleSendWhatsApp = () => {
    if (isEmpty || isClosed || hasUnavailableInCart || !isOnline) {
      return;
    }

    const details = {
      fullName,
      phoneNumber,
      fulfilmentMethod,
      selectedZoneId,
      deliveryAddress,
      landmark,
      instructions,
    };

    const whatsappUrl = createMultiProductWhatsAppLink(orderItems, details, {
      orderRef,
      deliveryConfig,
      deliveryFeeInfo,
    });

    if (whatsappUrl) {
      showToast('Opening WhatsApp with your final order...', 'success');
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <>
      <div
        className={`order-drawer-backdrop ${isOrderOpen ? 'open' : ''}`}
        onClick={closeOrder}
        aria-hidden={!isOrderOpen}
      />

      <aside
        className={`order-drawer ${isOrderOpen ? 'open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Your Sweet Cravings Order"
        aria-hidden={!isOrderOpen}
      >
        {/* Header */}
        <div className="order-drawer-header">
          <div className="order-drawer-title-group">
            <h2 className="order-drawer-title">
              {step === 'review' ? 'Review Order' : 'Your Order'}
            </h2>
            <span className="order-drawer-count-pill">
              {totalItemsCount} {totalItemsCount === 1 ? 'item' : 'items'}
            </span>
          </div>
          <button
            type="button"
            className="order-drawer-close"
            onClick={closeOrder}
            aria-label="Close order summary"
          >
            ✕
          </button>
        </div>

        {/* Status Alerts */}
        {!isOnline && (
          <div className="order-offline-banner" role="status">
            <strong>You are currently offline.</strong> Review your items here, then reconnect to send your order on WhatsApp.
          </div>
        )}

        {isClosed && (
          <div className="order-closed-banner" role="alert">
            <strong>Temporarily Closed:</strong>{' '}
            {businessStatus.closureNotice ||
              'Sweet Cravings is not accepting new orders right now.'}
            {businessStatus.reopeningNotice ? ` (${businessStatus.reopeningNotice})` : ''}
          </div>
        )}

        {/* Body */}
        <div className="order-drawer-body" ref={drawerBodyRef}>
          {isEmpty ? (
            <div className="order-empty-state">
              <div className="order-empty-icon" aria-hidden="true">🛍️</div>
              <h3>Your order is empty</h3>
              <p>
                Add shawarma, doughnut packs, cupcakes, cakes, parfaits, or small chops from our menu to place a WhatsApp order.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleBrowseMenu}
              >
                Browse Menu
              </button>
            </div>
          ) : step === 'review' ? (
            /* PART 8: FINAL ORDER REVIEW BEFORE WHATSAPP */
            <div className="order-review-panel">
              <div className="review-ref-bar">
                <span>Order Reference</span>
                <strong>{orderRef}</strong>
              </div>

              <div className="review-block">
                <h3 className="review-block-title">Ordered Items</h3>
                <ul className="review-items-list">
                  {orderItems.map((item) => {
                    const hasUnitPrice = typeof item.unitPrice === 'number';
                    return (
                      <li key={item.orderKey} className="review-item-line">
                        <div className="review-item-left">
                          <strong>
                            {item.quantity}× {item.displayName}
                          </strong>
                          {item.isCombo && item.comboSummary && (
                            <span className="review-item-sub">Includes: {item.comboSummary}</span>
                          )}
                          <span className="review-item-sub">
                            {hasUnitPrice
                              ? `Unit price: ${formatNaira(item.unitPrice)}`
                              : 'Custom price — Quotation required'}
                          </span>
                        </div>
                        <div className="review-item-right">
                          {hasUnitPrice ? (
                            <strong>{formatNaira(item.unitPrice * item.quantity)}</strong>
                          ) : (
                            <span className="subtotal-tbc">Quotation</span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="review-block">
                <h3 className="review-block-title">Customer &amp; Fulfilment</h3>
                <div className="review-kv-list">
                  <div className="review-kv">
                    <span>Order Type</span>
                    <strong>{fulfilmentMethod === 'pickup' ? 'PICKUP' : 'DELIVERY'}</strong>
                  </div>
                  <div className="review-kv">
                    <span>Name</span>
                    <strong>{fullName.trim()}</strong>
                  </div>
                  <div className="review-kv">
                    <span>Phone</span>
                    <strong>{phoneNumber.trim()}</strong>
                  </div>
                  {fulfilmentMethod === 'delivery' ? (
                    <>
                      {deliveryFeeInfo.zoneArea && (
                        <div className="review-kv">
                          <span>Area / Zone</span>
                          <strong>{deliveryFeeInfo.zoneArea}</strong>
                        </div>
                      )}
                      <div className="review-kv">
                        <span>Delivery Address</span>
                        <strong>{deliveryAddress.trim()}</strong>
                      </div>
                      {landmark.trim() && (
                        <div className="review-kv">
                          <span>Landmark</span>
                          <strong>{landmark.trim()}</strong>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="review-kv">
                      <span>Pickup Location</span>
                      <strong>
                        {BRAND_INFO.location}, {BRAND_INFO.city}
                      </strong>
                    </div>
                  )}
                  {instructions.trim() && (
                    <div className="review-kv">
                      <span>Instructions</span>
                      <strong>{instructions.trim()}</strong>
                    </div>
                  )}
                </div>
              </div>

              <div className="review-block review-totals-block">
                <h3 className="review-block-title">Totals</h3>
                <div className="review-kv-list">
                  <div className="review-kv">
                    <span>Items Subtotal</span>
                    <strong>{pricedTotal > 0 ? formatNaira(pricedTotal) : 'Quotation required'}</strong>
                  </div>
                  <div className="review-kv">
                    <span>Delivery Fee</span>
                    <strong>{deliveryFeeInfo.label}</strong>
                  </div>
                  <div className="review-kv review-payable-row">
                    <span>Total Payable</span>
                    {exactTotalPayable !== null ? (
                      <strong className="review-payable-amount">
                        {formatNaira(exactTotalPayable)}
                      </strong>
                    ) : (
                      <strong className="review-tbc-amount">
                        To be confirmed
                      </strong>
                    )}
                  </div>
                </div>
                {exactTotalPayable === null && (
                  <p className="review-unconfirmed-note">
                    {!deliveryFeeInfo.confirmed && fulfilmentMethod === 'delivery'
                      ? 'Delivery fee is not yet confirmed and is excluded from the items subtotal above. '
                      : ''}
                    {hasCustomPriceItems
                      ? `Includes ${customItemsCount} custom-priced item${customItemsCount > 1 ? 's' : ''} requiring quotation.`
                      : ''}
                  </p>
                )}
              </div>
            </div>
          ) : (
            /* STEP 1: CART + CHECKOUT DETAILS */
            <form id="multi-order-form" onSubmit={handleProceedToReview} noValidate>
              {hasUnavailableInCart && (
                <div className="cart-unavailable-alert" role="alert">
                  <p>
                    <strong>Unavailable items in your order:</strong>{' '}
                    {unavailableCartItems.map((i) => i.displayName).join(', ')} can no longer be ordered.
                  </p>
                  <button
                    type="button"
                    className="btn cart-remove-unavail-btn"
                    onClick={() =>
                      removeUnavailableItems(
                        unavailableCartItems.flatMap((i) =>
                          i.isCombo && Array.isArray(i.includedProductIds)
                            ? i.includedProductIds
                            : [i.productId]
                        )
                      )
                    }
                  >
                    Remove Unavailable Items
                  </button>
                </div>
              )}

              <div className="order-items-top-bar">
                <span className="order-items-hint">Items &amp; quantities</span>
                <button
                  type="button"
                  className="order-clear-btn"
                  onClick={clearOrder}
                >
                  Clear all
                </button>
              </div>

              <ul className="order-items-list">
                {orderItems.map((item) => {
                  const hasUnitPrice = typeof item.unitPrice === 'number';
                  const subtotal = hasUnitPrice ? item.unitPrice * item.quantity : null;
                  const unavailable = isCartItemUnavailable(item);

                  return (
                    <li
                      key={item.orderKey}
                      className={`order-item-row ${unavailable ? 'is-unavailable-row' : ''}`}
                    >
                      <img
                        src={item.image}
                        alt={item.displayName}
                        className="order-item-img"
                      />

                      <div className="order-item-details">
                        <div className="order-item-top">
                          <h4 className="order-item-name">
                            {item.displayName}
                            {item.isCombo && <span className="combo-tag">Combo</span>}
                          </h4>
                          <button
                            type="button"
                            className="order-item-remove"
                            onClick={() => removeFromOrder(item.orderKey)}
                            aria-label={`Remove ${item.displayName}`}
                          >
                            Remove
                          </button>
                        </div>

                        {item.isCombo && item.comboSummary && (
                          <p className="order-item-combo-sub">Includes: {item.comboSummary}</p>
                        )}

                        {unavailable ? (
                          <p className="order-item-unavail-msg">Currently unavailable — remove to checkout</p>
                        ) : (
                          <p className="order-item-unit-price">
                            {hasUnitPrice
                              ? `${formatNaira(item.unitPrice)} each`
                              : 'Custom price — Quotation required'}
                          </p>
                        )}

                        <div className="order-item-bottom">
                          <div className="drawer-qty-stepper">
                            <button
                              type="button"
                              className="drawer-qty-btn"
                              onClick={() => decrementQuantity(item.orderKey)}
                              disabled={item.quantity <= 1 || unavailable}
                              aria-label={`Decrease quantity of ${item.displayName}`}
                            >
                              −
                            </button>
                            <span className="drawer-qty-val">{item.quantity}</span>
                            <button
                              type="button"
                              className="drawer-qty-btn"
                              onClick={() => incrementQuantity(item.orderKey)}
                              disabled={unavailable}
                              aria-label={`Increase quantity of ${item.displayName}`}
                            >
                              +
                            </button>
                          </div>

                          <div className="order-item-subtotal">
                            {hasUnitPrice ? (
                              <strong>{formatNaira(subtotal)}</strong>
                            ) : (
                              <span className="subtotal-tbc">Quotation required</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* Customer Details & Delivery/Pickup Section */}
              <div className="order-extra-fields">
                <h3 className="order-section-subtitle">Customer &amp; Fulfilment Details</h3>

                <div className={`order-field-group ${formErrors.fullName ? 'has-error' : ''}`}>
                  <label htmlFor="drawerCustomerName" className="order-field-label">
                    Full Name <span className="required-mark">*</span>
                  </label>
                  <input
                    id="drawerCustomerName"
                    type="text"
                    className="order-field-input"
                    placeholder="e.g. Fatima Abdullahi"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      clearFieldError('fullName');
                    }}
                    aria-invalid={Boolean(formErrors.fullName)}
                  />
                  {formErrors.fullName && (
                    <span className="order-field-error" role="alert">
                      {formErrors.fullName}
                    </span>
                  )}
                </div>

                <div className={`order-field-group ${formErrors.phoneNumber ? 'has-error' : ''}`}>
                  <label htmlFor="drawerPhoneNumber" className="order-field-label">
                    Nigerian Phone Number <span className="required-mark">*</span>
                  </label>
                  <input
                    id="drawerPhoneNumber"
                    type="tel"
                    className="order-field-input"
                    placeholder="e.g. 08012345678 or +2348012345678"
                    value={phoneNumber}
                    onChange={(e) => {
                      setPhoneNumber(e.target.value);
                      clearFieldError('phoneNumber');
                    }}
                    aria-invalid={Boolean(formErrors.phoneNumber)}
                  />
                  {formErrors.phoneNumber && (
                    <span className="order-field-error" role="alert">
                      {formErrors.phoneNumber}
                    </span>
                  )}
                </div>

                {/* Fulfilment Toggle */}
                <div className="order-field-group">
                  <span className="order-field-label">
                    Order Type <span className="required-mark">*</span>
                  </span>
                  <div className="fulfilment-toggle" role="radiogroup" aria-label="Order type">
                    <button
                      type="button"
                      role="radio"
                      aria-checked={fulfilmentMethod === 'delivery'}
                      className={`fulfilment-btn ${fulfilmentMethod === 'delivery' ? 'active' : ''}`}
                      onClick={() => handleFulfilmentChange('delivery')}
                    >
                      <span>🛵</span>
                      <span>Delivery</span>
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={fulfilmentMethod === 'pickup'}
                      className={`fulfilment-btn ${fulfilmentMethod === 'pickup' ? 'active' : ''}`}
                      onClick={() => handleFulfilmentChange('pickup')}
                    >
                      <span>🏪</span>
                      <span>Pickup</span>
                    </button>
                  </div>
                </div>

                {fulfilmentMethod === 'delivery' ? (
                  <>
                    {hasZones && (
                      <div className={`order-field-group ${formErrors.selectedZoneId ? 'has-error' : ''}`}>
                        <label htmlFor="drawerDeliveryZone" className="order-field-label">
                          Delivery Area / Zone <span className="required-mark">*</span>
                        </label>
                        <select
                          id="drawerDeliveryZone"
                          className="order-field-input"
                          value={selectedZoneId}
                          onChange={(e) => {
                            setSelectedZoneId(e.target.value);
                            clearFieldError('selectedZoneId');
                          }}
                          aria-invalid={Boolean(formErrors.selectedZoneId)}
                        >
                          <option value="">Select delivery area...</option>
                          {deliveryConfig.zones.map((z) => (
                            <option key={z.id} value={z.id}>
                              {z.area} — {formatNaira(z.fee)}
                            </option>
                          ))}
                          <option value="other">Other Area (Confirm fee on WhatsApp)</option>
                        </select>
                        {formErrors.selectedZoneId && (
                          <span className="order-field-error" role="alert">
                            {formErrors.selectedZoneId}
                          </span>
                        )}
                      </div>
                    )}

                    <div className={`order-field-group ${formErrors.deliveryAddress ? 'has-error' : ''}`}>
                      <label htmlFor="drawerDeliveryAddress" className="order-field-label">
                        Delivery Address (Street, House No. &amp; Area) <span className="required-mark">*</span>
                      </label>
                      <input
                        id="drawerDeliveryAddress"
                        type="text"
                        className="order-field-input"
                        placeholder="e.g. No. 14 Zoo Road, Gandun Albasa"
                        value={deliveryAddress}
                        onChange={(e) => {
                          setDeliveryAddress(e.target.value);
                          clearFieldError('deliveryAddress');
                        }}
                        aria-invalid={Boolean(formErrors.deliveryAddress)}
                      />
                      {formErrors.deliveryAddress && (
                        <span className="order-field-error" role="alert">
                          {formErrors.deliveryAddress}
                        </span>
                      )}
                    </div>

                    <div className="order-field-group">
                      <label htmlFor="drawerLandmark" className="order-field-label">
                        Nearby Landmark (Optional)
                      </label>
                      <input
                        id="drawerLandmark"
                        type="text"
                        className="order-field-input"
                        placeholder="e.g. Opposite First Bank or near Sahad Store"
                        value={landmark}
                        onChange={(e) => setLandmark(e.target.value)}
                      />
                    </div>

                    <div className="order-field-group">
                      <label htmlFor="drawerInstructions" className="order-field-label">
                        Delivery Instructions (Optional)
                      </label>
                      <textarea
                        id="drawerInstructions"
                        rows={2}
                        className="order-field-textarea"
                        placeholder="e.g. Call when outside, extra pepper on shawarma, cake note..."
                        value={instructions}
                        onChange={(e) => setInstructions(e.target.value)}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="pickup-info-box">
                      <span className="pickup-info-icon" aria-hidden="true">📍</span>
                      <div>
                        <strong>Pickup at {BRAND_INFO.location}, {BRAND_INFO.city}</strong>
                        <p>
                          No delivery address needed.
                          {businessStatus.openingHours ? ` Hours: ${businessStatus.openingHours}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="order-field-group">
                      <label htmlFor="drawerPickupNote" className="order-field-label">
                        Pickup Note / Preferred Time (Optional)
                      </label>
                      <textarea
                        id="drawerPickupNote"
                        rows={2}
                        className="order-field-textarea"
                        placeholder="e.g. Will pick up by 4:30 PM, cake inscription..."
                        value={instructions}
                        onChange={(e) => setInstructions(e.target.value)}
                      />
                    </div>
                  </>
                )}
              </div>
            </form>
          )}
        </div>

        {/* Footer Totals & Step Actions */}
        <div className="order-drawer-footer">
          <div className="order-summary-totals">
            <div className="summary-row">
              <span>Items Subtotal</span>
              <strong>{pricedTotal > 0 ? formatNaira(pricedTotal) : '₦0'}</strong>
            </div>
            {!isEmpty && (
              <div className="summary-row">
                <span>Delivery Fee</span>
                <strong className="summary-fulfilment-pill">{deliveryFeeInfo.label}</strong>
              </div>
            )}
            <div className="summary-row summary-total-row">
              <span>{exactTotalPayable !== null ? 'Total Payable' : 'Priced Items Total'}</span>
              <strong className="summary-total-amount">
                {exactTotalPayable !== null
                  ? formatNaira(exactTotalPayable)
                  : pricedTotal > 0
                    ? formatNaira(pricedTotal)
                    : 'Quotation'}
              </strong>
            </div>
            {!isEmpty && !deliveryFeeInfo.confirmed && fulfilmentMethod === 'delivery' && (
              <p className="summary-custom-note">
                Delivery fee is unconfirmed and is NOT included in the items total above. It will be confirmed on WhatsApp.
              </p>
            )}
            {hasCustomPriceItems && (
              <p className="summary-custom-note">
                Includes {customItemsCount} custom-priced {customItemsCount === 1 ? 'item' : 'items'} requiring quotation on WhatsApp.
              </p>
            )}
          </div>

          {isEmpty ? (
            <button
              type="button"
              className="btn btn-whatsapp order-submit-btn"
              disabled
              aria-disabled="true"
            >
              <span>Add items to Order</span>
            </button>
          ) : step === 'review' ? (
            <div className="review-footer-actions">
              <button
                type="button"
                className="btn btn-outline review-back-btn"
                onClick={() => setStep('cart')}
              >
                ← Edit
              </button>
              <button
                type="button"
                className="btn btn-whatsapp review-send-btn"
                onClick={handleSendWhatsApp}
                disabled={!isOnline || isClosed || hasUnavailableInCart}
              >
                <span>
                  {isOnline ? 'Send Order on WhatsApp' : 'Offline — Reconnect to Send'}
                </span>
              </button>
            </div>
          ) : (
            <button
              type="submit"
              form="multi-order-form"
              className="btn btn-primary order-submit-btn"
              disabled={isClosed || hasUnavailableInCart || isCheckingStore}
            >
              <span>
                {isClosed
                  ? 'Temporarily Closed'
                  : hasUnavailableInCart
                    ? 'Remove Unavailable Items'
                    : isCheckingStore
                      ? 'Verifying Availability...'
                      : 'Review Order →'}
              </span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
};

export default OrderDrawer;
