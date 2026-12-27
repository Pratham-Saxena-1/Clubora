function validateEnv(env = process.env) {
  if (env.NODE_ENV !== 'production') return;
  const required = ['MONGO_URI', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'];
  const missing = required.filter(key => !env[key] || !String(env[key]).trim());
  if (missing.length > 0) {
    throw new Error(`Missing required production environment variables: ${missing.join(', ')}`);
  }
}

module.exports = { validateEnv };
