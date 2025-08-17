require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

// Import route modules
const authRoutes = require("./domains/auth/routes/authRoutes");
const userRoutes = require("./domains/users/routes/userRoutes");
const bdRoutes = require("./domains/bd-team/routes/bdRoutes");
const cpRoutes = require("./domains/channel-partners/routes/cpRoutes");
const sseRoutes = require("./domains/student-success/routes/sseRoutes");
const tlRoutes = require("./domains/student-success/routes/tlRoutes");
const hodRoutes = require("./domains/student-success/routes/hodRoutes");
const spRoutes = require("./domains/service-providers/routes/spRoutes");
const studentRoutes = require("./domains/students/routes/studentRoutes");
const analyticsRoutes = require("./domains/analytics/routes/analyticsRoutes");

// Import middleware
const { authenticate } = require("./middleware/auth");
const errorHandler = require("./middleware/errorHandler");
const rateLimiter = require("./middleware/rateLimiter");

const app = express();

// Database connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("🔗 Mongoose connected to MongoDB");
    console.log("✅ MongoDB connected successfully");
    console.log("📊 Database:", mongoose.connection.db.databaseName);
    console.log("🌐 Host:", mongoose.connection.host);
  })
  .catch((error) => {
    console.error("❌ MongoDB connection error:", error);
    process.exit(1);
  });

// Global middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(rateLimiter);

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV,
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected"
  });
});

// API routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", authenticate, userRoutes);
app.use("/api/v1/bd", authenticate, bdRoutes);
app.use("/api/v1/cp", cpRoutes); // Some CP routes don't need auth (registration)
app.use("/api/v1/sse", authenticate, sseRoutes);
app.use("/api/v1/tl", authenticate, tlRoutes);
app.use("/api/v1/hod", authenticate, hodRoutes);
app.use("/api/v1/sp", spRoutes); // Some SP routes don't need auth (registration)
app.use("/api/v1/student", studentRoutes); // Mixed auth requirements
app.use("/api/v1/analytics", authenticate, analyticsRoutes);

// API documentation endpoint
app.get("/api/v1", (req, res) => {
  res.json({
    message: "VEPL Student Success Platform API v1",
    status: "production",
    version: "1.0.0",
    documentation: "/api/v1/docs",
    endpoints: {
      authentication: {
        login: "POST /api/v1/auth/login",
        sendOtp: "POST /api/v1/auth/send-otp", 
        verifyOtp: "POST /api/v1/auth/verify-otp",
        refreshToken: "POST /api/v1/auth/refresh-token",
        logout: "POST /api/v1/auth/logout"
      },
      businessDevelopment: {
        dashboard: "GET /api/v1/bd/dashboard",
        cpLeads: "GET /api/v1/bd/cp-leads",
        createCpLead: "POST /api/v1/bd/cp-leads",
        onboardCp: "POST /api/v1/bd/cp-onboard"
      },
      channelPartners: {
        dashboard: "GET /api/v1/cp/dashboard",
        uploadLead: "POST /api/v1/cp/leads",
        bulkUpload: "POST /api/v1/cp/leads/bulk",
        getLeads: "GET /api/v1/cp/leads"
      },
      studentSuccess: {
        sseDashboard: "GET /api/v1/sse/dashboard",
        sseLeads: "GET /api/v1/sse/leads",
        tlDashboard: "GET /api/v1/tl/dashboard",
        hodDashboard: "GET /api/v1/hod/dashboard"
      },
      serviceProviders: {
        dashboard: "GET /api/v1/sp/dashboard",
        cases: "GET /api/v1/sp/cases"
      },
      students: {
        dashboard: "GET /api/v1/student/dashboard",
        applications: "GET /api/v1/student/applications"
      }
    },
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use("*", (req, res) => {
  res.status(404).json({
    success: false,
    error: "Endpoint not found",
    path: req.originalUrl,
    method: req.method,
    suggestion: "Check /api/v1 for available endpoints"
  });
});

// Global error handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 VEPL Backend Server running on port ${PORT}`);
  console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🌐 Server URL: http://localhost:${PORT}`);
  console.log(`🏥 Health Check: http://localhost:${PORT}/health`);
  console.log(`📡 API v1: http://localhost:${PORT}/api/v1`);
});

module.exports = app;