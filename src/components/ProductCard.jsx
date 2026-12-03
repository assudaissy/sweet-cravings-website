import { useState } from 'react';
import { formatNaira, getOrderKey } from '../data/products';
import { useOrder } from '../context/OrderContext';
import { useStore } from '../context/StoreContext';
import './ProductCard.css';

const ProductCard = ({ product }) => {
  const isPriced = product.hasExactPrice;
  const hasOptions = Array.isArray(product.priceOptions) && product.priceOptions.length > 0;
  const [selectedOptionId, setSelectedOptionId] = useState(
    hasOptions ? product.priceOptions[0].id : null
  );

  const { isProductAvailable, businessStatus } = useStore();
  const {
    orderItems,
    addToOrder,
    incrementQuantity,
    decrementQuantity,
    removeFromOrder,
    openOrder,
  } = useOrder();

  const isAvailable = isProductAvailable(product.id);
  const isClosed = !businessStatus.isAcceptingOrders;

  const selectedOption = hasOptions
    ? product.priceOptions.find((opt) => opt.id === selectedOptionId) || product.priceOptions[0]
    : null;

  const orderKey = getOrderKey(product.id, selectedOption ? selectedOption.id : null);
  const cartItem = orderItems.find((item) => item.orderKey === orderKey);

  return (
    <article
      className={`product-card ${product.isFeatured ? 'is-featured-card' : ''} ${cartItem ? 'is-in-order' : ''
        } ${!isAvailable ? 'is-unavailable-card' : ''}`}
    >
      {/* Top Row: Thumbnail + Main Info */}
      <div className="product-card-top">
        <div className="product-image-container">
          <img
            src={product.image}
            alt={product.name}
            className="product-image"
            loading="lazy"
            onError={(e) => {
              e.currentTarget.src = '/images/chicken-shawarma.jpg';
            }}
          />
          {!isAvailable && (
            <span className="product-unavailable-overlay">Unavailable</span>
          )}
        </div>

        <div className="product-info">
          <div className="product-title-row">
            <h4 className="product-name">{product.name}</h4>
            {isAvailable && product.badge && (
              <span
                className={`product-badge ${product.badge === 'Bestseller' ? 'badge-bestseller' : 'badge-standard'
                  }`}
              >
                {product.badge}
              </span>
            )}
          </div>

          <p className="product-description">{product.description}</p>

          {!isAvailable && (
            <p className="product-unavailable-status" role="status">
              Currently unavailable
            </p>
          )}
        </div>
      </div>

      {/* Size / Pack Options Selector for multi-option products */}
      {hasOptions && (
        <div
          className="product-variant-selector"
          role="group"
          aria-label={`Select option for ${product.name}`}
        >
          <span className="variant-label">Option:</span>
          <div className="variant-pills">
            {product.priceOptions.map((opt) => {
              const optInOrder = orderItems.find(
                (item) => item.orderKey === getOrderKey(product.id, opt.id)
              );
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={!isAvailable}
                  className={`variant-pill ${selectedOption?.id === opt.id ? 'active' : ''}`}
                  onClick={() => setSelectedOptionId(opt.id)}
                >
                  <span>
                    {opt.label} ({formatNaira(opt.unitPrice)})
                  </span>
                  {optInOrder && <span className="variant-qty-dot">{optInOrder.quantity}</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Pricing & Order Controls */}
      <div className="product-footer">
        <div className="product-price-wrapper">
          <div className={`product-price-value ${isPriced ? 'price-exact' : 'price-contact'}`}>
            {product.price}
          </div>
          {product.optionsText && !hasOptions && (
            <span className="product-options-chip">{product.optionsText}</span>
          )}
        </div>

        <div className="product-action-controls">
          {!isAvailable ? (
            <button
              type="button"
              className="btn product-unavailable-btn"
              disabled
              aria-disabled="true"
            >
              Currently unavailable
            </button>
          ) : !cartItem ? (
            <button
              type="button"
              className="btn btn-primary product-order-btn"
              onClick={() => addToOrder(product, selectedOption)}
              disabled={isClosed}
              aria-disabled={isClosed}
              aria-label={`Add ${product.name} to order`}
            >
              <span className="add-plus-icon" aria-hidden="true">+</span>
              <span>{isClosed ? 'Closed' : 'Add to Order'}</span>
            </button>
          ) : (
            <div className="card-added-controls">
              <div
                className="card-qty-stepper"
                aria-label={`Quantity controls for ${cartItem.displayName}`}
              >
                <button
                  type="button"
                  className="qty-step-btn"
                  onClick={() => decrementQuantity(orderKey)}
                  disabled={cartItem.quantity <= 1}
                  aria-label="Decrease quantity"
                  title="Decrease quantity"
                >
                  −
                </button>
                <span className="qty-step-value" aria-live="polite">
                  {cartItem.quantity}
                </span>
                <button
                  type="button"
                  className="qty-step-btn"
                  onClick={() => incrementQuantity(orderKey)}
                  aria-label="Increase quantity"
                  title="Increase quantity"
                >
                  +
                </button>
              </div>
              <div className="card-added-actions">
                <button
                  type="button"
                  className="card-view-order-link"
                  onClick={openOrder}
                >
                  ✓ Added • View
                </button>
                <button
                  type="button"
                  className="card-remove-btn"
                  onClick={() => removeFromOrder(orderKey)}
                  aria-label={`Remove ${cartItem.displayName} from order`}
                  title="Remove from order"
                >
                  Remove
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
