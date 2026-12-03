export const BRAND_INFO = {
  name: 'Sweet Cravings',
  tagline: 'Treats ND Bites',
  logo: '/logo.png',
  phone: '07075114804',
  phoneRaw: '+2347075114804',
  whatsappNumber: '2347075114804',
  instagram: '@sweet.craving_treats_nd_bites',
  instagramUrl: 'https://www.instagram.com/sweet.craving_treats_nd_bites/',
  location: 'Zoo Road, Gandun Albasa',
  city: 'Kano, Nigeria',
  primaryColor: '#E50050',
  secondaryColor: '#54220D',
};

export const getOrderKey = (productId, optionId = null) =>
  optionId ? `${productId}__${optionId}` : productId;

export const formatNaira = (amount) => {
  if (typeof amount !== 'number' || Number.isNaN(amount)) {
    return '';
  }
  return `₦${amount.toLocaleString('en-NG')}`;
};

export const generateOrderReference = () => {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return `SC-${yy}${mm}${dd}-${rand}`;
};

export const validateNigerianPhone = (rawPhone = '') => {
  const cleaned = rawPhone.replace(/[\s\-().]/g, '');
  if (!cleaned) {
    return { valid: false, message: 'Please enter your phone number.' };
  }
  // Common Nigerian formats: 070/080/081/090/091 + 8 digits, or +234/234 + 70/80/81/90/91 + 8 digits
  const ngLocalRegex = /^0(70|80|81|90|91)\d{8}$/;
  const ngIntlRegex = /^(\+?234)(70|80|81|90|91)\d{8}$/;
  // Also tolerate 071/089/etc. if 11 digits starting with 07/08/09 or +2347/+2348/+2349
  const ngBroadLocal = /^0[789]\d{9}$/;
  const ngBroadIntl = /^(\+?234)[789]\d{9}$/;

  if (
    ngLocalRegex.test(cleaned) ||
    ngIntlRegex.test(cleaned) ||
    ngBroadLocal.test(cleaned) ||
    ngBroadIntl.test(cleaned)
  ) {
    return { valid: true, normalized: cleaned };
  }

  return {
    valid: false,
    message:
      'Enter a valid Nigerian phone number (e.g. 08012345678 or +2348012345678).',
  };
};

export const validateCustomerOrderDetails = (details = {}, deliveryConfig = null) => {
  const errors = {};
  const fullName = (details.fullName || '').trim();
  const phoneNumber = (details.phoneNumber || '').trim();
  const fulfilmentMethod = details.fulfilmentMethod === 'pickup' ? 'pickup' : 'delivery';
  const deliveryAddress = (details.deliveryAddress || '').trim();

  if (fullName.length < 2) {
    errors.fullName = 'Please enter your full name.';
  }

  const phoneCheck = validateNigerianPhone(phoneNumber);
  if (!phoneCheck.valid) {
    errors.phoneNumber = phoneCheck.message;
  }

  if (fulfilmentMethod === 'delivery') {
    if (deliveryAddress.length < 5) {
      errors.deliveryAddress =
        'Please enter your delivery address (street, house number, and area).';
    }
    if (
      deliveryConfig &&
      deliveryConfig.mode === 'zones' &&
      Array.isArray(deliveryConfig.zones) &&
      deliveryConfig.zones.length > 0 &&
      !details.selectedZoneId
    ) {
      errors.selectedZoneId = 'Please select your delivery area or choose "Other Area".';
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

export const resolveDeliveryFee = (
  deliveryConfig = { mode: 'confirm', flatFee: 0, zones: [] },
  fulfilmentMethod = 'delivery',
  selectedZoneId = ''
) => {
  if (fulfilmentMethod === 'pickup') {
    return {
      confirmed: true,
      amount: 0,
      label: '₦0 (Pickup)',
      zoneArea: '',
    };
  }

  const mode = deliveryConfig?.mode || 'confirm';
  if (mode === 'flat') {
    const fee = Number(deliveryConfig.flatFee) || 0;
    return {
      confirmed: true,
      amount: fee,
      label: formatNaira(fee),
      zoneArea: '',
    };
  }

  if (mode === 'zones' && Array.isArray(deliveryConfig.zones)) {
    const zone = deliveryConfig.zones.find((z) => z.id === selectedZoneId);
    if (zone) {
      return {
        confirmed: true,
        amount: zone.fee,
        label: `${formatNaira(zone.fee)} (${zone.area})`,
        zoneArea: zone.area,
      };
    }
  }

  return {
    confirmed: false,
    amount: null,
    label: 'To be confirmed on WhatsApp',
    zoneArea: '',
  };
};

export const buildMultiProductWhatsAppMessage = (
  orderItems = [],
  customerDetails = {},
  options = {}
) => {
  if (!Array.isArray(orderItems) || orderItems.length === 0) {
    return '';
  }

  const details =
    typeof customerDetails === 'object' && customerDetails !== null
      ? customerDetails
      : { fullName: customerDetails || '' };

  const orderRef = options.orderRef || generateOrderReference();
  const fulfilmentMethod = details.fulfilmentMethod === 'pickup' ? 'pickup' : 'delivery';
  const orderTypeLabel = fulfilmentMethod === 'pickup' ? 'PICKUP' : 'DELIVERY';

  const fullName = (details.fullName || '').trim();
  const phoneNumber = (details.phoneNumber || '').trim();
  const deliveryAddress = (details.deliveryAddress || '').trim();
  const landmark = (details.landmark || '').trim();
  const instructions = (details.instructions || '').trim();

  const deliveryFeeInfo =
    options.deliveryFeeInfo ||
    resolveDeliveryFee(
      options.deliveryConfig,
      fulfilmentMethod,
      details.selectedZoneId || ''
    );

  const pricedItems = orderItems.filter((item) => typeof item.unitPrice === 'number');
  const customItems = orderItems.filter((item) => typeof item.unitPrice !== 'number');
  const itemsSubtotal = pricedItems.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );

  const lines = [];

  // 1. SWEET CRAVINGS ORDER HEADER
  lines.push(`*${BRAND_INFO.name.toUpperCase()} – ${BRAND_INFO.tagline.toUpperCase()}*`);
  lines.push(`Order Ref: ${orderRef}`);
  lines.push(`Order Type: ${orderTypeLabel}`);

  // 2. ORDERED ITEMS
  lines.push('');
  lines.push('*ORDERED ITEMS*');
  orderItems.forEach((item, index) => {
    const baseName = item.name || item.displayName;
    const variationText = item.optionLabel ? ` (${item.optionLabel})` : '';
    const titleLine = item.isCombo
      ? `${index + 1}. ${item.displayName} [Combo]`
      : `${index + 1}. ${baseName}${variationText}`;

    lines.push(titleLine);

    if (item.isCombo && item.comboSummary) {
      lines.push(`   Includes: ${item.comboSummary}`);
    }

    if (typeof item.unitPrice === 'number') {
      const subtotal = item.unitPrice * item.quantity;
      lines.push(
        `   Qty: ${item.quantity} | Unit: ${formatNaira(item.unitPrice)} | Subtotal: ${formatNaira(subtotal)}`
      );
    } else {
      lines.push(`   Qty: ${item.quantity} | Price: Quotation required`);
    }
  });

  // 3. ORDER TOTALS
  lines.push('');
  lines.push('*ORDER TOTALS*');
  if (pricedItems.length > 0) {
    lines.push(`Items Subtotal: ${formatNaira(itemsSubtotal)}`);
  } else {
    lines.push('Items Subtotal: Quotation required');
  }

  if (fulfilmentMethod === 'pickup') {
    lines.push(`Delivery Fee: ₦0 (Pickup at ${BRAND_INFO.location})`);
  } else if (deliveryFeeInfo.confirmed) {
    lines.push(`Delivery Fee: ${deliveryFeeInfo.label}`);
  } else {
    lines.push('Delivery Fee: Unconfirmed (to be confirmed based on location)');
  }

  const allItemsPriced = customItems.length === 0;
  if (allItemsPriced && deliveryFeeInfo.confirmed) {
    const totalPayable = itemsSubtotal + (deliveryFeeInfo.amount || 0);
    lines.push(`*Total Payable:* ${formatNaira(totalPayable)}`);
  } else if (pricedItems.length > 0) {
    const notes = [];
    if (!deliveryFeeInfo.confirmed && fulfilmentMethod === 'delivery') {
      notes.push('unconfirmed delivery fee');
    }
    if (customItems.length > 0) {
      notes.push(`${customItems.length} custom-priced item${customItems.length > 1 ? 's' : ''}`);
    }
    lines.push(`*Total Payable:* To be confirmed (${formatNaira(itemsSubtotal)} items + ${notes.join(' & ')})`);
  } else {
    lines.push('*Total Payable:* To be confirmed after quotation');
  }

  // 4. CUSTOMER INFORMATION
  lines.push('');
  lines.push('*CUSTOMER INFORMATION*');
  if (fullName) lines.push(`Name: ${fullName}`);
  if (phoneNumber) lines.push(`Phone: ${phoneNumber}`);
  if (fulfilmentMethod === 'delivery') {
    if (deliveryFeeInfo.zoneArea) {
      lines.push(`Delivery Zone: ${deliveryFeeInfo.zoneArea}`);
    }
    if (deliveryAddress) {
      lines.push(`Address: ${deliveryAddress}`);
    }
    if (landmark) {
      lines.push(`Landmark: ${landmark}`);
    }
  } else {
    lines.push(`Pickup Location: ${BRAND_INFO.location}, ${BRAND_INFO.city}`);
  }
  if (instructions) {
    lines.push(
      `${fulfilmentMethod === 'pickup' ? 'Pickup Note' : 'Instructions'}: ${instructions}`
    );
  }

  // 5. ORDER FOOTER
  lines.push('');
  lines.push('Please confirm this order and availability. Thank you.');

  return lines.join('\n');
};

export const createMultiProductWhatsAppLink = (
  orderItems = [],
  customerDetails = {},
  options = {}
) => {
  const message = buildMultiProductWhatsAppMessage(orderItems, customerDetails, options);
  if (!message) {
    return '';
  }
  return `https://wa.me/${BRAND_INFO.whatsappNumber}?text=${encodeURIComponent(message)}`;
};

export const createWhatsAppOrderLink = (product, customerName = '', deliveryNote = '') => {
  const name = typeof product === 'string' ? product : product.name;
  const price = typeof product === 'object' ? product.price : '';
  const optionsText = typeof product === 'object' ? product.optionsText : '';
  const isQuote = price && price.toLowerCase().includes('quote');
  const isContact = price && price.toLowerCase().includes('contact us for price');

  let text = `Hello Sweet Cravings,\n`;
  if (customerName && customerName.trim()) {
    text += `Name: ${customerName.trim()}\n`;
  }

  if (isQuote) {
    text += `I would like to request a quotation for: ${name} (${price}).`;
  } else if (isContact) {
    text += `I would like to inquire about the price for: ${name}.`;
  } else if (optionsText) {
    text += `I would like to order: ${name} (${price} — Options: ${optionsText}).`;
  } else {
    text += `I would like to order: ${name} (${price}).`;
  }

  if (deliveryNote && deliveryNote.trim()) {
    text += `\nNote: ${deliveryNote.trim()}`;
  }

  return `https://wa.me/${BRAND_INFO.whatsappNumber}?text=${encodeURIComponent(text)}`;
};

export const createGeneralWhatsAppLink = (customText) => {
  const text =
    customText ||
    `Hello Sweet Cravings, I am browsing your website and would like to make an inquiry.`;
  return `https://wa.me/${BRAND_INFO.whatsappNumber}?text=${encodeURIComponent(text)}`;
};

export const createReviewWhatsAppLink = () => {
  const text = [
    'Hello Sweet Cravings,',
    'I would like to share my feedback / review:',
    '',
    'Name:',
    'Item(s) Ordered:',
    'Review:',
  ].join('\n');
  return `https://wa.me/${BRAND_INFO.whatsappNumber}?text=${encodeURIComponent(text)}`;
};

export const MENU_GROUPS = [
  { id: 'all', name: 'All Menu', shortName: 'All', icon: '✨' },
  { id: 'shawarma', name: 'Shawarma', shortName: 'Shawarma', icon: '🌯' },
  { id: 'doughnuts', name: 'Doughnuts', shortName: 'Doughnuts', icon: '🍩' },
  { id: 'cupcakes', name: 'Cupcakes', shortName: 'Cupcakes', icon: '🧁' },
  { id: 'small-chops', name: 'Small Chops & Snacks', shortName: 'Small Chops', icon: '🥟' },
  { id: 'desserts-treats', name: 'Desserts & Treats', shortName: 'Desserts', icon: '🍨' },
  { id: 'cakes', name: 'Cakes', shortName: 'Cakes', icon: '🎂' },
];

export const CATEGORIES = [
  {
    id: 'all',
    name: 'All Cravings',
    icon: '✨',
    description: 'Browse our full selection of fresh treats & bites',
  },
  {
    id: 'shawarma',
    name: 'Shawarma',
    icon: '🌯',
    description: 'Nigerian-style grilled beef & chicken shawarma wraps',
    image: '/images/chicken-shawarma.jpg',
  },
  {
    id: 'doughnuts',
    name: 'Doughnuts',
    icon: '🍩',
    description: 'Takeaway packs of ring, filled & glazed doughnuts',
    image: '/images/glazed-doughnuts.jpg',
  },
  {
    id: 'cupcakes',
    name: 'Cupcakes',
    icon: '🧁',
    description: 'Plain pack of 6 and buttercream decorated cupcakes',
    image: '/images/decorated-cupcakes.jpg',
  },
  {
    id: 'small-chops',
    name: 'Small Chops & Snacks',
    icon: '🥟',
    description: 'Golden meat pies, spring rolls & samosa',
    image: '/images/meat-pie.jpg',
  },
  {
    id: 'desserts-treats',
    name: 'Desserts & Treats',
    icon: '🍨',
    description: 'Parfaits, milk cakes, puff-puff, sliced cakes & pancakes',
    image: '/images/parfait.jpg',
  },
  {
    id: 'cakes',
    name: 'Cakes',
    icon: '🎂',
    description: 'Minimalist bento cakes and custom birthday cakes',
    image: '/images/bento-cake.jpg',
  },
];

export const PRODUCTS = [
  // 1. SHAWARMA
  {
    id: 'beef-shawarma',
    name: 'Beef Shawarma',
    menuGroup: 'shawarma',
    category: 'shawarma',
    categoryName: 'Shawarma',
    price: '₦2,000',
    unitPrice: 2000,
    hasExactPrice: true,
    description:
      'Nigerian-style toasted shawarma packed with tender seasoned beef, crisp cabbage, and creamy garlic-chili dressing.',
    image: '/images/beef-shawarma.jpg',
    isFeatured: true,
    badge: 'Popular',
  },
  {
    id: 'chicken-shawarma',
    name: 'Chicken Shawarma',
    menuGroup: 'shawarma',
    category: 'shawarma',
    categoryName: 'Shawarma',
    price: '₦3,000',
    unitPrice: 3000,
    hasExactPrice: true,
    description:
      'Marinated grilled chicken strips wrapped in warm toasted pita with fresh veggies and creamy house dressing.',
    image: '/images/chicken-shawarma.jpg',
    isFeatured: true,
    badge: 'Bestseller',
  },

  // 2. DOUGHNUTS
  {
    id: 'ring-doughnuts',
    name: 'Ring Doughnuts',
    menuGroup: 'doughnuts',
    category: 'doughnuts',
    categoryName: 'Doughnuts',
    price: 'Pack of 3 for ₦1,000',
    unitPrice: 1000,
    unitLabel: 'Pack of 3',
    hasExactPrice: true,
    description:
      'Light, golden fried ring doughnuts dusted with fine sugar in a takeaway pack of 3.',
    image: '/images/ring-doughnuts.jpg',
    isFeatured: false,
    badge: 'Pack of 3',
  },
  {
    id: 'filled-doughnuts',
    name: 'Filled Doughnuts',
    menuGroup: 'doughnuts',
    category: 'doughnuts',
    categoryName: 'Doughnuts',
    price: 'Pack of 2 for ₦2,000; Pack of 3 for ₦3,000',
    unitPrice: null,
    priceOptions: [
      { id: 'pack-2', label: 'Pack of 2', unitPrice: 2000 },
      { id: 'pack-3', label: 'Pack of 3', unitPrice: 3000 },
    ],
    hasExactPrice: true,
    optionsText: 'Pack of 2: ₦2,000 | Pack of 3: ₦3,000',
    description:
      'Fluffy round doughnuts bursting with creamy custard, strawberry jam, or chocolate filling.',
    image: '/images/filled-doughnuts.jpg',
    isFeatured: false,
    badge: 'Pack Options',
  },
  {
    id: 'glazed-doughnuts',
    name: 'Glazed Doughnuts',
    menuGroup: 'doughnuts',
    category: 'doughnuts',
    categoryName: 'Doughnuts',
    price: 'Pack of 2 for ₦2,000; Pack of 3 for ₦3,000',
    unitPrice: null,
    priceOptions: [
      { id: 'pack-2', label: 'Pack of 2', unitPrice: 2000 },
      { id: 'pack-3', label: 'Pack of 3', unitPrice: 3000 },
    ],
    hasExactPrice: true,
    optionsText: 'Pack of 2: ₦2,000 | Pack of 3: ₦3,000',
    description:
      'Soft doughnuts dipped in glossy sweet sugar glaze, boxed fresh for takeout.',
    image: '/images/glazed-doughnuts.jpg',
    isFeatured: true,
    badge: 'Pack Options',
  },

  // 3. CUPCAKES
  {
    id: 'plain-cupcakes',
    name: 'Plain Cupcakes (Pack of 6)',
    menuGroup: 'cupcakes',
    category: 'cupcakes',
    categoryName: 'Cupcakes',
    price: '₦1,500',
    unitPrice: 1500,
    hasExactPrice: true,
    description:
      'Moist, freshly baked golden vanilla cupcakes in a convenient pack of 6.',
    image: '/images/plain-cupcakes-pack-6.jpg',
    isFeatured: false,
    badge: 'Pack of 6',
  },
  {
    id: 'decorated-cupcakes',
    name: 'Decorated Cupcakes',
    menuGroup: 'cupcakes',
    category: 'cupcakes',
    categoryName: 'Cupcakes',
    price: '₦2,000',
    unitPrice: 2000,
    hasExactPrice: true,
    description:
      'Soft sponge cupcakes topped with buttercream swirls and sweet decorative toppings.',
    image: '/images/decorated-cupcakes.jpg',
    isFeatured: false,
    badge: 'Sweet Swirls',
  },

  // 4. SMALL CHOPS & SNACKS
  {
    id: 'meat-pie',
    name: 'Meat Pie',
    menuGroup: 'small-chops',
    category: 'small-chops',
    categoryName: 'Small Chops',
    price: '₦500 / ₦1,000 depending on size',
    unitPrice: null,
    priceOptions: [
      { id: 'regular', label: 'Regular', unitPrice: 500 },
      { id: 'large', label: 'Large', unitPrice: 1000 },
    ],
    hasExactPrice: true,
    optionsText: 'Regular: ₦500 | Large: ₦1,000',
    description:
      'Golden-brown Nigerian meat pie with buttery flaky crust filled with seasoned minced beef, potatoes, and carrots.',
    image: '/images/meat-pie.jpg',
    isFeatured: true,
    badge: 'Classic Snack',
  },
  {
    id: 'spring-rolls-and-samosa',
    name: 'Spring Rolls and Samosa',
    menuGroup: 'small-chops',
    category: 'small-chops',
    categoryName: 'Small Chops',
    price: '4 pieces for ₦1,000',
    unitPrice: 1000,
    unitLabel: '4 pieces',
    hasExactPrice: true,
    description:
      'Crispy golden fried spring rolls and spicy savory samosa pockets (4 pieces per order).',
    image: '/images/spring-rolls-and-samosa.jpg',
    isFeatured: false,
    badge: '4 Pieces',
  },

  // 5. DESSERTS & TREATS
  {
    id: 'parfait',
    name: 'Parfait',
    menuGroup: 'desserts-treats',
    category: 'desserts-treats',
    categoryName: 'Desserts & Treats',
    price: '₦2,000',
    unitPrice: 2000,
    hasExactPrice: true,
    description:
      'Chilled dessert cup layered with creamy yogurt, crunchy granola, fresh fruit, and honey drizzle.',
    image: '/images/parfait.jpg',
    isFeatured: true,
    badge: 'Popular',
  },
  {
    id: 'milk-cake',
    name: 'Milk Cake',
    menuGroup: 'desserts-treats',
    category: 'desserts-treats',
    categoryName: 'Desserts & Treats',
    price: '₦2,000',
    unitPrice: 2000,
    hasExactPrice: true,
    description:
      'Ultra-moist sponge soaked in rich sweet infused milk and finished with soft whipped cream.',
    image: '/images/milk-cake.jpg',
    isFeatured: false,
    badge: 'Melt-In-Mouth',
  },
  {
    id: 'glazed-puff-puff',
    name: 'Glazed Puff Puff',
    menuGroup: 'desserts-treats',
    category: 'desserts-treats',
    categoryName: 'Desserts & Treats',
    price: 'Pack of 8 — ₦1,500',
    unitPrice: 1500,
    unitLabel: 'Pack of 8',
    hasExactPrice: true,
    description:
      'Soft, round golden Nigerian puff-puff coated in our glossy sweet glaze (pack of 8).',
    image: '/images/glazed-puff-puff.jpg',
    isFeatured: true,
    badge: 'Pack of 8',
  },
  {
    id: 'sliced-cakes',
    name: 'Sliced Cakes',
    menuGroup: 'desserts-treats',
    category: 'desserts-treats',
    categoryName: 'Desserts & Treats',
    price: 'Contact us for price',
    unitPrice: null,
    hasExactPrice: false,
    orderType: 'inquiry',
    description:
      'Individual slices of our freshly baked layered cakes with rich frosting and soft crumb.',
    image: '/images/sliced-cake.jpg',
    isFeatured: false,
    badge: 'Daily Slice',
  },
  {
    id: 'pancakes',
    name: 'Pancakes',
    menuGroup: 'desserts-treats',
    category: 'desserts-treats',
    categoryName: 'Desserts & Treats',
    price: 'Contact us for price',
    unitPrice: null,
    hasExactPrice: false,
    orderType: 'inquiry',
    description:
      'Golden, fluffy skillet pancakes made with rich vanilla batter and served warm.',
    image: '/images/pancakes.jpg',
    isFeatured: false,
    badge: 'Fluffy Stack',
  },

  // 6. CAKES
  {
    id: 'bento-cake',
    name: 'Bento Cake',
    menuGroup: 'cakes',
    category: 'cakes',
    categoryName: 'Cakes',
    price: '₦4,000',
    unitPrice: 4000,
    hasExactPrice: true,
    description:
      'Small, simple minimalist lunchbox cake with clean pastel piping in a takeout bento box.',
    image: '/images/bento-cake.jpg',
    isFeatured: true,
    badge: 'Minimalist',
  },
  {
    id: 'birthday-cakes',
    name: 'Birthday Cakes',
    menuGroup: 'cakes',
    category: 'cakes',
    categoryName: 'Cakes',
    price: 'Custom price (Contact us for a quote)',
    unitPrice: null,
    hasExactPrice: false,
    orderType: 'quote',
    description:
      'Custom celebration birthday cakes tailored to your size, flavor, and design.',
    image: '/images/birthday-cake.jpg',
    isFeatured: false,
    badge: 'Custom Quote',
  },
];

export const computePromotionMetrics = (promo, unavailableProductIds = []) => {
  if (!promo || !Array.isArray(promo.items) || promo.items.length === 0) {
    return null;
  }

  const unavailableSet = new Set(unavailableProductIds);
  const resolvedItems = [];
  let regularTotal = 0;
  let allPriced = true;
  let hasUnavailableItem = false;

  for (const entry of promo.items) {
    const product = PRODUCTS.find((p) => p.id === entry.productId);
    if (!product) continue;

    if (unavailableSet.has(product.id)) {
      hasUnavailableItem = true;
    }

    let option = null;
    let unitPrice = product.unitPrice;
    if (Array.isArray(product.priceOptions) && product.priceOptions.length > 0) {
      option =
        product.priceOptions.find((o) => o.id === entry.optionId) ||
        product.priceOptions[0];
      unitPrice = option.unitPrice;
    }

    const qty = Number(entry.quantity) >= 1 ? Number(entry.quantity) : 1;
    if (typeof unitPrice === 'number') {
      regularTotal += unitPrice * qty;
    } else {
      allPriced = false;
    }

    resolvedItems.push({
      product,
      option,
      quantity: qty,
      label: option
        ? `${qty}× ${product.name} (${option.label})`
        : `${qty}× ${product.name}`,
    });
  }

  if (resolvedItems.length === 0) return null;

  const promoPrice =
    typeof promo.promoPrice === 'number' && promo.promoPrice > 0
      ? promo.promoPrice
      : allPriced
        ? regularTotal
        : null;

  const hasGenuineDiscount =
    allPriced && typeof promoPrice === 'number' && promoPrice < regularTotal;
  const savingsAmount = hasGenuineDiscount ? regularTotal - promoPrice : 0;
  const savingsPercent =
    hasGenuineDiscount && regularTotal > 0
      ? Math.round((savingsAmount / regularTotal) * 100)
      : 0;

  return {
    ...promo,
    resolvedItems,
    comboSummary: resolvedItems.map((r) => r.label).join(', '),
    regularTotal: allPriced ? regularTotal : null,
    effectivePrice: promoPrice,
    hasGenuineDiscount,
    savingsAmount,
    savingsPercent,
    hasUnavailableItem,
    primaryImage: resolvedItems[0].product.image,
  };
};
