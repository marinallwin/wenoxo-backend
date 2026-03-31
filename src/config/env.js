const required = ['PORT', 'MONGODB_URI', 'JWT_SECRET', 'ENCRYPTION_KEY', 'CLIENT_URL'];

const validateEnv = () => {
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) {
    console.error(`Missing required environment variables: ${missing.join(', ')}`);
    process.exit(1);
  }
  if (process.env.JWT_SECRET.length < 32) {
    console.error('JWT_SECRET must be at least 32 characters');
    process.exit(1);
  }
  if (Buffer.from(process.env.ENCRYPTION_KEY, 'hex').length !== 32) {
    console.error('ENCRYPTION_KEY must be a 32-byte hex string (64 hex chars)');
    process.exit(1);
  }
};

module.exports = validateEnv;
