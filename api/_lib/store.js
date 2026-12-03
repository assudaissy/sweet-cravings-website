import fs from 'node:fs/promises';
import path from 'node:path';
import { DEFAULT_STORE_STATE } from '../../shared/defaultStoreState.js';
import { PRODUCTS } from '../../src/data/products.js';

const STORE_KEY = 'sweet_cravings:store_state:v1';
const LOCAL_DATA_FILE = path.resolve(process.cwd(), '.data', 'store-state.json');

const PRODUCT_MAP = new Map(PRODUCTS.map((p) => [p.id, p]));

const getKvCredentials = () => {
  const url = (
    process.env.KV_REST_API_URL ||
    process.env.UPSTASH_REDIS_REST_URL ||
    ''
  ).trim();
  const token = (
    process.env.KV_REST_API_TOKEN ||
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    ''
  ).trim();
  return url && token ? { url, token } : null;
};

export const getStorageInfo = () => {
  const kv = getKvCredentials();
  if (kv) {
    return { configured: true, mode: 'kv' };
  }
  if (process.env.VERCEL !== '1') {
    return { configured: true, mode: 'local-file' };
  }
  return { configured: false, mode: 'unconfigured' };
};

export const sanitizeStoreState = (rawInput = {}) => {
  const unavailableSet = new Set();
  if (Array.isArray(rawInput.unavailableProductIds)) {
    rawInput.unavailableProductIds.forEach((id) => {
      if (typeof id === 'string' && PRODUCT_MAP.has(id)) {
        unavailableSet.add(id);
      }
    });
  }

  const rawStatus = rawInput.businessStatus || {};
  const businessStatus = {
    isAcceptingOrders:
      typeof rawStatus.isAcceptingOrders === 'boolean'
        ? rawStatus.isAcceptingOrders
        : true,
    closureNotice:
      typeof rawStatus.closureNotice === 'string'
        ? rawStatus.closureNotice.trim().slice(0, 280)
        : '',
    reopeningNotice:
      typeof rawStatus.reopeningNotice === 'string'
        ? rawStatus.reopeningNotice.trim().slice(0, 140)
        : '',
    openingHours:
      typeof rawStatus.openingHours === 'string'
        ? rawStatus.openingHours.trim().slice(0, 140)
        : '',
  };

  const rawDelivery = rawInput.deliveryConfig || {};
  const validModes = new Set(['confirm', 'flat', 'zones']);
  const mode = validModes.has(rawDelivery.mode) ? rawDelivery.mode : 'confirm';
  const flatFeeNum = Number(rawDelivery.flatFee);
  const flatFee =
    Number.isFinite(flatFeeNum) && flatFeeNum >= 0 ? Math.round(flatFeeNum) : 0;

  const zones = Array.isArray(rawDelivery.zones)
    ? rawDelivery.zones
        .filter((z) => z && typeof z.area === 'string' && z.area.trim())
        .slice(0, 30)
        .map((z, idx) => {
          const feeNum = Number(z.fee);
          return {
            id:
              typeof z.id === 'string' && z.id.trim()
                ? z.id.trim().slice(0, 40)
                : `zone-${idx + 1}`,
            area: z.area.trim().slice(0, 80),
            fee: Number.isFinite(feeNum) && feeNum >= 0 ? Math.round(feeNum) : 0,
          };
        })
    : [];

  const deliveryConfig = {
    mode: mode === 'zones' && zones.length === 0 ? 'confirm' : mode,
    flatFee,
    zones,
    note:
      typeof rawDelivery.note === 'string'
        ? rawDelivery.note.trim().slice(0, 200)
        : '',
  };

  const promotions = Array.isArray(rawInput.promotions)
    ? rawInput.promotions
        .filter((promo) => promo && typeof promo.title === 'string' && promo.title.trim())
        .slice(0, 20)
        .map((promo, idx) => {
          const items = Array.isArray(promo.items)
            ? promo.items
                .filter((it) => it && typeof it.productId === 'string' && PRODUCT_MAP.has(it.productId))
                .slice(0, 10)
                .map((it) => {
                  const prod = PRODUCT_MAP.get(it.productId);
                  let optionId = null;
                  if (Array.isArray(prod.priceOptions) && prod.priceOptions.length > 0) {
                    const matched = prod.priceOptions.find((o) => o.id === it.optionId);
                    optionId = matched ? matched.id : prod.priceOptions[0].id;
                  }
                  const qtyNum = Number(it.quantity);
                  const quantity =
                    Number.isInteger(qtyNum) && qtyNum >= 1 && qtyNum <= 20 ? qtyNum : 1;
                  return {
                    productId: prod.id,
                    optionId,
                    quantity,
                  };
                })
            : [];

          const promoPriceNum = Number(promo.promoPrice);
          const promoPrice =
            Number.isFinite(promoPriceNum) && promoPriceNum > 0
              ? Math.round(promoPriceNum)
              : null;

          return {
            id:
              typeof promo.id === 'string' && promo.id.trim()
                ? promo.id.trim().slice(0, 50)
                : `promo-${idx + 1}`,
            title: promo.title.trim().slice(0, 80),
            description:
              typeof promo.description === 'string'
                ? promo.description.trim().slice(0, 180)
                : '',
            items,
            promoPrice,
            isActive: promo.isActive !== false,
          };
        })
        .filter((promo) => promo.items.length > 0)
    : [];

  return {
    unavailableProductIds: Array.from(unavailableSet),
    businessStatus,
    deliveryConfig,
    promotions,
    updatedAt:
      typeof rawInput.updatedAt === 'string' ? rawInput.updatedAt : null,
  };
};

export const readStoreState = async () => {
  const info = getStorageInfo();

  if (info.mode === 'kv') {
    const { url, token } = getKvCredentials();
    const res = await fetch(`${url}/get/${encodeURIComponent(STORE_KEY)}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res.ok) {
      throw new Error(`KV read failed with status ${res.status}`);
    }
    const data = await res.json();
    if (!data || data.result == null) {
      return { ...DEFAULT_STORE_STATE };
    }
    const parsed =
      typeof data.result === 'string' ? JSON.parse(data.result) : data.result;
    return sanitizeStoreState(parsed);
  }

  if (info.mode === 'local-file') {
    try {
      const content = await fs.readFile(LOCAL_DATA_FILE, 'utf8');
      return sanitizeStoreState(JSON.parse(content));
    } catch (err) {
      if (err && err.code === 'ENOENT') {
        return { ...DEFAULT_STORE_STATE };
      }
      throw err;
    }
  }

  return { ...DEFAULT_STORE_STATE };
};

export const writeStoreState = async (nextStateInput) => {
  const info = getStorageInfo();
  if (!info.configured) {
    const err = new Error(
      'Persistent storage is not configured. Connect Vercel KV / Upstash Redis environment variables (KV_REST_API_URL and KV_REST_API_TOKEN) in Vercel.'
    );
    err.code = 'STORAGE_UNCONFIGURED';
    throw err;
  }

  const sanitized = sanitizeStoreState({
    ...nextStateInput,
    updatedAt: new Date().toISOString(),
  });

  if (info.mode === 'kv') {
    const { url, token } = getKvCredentials();
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['SET', STORE_KEY, JSON.stringify(sanitized)]),
    });
    if (!res.ok) {
      throw new Error(`KV write failed with status ${res.status}`);
    }
    return sanitized;
  }

  if (info.mode === 'local-file') {
    await fs.mkdir(path.dirname(LOCAL_DATA_FILE), { recursive: true });
    await fs.writeFile(LOCAL_DATA_FILE, JSON.stringify(sanitized, null, 2), 'utf8');
    return sanitized;
  }

  return sanitized;
};
