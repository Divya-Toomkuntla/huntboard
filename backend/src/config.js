import 'dotenv/config';

const isProd = process.env.NODE_ENV === 'production';

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable ${name}`);
  }
  return value;
}

export const config = {
  port: Number(process.env.PORT) || 8080,
  mongoUri: required('MONGODB_URI'),
  // In production the secret must be long. Locally any text works.
  jwtSecret: (() => {
    const s = required('JWT_SECRET');
    if (isProd && s.length < 32) throw new Error('JWT_SECRET must be at least 32 characters');
    return s;
  })(),
  jwtExpiresIn: '24h',
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173')
    .split(',').map(s => s.trim()).filter(Boolean),
};
