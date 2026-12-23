export function unwrapProfile(data: any) {
  return data?.vendor || data?.data || data || {};
}

export function pickFirst(...values: Array<string | null | undefined>) {
  return values.map((v) => (typeof v === 'string' ? v.trim() : '')).find(Boolean) || '';
}

function titleCaseName(value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

export function getShopName(p: any) {
  return pickFirst(p?.shopName, p?.storeName, p?.businessName, p?.shop_name, p?.store_name);
}

/** Backend currently copies shop name into ownerName — never show that as the person. */
export function nameFromEmail(email: string, shopName: string) {
  const local = (email.split('@')[0] || '').replace(/[0-9]+/g, '').replace(/[._-]+/g, ' ').trim();
  if (!local) return '';

  const shopTokens = shopName
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word.length >= 3);

  const compact = local.replace(/\s+/g, '').toLowerCase();
  for (const token of shopTokens) {
    const idx = compact.indexOf(token);
    if (idx > 0) {
      return titleCaseName(`${compact.slice(0, idx)} ${compact.slice(idx)}`);
    }
  }

  if (local.includes(' ')) return titleCaseName(local);
  return titleCaseName(local);
}

export function getContactPersonName(p: any) {
  const shopName = getShopName(p);
  const combinedName = pickFirst(
    [p?.firstName, p?.lastName].filter(Boolean).join(' '),
    [p?.first_name, p?.last_name].filter(Boolean).join(' '),
  );
  const candidates = [
    p?.contactPerson,
    p?.contactPersonName,
    p?.contactName,
    p?.ownerName,
    p?.owner_name,
    p?.fullName,
    p?.full_name,
    combinedName,
  ];

  const distinct = candidates
    .map((v) => (typeof v === 'string' ? v.trim() : ''))
    .find((v) => v && v.toLowerCase() !== shopName.toLowerCase());

  if (distinct) return distinct;

  const fromEmail = nameFromEmail(p?.email || '', shopName);
  if (fromEmail && fromEmail.toLowerCase() !== shopName.toLowerCase()) return fromEmail;

  return '';
}

const DEMO_PLACEHOLDER_IMAGES = new Set([
  '/images/store_logo.png',
  '/images/besan_ladoo.png',
]);

function pickRealImage(...values: Array<string | null | undefined>) {
  for (const raw of values) {
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim();
    if (!trimmed || DEMO_PLACEHOLDER_IMAGES.has(trimmed)) continue;
    return trimmed;
  }
  return '';
}

export function getVendorAvatarUrl(p: any) {
  return pickRealImage(p?.avatarUrl, p?.logo_url, p?.logoUrl, p?.avatar_url);
}

export function getVendorBannerUrl(p: any) {
  return pickRealImage(p?.bannerUrl, p?.banner_url, p?.coverUrl);
}

export function getStoreInitials(p: any) {
  const name = getShopName(p) || pickFirst(p?.ownerName, p?.owner_name, p?.email) || 'SD';
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0].charAt(0)}${words[1].charAt(0)}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function mergeVendorProfile(fromApi: any, fromStorage: any = {}) {
  const apiId = pickFirst(fromApi?.id, fromApi?.vendor_id);
  const storageId = pickFirst(fromStorage?.id, fromStorage?.vendor_id);
  const safeStorage = apiId && storageId && apiId !== storageId ? {} : fromStorage;
  const merged = { ...safeStorage, ...fromApi };
  const shopName = getShopName(merged);
  const storedContact = pickFirst(safeStorage?.contactPerson, safeStorage?.ownerName);
  if (storedContact && storedContact.toLowerCase() !== shopName.toLowerCase()) {
    merged.ownerName = storedContact;
    merged.contactPerson = storedContact;
  }
  if (!getShopName(fromApi) && getShopName(safeStorage)) {
    merged.shopName = getShopName(safeStorage);
  }
  const avatar = pickRealImage(
    fromApi?.avatarUrl,
    fromApi?.logo_url,
    fromApi?.logoUrl,
    fromApi?.avatar_url,
    safeStorage?.avatarUrl,
    safeStorage?.logo_url,
    safeStorage?.logoUrl,
    safeStorage?.avatar_url,
  );
  if (avatar) {
    merged.avatarUrl = avatar;
    merged.logo_url = avatar;
    merged.logoUrl = avatar;
    merged.avatar_url = avatar;
  } else {
    delete merged.avatarUrl;
    delete merged.logo_url;
    delete merged.logoUrl;
    delete merged.avatar_url;
  }
  const banner = pickRealImage(
    fromApi?.bannerUrl,
    fromApi?.banner_url,
    fromApi?.coverUrl,
    safeStorage?.bannerUrl,
    safeStorage?.banner_url,
    safeStorage?.coverUrl,
  );
  if (banner) {
    merged.bannerUrl = banner;
    merged.coverUrl = banner;
    merged.banner_url = banner;
  } else {
    delete merged.bannerUrl;
    delete merged.coverUrl;
    delete merged.banner_url;
  }
  if (fromApi?.bank_account_name !== undefined) merged.bank_account_name = fromApi.bank_account_name;
  if (fromApi?.bank_account_number_masked !== undefined) merged.bank_account_number_masked = fromApi.bank_account_number_masked;
  if (fromApi?.bank_ifsc_code !== undefined) merged.bank_ifsc_code = fromApi.bank_ifsc_code;
  if (fromApi?.commission_rate !== undefined) merged.commission_rate = fromApi.commission_rate;
  return merged;
}

export function loadStoredVendorProfile() {
  try {
    return unwrapProfile(JSON.parse(localStorage.getItem('vendor_profile') || '{}'));
  } catch {
    return {};
  }
}

export function persistVendorProfilePatch(patch: Record<string, unknown>) {
  const current = loadStoredVendorProfile();
  localStorage.setItem('vendor_profile', JSON.stringify({ ...current, ...patch }));
}
