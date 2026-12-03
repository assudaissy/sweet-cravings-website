import { useState, useMemo } from 'react';
import { PRODUCTS, MENU_GROUPS } from '../data/products';
import ProductCard from './ProductCard';
import './ProductCatalogue.css';

const ProductCatalogue = ({ activeCategory, onSelectCategory }) => {
  const [searchQuery, setSearchQuery] = useState('');

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const groupedSections = useMemo(() => {
    const groupsToDisplay = MENU_GROUPS.filter((g) => g.id !== 'all').filter(
      (g) => activeCategory === 'all' || g.id === activeCategory
    );

    return groupsToDisplay
      .map((group) => {
        const items = PRODUCTS.filter((product) => {
          if (product.menuGroup !== group.id) return false;
          if (!normalizedQuery) return true;

          const optionMatch = Array.isArray(product.priceOptions)
            ? product.priceOptions.some((o) =>
                o.label.toLowerCase().includes(normalizedQuery)
              )
            : false;

          return (
            product.name.toLowerCase().includes(normalizedQuery) ||
            product.description.toLowerCase().includes(normalizedQuery) ||
            group.name.toLowerCase().includes(normalizedQuery) ||
            optionMatch
          );
        });

        return {
          ...group,
          items,
        };
      })
      .filter((group) => group.items.length > 0);
  }, [activeCategory, normalizedQuery]);

  const totalMatchingCount = useMemo(
    () => groupedSections.reduce((sum, g) => sum + g.items.length, 0),
    [groupedSections]
  );

  return (
    <section id="menu" className="section catalogue-section">
      <div className="container">
        <div className="catalogue-header-row">
          <div>
            <span className="section-tag">Sweet Cravings Menu</span>
            <h2 className="catalogue-title">Our Menu</h2>
          </div>

          {/* Search Bar */}
          <div className="catalogue-search-wrapper">
            <span className="search-icon" aria-hidden="true">🔍</span>
            <input
              type="search"
              placeholder="Search shawarma, doughnuts, meat pie, bento..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="catalogue-search-input"
              aria-label="Search menu items"
            />
            {searchQuery && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                title="Clear search"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Quick Group Filter / Jump Pills (All Menu shown by default) */}
        <div className="catalogue-category-tabs" role="tablist" aria-label="Menu groups">
          {MENU_GROUPS.map((group) => {
            const count =
              group.id === 'all'
                ? PRODUCTS.length
                : PRODUCTS.filter((p) => p.menuGroup === group.id).length;

            return (
              <button
                key={group.id}
                type="button"
                role="tab"
                aria-selected={activeCategory === group.id}
                className={`category-tab-btn ${activeCategory === group.id ? 'active' : ''}`}
                onClick={() => onSelectCategory(group.id)}
              >
                <span className="tab-icon" aria-hidden="true">{group.icon}</span>
                <span className="tab-name">{group.shortName}</span>
                <span className="tab-count">({count})</span>
              </button>
            );
          })}
        </div>

        {/* Search / Filter Result Summary */}
        <div className="catalogue-results-meta">
          <p className="results-count" role="status" aria-live="polite">
            Showing <strong>{totalMatchingCount}</strong> of {PRODUCTS.length} items
            {normalizedQuery && (
              <span>
                {' '}
                for &ldquo;{searchQuery.trim()}&rdquo;
              </span>
            )}
          </p>
          {(normalizedQuery || activeCategory !== 'all') && (
            <button
              type="button"
              className="catalogue-reset-link"
              onClick={() => {
                setSearchQuery('');
                onSelectCategory('all');
              }}
            >
              Show all menu items
            </button>
          )}
        </div>

        {/* Grouped Product Sections */}
        {groupedSections.length > 0 ? (
          <div className="menu-groups-stack">
            {groupedSections.map((group) => (
              <div key={group.id} id={`menu-group-${group.id}`} className="menu-group-block">
                <div className="menu-group-header">
                  <h3 className="menu-group-title">
                    <span aria-hidden="true">{group.icon}</span>
                    <span>{group.name}</span>
                  </h3>
                  <span className="menu-group-count">
                    {group.items.length} {group.items.length === 1 ? 'item' : 'items'}
                  </span>
                </div>

                <div className="catalogue-grid">
                  {group.items.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="catalogue-empty" role="status">
            <span className="empty-icon" aria-hidden="true">🍰</span>
            <h3>No products matched &ldquo;{searchQuery.trim()}&rdquo;</h3>
            <p>
              Try searching for another treat (e.g. Shawarma, Doughnuts, Meat Pie, Parfait, or Bento Cake) or clear your filter.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setSearchQuery('');
                onSelectCategory('all');
              }}
            >
              Clear Search &amp; Show All
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default ProductCatalogue;
