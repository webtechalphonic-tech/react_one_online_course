const crypto = require('crypto');

function getSecret() {
  return process.env.VIDEO_SIGNING_SECRET || 'edupro_default_video_hmac_secret_2026';
}

function createSignedVideoToken({ userId, courseId, lessonId, ttlSeconds = 3600 }) {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = JSON.stringify({
    u: String(userId),
    c: String(courseId),
    l: String(lessonId),
    exp,
  });
  const encoded = Buffer.from(payload).toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySignedVideoToken(token) {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', getSecret()).update(encoded).digest('base64url');
  if (sig !== expectedSig) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

module.exports = { createSignedVideoToken, verifySignedVideoToken };
