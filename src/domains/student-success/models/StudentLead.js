const mongoose = require("mongoose");
const IDGenerator = require("../../../utils/idGenerator");

// Student Lead schema - the core business entity
const studentLeadSchema = new mongoose.Schema(
  {
    // Lead Identity & Portal IDs
    leadID: {
      type: String,
      unique: true,
      required: true,
    },

    referenceNumber: {
      type: String,
      unique: true,
      required: true,
    },

    // Student Personal Information
    personalInfo: {
      firstName: {
        type: String,
        required: [true, "First name is required"],
        trim: true,
      },
      lastName: {
        type: String,
        required: [true, "Last name is required"],
        trim: true,
      },
      email: {
        type: String,
        required: [true, "Email is required"],
        lowercase: true,
        trim: true,
      },
      phone: {
        type: String,
        required: [true, "Phone number is required"],
      },
      dateOfBirth: Date,
      gender: {
        type: String,
        enum: ["Male", "Female", "Other"],
      },
      nationality: String,
      passportNumber: String,
      maritalStatus: {
        type: String,
        enum: ["Single", "Married", "Other"],
      },
    },

    // Academic Information
    academicInfo: {
      highestQualification: String,
      institution: String,
      graduationYear: Number,
      gpa: Number,
      fieldOfStudy: String,
      englishProficiency: {
        ielts: Number,
        toefl: Number,
        pte: Number,
        duolingo: Number,
      },
    },

    // Study Destination
    studyDestination: {
      preferredCountry: String,
      preferredUniversity: String,
      preferredCourse: String,
      intakeYear: Number,
      intakeTerm: {
        type: String,
        enum: ["Spring", "Fall", "Summer", "Winter"],
      },
      courseDuration: String,
      studyLevel: {
        type: String,
        enum: [
          "Undergraduate",
          "Postgraduate",
          "Diploma",
          "Certificate",
          "PhD",
        ],
      },
    },

    // Financial Information
    financialInfo: {
      tuitionBudget: Number,
      livingExpensesBudget: Number,
      totalBudget: Number,
      fundingSource: {
        type: String,
        enum: ["Self", "Family", "Scholarship", "Loan", "Sponsor"],
      },
      bankBalance: Number,
      monthlyIncome: Number,
      familyIncome: Number,
    },

    // Services Requested
    servicesRequested: [
      {
        type: String,
        enum: [
          "Education Loan",
          "Accommodation",
          "Insurance",
          "Forex",
          "SIM",
          "Bank Account",
          "Visa Assistance",
        ],
        required: true,
      },
    ],

    // Source & Assignment Information
    sourceInfo: {
      channelPartner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ChannelPartner",
        required: true,
      },
      channelPartnerRep: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ChannelPartnerRepresentative",
        required: true,
      },
      uploadedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ChannelPartnerRepresentative",
        required: true,
      },
      submissionDate: {
        type: Date,
        default: Date.now,
      },
    },

    // VEPL Assignment Information
    assignment: {
      currentSSE: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
      assignedTL: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
      assignedHOD: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
      assignmentDate: Date,
      assignmentMethod: {
        type: String,
        enum: ["Round Robin", "Manual", "Load Balancing", "Skill Based"],
      },
      assignmentHistory: [
        {
          assignedTo: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
          },
          assignedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
          },
          assignedAt: {
            type: Date,
            default: Date.now,
          },
          reason: String,
          method: String,
        },
      ],
    },

    // Funnel & Stage Information
    funnelInfo: {
      currentFunnel: {
        type: String,
        enum: [
          "Pre-Touch Base",
          "Progressive",
          "Positive",
          "Negative",
          "Future Prospect",
        ],
        default: "Pre-Touch Base",
      },
      currentSubStage: {
        type: String,
        enum: ["NC-1", "NC-2", "NC-3", "NC-4", "NC-5", "NC-6", "Callback"],
        default: "NC-1",
      },
      stageHistory: [
        {
          stage: String,
          subStage: String,
          changedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
          },
          changedAt: {
            type: Date,
            default: Date.now,
          },
          reason: String,
        },
      ],
      lastStageUpdate: {
        type: Date,
        default: Date.now,
      },
    },

    // Progress Scores
    progressScores: {
      infoScore: {
        type: Number,
        min: 0,
        max: 100,
        default: 0,
      },
      docScore: {
        type: Number,
        min: 0,
        max: 100,
        default: 0,
      },
      totalFieldsRequired: {
        type: Number,
        default: 50,
      },
      totalFieldsCompleted: {
        type: Number,
        default: 0,
      },
      documentsRequired: [
        {
          documentType: String,
          isRequired: Boolean,
          isUploaded: Boolean,
          uploadedAt: Date,
        },
      ],
      lastScoreUpdate: {
        type: Date,
        default: Date.now,
      },
    },

    // Communication History
    communications: [
      {
        type: {
          type: String,
          enum: ["Call", "Email", "SMS", "WhatsApp", "Meeting","Note"],
        },
        direction: {
          type: String,
          enum: ["Inbound", "Outbound"],
        },
        by: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        duration: Number, // in minutes
        outcome: String,
        notes: String,
        scheduledAt: Date,
        completedAt: Date,
        recordingUrl: String,
        transcriptUrl: String,
        isImportant: Boolean,
      },
    ],

    // Service Provider Assignments
    serviceProviderAssignments: [
      {
        service: {
          type: String,
          enum: [
            "Education Loan",
            "Accommodation",
            "Insurance",
            "Forex",
            "SIM",
            "Bank Account",
          ],
        },
        serviceProvider: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "ServiceProvider",
        },
        assignedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        assignedAt: Date,
        status: {
          type: String,
          enum: ["Assigned", "In Progress", "Approved", "Rejected", "On Hold"],
          default: "Assigned",
        },
        documents: [
          {
            name: String,
            url: String,
            uploadedAt: Date,
            uploadedBy: String,
          },
        ],
        notes: String,
      },
    ],

    // Status & Lifecycle
    status: {
      overall: {
        type: String,
        enum: ["Active", "Completed", "Cancelled", "On Hold"],
        default: "Active",
      },
      lastActivity: {
        type: Date,
        default: Date.now,
      },
      completionDate: Date,
      cancellationReason: String,
    },

    // Portal Identity (Integration with your existing system)
    portalInfo: {
      studentPortalID: String,
      accessKey: String,
      tenantID: {
        type: String,
        default: "TNT-VEPL-MAIN",
      },
      portalInstanceID: String,
    },

    // Analytics & Performance
    analytics: {
      timeInFunnel: Number, // days
      totalCalls: {
        type: Number,
        default: 0,
      },
      totalCallDuration: {
        type: Number,
        default: 0,
      },
      responseRate: Number,
      conversionProbability: Number,
      lastCalculatedAt: Date,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for performance
studentLeadSchema.index({ leadID: 1 });
studentLeadSchema.index({ referenceNumber: 1 });
studentLeadSchema.index({ "personalInfo.email": 1 });
studentLeadSchema.index({ "personalInfo.phone": 1 });
studentLeadSchema.index({ "sourceInfo.channelPartner": 1 });
studentLeadSchema.index({ "assignment.currentSSE": 1 });
studentLeadSchema.index({
  "funnelInfo.currentFunnel": 1,
  "funnelInfo.currentSubStage": 1,
});
studentLeadSchema.index({ "status.overall": 1, "status.lastActivity": -1 });
studentLeadSchema.index({ createdAt: -1 });

// Virtual fields
studentLeadSchema.virtual("fullName").get(function () {
  return `${this.personalInfo.firstName} ${this.personalInfo.lastName}`;
});

studentLeadSchema.virtual("currentStageDisplay").get(function () {
  if (this.funnelInfo.currentSubStage) {
    return `${this.funnelInfo.currentFunnel} - ${this.funnelInfo.currentSubStage}`;
  }
  return this.funnelInfo.currentFunnel;
});

studentLeadSchema.virtual("overallProgress").get(function () {
  return Math.round(
    (this.progressScores.infoScore + this.progressScores.docScore) / 2
  );
});

// Pre-save middleware
// Pre-save middleware - FIXED VERSION
studentLeadSchema.pre('save', async function(next) {
  try {
    // Generate lead ID if not exists
    if (!this.leadID) {
      const IDGenerator = require('../../../utils/idGenerator');
      this.leadID = IDGenerator.generateUserID('STUDENT');
    }
    
    // Generate reference number if not exists
    if (!this.referenceNumber) {
      const IDGenerator = require('../../../utils/idGenerator');
      this.referenceNumber = IDGenerator.generateReferenceNumber('LEAD');
    }
    
    // Generate portal IDs if not exists
    if (!this.portalInfo.studentPortalID) {
      const IDGenerator = require('../../../utils/idGenerator');
      this.portalInfo.studentPortalID = IDGenerator.generateUserID('STUDENT');
      this.portalInfo.accessKey = IDGenerator.generatePortalAccessKey('STUDENT_PORTAL', this.portalInfo.studentPortalID);
      this.portalInfo.portalInstanceID = IDGenerator.generatePortalInstanceID('STUDENT_PORTAL');
    }
    
    // Update last activity
    this.status.lastActivity = new Date();
    
    next();
  } catch (error) {
    console.error('❌ Pre-save middleware error:', error);
    next(error);
  }
});


studentLeadSchema.methods.updateProgressScores = function () {
  const personalInfoFields = Object.keys(this.personalInfo).filter(
    (key) => this.personalInfo[key]
  );
  const academicInfoFields = Object.keys(this.academicInfo).filter(
    (key) => this.academicInfo[key]
  );
  const studyDestinationFields = Object.keys(this.studyDestination).filter(
    (key) => this.studyDestination[key]
  );
  const financialInfoFields = Object.keys(this.financialInfo).filter(
    (key) => this.financialInfo[key]
  );

  const totalCompleted =
    personalInfoFields.length +
    academicInfoFields.length +
    studyDestinationFields.length +
    financialInfoFields.length;

  this.progressScores.totalFieldsCompleted = totalCompleted;
  this.progressScores.infoScore = Math.round(
    (totalCompleted / this.progressScores.totalFieldsRequired) * 100
  );

  // Calculate doc score
  const uploadedDocs = this.progressScores.documentsRequired.filter(
    (doc) => doc.isUploaded
  );
  const requiredDocs = this.progressScores.documentsRequired.filter(
    (doc) => doc.isRequired
  );

  if (requiredDocs.length > 0) {
    this.progressScores.docScore = Math.round(
      (uploadedDocs.length / requiredDocs.length) * 100
    );
  }

  this.progressScores.lastScoreUpdate = new Date();
  return this.save();
};

studentLeadSchema.methods.addCommunication = function (communicationData) {
  this.communications.push(communicationData);

  // Update analytics
  if (communicationData.type === "Call" && communicationData.duration) {
    this.analytics.totalCalls += 1;
    this.analytics.totalCallDuration += communicationData.duration;
  }

  return this.save();
};

// ADD THIS METHOD - Missing updateFunnelStage
studentLeadSchema.methods.updateFunnelStage = function(newFunnel, newSubStage, changedBy, reason) {
  // Add to history
  this.funnelInfo.stageHistory.push({
    stage: this.funnelInfo.currentFunnel,
    subStage: this.funnelInfo.currentSubStage,
    changedBy: changedBy,
    changedAt: new Date(),
    reason: reason
  });
  
  // Update current stage
  this.funnelInfo.currentFunnel = newFunnel;
  if (newSubStage) {
    this.funnelInfo.currentSubStage = newSubStage;
  }
  this.funnelInfo.lastStageUpdate = new Date();
  
  // Update last activity
  this.status.lastActivity = new Date();
  
  return this.save();
};



// Static methods
studentLeadSchema.statics.findBySSE = function (sseId) {
  return this.find({
    "assignment.currentSSE": sseId,
    "status.overall": "Active",
  });
};

studentLeadSchema.statics.findByFunnel = function (
  funnelStage,
  subStage = null
) {
  const query = { "funnelInfo.currentFunnel": funnelStage };
  if (subStage) {
    query["funnelInfo.currentSubStage"] = subStage;
  }
  return this.find(query);
};

studentLeadSchema.statics.findByCP = function (cpId) {
  return this.find({ "sourceInfo.channelPartner": cpId });
};

const StudentLead = mongoose.model("StudentLead", studentLeadSchema);

module.exports = StudentLead;
