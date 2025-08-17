const StudentLead = require("../../student-success/models/StudentLead");
const User = require("../../users/models/User");
const ChannelPartnerRepresentative = require("../../channel-partners/models/ChannelPartnerRepresentative");
const IDGenerator = require("../../../utils/idGenerator");

class AssignmentService {
  /**
   * Assign lead to SSE using round-robin algorithm - UPDATED VERSION
   */
  static async assignLeadToSSE(leadData, uploadedBy) {
    try {
      console.log("🎯 Starting lead assignment process...");

      // Get the CPR and CP information
      const cpr =
        await ChannelPartnerRepresentative.findById(uploadedBy).populate(
          "cpId"
        );

      if (!cpr) {
        throw new Error("Channel Partner Representative not found");
      }

      console.log("✅ CPR found:", cpr.name, "from", cpr.cpId.cpName);

      // Generate IDs upfront
      const leadID = IDGenerator.generateUserID("STUDENT");
      const referenceNumber = IDGenerator.generateReferenceNumber("LEAD");
      const studentPortalID = IDGenerator.generateUserID("STUDENT");
      const portalInstanceID =
        IDGenerator.generatePortalInstanceID("STUDENT_PORTAL");

      console.log("🆔 Generated IDs:", {
        leadID,
        referenceNumber,
        studentPortalID,
      });

      // Create the lead with explicit IDs
      const lead = new StudentLead({
        ...leadData,
        // Explicitly set required fields
        leadID: leadID,
        referenceNumber: referenceNumber,
        sourceInfo: {
          channelPartner: cpr.cpId._id,
          channelPartnerRep: cpr._id,
          uploadedBy: uploadedBy,
          submissionDate: new Date(),
        },
        // Initialize portal info
        portalInfo: {
          studentPortalID: studentPortalID,
          accessKey: IDGenerator.generatePortalAccessKey(
            "STUDENT_PORTAL",
            studentPortalID
          ),
          tenantID: "TNT-VEPL-MAIN",
          portalInstanceID: portalInstanceID,
        },
      });

      // Get available SSEs
      const availableSSEs = await User.find({
        role: "SSE",
        isActive: true,
      });

      if (availableSSEs.length === 0) {
        throw new Error("No available SSEs for assignment");
      }

      console.log(
        "👥 Available SSEs:",
        availableSSEs.map((sse) => sse.name)
      );

      // Simple round-robin assignment
      const assignedSSE = await this.selectSSEUsingRoundRobin(
        availableSSEs,
        leadData
      );

      console.log("🎯 Selected SSE:", assignedSSE.name);

      // Get SSE's TL and HOD
      const tl = await User.findOne({ role: "TL", isActive: true });
      const hod = await User.findOne({ role: "HOD-SS", isActive: true });

      console.log("👨‍💼 Team structure:", {
        sse: assignedSSE.name,
        tl: tl ? tl.name : "Not found",
        hod: hod ? hod.name : "Not found",
      });

      // Assign to lead
      lead.assignment = {
        currentSSE: assignedSSE._id,
        assignedTL: tl ? tl._id : null,
        assignedHOD: hod ? hod._id : null,
        assignmentDate: new Date(),
        assignmentMethod: "Round Robin",
        assignmentHistory: [
          {
            assignedTo: assignedSSE._id,
            assignedBy: null, // System assignment
            assignedAt: new Date(),
            reason: "Initial assignment",
            method: "Round Robin",
          },
        ],
      };

      // Set required documents based on services
      lead.progressScores.documentsRequired = this.getRequiredDocuments(
        leadData.servicesRequested
      );

      console.log("💾 Attempting to save lead...");

      await lead.save();

      console.log("✅ Lead saved successfully!");

      return {
        success: true,
        data: lead,
        assignedTo: {
          sse: assignedSSE,
          tl: tl,
          hod: hod,
        },
      };
    } catch (error) {
      console.error("❌ Assignment service error:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Simple round-robin SSE selection
   */
  static async selectSSEUsingRoundRobin(availableSSEs, leadData) {
    // Get current load for each SSE
    const sseLoads = await Promise.all(
      availableSSEs.map(async (sse) => {
        const currentLeads = await StudentLead.countDocuments({
          "assignment.currentSSE": sse._id,
          "status.overall": "Active",
        });
        return {
          sse: sse,
          currentLoad: currentLeads,
        };
      })
    );

    // Sort by current load (ascending) and return the SSE with lowest load
    sseLoads.sort((a, b) => a.currentLoad - b.currentLoad);

    console.log(
      "📊 SSE loads:",
      sseLoads.map((load) => ({
        name: load.sse.name,
        currentLoad: load.currentLoad,
      }))
    );

    return sseLoads[0].sse;
  }

  /**
   * Get required documents based on services requested
   */
  static getRequiredDocuments(services) {
    const documentMap = {
      "Education Loan": [
        { documentType: "Passport", isRequired: true, isUploaded: false },
        {
          documentType: "Academic Transcripts",
          isRequired: true,
          isUploaded: false,
        },
        { documentType: "Bank Statement", isRequired: true, isUploaded: false },
        { documentType: "Income Proof", isRequired: true, isUploaded: false },
      ],
      Accommodation: [
        { documentType: "Passport", isRequired: true, isUploaded: false },
        {
          documentType: "University Acceptance Letter",
          isRequired: true,
          isUploaded: false,
        },
      ],
      Insurance: [
        { documentType: "Passport", isRequired: true, isUploaded: false },
        { documentType: "Visa", isRequired: true, isUploaded: false },
      ],
      Forex: [
        { documentType: "Passport", isRequired: true, isUploaded: false },
        { documentType: "Visa", isRequired: true, isUploaded: false },
        {
          documentType: "University Fee Receipt",
          isRequired: true,
          isUploaded: false,
        },
      ],
    };

    let requiredDocs = [];
    services.forEach((service) => {
      if (documentMap[service]) {
        documentMap[service].forEach((doc) => {
          // Avoid duplicates
          if (
            !requiredDocs.find(
              (existingDoc) => existingDoc.documentType === doc.documentType
            )
          ) {
            requiredDocs.push(doc);
          }
        });
      }
    });

    return requiredDocs;
  }

  /**
   * Reassign lead to different SSE
   */
  static async reassignLead(leadId, newSSEId, reassignedBy, reason) {
    try {
      const lead = await StudentLead.findById(leadId);
      if (!lead) {
        throw new Error("Lead not found");
      }

      const newSSE = await User.findById(newSSEId);
      if (!newSSE || newSSE.role !== "SSE") {
        throw new Error("Invalid SSE for reassignment");
      }

      // Add to assignment history
      lead.assignment.assignmentHistory.push({
        assignedTo: newSSEId,
        assignedBy: reassignedBy,
        assignedAt: new Date(),
        reason: reason,
        method: "Manual Reassignment",
      });

      // Update current assignment
      const oldSSE = lead.assignment.currentSSE;
      lead.assignment.currentSSE = newSSEId;
      lead.assignment.assignmentDate = new Date();
      lead.assignment.assignmentMethod = "Manual Reassignment";

      await lead.save();

      return {
        success: true,
        data: lead,
        message: `Lead reassigned from ${oldSSE} to ${newSSEId}`,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get assignment statistics
   */
  static async getAssignmentStats() {
    try {
      const totalLeads = await StudentLead.countDocuments();
      const activeLeads = await StudentLead.countDocuments({
        "status.overall": "Active",
      });

      const sseStats = await StudentLead.aggregate([
        { $match: { "status.overall": "Active" } },
        {
          $group: {
            _id: "$assignment.currentSSE",
            count: { $sum: 1 },
          },
        },
        {
          $lookup: {
            from: "users",
            localField: "_id",
            foreignField: "_id",
            as: "sse",
          },
        },
        { $unwind: "$sse" },
        {
          $project: {
            sseName: "$sse.name",
            employeeId: "$sse.employeeId",
            leadCount: "$count",
          },
        },
      ]);

      const funnelStats = await StudentLead.aggregate([
        { $match: { "status.overall": "Active" } },
        {
          $group: {
            _id: "$funnelInfo.currentFunnel",
            count: { $sum: 1 },
          },
        },
      ]);

      return {
        success: true,
        data: {
          summary: {
            totalLeads,
            activeLeads,
            completedLeads: totalLeads - activeLeads,
          },
          sseDistribution: sseStats,
          funnelDistribution: funnelStats,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

module.exports = AssignmentService;
