const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const IDGenerator = require('../../../utils/idGenerator');

// Channel Partner Representative schema for individual CP users
const cprSchema = new mongoose.Schema({
  // Personal Information
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    match: [/^[0-9]{10}$/, 'Please enter a valid 10-digit phone number']
  },
  
  email: {
    type: String,
    required: [true, 'Email is required'],
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  
  loginEmail: {
    type: String,
    required: [true, 'Login email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid login email']
  },
  
  // Organization Details
  cpId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ChannelPartner',
    required: [true, 'Channel Partner reference is required']
  },
  
  cpName: {
    type: String,
    required: [true, 'Channel Partner name is required'],
    trim: true
  },
  
  // Location Information
  city: {
    type: String,
    required: [true, 'City is required'],
    trim: true
  },
  
  state: {
    type: String,
    required: [true, 'State is required'],
    trim: true
  },
  
  address: {
    type: String,
    required: [true, 'Address is required'],
    trim: true
  },
  
  branch: {
    type: String,
    default: null,
    trim: true
  },
  
  // Professional Details
  designation: {
    type: String,
    required: [true, 'Designation is required'],
    trim: true
  },
  
  // Portal Identity System
  cprPortalID: {
    type: String,
    unique: true,
    required: true
  },

  parentPortalID: {
    type: String,
    required: true // Links to CP's cpPortalID
  },

  portalInstanceID: {
    type: String,
    required: true
  },

  accessKey: {
    type: String,
    unique: true,
    required: true
  },

  // Multi-tenant support
  tenantID: {
    type: String,
    default: 'TNT-VEPL-MAIN' // Default VEPL tenant
  },
  
  // Authentication
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false
  },
  
  // Access Control
  role: {
    type: String,
    default: 'Counsellor',
    enum: {
      values: ['Counsellor', 'Manager', 'Admin'],
      message: 'Role must be one of: Counsellor, Manager, Admin'
    }
  },
  
  status: {
    type: String,
    default: 'Active',
    enum: {
      values: ['Active', 'Inactive', 'Suspended'],
      message: 'Status must be one of: Active, Inactive, Suspended'
    }
  },
  
  // Permissions
  permissions: [{
    type: String,
    enum: ['upload_leads', 'view_all_leads', 'download_reports', 'manage_team'],
    default: ['upload_leads']
  }],
  
  // Performance Tracking
  totalLeadsUploaded: {
    type: Number,
    default: 0
  },
  
  lastLeadUpload: {
    type: Date,
    default: null
  },
  
  lastLogin: {
    type: Date,
    default: null
  },
  
  // System Information
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Created by user is required']
  },
  
  isFirstLogin: {
    type: Boolean,
    default: true
  },
  
  // Verification
  emailVerified: {
    type: Boolean,
    default: false
  },
  
  phoneVerified: {
    type: Boolean,
    default: false
  }
  
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for full name with designation
cprSchema.virtual('fullTitle').get(function() {
  return `${this.name} (${this.designation})`;
});

// Virtual for location display
cprSchema.virtual('fullLocation').get(function() {
  return this.branch ? `${this.branch}, ${this.city}, ${this.state}` : `${this.city}, ${this.state}`;
});

// Virtual for portal display ID
cprSchema.virtual('portalDisplayID').get(function() {
  return `${this.cprPortalID} | ${this.cpName}`;
});

// Indexes for better performance
cprSchema.index({ loginEmail: 1 });
cprSchema.index({ cpId: 1, status: 1 });
cprSchema.index({ email: 1 });
cprSchema.index({ createdBy: 1 });
cprSchema.index({ city: 1, state: 1 });
cprSchema.index({ cprPortalID: 1 });
cprSchema.index({ parentPortalID: 1 });
cprSchema.index({ portalInstanceID: 1 });
cprSchema.index({ accessKey: 1 });
cprSchema.index({ tenantID: 1 });

// Pre-save middleware to hash password and generate portal IDs
cprSchema.pre('save', async function(next) {
  try {
    // Hash password if modified
    if (this.isModified('password')) {
      this.password = await bcrypt.hash(this.password, 12);
    }
    
    // Generate CPR Portal ID if not exists
    if (!this.cprPortalID) {
      this.cprPortalID = IDGenerator.generateUserID('CPR');
    }
    
    // Set parent portal ID and instance ID from CP
    if (!this.parentPortalID && this.cpId) {
      const ChannelPartner = require('./ChannelPartner');
      const cp = await ChannelPartner.findById(this.cpId);
      if (cp) {
        this.parentPortalID = cp.cpPortalID || 'CP-LEGACY';
        this.portalInstanceID = cp.portalInstanceID || IDGenerator.generatePortalInstanceID('CP_PORTAL');
        
        // Inherit tenant ID from parent CP
        if (cp.tenantID) {
          this.tenantID = cp.tenantID;
        }
      }
    }
    
    // Generate access key if not exists
    if (!this.accessKey) {
      this.accessKey = IDGenerator.generatePortalAccessKey('CPR_PORTAL', this.parentPortalID || 'CP-DEFAULT');
    }
    
    next();
  } catch (error) {
    console.error('Error in CPR pre-save middleware:', error);
    next(error);
  }
});

// Method to compare passwords
cprSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Method to update last login
cprSchema.methods.updateLastLogin = function() {
  this.lastLogin = new Date();
  this.isFirstLogin = false;
  return this.save({ validateBeforeSave: false });
};

// Method to update lead statistics
cprSchema.methods.updateLeadStats = function(leadsCount = 1) {
  this.totalLeadsUploaded += leadsCount;
  this.lastLeadUpload = new Date();
  return this.save({ validateBeforeSave: false });
};

// Method to generate new access key (for security rotation)
cprSchema.methods.regenerateAccessKey = function() {
  this.accessKey = IDGenerator.generatePortalAccessKey('CPR_PORTAL', this.parentPortalID);
  return this.save({ validateBeforeSave: false });
};

// Method to check if CPR has permission
cprSchema.methods.hasPermission = function(permission) {
  return this.permissions.includes(permission);
};

// Method to get portal hierarchy
cprSchema.methods.getPortalHierarchy = async function() {
  const ChannelPartner = require('./ChannelPartner');
  const cp = await ChannelPartner.findById(this.cpId);
  
  return {
    tenant: this.tenantID,
    organization: cp ? cp.organizationID : 'Unknown',
    portalInstance: this.portalInstanceID,
    parentPortal: this.parentPortalID,
    userPortal: this.cprPortalID
  };
};

// Static method to find CPRs by Channel Partner
cprSchema.statics.findByCPId = function(cpId) {
  return this.find({ cpId, status: 'Active' }).populate('cpId', 'cpName category');
};

// Static method to find active CPRs
cprSchema.statics.findActive = function() {
  return this.find({ status: 'Active' }).populate('cpId', 'cpName category');
};

// Static method to find CPRs by portal ID
cprSchema.statics.findByPortalID = function(portalID) {
  return this.findOne({ cprPortalID: portalID, status: 'Active' });
};

// Static method to find CPRs by tenant
cprSchema.statics.findByTenant = function(tenantID) {
  return this.find({ tenantID, status: 'Active' }).populate('cpId', 'cpName category');
};

// Static method to find CPRs by parent portal
cprSchema.statics.findByParentPortal = function(parentPortalID) {
  return this.find({ parentPortalID, status: 'Active' });
};

const ChannelPartnerRepresentative = mongoose.model('ChannelPartnerRepresentative', cprSchema);

module.exports = ChannelPartnerRepresentative;