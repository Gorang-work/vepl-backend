const StudentLead = require('../../student-success/models/StudentLead');
const AssignmentService = require('../../assignments/services/assignmentService');
const ChannelPartnerRepresentative = require('../models/ChannelPartnerRepresentative');

class LeadUploadService {
  /**
   * Upload single lead
   */
  static async uploadSingleLead(leadData, uploadedBy) {
    try {
      // Validate CPR
      const cpr = await ChannelPartnerRepresentative.findById(uploadedBy);
      if (!cpr) {
        throw new Error('Channel Partner Representative not found');
      }

      // Validate required fields
      const requiredFields = ['personalInfo.firstName', 'personalInfo.lastName', 'personalInfo.email', 'personalInfo.phone'];
      for (let field of requiredFields) {
        const fieldValue = this.getNestedValue(leadData, field);
        if (!fieldValue) {
          throw new Error(`Required field ${field} is missing`);
        }
      }

      // Check for duplicate lead
      const existingLead = await StudentLead.findOne({
        $or: [
          { 'personalInfo.email': leadData.personalInfo.email },
          { 'personalInfo.phone': leadData.personalInfo.phone }
        ]
      });

      if (existingLead) {
        throw new Error('Lead with this email or phone already exists');
      }

      // Assign lead to SSE
      const assignmentResult = await AssignmentService.assignLeadToSSE(leadData, uploadedBy);
      
      if (!assignmentResult.success) {
        throw new Error(assignmentResult.error);
      }

      // Update CPR stats
      await cpr.updateLeadStats(1);

      return {
        success: true,
        data: assignmentResult.data,
        assignedTo: assignmentResult.assignedTo,
        message: 'Lead uploaded and assigned successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Upload multiple leads via CSV
   */
  static async uploadBulkLeads(leadsData, uploadedBy) {
    try {
      const results = {
        successful: [],
        failed: []
      };

      for (let i = 0; i < leadsData.length; i++) {
        const leadData = leadsData[i];
        
        try {
          const result = await this.uploadSingleLead(leadData, uploadedBy);
          
          if (result.success) {
            results.successful.push({
              row: i + 1,
              leadId: result.data.leadID,
              assignedTo: result.assignedTo.sse.name
            });
          } else {
            results.failed.push({
              row: i + 1,
              error: result.error,
              data: leadData
            });
          }
        } catch (error) {
          results.failed.push({
            row: i + 1,
            error: error.message,
            data: leadData
          });
        }
      }

      return {
        success: true,
        data: results,
        summary: {
          total: leadsData.length,
          successful: results.successful.length,
          failed: results.failed.length
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get lead upload template based on services
   */
  static getLeadTemplate(services = []) {
    const baseTemplate = {
      personalInfo: {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        phone: '9876543210',
        dateOfBirth: '1995-05-15',
        gender: 'Male',
        nationality: 'Indian',
        passportNumber: 'A1234567'
      },
      academicInfo: {
        highestQualification: 'Bachelor of Technology',
        institution: 'XYZ University',
        graduationYear: 2020,
        gpa: 8.5,
        fieldOfStudy: 'Computer Science'
      },
      studyDestination: {
        preferredCountry: 'Canada',
        preferredUniversity: 'University of Toronto',
        preferredCourse: 'Master of Computer Science',
        intakeYear: 2025,
        intakeTerm: 'Fall',
        studyLevel: 'Postgraduate'
      },
      financialInfo: {
        tuitionBudget: 50000,
        totalBudget: 80000,
        fundingSource: 'Family'
      },
      servicesRequested: services.length > 0 ? services : ['Education Loan']
    };

    return baseTemplate;
  }

  /**
   * Validate CSV data
   */
  static validateCSVData(csvData) {
    const errors = [];
    const requiredFields = [
      'personalInfo.firstName',
      'personalInfo.lastName', 
      'personalInfo.email',
      'personalInfo.phone'
    ];

    csvData.forEach((row, index) => {
      requiredFields.forEach(field => {
        const value = this.getNestedValue(row, field);
        if (!value) {
          errors.push({
            row: index + 1,
            field: field,
            error: 'Required field is missing'
          });
        }
      });

      // Validate email format
      if (row.personalInfo && row.personalInfo.email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(row.personalInfo.email)) {
          errors.push({
            row: index + 1,
            field: 'personalInfo.email',
            error: 'Invalid email format'
          });
        }
      }
    });

    return errors;
  }

  /**
   * Helper function to get nested object value
   */
  static getNestedValue(obj, path) {
    return path.split('.').reduce((current, key) => current && current[key], obj);
  }
}

module.exports = LeadUploadService;