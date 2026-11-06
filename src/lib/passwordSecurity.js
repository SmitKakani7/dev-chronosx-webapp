import bcrypt from './bcryptPatched';
import crypto from 'crypto';

/**
 * Pre-hashes password with SHA-256 binary digest to match Python backend app.core.security._prepare_password.
 * Returns an Array of byte values (0-255).
 */
function getSha256Bytes(password) {
    return Array.from(crypto.createHash('sha256').update(password, 'utf8').digest());
}

/**
 * Robustly verifies a plain password against a stored bcrypt hash.
 * Fully compatible with Python backend app.core.security.verify_password.
 * Checks:
 * 1. SHA-256 pre-hashed bcrypt (Python backend standard)
 * 2. Trimmed SHA-256 pre-hashed bcrypt (handles accidental space/tab)
 * 3. Direct raw bcrypt compare (legacy format)
 * 4. Direct raw trimmed bcrypt compare
 *
 * @param {string} plainPassword
 * @param {string} hashedPassword
 * @returns {boolean}
 */
export function verifyPassword(plainPassword, hashedPassword) {
    if (!plainPassword || !hashedPassword || typeof plainPassword !== 'string' || typeof hashedPassword !== 'string') {
        return false;
    }

    const cleanHash = hashedPassword.trim();
    if (cleanHash.length !== 60) {
        return false;
    }

    // 1. Python SHA-256 pre-hashed bcrypt (Current system standard)
    try {
        const shaBytes = getSha256Bytes(plainPassword);
        const salt = cleanHash.substring(0, cleanHash.length - 31);
        const computed = bcrypt.hashSync(shaBytes, salt);
        if (computed === cleanHash) return true;
    } catch (_) {}

    // 2. Trimmed SHA-256 pre-hash fallback
    const stripped = plainPassword.trim();
    if (stripped !== plainPassword) {
        try {
            const shaBytes = getSha256Bytes(stripped);
            const salt = cleanHash.substring(0, cleanHash.length - 31);
            const computed = bcrypt.hashSync(shaBytes, salt);
            if (computed === cleanHash) return true;
        } catch (_) {}
    }

    // 3. Direct raw bcrypt compare (Legacy standard)
    try {
        if (bcrypt.compareSync(plainPassword, cleanHash)) return true;
    } catch (_) {}

    // 4. Direct raw trimmed bcrypt compare
    if (stripped !== plainPassword) {
        try {
            if (bcrypt.compareSync(stripped, cleanHash)) return true;
        } catch (_) {}
    }

    return false;
}

/**
 * Hashes a password using SHA-256 pre-hash + bcrypt (salt factor 12)
 * matching Python backend app.core.security.get_password_hash.
 *
 * @param {string} password
 * @returns {string}
 */
export function hashPassword(password) {
    const salt = bcrypt.genSaltSync(12);
    const shaBytes = getSha256Bytes(password);
    return bcrypt.hashSync(shaBytes, salt);
}

