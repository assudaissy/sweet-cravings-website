import { BRAND_INFO, MENU_GROUPS, createGeneralWhatsAppLink } from '../data/products';
import { useStore } from '../context/StoreContext';
import './Footer.css';

const Footer = ({ onSelectCategory }) => {
  const { businessStatus, openOwnerModal } = useStore();

  const handleGroupClick = (groupId) => {
    if (onSelectCategory && groupId) {
      onSelectCategory(groupId);
    }
  };

  return (
    <footer className="site-footer">
      <div className="container footer-container">
        {/* Brand Column */}
        <div className="footer-col footer-brand-col">
          <div className="footer-logo-row">
            <img
              src={BRAND_INFO.logo}
              alt="Sweet Cravings Logo"
              className="footer-logo-img"
              width="52"
              height="52"
            />
            <div className="footer-brand-text">
              <span className="footer-brand-name">{BRAND_INFO.name}</span>
              <span className="footer-brand-tagline">{BRAND_INFO.tagline}</span>
            </div>
          </div>

          <p className="footer-about-text">
            Freshly made shawarma, doughnut packs, cupcakes, bento &amp; birthday cakes, parfaits, and small chops in Kano.
          </p>

          <a
            href={BRAND_INFO.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="footer-social-btn"
          >
            <span>📸 {BRAND_INFO.instagram}</span>
          </a>
        </div>

        {/* Quick Links Column */}
        <div className="footer-col">
          <h4 className="footer-heading">Navigation</h4>
          <ul className="footer-links-list">
            <li><a href="#home">Home</a></li>
            <li><a href="#menu">Menu</a></li>
            <li><a href="#promotions">Promotions</a></li>
            <li><a href="#reviews">Reviews</a></li>
            <li><a href="#about">About Us</a></li>
            <li><a href="#contact">Contact</a></li>
          </ul>
        </div>

        {/* Menu Groups Column */}
        <div className="footer-col">
          <h4 className="footer-heading">Menu Groups</h4>
          <ul className="footer-links-list">
            {MENU_GROUPS.filter((g) => g.id !== 'all').map((group) => (
              <li key={group.id}>
                <a href="#menu" onClick={() => handleGroupClick(group.id)}>
                  {group.name}
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Contact Info Column */}
        <div className="footer-col footer-contact-col">
          <h4 className="footer-heading">Contact &amp; Pickup</h4>
          <ul className="footer-contact-list">
            <li>
              <span className="fc-icon" aria-hidden="true">📍</span>
              <span>{BRAND_INFO.location}, {BRAND_INFO.city}</span>
            </li>
            <li>
              <span className="fc-icon" aria-hidden="true">📞</span>
              <a href={`tel:${BRAND_INFO.phone}`} className="fc-link">
                {BRAND_INFO.phone}
              </a>
            </li>
            <li>
              <span className="fc-icon" aria-hidden="true">💬</span>
              <a
                href={createGeneralWhatsAppLink('Hello Sweet Cravings, I would like to make an inquiry.')}
                target="_blank"
                rel="noopener noreferrer"
                className="fc-link"
              >
                WhatsApp: {BRAND_INFO.phoneRaw}
              </a>
            </li>
            {businessStatus.openingHours && (
              <li>
                <span className="fc-icon" aria-hidden="true">⏰</span>
                <span>{businessStatus.openingHours}</span>
              </li>
            )}
          </ul>
        </div>
      </div>

      {/* Bottom Sub-footer */}
      <div className="footer-bottom">
        <div className="container footer-bottom-container">
          <p className="copyright-text">
            &copy; 2026 <strong>{BRAND_INFO.name}</strong> – {BRAND_INFO.tagline}.
          </p>
          <button
            type="button"
            className="footer-owner-btn"
            onClick={openOwnerModal}
          >
            Owner Portal
          </button>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
