import { SignJWT, jwtVerify } from 'jose';

// Sử dụng biến môi trường JWT_SECRET, hoặc dùng ADMIN_PASSWORD làm fallback (vì nó cũng là một secret)
const secretKey =
  process.env.JWT_SECRET ||
  process.env.ADMIN_PASSWORD ||
  'default-secret-key-for-jwt-12345';
const key = new TextEncoder().encode(secretKey);

export async function signToken(payload: any) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('24h') // Hết hạn sau 24 giờ
    .sign(key);
}

export async function verifyToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, key);
    return payload;
  } catch (error) {
    return null; // Token không hợp lệ hoặc đã hết hạn
  }
}
