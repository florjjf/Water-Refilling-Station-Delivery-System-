const crypto = require('crypto');
const { config } = require('../config');

const CHALLENGE_TTL_MS = 5 * 60 * 1000;

function signPayload(payloadB64) {
  return crypto.createHmac('sha256', config.jwtSecret).update(payloadB64).digest('base64url');
}

function createChallenge() {
  const ops = ['+', '-', '×'];
  const op = ops[crypto.randomInt(0, ops.length)];
  let a = crypto.randomInt(2, 12);
  let b = crypto.randomInt(1, 10);
  if (op === '-' && b > a) {
    [a, b] = [b, a];
  }
  const answer = op === '+' ? a + b : op === '-' ? a - b : a * b;
  const payload = {
    answer,
    exp: Date.now() + CHALLENGE_TTL_MS,
    nonce: crypto.randomBytes(6).toString('hex'),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = signPayload(payloadB64);

  return {
    prompt: `${a} ${op} ${b} = ?`,
    token: `${payloadB64}.${sig}`,
  };
}

function verifyChallenge(token, userAnswer) {
  if (!token || typeof token !== 'string' || !token.includes('.')) {
    return false;
  }
  const [payloadB64, sig] = token.split('.');
  if (!payloadB64 || !sig) return false;

  const expectedSig = signPayload(payloadB64);
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }

  let parsed;
  try {
    parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    return false;
  }

  if (!parsed || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
    return false;
  }

  const numericAnswer = Number(String(userAnswer ?? '').trim());
  return Number.isFinite(numericAnswer) && numericAnswer === parsed.answer;
}

module.exports = { createChallenge, verifyChallenge };
