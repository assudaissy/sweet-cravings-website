import { useState, useEffect } from 'react';
import './App.css';
import { ToastProvider } from './context/ToastContext';
import { StoreProvider, useStore } from './context/StoreContext';
import { OrderProvider } from './context/OrderContext';
import ToastContainer from './components/ToastContainer';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import PromotionsSection from './components/PromotionsSection';
import ProductCatalogue from './components/ProductCatalogue';
import ReviewsSection from './components/ReviewsSection';
import AboutSection from './components/AboutSection';
import ContactSection from './components/ContactSection';
import Footer from './components/Footer';
import FloatingWhatsApp from './components/FloatingWhatsApp';
import OrderDrawer from './components/OrderDrawer';
import PwaInstallPrompt from './components/PwaInstallPrompt';
import OwnerPortalModal from './components/OwnerPortalModal';

const AppShell = () => {
  const [activeCategory, setActiveCategory] = useState('all');
  const { openOwnerModal } = useStore();

  useEffect(() => {
    const checkHash = () => {
      if (window.location.hash === '#owner') {
        openOwnerModal();
      }
    };
    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, [openOwnerModal]);

  const handleSelectCategory = (categoryId) => {
    setActiveCategory(categoryId);
  };

  return (
    <div className="sweet-cravings-app">
      <ToastContainer />
      <Navbar />

      <main id="main-content">
        <Hero />
        <PromotionsSection />
        <ProductCatalogue
          activeCategory={activeCategory}
          onSelectCategory={handleSelectCategory}
        />
        <ReviewsSection />
        <AboutSection />
        <ContactSection />
      </main>

      <Footer onSelectCategory={handleSelectCategory} />
      <FloatingWhatsApp />
      <PwaInstallPrompt />
      <OrderDrawer />
      <OwnerPortalModal />
    </div>
  );
};

function App() {
  return (
    <ToastProvider>
      <StoreProvider>
        <OrderProvider>
          <AppShell />
        </OrderProvider>
      </StoreProvider>
    </ToastProvider>
  );
}

export default App;
