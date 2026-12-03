import { BRAND_INFO, createGeneralWhatsAppLink } from '../data/products';
import './AboutSection.css';

const AboutSection = () => {
  return (
    <section id="about" className="section about-section">
      <div className="container">
        <div className="about-compact-card">
          <div className="about-visual-compact">
            <img
              src="/images/birthday-cake.jpg"
              alt="Freshly made treats at Sweet Cravings"
              className="about-img-compact"
              loading="lazy"
            />
            <div className="about-seal-chip">
              <img
                src={BRAND_INFO.logo}
                alt="Sweet Cravings Brand Logo"
                className="about-seal-logo"
                width="36"
                height="36"
              />
              <div>
                <strong>{BRAND_INFO.name}</strong>
                <span>{BRAND_INFO.tagline}</span>
              </div>
            </div>
          </div>

          <div className="about-content">
            <span className="section-tag">About Our Kitchen</span>
            <h2 className="about-title">
              Freshly Prepared in <span className="text-pink">{BRAND_INFO.location}, Kano</span>
            </h2>
            <p className="about-p">
              At <strong>{BRAND_INFO.name} – {BRAND_INFO.tagline}</strong>, every order—from loaded beef and chicken shawarma to glazed doughnuts, minimalist bento cakes, celebration cakes, parfaits, and golden meat pies—is prepared fresh with care and hygiene.
            </p>

            <div className="about-highlights-row">
              <span className="about-chip">🌯 Freshly Grilled Shawarma</span>
              <span className="about-chip">🍩 Soft Glazed &amp; Filled Doughnuts</span>
              <span className="about-chip">🎂 Custom Celebration &amp; Bento Cakes</span>
              <span className="about-chip">💬 Direct WhatsApp Ordering</span>
            </div>

            <div className="about-cta-row">
              <a
                href={createGeneralWhatsAppLink('Hello Sweet Cravings, I would like to learn more about your menu.')}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp about-btn"
              >
                Chat on WhatsApp
              </a>
              <a href="#contact" className="btn btn-outline about-btn">
                Contact &amp; Pickup Info
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AboutSection;
