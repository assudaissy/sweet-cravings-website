import { useState } from 'react';
import { formatNaira, getOrderKey } from '../data/products';
import { useOrder } from '../context/OrderContext';
import './ProductCard.css';

const ProductCard = ({ product }) => {
  const isPriced = product.hasExactPrice;
  const hasOptions = Array.isArray(product.priceOptions) && product.priceOptions.length > 0;
  const [selectedOptionId, setSelectedOptionId] = useState(
    hasOptions ? product.priceOptions[0].id : null
  );

  const {
    orderItems,
    addToOrder,
    incrementQuantity,
    decrementQuantity,
    removeFromOrder,
    openOrder,
  } = useOrder();

  const selectedOption = hasOptions
    ? product.priceOptions.find((opt) => opt.id === selectedOptionId) || product.priceOptions[0]
    : null;

  const orderKey = getOrderKey(product.id, selectedOption ? selectedOption.id : null);
  const cartItem = orderItems.find((item) => item.orderKey === orderKey);

  return (
    <div className={`product-card ${product.isFeatured ? 'is-featured-card' : ''} ${cartItem ? 'is-in-order' : ''}`}>
      {/* Product Image & Badges */}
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

        {/* Badges container */}
        <div className="product-badges-top">
          {product.badge && (
            <span className={`product-badge ${product.badge === 'Bestseller' ? 'badge-bestseller' : 'badge-standard'}`}>
              {product.badge}
            </span>
          )}
        </div>

        {/* Category tag */}
        <span className="product-category-chip">{product.categoryName}</span>
      </div>

      {/* Card Content */}
      <div className="product-info">
        <div className="product-rating-row">
          <span className="product-rating-stars">★ {product.rating || '4.9'}</span>
          <span className="product-kitchen-tag">Sweet Cravings Fresh</span>
        </div>

        <h3 className="product-name">{product.name}</h3>
        <p className="product-description">{product.description}</p>

        {/* Size / Pack Options Selector for multi-option products */}
        {hasOptions && (
          <div className="product-variant-selector" role="group" aria-label={`Select option for ${product.name}`}>
            <span className="variant-label">Select Option:</span>
            <div className="variant-pills">
              {product.priceOptions.map((opt) => {
                const optInOrder = orderItems.find(
                  (item) => item.orderKey === getOrderKey(product.id, opt.id)
                );
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`variant-pill ${selectedOption?.id === opt.id ? 'active' : ''}`}
                    onClick={() => setSelectedOptionId(opt.id)}
                  >
                    <span>{opt.label} ({formatNaira(opt.unitPrice)})</span>
                    {optInOrder && <span className="variant-qty-dot">{optInOrder.quantity}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Pricing & Order Section */}
        <div className="product-footer">
          <div className="product-price-wrapper">
            <span className="price-label">Price</span>
            <div className={`product-price-value ${isPriced ? 'price-exact' : 'price-contact'}`}>
              {product.price}
            </div>
            {product.optionsText && !hasOptions && (
              <span className="product-options-chip">{product.optionsText}</span>
            )}
          </div>

          <div className="product-action-controls">
            {!cartItem ? (
              <button
                type="button"
                className="btn btn-primary product-order-btn"
                onClick={() => addToOrder(product, selectedOption)}
                aria-label={`Add ${product.name} to order`}
              >
                <span className="add-plus-icon">+</span>
                <span>Add to Order</span>
              </button>
            ) : (
              <div className="card-added-controls">
                <div className="card-qty-stepper" aria-label={`Quantity controls for ${cartItem.displayName}`}>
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
      </div>
    </div>
  );
};

export default ProductCard;
