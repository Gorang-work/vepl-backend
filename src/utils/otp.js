const crypto = require('crypto');
const authConfig = require('../config/auth');

class OTPUtils {
  // Generate random OTP
  static generateOTP() {
    const digits = authConfig.otp.length;
    const min = Math.pow(10, digits - 1);
    const max = Math.pow(10, digits) - 1;
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
  
  // Generate OTP with expiry
  static generateOTPWithExpiry() {
    const otp = this.generateOTP();
    const expiresAt = new Date(Date.now() + authConfig.otp.expiry);
    
    return {
      otp: otp.toString(),
      expiresAt,
      attempts: 0
    };
  }
  
  // Verify OTP
  static verifyOTP(storedOTP, providedOTP, attempts = 0) {
    // Check if too many attempts
    if (attempts >= authConfig.otp.maxAttempts) {
      return {
        valid: false,
        error: 'Too many OTP attempts. Please request a new OTP.'
      };
    }
    
    // Check if OTP is expired
    if (new Date() > new Date(storedOTP.expiresAt)) {
      return {
        valid: false,
        error: 'OTP has expired. Please request a new OTP.'
      };
    }
    
    // Check if OTP matches
    if (storedOTP.otp !== providedOTP.toString()) {
      return {
        valid: false,
        error: 'Invalid OTP. Please try again.',
        incrementAttempts: true
      };
    }
    
    return {
      valid: true,
      message: 'OTP verified successfully'
    };
  }
  
  // Generate session token for OTP verification
  static generateSessionToken() {
    return crypto.randomBytes(32).toString('hex');
  }
}

module.exports = OTPUtils;