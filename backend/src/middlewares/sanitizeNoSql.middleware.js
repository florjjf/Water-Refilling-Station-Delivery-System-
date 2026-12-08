function sanitizeNoSql(req, res, next) {
  const sanitize = (obj) => {
    if (!obj || typeof obj !== 'object') return obj;
    if (Array.isArray(obj)) return obj.map(sanitize);
    const cleaned = {};
    for (const [key, value] of Object.entries(obj)) {
      if (key === '$where' || key === '$ne' || key === '$gt' || key === '$lt' || key === '$gte' || key === '$lte' || key === '$in' || key === '$nin' || key === '$regex' || key === '$options') {
        continue;
      }
      cleaned[key] = sanitize(value);
    }
    return cleaned;
  };

  if (req.body) req.body = sanitize(req.body);
  if (req.query) req.query = sanitize(req.query);
  if (req.params) req.params = sanitize(req.params);

  next();
}

module.exports = { sanitizeNoSql };
