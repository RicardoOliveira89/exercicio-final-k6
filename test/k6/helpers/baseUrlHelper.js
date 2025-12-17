function getBaseUrl() {
  const baseUrl = __ENV.BASE_URL;
  if (!baseUrl) {
    throw new Error('BASE_URL environment variable is required');
  }
  return baseUrl;
}

module.exports = { getBaseUrl };