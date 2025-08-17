// Simple rate limiter middleware
const rateLimiter = (req, res, next) => {
  // For now, just pass through - implement actual rate limiting later
  next();
};

module.exports = rateLimiter;