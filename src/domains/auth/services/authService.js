const User = require("../../users/models/User");
const ChannelPartnerRepresentative = require("../../channel-partners/models/ChannelPartnerRepresentative");
const JWTUtils = require("../../../utils/jwt");
const OTPUtils = require("../../../utils/otp");

class AuthService {
  // Store OTP sessions in memory (in production, use Redis)
  static otpSessions = new Map();

  // Step 1: Initiate login with email (for both internal and external users)
  static async initiateLogin(email, userType = "auto") {
    try {
      let user = null;
      let accountType = userType;

      // Auto-detect user type if not specified
      if (userType === "auto") {
        // First check internal users
        user = await User.findOne({
          email: email.toLowerCase(),
          isActive: true,
        });
        if (user) {
          accountType = "internal";
        } else {
          // Then check external users (CPRs)
          user = await ChannelPartnerRepresentative.findOne({
            loginEmail: email.toLowerCase(),
            status: "Active",
          }).populate("cpId", "cpName accessStatus");
          if (user) {
            accountType = "external";
          }
        }
      } else if (userType === "internal") {
        user = await User.findOne({
          email: email.toLowerCase(),
          isActive: true,
        });
      } else if (userType === "external") {
        user = await ChannelPartnerRepresentative.findOne({
          loginEmail: email.toLowerCase(),
          status: "Active",
        }).populate("cpId", "cpName accessStatus");
      }

      if (!user) {
        return {
          success: false,
          error: "No account found with this email address",
          code: "USER_NOT_FOUND",
        };
      }

      // Check if CP is approved (for external users)
      if (accountType === "external" && user.cpId.accessStatus !== "Approved") {
        return {
          success: false,
          error: "Your organization access is pending approval",
          code: "CP_NOT_APPROVED",
        };
      }

      // Generate OTP
      const otpData = OTPUtils.generateOTPWithExpiry();
      const sessionToken = OTPUtils.generateSessionToken();

      // Store OTP session
      this.otpSessions.set(sessionToken, {
        userId: user._id,
        email: email.toLowerCase(),
        userType: accountType,
        otp: otpData,
        createdAt: new Date(),
      });

      // In production, send OTP via email
      console.log(`🔐 OTP for ${email}: ${otpData.otp}`);

      return {
        success: true,
        sessionToken,
        userInfo: {
          name: user.name,
          email: accountType === "internal" ? user.email : user.loginEmail,
          userType: accountType,
          role: user.role,
          ...(accountType === "external" && {
            cpName: user.cpId.cpName,
            designation: user.designation,
          }),
        },
        otpExpiresAt: otpData.expiresAt,
        message: "OTP sent successfully",
      };
    } catch (error) {
      console.error("Initiate login error:", error);
      return {
        success: false,
        error: "Login initiation failed",
        code: "SYSTEM_ERROR",
      };
    }
  }

  // Step 2: Verify OTP and complete login
  static async verifyOTPAndLogin(sessionToken, otp) {
    try {
      // Get OTP session
      const session = this.otpSessions.get(sessionToken);
      if (!session) {
        return {
          success: false,
          error: "Invalid or expired session",
          code: "INVALID_SESSION",
        };
      }

      // Verify OTP
      const otpVerification = OTPUtils.verifyOTP(
        session.otp,
        otp,
        session.otp.attempts
      );

      if (!otpVerification.valid) {
        // Increment attempts if needed
        if (otpVerification.incrementAttempts) {
          session.otp.attempts++;
          this.otpSessions.set(sessionToken, session);
        }

        return {
          success: false,
          error: otpVerification.error,
          code: "INVALID_OTP",
          attemptsRemaining: Math.max(0, 5 - session.otp.attempts),
        };
      }

      // Get user details
      let user;
      if (session.userType === "internal") {
        user = await User.findById(session.userId);
      } else {
        user = await ChannelPartnerRepresentative.findById(
          session.userId
        ).populate("cpId", "cpName category");
      }

      if (!user) {
        return {
          success: false,
          error: "User account not found",
          code: "USER_NOT_FOUND",
        };
      }

      // Generate JWT tokens
      const tokens = JWTUtils.generateTokenPair(user);

      // Update last login
      await user.updateLastLogin();

      // Clean up OTP session
      this.otpSessions.delete(sessionToken);

      return {
        success: true,
        tokens,
        user: {
          id: user._id,
          name: user.name,
          email: session.email,
          role: user.role,
          userType: session.userType,
          ...(session.userType === "internal" && {
            department: user.department,
            employeeId: user.employeeId,
            roleDescription: user.roleDescription,
          }),
          ...(session.userType === "external" && {
            cpName: user.cpName,
            cpId: user.cpId._id,
            designation: user.designation,
            permissions: user.permissions,
          }),
          lastLogin: user.lastLogin,
          isFirstLogin: user.isFirstLogin || false,
        },
        message: "Login successful",
      };
    } catch (error) {
      console.error("Verify OTP error:", error);
      return {
        success: false,
        error: "OTP verification failed",
        code: "SYSTEM_ERROR",
      };
    }
  }

  // Refresh access token
  static async refreshToken(refreshToken) {
    try {
      const decoded = JWTUtils.verifyRefreshToken(refreshToken);

      // Get user to ensure they still exist and are active
      let user;
      if (decoded.userType === "internal") {
        user = await User.findById(decoded.userId);
        if (!user || !user.isActive) {
          throw new Error("User not found or inactive");
        }
      } else {
        user = await ChannelPartnerRepresentative.findById(decoded.userId);
        if (!user || user.status !== "Active") {
          throw new Error("User not found or inactive");
        }
      }

      // Generate new access token
      const newAccessToken = JWTUtils.generateAccessToken({
        userId: decoded.userId,
        email: decoded.email,
        role: decoded.role,
        userType: decoded.userType,
      });

      return {
        success: true,
        accessToken: newAccessToken,
        expiresIn: "15m",
      };
    } catch (error) {
      return {
        success: false,
        error: "Invalid refresh token",
        code: "INVALID_REFRESH_TOKEN",
      };
    }
  }

  // Cleanup expired OTP sessions (call this periodically)
  static cleanupExpiredSessions() {
    const now = new Date();
    for (const [token, session] of this.otpSessions.entries()) {
      if (now > new Date(session.otp.expiresAt)) {
        this.otpSessions.delete(token);
      }
    }
  }
}

module.exports = AuthService;
