import { useState, useMemo } from 'react';
import {
  BRAND_INFO,
  PRODUCTS,
  formatNaira,
  getOrderKey,
  validateCustomerOrderDetails,
  resolveDeliveryFee,
  generateOrderReference,
  createMultiProductWhatsAppLink,
} from '../data/products';
import { useOrder } from '../context/OrderContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import './ContactSection.css';

const ContactSection = () => {
  const { totalItemsCount, openOrder } = useOrder();
  const {
    businessStatus,
    deliveryConfig,
    isProductAvailable,
    refreshStoreState,
  } = useStore();
  const { showToast } = useToast();
  const isOnline = useOnlineStatus();

  const selectableItems = useMemo(() => {
    const list = [];
    PRODUCTS.forEach((prod) => {
      const available = isProductAvailable(prod.id);
      if (Array.isArray(prod.priceOptions) && prod.priceOptions.length > 0) {
        prod.priceOptions.forEach((opt) => {
          list.push({
            orderKey: getOrderKey(prod.id, opt.id),
            productId: prod.id,
            name: prod.name,
            optionLabel: opt.label,
            displayName: `${prod.name} (${opt.label})`,
            unitPrice: opt.unitPrice,
            priceDisplay: formatNaira(opt.unitPrice),
            orderType: prod.orderType || null,
            isAvailable: available,
            quantity: 1,
          });
        });
      } else {
        list.push({
          orderKey: getOrderKey(prod.id, null),
          productId: prod.id,
          name: prod.name,
          optionLabel: prod.unitLabel || null,
          displayName: prod.unitLabel ? `${prod.name} (${prod.unitLabel})` : prod.name,
          unitPrice: typeof prod.unitPrice === 'number' ? prod.unitPrice : null,
          priceDisplay: prod.price,
          orderType: prod.orderType || null,
          isAvailable: available,
          quantity: 1,
        });
      }
    });
    return list;
  }, [isProductAvailable]);

  const [selectedOrderKey, setSelectedOrderKey] = useState(selectableItems[0].orderKey);
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [fulfilmentMethod, setFulfilmentMethod] = useState('delivery');
  const [selectedZoneId, setSelectedZoneId] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [instructions, setInstructions] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const chosenItem =
    selectableItems.find((item) => item.orderKey === selectedOrderKey) ||
    selectableItems[0];

  const hasZones =
    deliveryConfig.mode === 'zones' &&
    Array.isArray(deliveryConfig.zones) &&
    deliveryConfig.zones.length > 0;

  const deliveryFeeInfo = resolveDeliveryFee(
    deliveryConfig,
    fulfilmentMethod,
    selectedZoneId
  );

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

  const handleCustomOrderSubmit = async (e) => {
    e.preventDefault();
    if (!isOnline) {
      showToast('Please connect to the internet to send your order on WhatsApp.', 'warning');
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
      return;
    }

    setIsSubmitting(true);
    const latestState = await refreshStoreState();
    setIsSubmitting(false);

    const latestClosed = latestState
      ? !latestState.businessStatus?.isAcceptingOrders
      : !businessStatus.isAcceptingOrders;
    if (latestClosed) {
      showToast('Sweet Cravings is temporarily closed and not accepting new orders.', 'warning');
      return;
    }

    const latestUnavailable = latestState
      ? latestState.unavailableProductIds || []
      : null;
    if (!isProductAvailable(chosenItem.productId, latestUnavailable)) {
      showToast(`${chosenItem.displayName} is currently unavailable.`, 'warning');
      return;
    }

    setFormErrors({});
    const waUrl = createMultiProductWhatsAppLink([chosenItem], details, {
      orderRef: generateOrderReference(),
      deliveryConfig: latestState?.deliveryConfig || deliveryConfig,
      deliveryFeeInfo,
    });

    if (waUrl) {
      showToast('Opening WhatsApp with your formatted order...', 'success');
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const isClosed = !businessStatus.isAcceptingOrders;

  return (
    <section id="contact" className="section contact-section">
      <div className="container">
        <div className="section-header">
          <span className="section-tag">Get in Touch</span>
          <h2 className="section-title">Visit Us or Order Now</h2>
          <p className="section-subtitle">
            Reach out via WhatsApp, call us directly, or follow our updates on Instagram.
          </p>
        </div>

        {/* Compact Contact Info Cards Grid */}
        <div className="contact-cards-grid">
          <div className="contact-card card-whatsapp">
            <div className="contact-card-icon wa-bubble" aria-hidden="true">💬</div>
            <h3 className="card-title">WhatsApp</h3>
            <p className="card-value">{BRAND_INFO.phoneRaw}</p>
            <a
              href={`https://wa.me/${BRAND_INFO.whatsappNumber}?text=${encodeURIComponent('Hello Sweet Cravings, I would like to make an inquiry.')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp card-action-btn"
            >
              Chat on WhatsApp
            </a>
          </div>

          <div className="contact-card">
            <div className="contact-card-icon phone-bubble" aria-hidden="true">📞</div>
            <h3 className="card-title">Phone</h3>
            <p className="card-value">{BRAND_INFO.phone}</p>
            <a href={`tel:${BRAND_INFO.phone}`} className="btn btn-secondary card-action-btn">
              Call {BRAND_INFO.phone}
            </a>
          </div>

          <div className="contact-card">
            <div className="contact-card-icon loc-bubble" aria-hidden="true">📍</div>
            <h3 className="card-title">Location</h3>
            <p className="card-value">{BRAND_INFO.location}</p>
            <p className="card-desc">
              {BRAND_INFO.city}
              {businessStatus.openingHours ? ` • ${businessStatus.openingHours}` : ''}
            </p>
          </div>

          <div className="contact-card">
            <div className="contact-card-icon ig-bubble" aria-hidden="true">📸</div>
            <h3 className="card-title">Instagram</h3>
            <p className="card-value ig-handle">{BRAND_INFO.instagram}</p>
            <a
              href={BRAND_INFO.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline card-action-btn"
            >
              Follow on Instagram
            </a>
          </div>
        </div>

        {/* Quick WhatsApp Order Assistant */}
        <div className="quick-order-form-container">
          <div className="form-info-side">
            <div className="form-brand-badge-row">
              <img
                src={BRAND_INFO.logo}
                alt={BRAND_INFO.name}
                className="form-brand-logo"
                width="34"
                height="34"
              />
              <span className="section-tag">Quick Single-Item Order</span>
            </div>
            <h3 className="form-heading">Order One Item or Request a Quote</h3>
            <p className="form-text">
              Need to quickly order one treat or request a custom cake quote? Fill your details below. For multiple items in one order, add treats from the menu above and use <strong>My Order</strong>.
            </p>

            {totalItemsCount > 0 && (
              <div className="contact-multi-order-callout">
                <p>
                  You have <strong>{totalItemsCount}</strong>{' '}
                  {totalItemsCount === 1 ? 'item' : 'items'} in your cart.
                </p>
                <button
                  type="button"
                  className="btn btn-primary contact-open-order-btn"
                  onClick={openOrder}
                >
                  Open My Order Summary ({totalItemsCount})
                </button>
              </div>
            )}
          </div>

          <div className="form-card-side">
            {isClosed && (
              <div className="contact-closed-alert" role="alert">
                <strong>Temporarily Closed:</strong>{' '}
                {businessStatus.closureNotice ||
                  'Sweet Cravings is not accepting new orders right now.'}
              </div>
            )}

            <form onSubmit={handleCustomOrderSubmit} className="order-builder-form" noValidate>
              <div className="form-group">
                <label htmlFor="productSelect" className="form-label">
                  Choose Item
                </label>
                <select
                  id="productSelect"
                  className="form-select"
                  value={selectedOrderKey}
                  onChange={(e) => setSelectedOrderKey(e.target.value)}
                >
                  {selectableItems.map((item) => (
                    <option key={item.orderKey} value={item.orderKey} disabled={!item.isAvailable}>
                      {item.displayName} — {item.priceDisplay}
                      {!item.isAvailable ? ' (Currently unavailable)' : ''}
                    </option>
                  ))}
                </select>
                {!chosenItem.isAvailable && (
                  <span className="form-error-msg" role="alert">
                    This item is currently unavailable. Please select another available item.
                  </span>
                )}
              </div>

              <div className="form-two-col">
                <div className={`form-group ${formErrors.fullName ? 'has-error' : ''}`}>
                  <label htmlFor="customerName" className="form-label">
                    Full Name <span className="required-star">*</span>
                  </label>
                  <input
                    type="text"
                    id="customerName"
                    className="form-input"
                    placeholder="e.g. Fatima Abdullahi"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      clearFieldError('fullName');
                    }}
                  />
                  {formErrors.fullName && (
                    <span className="form-error-msg" role="alert">{formErrors.fullName}</span>
                  )}
                </div>

                <div className={`form-group ${formErrors.phoneNumber ? 'has-error' : ''}`}>
                  <label htmlFor="customerPhone" className="form-label">
                    Phone Number <span className="required-star">*</span>
                  </label>
                  <input
                    type="tel"
                    id="customerPhone"
                    className="form-input"
                    placeholder="e.g. 08012345678"
                    value={phoneNumber}
                    onChange={(e) => {
                      setPhoneNumber(e.target.value);
                      clearFieldError('phoneNumber');
                    }}
                  />
                  {formErrors.phoneNumber && (
                    <span className="form-error-msg" role="alert">{formErrors.phoneNumber}</span>
                  )}
                </div>
              </div>

              <div className="form-group">
                <span className="form-label">
                  Order Type <span className="required-star">*</span>
                </span>
                <div className="contact-fulfilment-toggle" role="radiogroup" aria-label="Quick order type">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={fulfilmentMethod === 'delivery'}
                    className={`contact-fulfilment-btn ${fulfilmentMethod === 'delivery' ? 'active' : ''}`}
                    onClick={() => handleFulfilmentChange('delivery')}
                  >
                    <span>🛵 Delivery</span>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={fulfilmentMethod === 'pickup'}
                    className={`contact-fulfilment-btn ${fulfilmentMethod === 'pickup' ? 'active' : ''}`}
                    onClick={() => handleFulfilmentChange('pickup')}
                  >
                    <span>🏪 Pickup</span>
                  </button>
                </div>
              </div>

              {fulfilmentMethod === 'delivery' ? (
                <>
                  {hasZones && (
                    <div className={`form-group ${formErrors.selectedZoneId ? 'has-error' : ''}`}>
                      <label htmlFor="contactZoneSelect" className="form-label">
                        Delivery Area / Zone <span className="required-star">*</span>
                      </label>
                      <select
                        id="contactZoneSelect"
                        className="form-select"
                        value={selectedZoneId}
                        onChange={(e) => {
                          setSelectedZoneId(e.target.value);
                          clearFieldError('selectedZoneId');
                        }}
                      >
                        <option value="">Select delivery area...</option>
                        {deliveryConfig.zones.map((z) => (
                          <option key={z.id} value={z.id}>
                            {z.area} — {formatNaira(z.fee)}
                          </option>
                        ))}
                        <option value="other">Other Area (Confirm delivery fee on WhatsApp)</option>
                      </select>
                      {formErrors.selectedZoneId && (
                        <span className="form-error-msg" role="alert">{formErrors.selectedZoneId}</span>
                      )}
                    </div>
                  )}

                  <div className="form-two-col">
                    <div className={`form-group ${formErrors.deliveryAddress ? 'has-error' : ''}`}>
                      <label htmlFor="contactDeliveryAddress" className="form-label">
                        Delivery Address <span className="required-star">*</span>
                      </label>
                      <input
                        type="text"
                        id="contactDeliveryAddress"
                        className="form-input"
                        placeholder="Street, house number & area"
                        value={deliveryAddress}
                        onChange={(e) => {
                          setDeliveryAddress(e.target.value);
                          clearFieldError('deliveryAddress');
                        }}
                      />
                      {formErrors.deliveryAddress && (
                        <span className="form-error-msg" role="alert">{formErrors.deliveryAddress}</span>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor="contactLandmark" className="form-label">
                        Nearby Landmark (Optional)
                      </label>
                      <input
                        type="text"
                        id="contactLandmark"
                        className="form-input"
                        placeholder="e.g. Near First Bank"
                        value={landmark}
                        onChange={(e) => setLandmark(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="contact-fee-note">
                    <strong>Delivery Fee:</strong> {deliveryFeeInfo.label}
                  </div>
                </>
              ) : (
                <div className="contact-pickup-notice">
                  <strong>Pickup at {BRAND_INFO.location}, {BRAND_INFO.city}</strong>
                  {businessStatus.openingHours ? ` (${businessStatus.openingHours})` : ''}
                </div>
              )}

              <div className="form-group">
                <label htmlFor="deliveryNote" className="form-label">
                  {fulfilmentMethod === 'pickup'
                    ? 'Pickup Note / Preferred Time (Optional)'
                    : 'Delivery Instructions (Optional)'}
                </label>
                <textarea
                  id="deliveryNote"
                  className="form-textarea"
                  rows={2}
                  placeholder="e.g. Call on arrival, extra pepper on shawarma..."
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                ></textarea>
              </div>

              <button
                type="submit"
                className="btn btn-whatsapp btn-full-submit"
                disabled={!isOnline || isClosed || !chosenItem.isAvailable || isSubmitting}
              >
                <span>
                  {isClosed
                    ? 'Temporarily Closed'
                    : !chosenItem.isAvailable
                      ? 'Selected Item Unavailable'
                      : !isOnline
                        ? 'Connect to Internet to Order'
                        : isSubmitting
                          ? 'Checking availability...'
                          : `Send Order to WhatsApp (${BRAND_INFO.phoneRaw})`}
                </span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ContactSection;
