/**
 * In-memory JWT revocation store for explicit logout before token expiry.
 * Automatically prunes expired token IDs (jti) so memory stays bounded.
 */
const revokedTokens = new Map(); // jti -> expiryTimestampMs

function pruneExpired() {
  const now = Date.now();
  for (const [jti, expMs] of revokedTokens.entries()) {
    if (expMs <= now) {
      revokedTokens.delete(jti);
    }
  }
}

function revokeToken(jti, expSeconds) {
  if (!jti) return;
  pruneExpired();
  const expMs = expSeconds ? expSeconds * 1000 : Date.now() + 24 * 60 * 60 * 1000;
  revokedTokens.set(jti, expMs);
}

function isTokenRevoked(jti) {
  if (!jti) return false;
  pruneExpired();
  const expMs = revokedTokens.get(jti);
  return Boolean(expMs && expMs > Date.now());
}

module.exports = {
  revokeToken,
  isTokenRevoked,
};
