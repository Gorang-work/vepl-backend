const JWTUtils = require("../utils/jwt");
const User = require("../domains/users/models/User");
const ChannelPartnerRepresentative = require("../domains/channel-partners/models/ChannelPartnerRepresentative");

// Main authentication middleware
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = JWTUtils.extractTokenFromHeader(authHeader);

    if (!token) {
      return res.status(401).json({
        success: false,
        error: "Access token required",
        code: "NO_TOKEN",
      });
    }

    // Verify the access token
    const decoded = JWTUtils.verifyAccessToken(token);

    // Get user details based on user type
    let user;
    if (decoded.userType === "internal") {
      user = await User.findById(decoded.userId).select("-password");
      if (!user || !user.isActive) {
        return res.status(401).json({
          success: false,
          error: "User account not found or inactive",
          code: "USER_INACTIVE",
        });
      }
    } else if (decoded.userType === "external") {
      user = await ChannelPartnerRepresentative.findById(decoded.userId)
        .select("-password")
        .populate("cpId", "cpName accessStatus");

      if (!user || user.status !== "Active") {
        return res.status(401).json({
          success: false,
          error: "User account not found or inactive",
          code: "USER_INACTIVE",
        });
      }

      // Check if CP is still approved
      if (user.cpId.accessStatus !== "Approved") {
        return res.status(401).json({
          success: false,
          error: "Organization access has been revoked",
          code: "CP_ACCESS_REVOKED",
        });
      }
    }

    // Add user info to request object
    req.user = {
      id: user._id,
      email: decoded.email,
      role: user.role,
      userType: decoded.userType,
      ...user.toObject(),
    };

    next();
  } catch (error) {
    console.error("Authentication error:", error);

    if (error.message.includes("expired")) {
      return res.status(401).json({
        success: false,
        error: "Access token expired",
        code: "TOKEN_EXPIRED",
      });
    }

    return res.status(401).json({
      success: false,
      error: "Invalid access token",
      code: "INVALID_TOKEN",
    });
  }
};

// Role-based authorization middleware
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: "Authentication required",
        code: "NOT_AUTHENTICATED",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: "Insufficient permissions",
        code: "INSUFFICIENT_PERMISSIONS",
        requiredRoles: allowedRoles,
        userRole: req.user.role,
      });
    }

    next();
  };
};

// User type authorization (internal vs external)
const authorizeUserType = (...allowedTypes) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: "Authentication required",
        code: "NOT_AUTHENTICATED",
      });
    }

    if (!allowedTypes.includes(req.user.userType)) {
      return res.status(403).json({
        success: false,
        error: "Access restricted to specific user types",
        code: "USER_TYPE_RESTRICTED",
        allowedTypes: allowedTypes,
        userType: req.user.userType,
      });
    }

    next();
  };
};

// Permission-based authorization (for CPRs)
const authorizePermission = (requiredPermission) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: "Authentication required",
        code: "NOT_AUTHENTICATED",
      });
    }

    // Internal users have all permissions
    if (req.user.userType === "internal") {
      return next();
    }

    // Check if external user has the required permission
    if (req.user.userType === "external") {
      if (
        !req.user.permissions ||
        !req.user.permissions.includes(requiredPermission)
      ) {
        return res.status(403).json({
          success: false,
          error: "Insufficient permissions",
          code: "PERMISSION_DENIED",
          requiredPermission: requiredPermission,
          userPermissions: req.user.permissions || [],
        });
      }
    }

    next();
  };
};

// Optional authentication (for public routes that can benefit from user context)
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = JWTUtils.extractTokenFromHeader(authHeader);

    if (token) {
      const decoded = JWTUtils.verifyAccessToken(token);

      // Get user details but don't fail if user not found
      let user;
      if (decoded.userType === "internal") {
        user = await User.findById(decoded.userId).select("-password");
      } else if (decoded.userType === "external") {
        user = await ChannelPartnerRepresentative.findById(decoded.userId)
          .select("-password")
          .populate("cpId", "cpName accessStatus");
      }

      if (user) {
        req.user = {
          id: user._id,
          email: decoded.email,
          role: user.role,
          userType: decoded.userType,
          ...user.toObject(),
        };
      }
    }

    next();
  } catch (error) {
    // For optional auth, we don't fail the request
    next();
  }
};

module.exports = {
  authenticate,
  authorize,
  authorizeUserType,
  authorizePermission,
  optionalAuth,
};
