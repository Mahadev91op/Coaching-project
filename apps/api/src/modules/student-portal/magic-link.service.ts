import crypto from "node:crypto";

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function getMagicSecret(): string {
  return (
    process.env.MAGIC_LINK_SECRET?.trim() ||
    process.env.JWT_SECRET?.trim() ||
    process.env.DATABASE_URL?.trim() ||
    "devsamp-magic-link-fallback-secret"
  );
}

export interface MagicLoginPayload {
  userId: string;
  tenantCode: string;
  exp: number;
}

export function createMagicLoginToken(userId: string, tenantCode = "NORTH1"): string {
  const payload: MagicLoginPayload = {
    userId,
    tenantCode,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", getMagicSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyMagicLoginToken(token: string): MagicLoginPayload | null {
  const parts = token.trim().split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getMagicSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as MagicLoginPayload;
    if (!decoded.userId || !decoded.exp || decoded.exp < Date.now()) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function getStudentMagicLoginUrl(token: string): string {
  const webBase = (
    process.env.STUDENT_WEB_URL?.trim() || "https://devsamp-student-web.vercel.app"
  ).replace(/\/+$/, "");
  return `${webBase}/magic-login?token=${encodeURIComponent(token)}`;
}
