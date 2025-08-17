// Authentication configuration
const authConfig = {
  jwt: {
    secret: process.env.JWT_SECRET,
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    accessTokenExpiry: '15m', // Access token expires in 15 minutes
    refreshTokenExpiry: '7d',  // Refresh token expires in 7 days
    otpExpiry: '5m'           // OTP expires in 5 minutes
  },
  
  otp: {
    length: 6,                // 6-digit OTP
    expiry: 5 * 60 * 1000,   // 5 minutes in milliseconds
    maxAttempts: 5           // Maximum OTP attempts
  },
  
  session: {
    maxLoginAttempts: 5,
    lockoutTime: 15 * 60 * 1000, // 15 minutes lockout
    deviceTracking: true
  },
  
  security: {
    saltRounds: 12,
    maxDevices: 3, // Maximum concurrent devices per user
    requireEmailVerification: false, // For now, we'll skip email verification
    requirePhoneVerification: false
  }
};

module.exports = authConfig;