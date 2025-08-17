const mongoose = require('mongoose');
const IDGenerator = require('../../../utils/idGenerator');

// Channel Partner schema for external organizations
const channelPartnerSchema = new mongoose.Schema({
  // Basic Information
  cpName: {
    type: String,
    required: [true, 'Channel Partner name is required'],
    trim: true,
    maxlength: [100, 'CP name cannot exceed 100 characters']
  },
  
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: {
      values: ['Consultant', 'Freelancer', 'Institute', 'Agency', 'Educational Consultant'],
      message: 'Category must be one of: Consultant, Freelancer, Institute, Agency, Educational Consultant'
    }
  },
  
  location: {
    type: String,
    required: [true, 'Location is required'],
    trim: true
  },
  
  // Primary Contact (SPOC)
  spocName: {
    type: String,
    required: [true, 'SPOC name is required'],
    trim: true
  },
  
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    match: [/^[0-9]{10}$/, 'Please enter a valid 10-digit phone number']
  },
  
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  
  // Business Information
  gstNumber: {
    type: String,
    default: null,
    uppercase: true,
    match: [/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Please enter a valid GST number']
  },
  
  panNumber: {
    type: String,
    default: null,
    uppercase: true,
    match: [/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, 'Please enter a valid PAN number']
  },
  
  registrationNumber: {
    type: String,
    default: null
  },
  
  bankAccountNumber: {
    type: String,
    default: null
  },
  
  // Portal Identity System
  cpPortalID: {
    type: String,
    unique: true,
    required: true
  },

  organizationID: {
    type: String,
    unique: true,
    required: true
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
  
  // Service Configuration
  servicesOffered: [{
    type: String,
    enum: ['Education Loan', 'Accommodation', 'Insurance', 'Forex', 'SIM', 'Bank Account'],
    required: true
  }],
  
  // Field mapping for different services (will be configured during onboarding)
  fieldMapping: {
    type: Map,
    of: [{
      fieldName: String,
      isRequired: Boolean,
      serviceType: String
    }],
    default: new Map()
  },
  
  // Business Terms
  commissionRate: {
    type: Number,
    default: 0,
    min: [0, 'Commission rate cannot be negative'],
    max: [100, 'Commission rate cannot exceed 100%']
  },
  
  // Source Information
  source: {
    type: String,
    required: [true, 'Source is required'],
    enum: {
      values: ['Event', 'Internet', 'Referral', 'Cold Outreach', 'Inbound', 'LinkedIn'],
      message: 'Source must be one of: Event, Internet, Referral, Cold Outreach, Inbound, LinkedIn'
    }
  },
  
  // Status and Access
  accessStatus: {
    type: String,
    default: 'Pending',
    enum: {
      values: ['Pending', 'Approved', 'Rejected', 'Suspended'],
      message: 'Access status must be one of: Pending, Approved, Rejected, Suspended'
    }
  },
  
  isActive: {
    type: Boolean,
    default: true
  },
  
  // VEPL Team Information
  onboardedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Onboarded by user is required']
  },
  
  assignedBDM: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  
  // Agreement and Documents
  agreementSigned: {
    type: Boolean,
    default: false
  },
  
  agreementDate: {
    type: Date,
    default: null
  },
  
  agreementDocument: {
    type: String, // S3 URL
    default: null
  },
  
  // Performance Tracking
  totalLeadsSubmitted: {
    type: Number,
    default: 0
  },
  
  totalLeadsConverted: {
    type: Number,
    default: 0
  },
  
  lastLeadSubmission: {
    type: Date,
    default: null
  },
  
  // Important Dates
  onboardedAt: {
    type: Date,
    default: Date.now
  }
  
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for conversion rate
channelPartnerSchema.virtual('conversionRate').get(function() {
  if (this.totalLeadsSubmitted === 0) return 0;
  return ((this.totalLeadsConverted / this.totalLeadsSubmitted) * 100).toFixed(2);
});

// Virtual for status display
channelPartnerSchema.virtual('statusDisplay').get(function() {
  const status = this.accessStatus;
  const active = this.isActive;
  
  if (!active) return 'Inactive';
  return status;
});

// Virtual for portal display ID
channelPartnerSchema.virtual('portalDisplayID').get(function() {
  return `${this.cpPortalID} | ${this.cpName}`;
});

// Virtual for complete organization info
channelPartnerSchema.virtual('organizationInfo').get(function() {
  return {
    id: this.organizationID,
    portal: this.cpPortalID,
    instance: this.portalInstanceID,
    tenant: this.tenantID
  };
});

// Indexes for better performance
channelPartnerSchema.index({ email: 1 });
channelPartnerSchema.index({ cpName: 1 });
channelPartnerSchema.index({ accessStatus: 1, isActive: 1 });
channelPartnerSchema.index({ onboardedBy: 1 });
channelPartnerSchema.index({ assignedBDM: 1 });
channelPartnerSchema.index({ category: 1, location: 1 });
channelPartnerSchema.index({ cpPortalID: 1 });
channelPartnerSchema.index({ organizationID: 1 });
channelPartnerSchema.index({ portalInstanceID: 1 });
channelPartnerSchema.index({ accessKey: 1 });
channelPartnerSchema.index({ tenantID: 1 });

// Pre-save middleware to generate portal IDs
channelPartnerSchema.pre('save', function(next) {
  try {
    // Generate CP Portal ID if not exists
    if (!this.cpPortalID) {
      this.cpPortalID = IDGenerator.generateUserID('CP');
    }
    
    // Generate organization ID if not exists  
    if (!this.organizationID) {
      this.organizationID = IDGenerator.generateOrganizationID('CHANNEL_PARTNER');
    }
    
    // Generate portal instance ID if not exists
    if (!this.portalInstanceID) {
      this.portalInstanceID = IDGenerator.generatePortalInstanceID('CP_PORTAL');
    }
    
    // Generate access key if not exists
    if (!this.accessKey) {
      this.accessKey = IDGenerator.generatePortalAccessKey('CP_PORTAL', this.organizationID || 'CP-DEFAULT');
    }
    
    next();
  } catch (error) {
    console.error('Error in CP pre-save middleware:', error);
    next(error);
  }
});

// Static method to find active CPs
channelPartnerSchema.statics.findActive = function() {
  return this.find({ isActive: true, accessStatus: 'Approved' });
};

// Static method to find CPs by BDM
channelPartnerSchema.statics.findByBDM = function(bdmId) {
  return this.find({ assignedBDM: bdmId, isActive: true });
};

// Static method to find CPs by portal ID
channelPartnerSchema.statics.findByPortalID = function(portalID) {
  return this.findOne({ cpPortalID: portalID, isActive: true });
};

// Static method to find CPs by organization ID
channelPartnerSchema.statics.findByOrganizationID = function(orgID) {
  return this.findOne({ organizationID: orgID, isActive: true });
};

// Static method to find CPs by tenant
channelPartnerSchema.statics.findByTenant = function(tenantID) {
  return this.find({ tenantID, isActive: true });
};

// Method to update lead statistics
channelPartnerSchema.methods.updateLeadStats = function(submitted = 0, converted = 0) {
  this.totalLeadsSubmitted += submitted;
  this.totalLeadsConverted += converted;
  if (submitted > 0) {
    this.lastLeadSubmission = new Date();
  }
  return this.save();
};

// Method to approve CP
channelPartnerSchema.methods.approve = function(approvedBy) {
  this.accessStatus = 'Approved';
  this.onboardedAt = new Date();
  return this.save();
};

// Method to regenerate access key (for security rotation)
channelPartnerSchema.methods.regenerateAccessKey = function() {
  this.accessKey = IDGenerator.generatePortalAccessKey('CP_PORTAL', this.organizationID);
  return this.save();
};

// Method to get portal hierarchy
channelPartnerSchema.methods.getPortalHierarchy = function() {
  return {
    tenant: this.tenantID,
    organization: this.organizationID,
    portalInstance: this.portalInstanceID,
    cpPortal: this.cpPortalID,
    totalCPRs: 0 // Will be populated when queried
  };
};

// Method to get all representatives
channelPartnerSchema.methods.getRepresentatives = function() {
  const ChannelPartnerRepresentative = require('./ChannelPartnerRepresentative');
  return ChannelPartnerRepresentative.find({ 
    cpId: this._id, 
    status: 'Active' 
  });
};

const ChannelPartner = mongoose.model('ChannelPartner', channelPartnerSchema);

module.exports = ChannelPartner;