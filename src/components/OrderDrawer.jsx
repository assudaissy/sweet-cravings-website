import { useState, useEffect } from 'react';
import {
  formatNaira,
  createMultiProductWhatsAppLink,
} from '../data/products';
import { useOrder } from '../context/OrderContext';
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
    totalItemsCount,
    pricedTotal,
    hasCustomPriceItems,
    customItemsCount,
  } = useOrder();

  const [customerName, setCustomerName] = useState('');
  const [deliveryNote, setDeliveryNote] = useState('');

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
  const whatsappUrl = isEmpty
    ? ''
    : createMultiProductWhatsAppLink(orderItems, customerName, deliveryNote);

  const handleBrowseMenu = () => {
    closeOrder();
    const menuEl = document.getElementById('menu');
    if (menuEl) {
      menuEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={`order-drawer-backdrop ${isOrderOpen ? 'open' : ''}`}
        onClick={closeOrder}
        aria-hidden={!isOrderOpen}
      />

      {/* Drawer Panel */}
      <aside
        className={`order-drawer ${isOrderOpen ? 'open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Your Sweet Cravings Order Summary"
        aria-hidden={!isOrderOpen}
      >
        {/* Header */}
        <div className="order-drawer-header">
          <div className="order-drawer-title-group">
            <h2 className="order-drawer-title">Your Order</h2>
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

        {/* Body */}
        <div className="order-drawer-body">
          {isEmpty ? (
            <div className="order-empty-state">
              <div className="order-empty-icon">🛍️</div>
              <h3>Your order is empty</h3>
              <p>
                Add shawarma, doughnut packs, cakes, parfaits, or small chops from our menu to build your WhatsApp order.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleBrowseMenu}
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <>
              <div className="order-items-top-bar">
                <span className="order-items-hint">Review items &amp; adjust quantities</span>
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

                  return (
                    <li key={item.orderKey} className="order-item-row">
                      <img
                        src={item.image}
                        alt={item.displayName}
                        className="order-item-img"
                      />

                      <div className="order-item-details">
                        <div className="order-item-top">
                          <h4 className="order-item-name">{item.displayName}</h4>
                          <button
                            type="button"
                            className="order-item-remove"
                            onClick={() => removeFromOrder(item.orderKey)}
                            aria-label={`Remove ${item.displayName}`}
                            title="Remove item"
                          >
                            Remove
                          </button>
                        </div>

                        <p className="order-item-unit-price">
                          {hasUnitPrice
                            ? `${formatNaira(item.unitPrice)} each`
                            : item.orderType === 'quote'
                              ? 'Custom price — Quote on WhatsApp'
                              : 'Price confirmation on WhatsApp'}
                        </p>

                        <div className="order-item-bottom">
                          <div className="drawer-qty-stepper">
                            <button
                              type="button"
                              className="drawer-qty-btn"
                              onClick={() => decrementQuantity(item.orderKey)}
                              disabled={item.quantity <= 1}
                              aria-label={`Decrease quantity of ${item.displayName}`}
                            >
                              −
                            </button>
                            <span className="drawer-qty-val">{item.quantity}</span>
                            <button
                              type="button"
                              className="drawer-qty-btn"
                              onClick={() => incrementQuantity(item.orderKey)}
                              aria-label={`Increase quantity of ${item.displayName}`}
                            >
                              +
                            </button>
                          </div>

                          <div className="order-item-subtotal">
                            {hasUnitPrice ? (
                              <strong>{formatNaira(subtotal)}</strong>
                            ) : (
                              <span className="subtotal-tbc">Price TBD</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* Optional Customer Details for Nigerian convenience */}
              <div className="order-extra-fields">
                <div className="order-field-group">
                  <label htmlFor="drawerCustomerName" className="order-field-label">
                    Your Name (Optional)
                  </label>
                  <input
                    id="drawerCustomerName"
                    type="text"
                    className="order-field-input"
                    placeholder="e.g. Fatima or Ahmad"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                  />
                </div>
                <div className="order-field-group">
                  <label htmlFor="drawerDeliveryNote" className="order-field-label">
                    Delivery Address or Special Note (Optional)
                  </label>
                  <textarea
                    id="drawerDeliveryNote"
                    rows={2}
                    className="order-field-textarea"
                    placeholder="e.g. Pickup at 3pm, extra spicy shawarma, or custom cake message..."
                    value={deliveryNote}
                    onChange={(e) => setDeliveryNote(e.target.value)}
                  />
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer Totals & Final WhatsApp Order CTA */}
        <div className="order-drawer-footer">
          <div className="order-summary-totals">
            <div className="summary-row">
              <span>Items Selected</span>
              <strong>{totalItemsCount}</strong>
            </div>
            <div className="summary-row summary-total-row">
              <span>Total (Priced Items)</span>
              <strong className="summary-total-amount">
                {pricedTotal > 0 ? formatNaira(pricedTotal) : '₦0'}
              </strong>
            </div>
            {hasCustomPriceItems && (
              <p className="summary-custom-note">
                Includes {customItemsCount} custom-priced {customItemsCount === 1 ? 'item' : 'items'} requiring price confirmation / quotation on WhatsApp.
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
              <span>Add items to Order on WhatsApp</span>
            </button>
          ) : (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp order-submit-btn"
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.664-.699c.971.53 1.848.813 2.796.813h.005c3.179 0 5.767-2.587 5.767-5.766.001-3.18-2.585-5.767-5.767-5.767zm0 10.378c-.85 0-1.68-.228-2.408-.659l-.173-.102-1.789.47.477-1.745-.112-.178c-.475-.755-.726-1.636-.725-2.544.001-2.541 2.068-4.608 4.61-4.608 2.542 0 4.609 2.067 4.61 4.608 0 2.542-2.068 4.608-4.61 4.608zm2.527-3.447c-.139-.069-.821-.405-.948-.451-.127-.046-.22-.069-.312.07-.093.139-.359.451-.44.544-.081.093-.162.104-.301.035-.139-.07-.587-.216-1.118-.689-.413-.368-.692-.823-.773-.962-.081-.139-.009-.214.061-.283.063-.062.139-.162.208-.243.069-.081.093-.139.139-.231.046-.093.023-.174-.012-.243-.035-.07-.312-.751-.428-1.029-.112-.269-.227-.233-.312-.237-.081-.005-.174-.006-.266-.006-.093 0-.243.035-.37.174-.127.139-.486.475-.486 1.157 0 .683.497 1.343.567 1.436.07.093.979 1.494 2.371 2.096.331.143.59.229.791.293.333.106.636.091.876.055.267-.04.821-.336.937-.66.116-.324.116-.602.081-.66-.035-.058-.128-.093-.267-.162z" />
              </svg>
              <span>Order on WhatsApp</span>
            </a>
          )}
        </div>
      </aside>
    </>
  );
};

export default OrderDrawer;
