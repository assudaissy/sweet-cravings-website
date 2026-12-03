import { useState, useEffect, useMemo } from 'react';
import {
  PRODUCTS,
  formatNaira,
  computePromotionMetrics,
} from '../data/products';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import './OwnerPortalModal.css';

const cloneState = (s) => JSON.parse(JSON.stringify(s));

const OwnerPortalModal = () => {
  const {
    storeState,
    storageConfigured,
    storageMode,
    authConfigured,
    isOwnerAuthenticated,
    isOwnerModalOpen,
    closeOwnerModal,
    ownerLogin,
    ownerLogout,
    saveStoreState,
  } = useStore();
  const { showToast } = useToast();

  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState('availability');
  const [draft, setDraft] = useState(() => cloneState(storeState));
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState(null);

  // Availability search & filter
  const [availSearch, setAvailSearch] = useState('');
  const [availFilter, setAvailFilter] = useState('all'); // 'all' | 'available' | 'unavailable'

  // Delivery zone creator
  const [newZoneArea, setNewZoneArea] = useState('');
  const [newZoneFee, setNewZoneFee] = useState('');

  // Combo creator
  const [comboTitle, setComboTitle] = useState('');
  const [comboDesc, setComboDesc] = useState('');
  const [comboPromoPrice, setComboPromoPrice] = useState('');
  const [comboItems, setComboItems] = useState([
    { productId: PRODUCTS[0].id, optionId: null, quantity: 1 },
  ]);

  // Sync draft when modal opens or server state updates while clean
  useEffect(() => {
    if (isOwnerModalOpen && !hasUnsavedChanges) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDraft(cloneState(storeState));
    }
  }, [isOwnerModalOpen, storeState, hasUnsavedChanges]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOwnerModalOpen) {
        closeOwnerModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOwnerModalOpen, closeOwnerModal]);

  const unavailableSet = useMemo(
    () => new Set(draft.unavailableProductIds || []),
    [draft.unavailableProductIds]
  );

  const filteredProducts = useMemo(() => {
    const q = availSearch.trim().toLowerCase();
    return PRODUCTS.filter((p) => {
      const isAvail = !unavailableSet.has(p.id);
      if (availFilter === 'available' && !isAvail) return false;
      if (availFilter === 'unavailable' && isAvail) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q)
      );
    });
  }, [availSearch, availFilter, unavailableSet]);

  const previewComboMetrics = useMemo(() => {
    if (!comboItems.length) return null;
    return computePromotionMetrics(
      {
        id: 'preview',
        title: comboTitle || 'Combo Preview',
        description: comboDesc,
        items: comboItems,
        promoPrice: Number(comboPromoPrice) > 0 ? Number(comboPromoPrice) : null,
        isActive: true,
      },
      draft.unavailableProductIds || []
    );
  }, [comboTitle, comboDesc, comboItems, comboPromoPrice, draft.unavailableProductIds]);

  if (!isOwnerModalOpen) return null;

  const updateDraft = (updater) => {
    setDraft((prev) => updater(prev));
    setHasUnsavedChanges(true);
    setSaveMessage(null);
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    if (!password.trim()) {
      setLoginError('Please enter your owner password.');
      return;
    }
    setIsLoggingIn(true);
    try {
      await ownerLogin(password);
      setPassword('');
      setDraft(cloneState(storeState));
      setHasUnsavedChanges(false);
      showToast('Logged into Sweet Cravings Owner Portal.', 'success');
    } catch (err) {
      setLoginError(err.message || 'Unable to log in.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await ownerLogout();
    setSaveMessage(null);
    setHasUnsavedChanges(false);
    showToast('Logged out of Owner Portal.', 'info');
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    setSaveMessage(null);
    try {
      const saved = await saveStoreState(draft);
      setDraft(cloneState(saved));
      setHasUnsavedChanges(false);
      setSaveMessage({
        type: 'success',
        text: 'Changes saved and published to the live store.',
      });
      showToast('Store settings saved!', 'success');
    } catch (err) {
      setSaveMessage({
        type: 'error',
        text: err.message || 'Failed to save changes.',
      });
      showToast(err.message || 'Failed to save changes.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const toggleProductAvailability = (productId) => {
    updateDraft((prev) => {
      const list = prev.unavailableProductIds || [];
      const exists = list.includes(productId);
      return {
        ...prev,
        unavailableProductIds: exists
          ? list.filter((id) => id !== productId)
          : [...list, productId],
      };
    });
  };

  const handleAddZone = () => {
    const area = newZoneArea.trim();
    const fee = Number(newZoneFee);
    if (!area || !Number.isFinite(fee) || fee < 0) return;
    updateDraft((prev) => ({
      ...prev,
      deliveryConfig: {
        ...prev.deliveryConfig,
        zones: [
          ...(prev.deliveryConfig.zones || []),
          { id: `zone-${Date.now()}`, area, fee: Math.round(fee) },
        ],
      },
    }));
    setNewZoneArea('');
    setNewZoneFee('');
  };

  const handleRemoveZone = (zoneId) => {
    updateDraft((prev) => ({
      ...prev,
      deliveryConfig: {
        ...prev.deliveryConfig,
        zones: (prev.deliveryConfig.zones || []).filter((z) => z.id !== zoneId),
      },
    }));
  };

  const handleComboItemChange = (index, field, value) => {
    setComboItems((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        if (field === 'productId') {
          const prod = PRODUCTS.find((p) => p.id === value);
          const defaultOpt =
            prod && Array.isArray(prod.priceOptions) && prod.priceOptions.length > 0
              ? prod.priceOptions[0].id
              : null;
          return { productId: value, optionId: defaultOpt, quantity: item.quantity };
        }
        return { ...item, [field]: value };
      })
    );
  };

  const handleAddComboRow = () => {
    setComboItems((prev) => [
      ...prev,
      { productId: PRODUCTS[0].id, optionId: null, quantity: 1 },
    ]);
  };

  const handleRemoveComboRow = (index) => {
    setComboItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleCreateCombo = (e) => {
    e.preventDefault();
    if (!comboTitle.trim() || comboItems.length === 0) return;

    const newPromo = {
      id: `promo-${Date.now()}`,
      title: comboTitle.trim(),
      description: comboDesc.trim(),
      items: comboItems,
      promoPrice: Number(comboPromoPrice) > 0 ? Math.round(Number(comboPromoPrice)) : null,
      isActive: true,
    };

    updateDraft((prev) => ({
      ...prev,
      promotions: [...(prev.promotions || []), newPromo],
    }));

    setComboTitle('');
    setComboDesc('');
    setComboPromoPrice('');
    setComboItems([{ productId: PRODUCTS[0].id, optionId: null, quantity: 1 }]);
  };

  const handleTogglePromo = (promoId) => {
    updateDraft((prev) => ({
      ...prev,
      promotions: (prev.promotions || []).map((p) =>
        p.id === promoId ? { ...p, isActive: !p.isActive } : p
      ),
    }));
  };

  const handleDeletePromo = (promoId) => {
    updateDraft((prev) => ({
      ...prev,
      promotions: (prev.promotions || []).filter((p) => p.id !== promoId),
    }));
  };

  const availableCount = PRODUCTS.length - (draft.unavailableProductIds || []).length;
  const unavailableCount = (draft.unavailableProductIds || []).length;

  return (
    <div className="owner-modal-overlay" onClick={closeOwnerModal}>
      <div
        className="owner-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Sweet Cravings Owner Portal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="owner-modal-header">
          <div>
            <h2 className="owner-modal-title">Owner Management Portal</h2>
            <p className="owner-modal-sub">
              Manage product availability, business status, delivery fees &amp; combos
            </p>
          </div>
          <div className="owner-header-actions">
            {isOwnerAuthenticated && (
              <button
                type="button"
                className="btn btn-outline owner-logout-btn"
                onClick={handleLogout}
              >
                Logout
              </button>
            )}
            <button
              type="button"
              className="owner-close-btn"
              onClick={closeOwnerModal}
              aria-label="Close Owner Portal"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="owner-modal-body">
          {!isOwnerAuthenticated ? (
            <div className="owner-login-box">
              {!authConfigured ? (
                <div className="owner-setup-warning" role="alert">
                  <h3>Owner Authentication Setup Required</h3>
                  <p>
                    Server authentication credentials are not yet configured. To secure owner controls before production use, add these environment variables in Vercel (or <code>.env.local</code> for local testing):
                  </p>
                  <ul>
                    <li><code>OWNER_PASSWORD</code> (or <code>OWNER_PASSWORD_HASH</code>)</li>
                    <li><code>SESSION_SECRET</code> (random 32+ character string)</li>
                    <li><code>KV_REST_API_URL</code> &amp; <code>KV_REST_API_TOKEN</code> (Vercel KV / Upstash Redis for persistent cross-device storage)</li>
                  </ul>
                </div>
              ) : (
                <form onSubmit={handleLoginSubmit} className="owner-login-form">
                  <h3>Owner Sign In</h3>
                  <p>
                    Enter your Sweet Cravings owner password to manage live menu availability and store status.
                  </p>
                  <div className="owner-field-group">
                    <label htmlFor="ownerPasswordInput">Owner Password</label>
                    <input
                      id="ownerPasswordInput"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter owner password"
                      autoComplete="current-password"
                    />
                  </div>
                  {loginError && (
                    <p className="owner-error-text" role="alert">
                      {loginError}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="btn btn-primary owner-login-submit"
                    disabled={isLoggingIn}
                  >
                    {isLoggingIn ? 'Verifying...' : 'Sign In to Owner Portal'}
                  </button>
                </form>
              )}
            </div>
          ) : (
            <>
              {/* Storage Status Notice */}
              <div className={`owner-storage-bar ${storageConfigured ? 'is-ok' : 'is-warn'}`}>
                <span>
                  Storage:{' '}
                  <strong>
                    {storageMode === 'kv'
                      ? 'Connected (Vercel KV / Upstash Redis)'
                      : storageMode === 'local-file'
                        ? 'Local Dev Persistent Store (.data/store-state.json)'
                        : 'Not Configured on Vercel (Add KV_REST_API_URL & KV_REST_API_TOKEN)'}
                  </strong>
                </span>
                {hasUnsavedChanges && (
                  <span className="unsaved-pill">Unsaved changes</span>
                )}
              </div>

              {/* Tabs */}
              <div className="owner-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'availability'}
                  className={`owner-tab-btn ${activeTab === 'availability' ? 'active' : ''}`}
                  onClick={() => setActiveTab('availability')}
                >
                  Availability ({unavailableCount} off)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'status'}
                  className={`owner-tab-btn ${activeTab === 'status' ? 'active' : ''}`}
                  onClick={() => setActiveTab('status')}
                >
                  Business Status
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'delivery'}
                  className={`owner-tab-btn ${activeTab === 'delivery' ? 'active' : ''}`}
                  onClick={() => setActiveTab('delivery')}
                >
                  Delivery Fees
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'promotions'}
                  className={`owner-tab-btn ${activeTab === 'promotions' ? 'active' : ''}`}
                  onClick={() => setActiveTab('promotions')}
                >
                  Promotions ({(draft.promotions || []).length})
                </button>
              </div>

              {/* TAB 1: PRODUCT AVAILABILITY */}
              {activeTab === 'availability' && (
                <div className="owner-tab-panel">
                  <div className="owner-avail-controls">
                    <input
                      type="search"
                      placeholder="Search product..."
                      value={availSearch}
                      onChange={(e) => setAvailSearch(e.target.value)}
                      className="owner-search-input"
                    />
                    <div className="owner-filter-pills">
                      <button
                        type="button"
                        className={`owner-filter-pill ${availFilter === 'all' ? 'active' : ''}`}
                        onClick={() => setAvailFilter('all')}
                      >
                        All ({PRODUCTS.length})
                      </button>
                      <button
                        type="button"
                        className={`owner-filter-pill ${availFilter === 'available' ? 'active' : ''}`}
                        onClick={() => setAvailFilter('available')}
                      >
                        Available ({availableCount})
                      </button>
                      <button
                        type="button"
                        className={`owner-filter-pill ${availFilter === 'unavailable' ? 'active' : ''}`}
                        onClick={() => setAvailFilter('unavailable')}
                      >
                        Unavailable ({unavailableCount})
                      </button>
                    </div>
                  </div>

                  {unavailableCount > 0 && (
                    <div className="owner-restore-row">
                      <button
                        type="button"
                        className="btn btn-outline owner-restore-all-btn"
                        onClick={() =>
                          updateDraft((prev) => ({
                            ...prev,
                            unavailableProductIds: [],
                          }))
                        }
                      >
                        Restore All Products Available
                      </button>
                    </div>
                  )}

                  <ul className="owner-product-list">
                    {filteredProducts.map((product) => {
                      const isAvail = !unavailableSet.has(product.id);
                      return (
                        <li
                          key={product.id}
                          className={`owner-product-row ${!isAvail ? 'is-off' : ''}`}
                        >
                          <img
                            src={product.image}
                            alt={product.name}
                            className="owner-product-thumb"
                          />
                          <div className="owner-product-meta">
                            <strong>{product.name}</strong>
                            <span>{product.price}</span>
                          </div>
                          <span
                            className={`owner-status-chip ${isAvail ? 'chip-on' : 'chip-off'}`}
                          >
                            {isAvail ? 'Available' : 'Unavailable'}
                          </span>
                          <button
                            type="button"
                            className={`btn owner-toggle-btn ${isAvail ? 'btn-off' : 'btn-on'}`}
                            onClick={() => toggleProductAvailability(product.id)}
                          >
                            {isAvail ? 'Mark Unavailable' : 'Restore'}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {/* TAB 2: BUSINESS OPERATING STATUS */}
              {activeTab === 'status' && (
                <div className="owner-tab-panel owner-form-stack">
                  <div className="owner-field-group">
                    <span className="owner-label">Order Acceptance Status</span>
                    <div className="owner-status-toggle">
                      <button
                        type="button"
                        className={`owner-choice-btn ${
                          draft.businessStatus.isAcceptingOrders ? 'active-open' : ''
                        }`}
                        onClick={() =>
                          updateDraft((prev) => ({
                            ...prev,
                            businessStatus: {
                              ...prev.businessStatus,
                              isAcceptingOrders: true,
                            },
                          }))
                        }
                      >
                        ✓ Accepting Orders
                      </button>
                      <button
                        type="button"
                        className={`owner-choice-btn ${
                          !draft.businessStatus.isAcceptingOrders ? 'active-closed' : ''
                        }`}
                        onClick={() =>
                          updateDraft((prev) => ({
                            ...prev,
                            businessStatus: {
                              ...prev.businessStatus,
                              isAcceptingOrders: false,
                            },
                          }))
                        }
                      >
                        🕒 Temporarily Closed
                      </button>
                    </div>
                  </div>

                  <div className="owner-field-group">
                    <label htmlFor="ownerClosureNotice">
                      Closure Notice (Displayed when Temporarily Closed)
                    </label>
                    <textarea
                      id="ownerClosureNotice"
                      rows={2}
                      value={draft.businessStatus.closureNotice}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          businessStatus: {
                            ...prev.businessStatus,
                            closureNotice: e.target.value,
                          },
                        }))
                      }
                      placeholder="e.g. We are closed for restocking and kitchen prep."
                    />
                  </div>

                  <div className="owner-field-group">
                    <label htmlFor="ownerReopenNotice">
                      Reopening Notice (Optional)
                    </label>
                    <input
                      id="ownerReopenNotice"
                      type="text"
                      value={draft.businessStatus.reopeningNotice}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          businessStatus: {
                            ...prev.businessStatus,
                            reopeningNotice: e.target.value,
                          },
                        }))
                      }
                      placeholder="e.g. Reopening tomorrow morning at 9:00 AM"
                    />
                  </div>

                  <div className="owner-field-group">
                    <label htmlFor="ownerOpeningHours">
                      Actual Opening Hours (Optional — only shown if filled in)
                    </label>
                    <input
                      id="ownerOpeningHours"
                      type="text"
                      value={draft.businessStatus.openingHours}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          businessStatus: {
                            ...prev.businessStatus,
                            openingHours: e.target.value,
                          },
                        }))
                      }
                      placeholder="e.g. Mon – Sat: 9:00 AM – 8:00 PM"
                    />
                  </div>
                </div>
              )}

              {/* TAB 3: DELIVERY FEE CONFIGURATION */}
              {activeTab === 'delivery' && (
                <div className="owner-tab-panel owner-form-stack">
                  <div className="owner-field-group">
                    <label htmlFor="ownerDeliveryMode">Delivery Fee Mode</label>
                    <select
                      id="ownerDeliveryMode"
                      value={draft.deliveryConfig.mode}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          deliveryConfig: {
                            ...prev.deliveryConfig,
                            mode: e.target.value,
                          },
                        }))
                      }
                    >
                      <option value="confirm">
                        Confirm delivery fee on WhatsApp (no fixed fee)
                      </option>
                      <option value="flat">Fixed flat delivery fee (₦)</option>
                      <option value="zones">Location-based delivery zones (₦)</option>
                    </select>
                  </div>

                  {draft.deliveryConfig.mode === 'flat' && (
                    <div className="owner-field-group">
                      <label htmlFor="ownerFlatFee">Flat Delivery Fee (₦)</label>
                      <input
                        id="ownerFlatFee"
                        type="number"
                        min="0"
                        step="100"
                        value={draft.deliveryConfig.flatFee}
                        onChange={(e) =>
                          updateDraft((prev) => ({
                            ...prev,
                            deliveryConfig: {
                              ...prev.deliveryConfig,
                              flatFee: Number(e.target.value) || 0,
                            },
                          }))
                        }
                      />
                    </div>
                  )}

                  {draft.deliveryConfig.mode === 'zones' && (
                    <div className="owner-zones-box">
                      <span className="owner-label">Configured Delivery Areas</span>
                      {(draft.deliveryConfig.zones || []).length > 0 ? (
                        <ul className="owner-zones-list">
                          {draft.deliveryConfig.zones.map((z) => (
                            <li key={z.id} className="owner-zone-row">
                              <span>
                                <strong>{z.area}</strong> — {formatNaira(z.fee)}
                              </span>
                              <button
                                type="button"
                                className="owner-zone-remove"
                                onClick={() => handleRemoveZone(z.id)}
                              >
                                Remove
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="owner-muted-hint">
                          No zones added yet. Add at least one zone below.
                        </p>
                      )}

                      <div className="owner-zone-add-row">
                        <input
                          type="text"
                          placeholder="Area (e.g. Zoo Road)"
                          value={newZoneArea}
                          onChange={(e) => setNewZoneArea(e.target.value)}
                        />
                        <input
                          type="number"
                          min="0"
                          step="100"
                          placeholder="Fee (₦)"
                          value={newZoneFee}
                          onChange={(e) => setNewZoneFee(e.target.value)}
                        />
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={handleAddZone}
                        >
                          Add Zone
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: PROMOTIONS & COMBOS */}
              {activeTab === 'promotions' && (
                <div className="owner-tab-panel owner-form-stack">
                  {(draft.promotions || []).length > 0 && (
                    <div className="owner-existing-promos">
                      <span className="owner-label">Existing Combos</span>
                      <ul className="owner-promos-list">
                        {draft.promotions.map((promo) => {
                          const metrics = computePromotionMetrics(
                            promo,
                            draft.unavailableProductIds || []
                          );
                          return (
                            <li key={promo.id} className="owner-promo-row">
                              <div>
                                <strong>{promo.title}</strong>
                                {metrics && (
                                  <p>
                                    {metrics.comboSummary} •{' '}
                                    <strong>
                                      {typeof metrics.effectivePrice === 'number'
                                        ? formatNaira(metrics.effectivePrice)
                                        : 'Quotation'}
                                    </strong>
                                    {metrics.hasGenuineDiscount &&
                                      ` (Saves ${formatNaira(metrics.savingsAmount)})`}
                                  </p>
                                )}
                              </div>
                              <div className="owner-promo-actions">
                                <button
                                  type="button"
                                  className={`btn owner-toggle-btn ${
                                    promo.isActive ? 'btn-on' : 'btn-off'
                                  }`}
                                  onClick={() => handleTogglePromo(promo.id)}
                                >
                                  {promo.isActive ? 'Active' : 'Paused'}
                                </button>
                                <button
                                  type="button"
                                  className="owner-zone-remove"
                                  onClick={() => handleDeletePromo(promo.id)}
                                >
                                  Delete
                                </button>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}

                  <form onSubmit={handleCreateCombo} className="owner-combo-builder">
                    <h3 className="owner-subhead">Create Combo Deal (Using Existing Products)</h3>
                    <div className="owner-field-group">
                      <label htmlFor="comboTitleInput">Combo Title *</label>
                      <input
                        id="comboTitleInput"
                        type="text"
                        value={comboTitle}
                        onChange={(e) => setComboTitle(e.target.value)}
                        placeholder="e.g. Shawarma & Doughnut Treat Box"
                        required
                      />
                    </div>
                    <div className="owner-field-group">
                      <label htmlFor="comboDescInput">Description (Optional)</label>
                      <input
                        id="comboDescInput"
                        type="text"
                        value={comboDesc}
                        onChange={(e) => setComboDesc(e.target.value)}
                        placeholder="e.g. Great for lunch or sharing"
                      />
                    </div>

                    <div className="owner-combo-items-box">
                      <span className="owner-label">Included Products</span>
                      {comboItems.map((row, idx) => {
                        const prod = PRODUCTS.find((p) => p.id === row.productId);
                        const hasOpts = prod && Array.isArray(prod.priceOptions) && prod.priceOptions.length > 0;
                        return (
                          <div key={`${row.productId}-${idx}`} className="owner-combo-item-row">
                            <select
                              value={row.productId}
                              onChange={(e) =>
                                handleComboItemChange(idx, 'productId', e.target.value)
                              }
                            >
                              {PRODUCTS.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.name} ({p.price})
                                </option>
                              ))}
                            </select>
                            {hasOpts && (
                              <select
                                value={row.optionId || prod.priceOptions[0].id}
                                onChange={(e) =>
                                  handleComboItemChange(idx, 'optionId', e.target.value)
                                }
                              >
                                {prod.priceOptions.map((o) => (
                                  <option key={o.id} value={o.id}>
                                    {o.label} ({formatNaira(o.unitPrice)})
                                  </option>
                                ))}
                              </select>
                            )}
                            <input
                              type="number"
                              min="1"
                              max="20"
                              value={row.quantity}
                              onChange={(e) =>
                                handleComboItemChange(
                                  idx,
                                  'quantity',
                                  Math.max(1, Number(e.target.value) || 1)
                                )
                              }
                              aria-label="Combo item quantity"
                            />
                            {comboItems.length > 1 && (
                              <button
                                type="button"
                                className="owner-zone-remove"
                                onClick={() => handleRemoveComboRow(idx)}
                              >
                                ✕
                              </button>
                            )}
                          </div>
                        );
                      })}
                      <button
                        type="button"
                        className="btn btn-outline owner-add-item-btn"
                        onClick={handleAddComboRow}
                      >
                        + Add Another Product to Combo
                      </button>
                    </div>

                    <div className="owner-field-group">
                      <label htmlFor="comboPromoPriceInput">
                        Promotional Bundle Price (₦)
                        {previewComboMetrics &&
                          typeof previewComboMetrics.regularTotal === 'number' &&
                          ` — Regular Total: ${formatNaira(previewComboMetrics.regularTotal)}`}
                      </label>
                      <input
                        id="comboPromoPriceInput"
                        type="number"
                        min="0"
                        step="100"
                        value={comboPromoPrice}
                        onChange={(e) => setComboPromoPrice(e.target.value)}
                        placeholder="Leave blank to use regular total"
                      />
                      {previewComboMetrics && previewComboMetrics.hasGenuineDiscount && (
                        <span className="owner-savings-preview">
                          Genuine savings: {formatNaira(previewComboMetrics.savingsAmount)} (
                          {previewComboMetrics.savingsPercent}% off)
                        </span>
                      )}
                    </div>

                    <button type="submit" className="btn btn-secondary">
                      Add Combo to Draft (Click Save Below to Publish)
                    </button>
                  </form>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        {isOwnerAuthenticated && (
          <div className="owner-modal-footer">
            {saveMessage && (
              <p
                className={`owner-save-feedback ${saveMessage.type}`}
                role="status"
              >
                {saveMessage.text}
              </p>
            )}
            <div className="owner-footer-btns">
              <button
                type="button"
                className="btn btn-outline"
                onClick={closeOwnerModal}
              >
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleSaveAll}
                disabled={isSaving}
              >
                {isSaving ? 'Saving...' : 'Save & Publish Changes'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default OwnerPortalModal;
