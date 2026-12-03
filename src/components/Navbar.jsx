import { useState, useEffect } from 'react';
import { BRAND_INFO, formatNaira } from '../data/products';
import { useOrder } from '../context/OrderContext';
import { useStore } from '../context/StoreContext';
import './Navbar.css';

const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { totalItemsCount, pricedTotal, openOrder } = useOrder();
  const { businessStatus, openOwnerModal } = useStore();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
  };

  const isOpen = businessStatus.isAcceptingOrders;

  return (
    <header className={`site-header ${isScrolled ? 'is-sticky' : ''}`}>
      {/* Slim Top Status & Location Bar */}
      <div className="top-banner">
        <div className="container top-banner-content">
          <div className="top-banner-item">
            <span
              className={`status-dot ${isOpen ? 'status-open' : 'status-closed'}`}
              aria-hidden="true"
            ></span>
            <span className="status-label-text">
              {isOpen ? 'Accepting Orders' : 'Temporarily Closed'}
            </span>
          </div>
          <div className="top-banner-item hide-mobile">
            <span aria-hidden="true">📍</span>
            <span>
              {BRAND_INFO.location}, Kano
              {businessStatus.openingHours ? ` • ${businessStatus.openingHours}` : ''}
            </span>
          </div>
          <div className="top-banner-item">
            <span aria-hidden="true">📞</span>
            <a href={`tel:${BRAND_INFO.phone}`} className="banner-link">
              {BRAND_INFO.phone}
            </a>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="navbar" aria-label="Primary navigation">
        <div className="container nav-container">
          {/* Logo & Brand Identity */}
          <a href="#home" className="brand-logo-wrap" onClick={closeMobileMenu}>
            <img
              src={BRAND_INFO.logo}
              alt="Sweet Cravings - Treats ND Bites"
              className="brand-logo-img"
              width="48"
              height="48"
            />
            <div className="brand-text">
              <span className="brand-name">{BRAND_INFO.name}</span>
              <span className="brand-tagline">{BRAND_INFO.tagline}</span>
            </div>
          </a>

          {/* Desktop Navigation Links */}
          <ul className="nav-links">
            <li>
              <a href="#home" className="nav-link">Home</a>
            </li>
            <li>
              <a href="#menu" className="nav-link">Menu</a>
            </li>
            <li>
              <a href="#promotions" className="nav-link">Promotions</a>
            </li>
            <li>
              <a href="#reviews" className="nav-link">Reviews</a>
            </li>
            <li>
              <a href="#contact" className="nav-link">Contact</a>
            </li>
          </ul>

          {/* Action CTA, Order Cart & Mobile Toggle */}
          <div className="nav-actions">
            <button
              type="button"
              className={`nav-order-btn ${totalItemsCount > 0 ? 'has-items' : ''}`}
              onClick={() => {
                closeMobileMenu();
                openOrder();
              }}
              aria-label={`View your order (${totalItemsCount} items)`}
            >
              <svg className="bag-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
              <span className="nav-order-label">
                {totalItemsCount > 0 && pricedTotal > 0
                  ? formatNaira(pricedTotal)
                  : 'My Order'}
              </span>
              <span className="nav-order-badge">{totalItemsCount}</span>
            </button>

            <a href="#menu" className="btn btn-primary nav-menu-cta">
              Order Now
            </a>

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              className={`hamburger ${mobileMenuOpen ? 'is-active' : ''}`}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
            >
              <span></span>
              <span></span>
              <span></span>
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        <div className={`mobile-nav ${mobileMenuOpen ? 'open' : ''}`}>
          <div className="mobile-nav-inner">
            <ul className="mobile-links">
              <li>
                <a href="#home" onClick={closeMobileMenu}>Home</a>
              </li>
              <li>
                <a href="#menu" onClick={closeMobileMenu}>Menu &amp; Prices</a>
              </li>
              <li>
                <a href="#promotions" onClick={closeMobileMenu}>Promotions &amp; Combos</a>
              </li>
              <li>
                <a href="#reviews" onClick={closeMobileMenu}>Customer Reviews</a>
              </li>
              <li>
                <a href="#contact" onClick={closeMobileMenu}>Contact &amp; Location</a>
              </li>
            </ul>

            <div className="mobile-nav-footer">
              <button
                type="button"
                className="btn btn-primary btn-full"
                onClick={() => {
                  closeMobileMenu();
                  openOrder();
                }}
              >
                <span>
                  View My Order ({totalItemsCount})
                  {pricedTotal > 0 ? ` • ${formatNaira(pricedTotal)}` : ''}
                </span>
              </button>

              <div className="mobile-contact-info">
                <p>📍 {BRAND_INFO.location}, Kano</p>
                <p>📞 Call: <a href={`tel:${BRAND_INFO.phone}`}>{BRAND_INFO.phone}</a></p>
                <button
                  type="button"
                  className="mobile-owner-link"
                  onClick={() => {
                    closeMobileMenu();
                    openOwnerModal();
                  }}
                >
                  Owner Management
                </button>
              </div>
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
