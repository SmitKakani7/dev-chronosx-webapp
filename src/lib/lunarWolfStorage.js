const STORAGE_PREFIX = 'lunarwolf_';
const LEGACY_STORAGE_PREFIX = 'chronosx_';

export function getLegacyStorageKey(key) {
    return LEGACY_STORAGE_PREFIX + key.slice(STORAGE_PREFIX.length);
}

// Fall back to data stored before the rebrand without copying large cached values.
export function getStoredValue(storage, key) {
    return storage.getItem(key) ?? storage.getItem(getLegacyStorageKey(key));
}

export function removeStoredValue(storage, key) {
    storage.removeItem(key);
    storage.removeItem(getLegacyStorageKey(key));
}
