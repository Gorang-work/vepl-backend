const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const IDGenerator = require('../../../utils/idGenerator');

// User schema for all VEPL internal team members
const userSchema = new mongoose.Schema({
  // Basic Information
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    match: [/^[0-9]{10}$/, 'Please enter a valid 10-digit phone number']
  },
  
  // Authentication
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false // Don't include in queries by default
  },
  
  // Role and Department
  role: {
    type: String,
    required: [true, 'Role is required'],
    enum: {
      values: ['HOD-SS', 'HOD-BD', 'TL', 'SSE', 'BDM', 'BDE'],
      message: 'Role must be one of: HOD-SS, HOD-BD, TL, SSE, BDM, BDE'
    }
  },
  
  department: {
    type: String,
    required: [true, 'Department is required'],
    enum: {
      values: ['Student Success', 'Business Development'],
      message: 'Department must be either Student Success or Business Development'
    }
  },
  
  // Employee Details
  employeeId: {
    type: String,
    required: [true, 'Employee ID is required'],
    unique: true,
    uppercase: true
  },
  
  // Hierarchy - for team structure
  reportsTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null // HODs don't report to anyone
  },
  
  // Status and Access
  isActive: {
    type: Boolean,
    default: true
  },
  
  lastLogin: {
    type: Date,
    default: null
  },
  
  // Additional Information
  joinDate: {
    type: Date,
    default: Date.now
  },
  
  profilePicture: {
    type: String, // Will store S3 URL later
    default: null
  },
  portalUserID: {
  type: String,
  unique: true,
  required: true
},

portalInstanceID: {
  type: String,
  required: true,
  default: function() {
    return IDGenerator.generatePortalInstanceID('VEPL_INTERNAL');
  }
},

accessKey: {
  type: String,
  unique: true,
  required: true
},

  
}, {
  timestamps: true, // Adds createdAt and updatedAt automatically
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for full role description
userSchema.virtual('roleDescription').get(function() {
  const roleMap = {
    'HOD-SS': 'Head of Department - Student Success',
    'HOD-BD': 'Head of Department - Business Development',
    'TL': 'Team Leader',
    'SSE': 'Student Success Executive',
    'BDM': 'Business Development Manager',
    'BDE': 'Business Development Executive'
  };
  return roleMap[this.role] || this.role;
});

// Index for better query performance
userSchema.index({ email: 1 });
userSchema.index({ employeeId: 1 });
userSchema.index({ role: 1, department: 1 });
userSchema.index({ reportsTo: 1 });

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
  // Only hash the password if it has been modified (or is new)
  if (!this.isModified('password')) return next();
  
  // Hash password with cost of 12
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Method to compare passwords
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Method to update last login
userSchema.methods.updateLastLogin = function() {
  this.lastLogin = new Date();
  return this.save({ validateBeforeSave: false });
};

// Static method to find users by role
userSchema.statics.findByRole = function(role) {
  return this.find({ role, isActive: true });
};

// Static method to find team members under a specific user
userSchema.statics.findTeamMembers = function(managerId) {
  return this.find({ reportsTo: managerId, isActive: true });
};
userSchema.pre('save', function(next) {
  // Generate portal user ID if not exists
  if (!this.portalUserID) {
    this.portalUserID = IDGenerator.generateUserID(this.role);
  }
  
  // Generate access key if not exists
  if (!this.accessKey) {
    this.accessKey = IDGenerator.generatePortalAccessKey('INTERNAL', 'VEPL-MAIN');
  }
  
  next();
});

const User = mongoose.model('User', userSchema);

module.exports = User;