const express = require('express');
const { body, validationResult } = require('express-validator');
const AuthService = require('../services/authService');

const router = express.Router();

// Validation middleware
const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array()
    });
  }
  next();
};

// POST /api/v1/auth/login - Initiate login with email
router.post('/login', [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  body('userType')
    .optional()
    .isIn(['internal', 'external', 'auto'])
    .withMessage('User type must be internal, external, or auto')
], validateRequest, async (req, res) => {
  try {
    const { email, userType = 'auto' } = req.body;
    
    const result = await AuthService.initiateLogin(email, userType);
    
    if (!result.success) {
      return res.status(400).json(result);
    }
    
    res.json({
      success: true,
      sessionToken: result.sessionToken,
      userInfo: result.userInfo,
      otpExpiresAt: result.otpExpiresAt,
      message: result.message
    });
    
  } catch (error) {
    console.error('Login route error:', error);
    res.status(500).json({
      success: false,
      error: 'Login failed',
      code: 'SYSTEM_ERROR'
    });
  }
});

// POST /api/v1/auth/verify-otp - Verify OTP and complete login
router.post('/verify-otp', [
  body('sessionToken')
    .notEmpty()
    .withMessage('Session token is required'),
  body('otp')
    .isLength({ min: 6, max: 6 })
    .isNumeric()
    .withMessage('OTP must be a 6-digit number')
], validateRequest, async (req, res) => {
  try {
    const { sessionToken, otp } = req.body;
    
    const result = await AuthService.verifyOTPAndLogin(sessionToken, otp);
    
    if (!result.success) {
      return res.status(400).json(result);
    }
    
    // Set refresh token as httpOnly cookie
    res.cookie('refreshToken', result.tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });
    
    res.json({
      success: true,
      accessToken: result.tokens.accessToken,
      expiresIn: result.tokens.expiresIn,
      user: result.user,
      message: result.message
    });
    
  } catch (error) {
    console.error('Verify OTP route error:', error);
    res.status(500).json({
      success: false,
      error: 'OTP verification failed',
      code: 'SYSTEM_ERROR'
    });
  }
});

// POST /api/v1/auth/refresh - Refresh access token
router.post('/refresh', async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken || req.body.refreshToken;
    
    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        error: 'Refresh token required',
        code: 'NO_REFRESH_TOKEN'
      });
    }
    
    const result = await AuthService.refreshToken(refreshToken);
    
    if (!result.success) {
      return res.status(401).json(result);
    }
    
    res.json({
      success: true,
      accessToken: result.accessToken,
      expiresIn: result.expiresIn
    });
    
  } catch (error) {
    console.error('Refresh token route error:', error);
    res.status(500).json({
      success: false,
      error: 'Token refresh failed',
      code: 'SYSTEM_ERROR'
    });
  }
});

// POST /api/v1/auth/logout - Logout user
router.post('/logout', (req, res) => {
  // Clear refresh token cookie
  res.clearCookie('refreshToken');
  
  res.json({
    success: true,
    message: 'Logged out successfully'
  });
});

module.exports = router;