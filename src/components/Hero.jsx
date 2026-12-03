import { BRAND_INFO, createGeneralWhatsAppLink } from '../data/products';
import { useStore } from '../context/StoreContext';
import { useOrder } from '../context/OrderContext';
import './Hero.css';

const Hero = () => {
  const { businessStatus } = useStore();
  const { totalItemsCount, openOrder } = useOrder();
  const isAccepting = businessStatus.isAcceptingOrders;

  return (
    <section id="home" className="hero-section">
      <div className="container">
        {/* Prominent Business Closed Notice when owner sets status to Temporarily Closed */}
        {!isAccepting && (
          <div className="business-closed-banner" role="alert">
            <div className="closed-banner-icon" aria-hidden="true">🕒</div>
            <div className="closed-banner-content">
              <strong>Temporarily Closed — Not Accepting New Orders Right Now</strong>
              <p>
                {businessStatus.closureNotice ||
                  'We are currently taking a short break. You can still browse our menu and prices.'}
                {businessStatus.reopeningNotice && (
                  <span className="reopening-note"> ({businessStatus.reopeningNotice})</span>
                )}
              </p>
            </div>
          </div>
        )}

        <div className="hero-container">
          {/* Left Column: Compact Headline & Direct Menu Action */}
          <div className="hero-content">
            <div className="hero-pill-badge">
              <img
                src={BRAND_INFO.logo}
                alt="Sweet Cravings Logo"
                className="hero-pill-logo"
                width="22"
                height="22"
              />
              <span>{BRAND_INFO.location}, Kano</span>
              {businessStatus.openingHours && (
                <span className="hero-hours-tag">• {businessStatus.openingHours}</span>
              )}
            </div>

            <h1 className="hero-title">
              Fresh <span className="highlight-pink">Treats</span> &amp; Savory{' '}
              <span className="highlight-brown">Bites</span> Made Daily.
            </h1>

            <p className="hero-description">
              Order Nigerian-style shawarma, doughnut packs, cupcakes, bento &amp; birthday cakes, parfaits, and small chops in one combined WhatsApp order.
            </p>

            <div className="hero-cta-group">
              <a href="#menu" className="btn btn-primary hero-menu-btn">
                <span>Browse Menu &amp; Order</span>
                <span className="arrow-icon" aria-hidden="true">↓</span>
              </a>

              {totalItemsCount > 0 ? (
                <button
                  type="button"
                  onClick={openOrder}
                  className="btn btn-whatsapp hero-wa-btn"
                >
                  <span>View Order ({totalItemsCount})</span>
                </button>
              ) : (
                <a
                  href={createGeneralWhatsAppLink('Hello Sweet Cravings, I would like to make an inquiry.')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline hero-wa-btn"
                >
                  <span>WhatsApp Chat</span>
                </a>
              )}
            </div>
          </div>

          {/* Right Column: Compact Visual Card */}
          <div className="hero-visual">
            <div className="hero-compact-grid">
              <a href="#menu" className="hero-visual-tile hero-tile-main">
                <img
                  src="/images/chicken-shawarma.jpg"
                  alt="Chicken Shawarma — ₦3,000"
                  className="hero-tile-img"
                />
                <div className="hero-tile-overlay">
                  <span className="hero-card-tag">Shawarma</span>
                  <strong>Chicken &amp; Beef Wraps</strong>
                  <span>From ₦2,000</span>
                </div>
              </a>
              <div className="hero-visual-side-col">
                <a href="#menu" className="hero-visual-tile hero-tile-sm">
                  <img
                    src="/images/glazed-doughnuts.jpg"
                    alt="Glazed Doughnuts"
                    className="hero-tile-img"
                  />
                  <div className="hero-tile-overlay">
                    <strong>Doughnuts</strong>
                    <span>From ₦1,000</span>
                  </div>
                </a>
                <a href="#menu" className="hero-visual-tile hero-tile-sm">
                  <img
                    src="/images/bento-cake.jpg"
                    alt="Bento Cake"
                    className="hero-tile-img"
                  />
                  <div className="hero-tile-overlay">
                    <strong>Bento &amp; Cakes</strong>
                    <span>From ₦4,000</span>
                  </div>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
