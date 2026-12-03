import {
  formatNaira,
  createGeneralWhatsAppLink,
} from '../data/products';
import { useStore } from '../context/StoreContext';
import { useOrder } from '../context/OrderContext';
import './PromotionsSection.css';

const PromotionsSection = () => {
  const { activePromotions, businessStatus } = useStore();
  const {
    orderItems,
    addComboToOrder,
    incrementQuantity,
    decrementQuantity,
    removeFromOrder,
    openOrder,
  } = useOrder();

  const isClosed = !businessStatus.isAcceptingOrders;

  return (
    <section id="promotions" className="promotions-section">
      <div className="container">
        {activePromotions.length > 0 ? (
          <>
            <div className="promo-header-row">
              <div>
                <span className="section-tag">Specials &amp; Combos</span>
                <h2 className="promo-section-title">Promotions &amp; Combo Deals</h2>
              </div>
              <p className="promo-section-sub">
                Bundled directly from our fresh menu items.
              </p>
            </div>

            <div className="promo-grid">
              {activePromotions.map((promo) => {
                const comboKey = `combo__${promo.id}`;
                const cartItem = orderItems.find((i) => i.orderKey === comboKey);
                const disabled = isClosed || promo.hasUnavailableItem;

                return (
                  <article
                    key={promo.id}
                    className={`promo-card ${promo.hasUnavailableItem ? 'is-unavailable' : ''}`}
                  >
                    <div className="promo-img-wrap">
                      <img
                        src={promo.primaryImage}
                        alt={promo.title}
                        className="promo-img"
                        loading="lazy"
                      />
                      {promo.hasGenuineDiscount && !promo.hasUnavailableItem && (
                        <span className="promo-savings-badge">
                          Save {formatNaira(promo.savingsAmount)} ({promo.savingsPercent}% off)
                        </span>
                      )}
                      {promo.hasUnavailableItem && (
                        <span className="promo-unavail-badge">Currently unavailable</span>
                      )}
                    </div>

                    <div className="promo-body">
                      <h3 className="promo-title">{promo.title}</h3>
                      <p className="promo-includes">
                        <strong>Includes:</strong> {promo.comboSummary}
                      </p>
                      {promo.description && (
                        <p className="promo-desc">{promo.description}</p>
                      )}

                      <div className="promo-footer">
                        <div className="promo-price-col">
                          {promo.hasGenuineDiscount && typeof promo.regularTotal === 'number' && (
                            <span className="promo-regular-price">
                              {formatNaira(promo.regularTotal)}
                            </span>
                          )}
                          <strong className="promo-final-price">
                            {typeof promo.effectivePrice === 'number'
                              ? formatNaira(promo.effectivePrice)
                              : 'Quotation required'}
                          </strong>
                        </div>

                        <div className="promo-actions">
                          {promo.hasUnavailableItem ? (
                            <button
                              type="button"
                              className="btn promo-disabled-btn"
                              disabled
                            >
                              Unavailable
                            </button>
                          ) : !cartItem ? (
                            <button
                              type="button"
                              className="btn btn-primary promo-add-btn"
                              onClick={() => addComboToOrder(promo)}
                              disabled={disabled}
                            >
                              + Add Combo
                            </button>
                          ) : (
                            <div className="promo-added-wrap">
                              <div className="card-qty-stepper">
                                <button
                                  type="button"
                                  className="qty-step-btn"
                                  onClick={() => decrementQuantity(comboKey)}
                                  disabled={cartItem.quantity <= 1}
                                  aria-label={`Decrease quantity of ${promo.title}`}
                                >
                                  −
                                </button>
                                <span className="qty-step-value">{cartItem.quantity}</span>
                                <button
                                  type="button"
                                  className="qty-step-btn"
                                  onClick={() => incrementQuantity(comboKey)}
                                  aria-label={`Increase quantity of ${promo.title}`}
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
                                  onClick={() => removeFromOrder(comboKey)}
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        ) : (
          <div className="promo-compact-notice">
            <div className="promo-notice-left">
              <span className="promo-notice-badge">Promotions &amp; Event Packs</span>
              <p className="promo-notice-text">
                Planning a party, birthday box, or group order? Ask us about custom bundle pricing directly on WhatsApp.
              </p>
            </div>
            <a
              href={createGeneralWhatsAppLink(
                'Hello Sweet Cravings, I would like to ask about combo deals or group/event packs.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline promo-inquire-btn"
            >
              Ask About Bundles
            </a>
          </div>
        )}
      </div>
    </section>
  );
};

export default PromotionsSection;
