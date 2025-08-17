const StudentLead = require("../models/StudentLead");
const User = require("../../users/models/User");
const IDGenerator = require("../../../utils/idGenerator");

class SSEService {
  /**
   * Get SSE dashboard data
   */
  static async getDashboardData(sseId) {
    try {
      const sse = await User.findById(sseId);
      if (!sse) {
        throw new Error("SSE not found");
      }

      // Get assigned leads
      const assignedLeads = await StudentLead.findBySSE(sseId);

      // Calculate metrics
      const metrics = {
        totalLeads: assignedLeads.length,
        newLeads: assignedLeads.filter(
          (lead) => lead.funnelInfo.currentFunnel === "Pre-Touch Base"
        ).length,
        progressiveLeads: assignedLeads.filter(
          (lead) => lead.funnelInfo.currentFunnel === "Progressive"
        ).length,
        positiveLeads: assignedLeads.filter(
          (lead) => lead.funnelInfo.currentFunnel === "Positive"
        ).length,
        completedToday: assignedLeads.filter((lead) => {
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          return lead.status.completionDate >= today;
        }).length,
      };

      // Get recent activity
      const recentActivity = assignedLeads
        .sort((a, b) => b.status.lastActivity - a.status.lastActivity)
        .slice(0, 10);

      return {
        success: true,
        data: {
          sse: {
            id: sse._id,
            name: sse.name,
            employeeId: sse.employeeId,
            role: sse.role,
          },
          metrics,
          recentActivity,
          timestamp: new Date(),
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get leads by funnel and service
   */
  static async getLeadsByFunnelAndService(sseId, funnel, service = null) {
    try {
      let query = {
        "assignment.currentSSE": sseId,
        "funnelInfo.currentFunnel": funnel,
        "status.overall": "Active",
      };

      if (service) {
        query.servicesRequested = service;
      }

      const leads = await StudentLead.find(query)
        .populate("sourceInfo.channelPartner", "cpName")
        .populate("sourceInfo.channelPartnerRep", "name designation")
        .sort({ "status.lastActivity": -1 });

      return {
        success: true,
        data: leads,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Update lead funnel stage
   */
  static async updateLeadFunnel(
    leadId,
    newFunnel,
    newSubStage,
    changedBy,
    reason
  ) {
    try {
      const lead = await StudentLead.findById(leadId);
      if (!lead) {
        throw new Error("Lead not found");
      }

      await lead.updateFunnelStage(newFunnel, newSubStage, changedBy, reason);

      return {
        success: true,
        data: lead,
        message: "Lead funnel updated successfully",
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Update lead information and scores
   */
  static async updateLeadInfo(leadId, updateData, updatedBy) {
    try {
      const lead = await StudentLead.findById(leadId);
      if (!lead) {
        throw new Error("Lead not found");
      }

      // Update the lead data
      Object.keys(updateData).forEach((key) => {
        if (updateData[key] !== undefined) {
          lead[key] = updateData[key];
        }
      });

      // Recalculate progress scores
      await lead.updateProgressScores();

      // Add to activity log
      const activity = {
        type: "Update",
        by: updatedBy,
        completedAt: new Date(),
        notes: "Lead information updated",
      };

      await lead.addCommunication(activity);

      return {
        success: true,
        data: lead,
        message: "Lead updated successfully",
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Add call log
   */
  static async addCallLog(leadId, callData) {
    try {
      const lead = await StudentLead.findById(leadId);
      if (!lead) {
        throw new Error("Lead not found");
      }

      const callLog = {
        type: "Call",
        direction: "Outbound",
        by: callData.by,
        duration: callData.duration,
        outcome: callData.outcome,
        notes: callData.notes,
        completedAt: new Date(),
        recordingUrl: callData.recordingUrl,
        transcriptUrl: callData.transcriptUrl,
      };

      await lead.addCommunication(callLog);

      // Auto-progress funnel if successful call
      if (
        callData.outcome === "Connected" &&
        lead.funnelInfo.currentFunnel === "Pre-Touch Base"
      ) {
        await lead.updateFunnelStage(
          "Progressive",
          null,
          callData.by,
          "Successful call connection"
        );
      }

      return {
        success: true,
        data: lead,
        message: "Call logged successfully",
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get SSE performance metrics
   */
  static async getPerformanceMetrics(sseId, timeRange = "30days") {
    try {
      const dateFilter = new Date();

      switch (timeRange) {
        case "7days":
          dateFilter.setDate(dateFilter.getDate() - 7);
          break;
        case "30days":
          dateFilter.setDate(dateFilter.getDate() - 30);
          break;
        case "90days":
          dateFilter.setDate(dateFilter.getDate() - 90);
          break;
      }

      const leads = await StudentLead.find({
        "assignment.currentSSE": sseId,
        "assignment.assignmentDate": { $gte: dateFilter },
      });

      const metrics = {
        totalLeadsHandled: leads.length,
        averageInfoScore:
          leads.reduce((sum, lead) => sum + lead.progressScores.infoScore, 0) /
            leads.length || 0,
        averageDocScore:
          leads.reduce((sum, lead) => sum + lead.progressScores.docScore, 0) /
            leads.length || 0,
        totalCalls: leads.reduce(
          (sum, lead) => sum + lead.analytics.totalCalls,
          0
        ),
        totalCallDuration: leads.reduce(
          (sum, lead) => sum + lead.analytics.totalCallDuration,
          0
        ),
        conversionRate:
          (leads.filter((lead) => lead.funnelInfo.currentFunnel === "Positive")
            .length /
            leads.length) *
            100 || 0,
        funnelDistribution: {
          "Pre-Touch Base": leads.filter(
            (lead) => lead.funnelInfo.currentFunnel === "Pre-Touch Base"
          ).length,
          Progressive: leads.filter(
            (lead) => lead.funnelInfo.currentFunnel === "Progressive"
          ).length,
          Positive: leads.filter(
            (lead) => lead.funnelInfo.currentFunnel === "Positive"
          ).length,
          Negative: leads.filter(
            (lead) => lead.funnelInfo.currentFunnel === "Negative"
          ).length,
          "Future Prospect": leads.filter(
            (lead) => lead.funnelInfo.currentFunnel === "Future Prospect"
          ).length,
        },
      };

      return {
        success: true,
        data: metrics,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Generate End of Day report data
   */
  static async generateEODReport(sseId, date = new Date()) {
    try {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);

      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);

      const leads = await StudentLead.find({
        "assignment.currentSSE": sseId,
        "status.lastActivity": { $gte: startOfDay, $lte: endOfDay },
      });

      const callsToday = leads.reduce((total, lead) => {
        return (
          total +
          lead.communications.filter(
            (comm) =>
              comm.type === "Call" &&
              comm.completedAt >= startOfDay &&
              comm.completedAt <= endOfDay
          ).length
        );
      }, 0);

      const progressionToday = leads.filter((lead) => {
        return lead.funnelInfo.stageHistory.some(
          (history) =>
            history.changedAt >= startOfDay && history.changedAt <= endOfDay
        );
      }).length;

      const reportData = {
        date: date.toISOString().split("T")[0],
        totalLeadsHandled: leads.length,
        newLeadsContacted: leads.filter(
          (lead) =>
            lead.funnelInfo.currentFunnel !== "Pre-Touch Base" &&
            lead.assignment.assignmentDate >= startOfDay
        ).length,
        callsMade: callsToday,
        leadsProgressed: progressionToday,
        positiveHandovers: leads.filter(
          (lead) =>
            lead.funnelInfo.currentFunnel === "Positive" &&
            lead.funnelInfo.lastStageUpdate >= startOfDay
        ).length,
      };

      return {
        success: true,
        data: reportData,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

module.exports = SSEService;
