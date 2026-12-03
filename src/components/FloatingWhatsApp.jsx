import { formatNaira } from '../data/products';
import { useOrder } from '../context/OrderContext';
import './FloatingWhatsApp.css';

const FloatingWhatsApp = () => {
  const { totalItemsCount, pricedTotal, hasCustomPriceItems, openOrder } = useOrder();

  if (totalItemsCount > 0) {
    return (
      <div className="floating-order-bar-wrap">
        <button
          type="button"
          className="floating-order-bar"
          onClick={openOrder}
          aria-label={`Open cart (${totalItemsCount} items)`}
        >
          <span className="floating-order-badge">{totalItemsCount}</span>
          <span className="floating-order-text">
            <strong>View Cart</strong>
            <span className="floating-order-total">
              {pricedTotal > 0 ? formatNaira(pricedTotal) : ''}
              {pricedTotal > 0 && hasCustomPriceItems ? ' + Quote' : ''}
              {pricedTotal === 0 && hasCustomPriceItems ? 'Quotation items' : ''}
            </span>
          </span>
          <span className="floating-order-cta">Checkout →</span>
        </button>
      </div>
    );
  }

  return (
    <div className="floating-wa-wrapper">
      <button
        type="button"
        className="floating-cart-pill"
        onClick={openOrder}
        aria-label="Open shopping cart (0 items)"
        title="View Order Cart"
      >
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
          <line x1="3" y1="6" x2="21" y2="6" />
          <path d="M16 10a4 4 0 0 1-8 0" />
        </svg>
        <span className="floating-cart-label">Cart</span>
        <span className="floating-cart-zero-badge">0</span>
      </button>
    </div>
  );
};

export default FloatingWhatsApp;
