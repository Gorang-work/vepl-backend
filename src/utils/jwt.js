const jwt = require('jsonwebtoken');
const authConfig = require('../config/auth');

class JWTUtils {
  // Generate access token
  static generateAccessToken(payload) {
    return jwt.sign(
      payload,
      authConfig.jwt.secret,
      { 
        expiresIn: authConfig.jwt.accessTokenExpiry,
        issuer: 'vepl-platform'
      }
    );
  }
  
  // Generate refresh token
  static generateRefreshToken(payload) {
    return jwt.sign(
      payload,
      authConfig.jwt.refreshSecret,
      { 
        expiresIn: authConfig.jwt.refreshTokenExpiry,
        issuer: 'vepl-platform'
      }
    );
  }
  
  // Verify access token
  static verifyAccessToken(token) {
    try {
      return jwt.verify(token, authConfig.jwt.secret);
    } catch (error) {
      throw new Error('Invalid or expired access token');
    }
  }
  
  // Verify refresh token
  static verifyRefreshToken(token) {
    try {
      return jwt.verify(token, authConfig.jwt.refreshSecret);
    } catch (error) {
      throw new Error('Invalid or expired refresh token');
    }
  }
  
  // Extract token from authorization header
  static extractTokenFromHeader(authHeader) {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }
    return authHeader.substring(7); // Remove 'Bearer ' prefix
  }
  
  // Generate token pair (access + refresh)
  static generateTokenPair(user) {
    const payload = {
      userId: user._id,
      email: user.email || user.loginEmail,
      role: user.role,
      userType: user.department ? 'internal' : 'external' // Internal users have department
    };
    
    return {
      accessToken: this.generateAccessToken(payload),
      refreshToken: this.generateRefreshToken(payload),
      expiresIn: authConfig.jwt.accessTokenExpiry
    };
  }
}

module.exports = JWTUtils;