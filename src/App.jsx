import { useState } from 'react';
import './App.css';
import { OrderProvider } from './context/OrderContext';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import CategoriesSection from './components/CategoriesSection';
import FeaturedProducts from './components/FeaturedProducts';
import ProductCatalogue from './components/ProductCatalogue';
import AboutSection from './components/AboutSection';
import ReviewsSection from './components/ReviewsSection';
import ContactSection from './components/ContactSection';
import Footer from './components/Footer';
import FloatingWhatsApp from './components/FloatingWhatsApp';
import OrderDrawer from './components/OrderDrawer';
import PwaInstallPrompt from './components/PwaInstallPrompt';

function App() {
  const [activeCategory, setActiveCategory] = useState('all');

  const handleSelectCategory = (categoryId) => {
    setActiveCategory(categoryId);
  };

  return (
    <OrderProvider>
      <div className="sweet-cravings-app">
        {/* 1. Navigation bar with logo and links */}
        <Navbar />

        <main id="main-content">
          {/* 2. Hero section with headline, food imagery, and WhatsApp CTA */}
          <Hero />

          {/* 3. Product categories with attractive images */}
          <CategoriesSection onSelectCategory={handleSelectCategory} />

          {/* 4. Featured products */}
          <FeaturedProducts />

          {/* Product Catalogue with full menu and category/search filters */}
          <ProductCatalogue
            activeCategory={activeCategory}
            onSelectCategory={handleSelectCategory}
          />

          {/* 5. About Sweet Cravings section */}
          <AboutSection />

          {/* 6. Customer Reviews & Testimonials */}
          <ReviewsSection />

          {/* 7. Contact section with phone, Instagram, and location */}
          <ContactSection />
        </main>

        {/* 8. Footer */}
        <Footer onSelectCategory={handleSelectCategory} />

        {/* Persistent Floating WhatsApp / Order Bar */}
        <FloatingWhatsApp />

        {/* Unobtrusive PWA Install Prompt & Offline Notice */}
        <PwaInstallPrompt />

        {/* Slide-over Multi-Product Order Summary Drawer */}
        <OrderDrawer />
      </div>
    </OrderProvider>
  );
}

export default App;
