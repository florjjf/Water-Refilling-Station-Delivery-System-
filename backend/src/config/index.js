require('dotenv').config();

const required = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'JWT_SECRET'];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
}

const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  isDevelopment: process.env.NODE_ENV === 'development',
  isTest: process.env.NODE_ENV === 'test',
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY,
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '15m',
  bootstrapAdminEmail: process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase() || '',
  bootstrapAdminPassword: process.env.BOOTSTRAP_ADMIN_PASSWORD || '',
  bootstrapAdminName: process.env.BOOTSTRAP_ADMIN_NAME || 'Station Owner',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  trustProxy: process.env.TRUST_PROXY === 'true',
  saltRounds: parseInt(process.env.SALT_ROUNDS || '12', 10),
  googleClientId: process.env.GOOGLE_CLIENT_ID?.trim() || '',
  gmailUser: process.env.GMAIL_USER?.trim() || '',
  gmailAppPassword: process.env.GMAIL_APP_PASSWORD?.trim() || '',
  resendApiKey: process.env.RESEND_API_KEY?.trim() || '',
  resendFromEmail: process.env.RESEND_FROM_EMAIL?.trim() || '',
};

function validateConfig() {
  if (!config.supabaseUrl) {
    throw new Error('SUPABASE_URL is required');
  }
  if (/your-project-ref|your-project-url/i.test(config.supabaseUrl)) {
    throw new Error('SUPABASE_URL is still the example placeholder; set it to your actual Supabase project URL');
  }
  if (!config.supabaseServiceKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is required');
  }
  if (config.supabaseServiceKey === 'your-service-role-key') {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is still the example placeholder; set it to your actual service-role key');
  }
  if (!config.jwtSecret || config.jwtSecret.length < 16) {
    throw new Error('JWT_SECRET must be at least 16 characters');
  }
  if (Boolean(config.bootstrapAdminEmail) !== Boolean(config.bootstrapAdminPassword)) {
    throw new Error('BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD must both be configured');
  }
  if (config.bootstrapAdminPassword && config.bootstrapAdminPassword.length < 12) {
    throw new Error('BOOTSTRAP_ADMIN_PASSWORD must be at least 12 characters');
  }
}

module.exports = { config, validateConfig };
