const SSEService = require('../services/sseService');
const { validationResult } = require('express-validator');
const StudentLead = require('../models/StudentLead'); 

class SSEController {
  /**
   * Get SSE Dashboard
   */
  static async getDashboard(req, res) {
    try {
      const sseId = req.user.id;
      const result = await SSEService.getDashboardData(sseId);
      
      if (!result.success) {
        return res.status(400).json({
          success: false,
          error: result.error
        });
      }

      res.json({
        success: true,
        data: result.data
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to fetch dashboard data',
        details: error.message
      });
    }
  }

  /**
   * Get Leads by Funnel and Service
   */
  static async getLeads(req, res) {
    try {
      const sseId = req.user.id;
      const { funnel, service } = req.query;
      
      const result = await SSEService.getLeadsByFunnelAndService(sseId, funnel, service);
      
      if (!result.success) {
        return res.status(400).json({
          success: false,
          error: result.error
        });
      }

      res.json({
        success: true,
        data: result.data,
        count: result.data.length
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to fetch leads',
        details: error.message
      });
    }
  }

  /**
   * Update Lead Funnel Stage
   */
  static async updateLeadFunnel(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          error: 'Validation failed',
          details: errors.array()
        });
      }

      const { leadId } = req.params;
      const { newFunnel, newSubStage, reason } = req.body;
      const changedBy = req.user.id;

      const result = await SSEService.updateLeadFunnel(leadId, newFunnel, newSubStage, changedBy, reason);
      
      if (!result.success) {
        return res.status(400).json({
          success: false,
          error: result.error
        });
      }

      res.json({
        success: true,
        data: result.data,
        message: result.message
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to update lead funnel',
        details: error.message
      });
    }
  }

  /**
   * Update Lead Information
   */
  static async updateLead(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          error: 'Validation failed',
          details: errors.array()
        });
      }

      const { leadId } = req.params;
      const updateData = req.body;
      const updatedBy = req.user.id;

      const result = await SSEService.updateLeadInfo(leadId, updateData, updatedBy);
      
      if (!result.success) {
        return res.status(400).json({
          success: false,
          error: result.error
        });
      }

      res.json({
        success: true,
        data: result.data,
        message: result.message
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to update lead',
        details: error.message
      });
    }
  }

  /**
   * Add Call Log
   */
  static async addCallLog(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          error: 'Validation failed',
          details: errors.array()
        });
      }

      const { leadId } = req.params;
      const callData = {
        ...req.body,
        by: req.user.id
      };

      const result = await SSEService.addCallLog(leadId, callData);
      
      if (!result.success) {
        return res.status(400).json({
          success: false,
          error: result.error
        });
      }

      res.json({
        success: true,
        data: result.data,
        message: result.message
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to add call log',
        details: error.message
      });
    }
  }

  /**
   * Get Performance Metrics
   */
  static async getPerformance(req, res) {
    try {
      const sseId = req.user.id;
      const { timeRange } = req.query;

      const result = await SSEService.getPerformanceMetrics(sseId, timeRange);
      
      if (!result.success) {
        return res.status(400).json({
          success: false,
          error: result.error
        });
      }

      res.json({
        success: true,
        data: result.data
      });
    } catch (error) {
        res.status(500).json({
        success: false,
        error: 'Failed to fetch performance metrics',
        details: error.message
      });
    }
  }

  /**
   * Generate End of Day Report
   */
  static async generateEODReport(req, res) {
    try {
      const sseId = req.user.id;
      const { date } = req.body;
      const reportDate = date ? new Date(date) : new Date();

      const result = await SSEService.generateEODReport(sseId, reportDate);
      
      if (!result.success) {
        return res.status(400).json({
          success: false,
          error: result.error
        });
      }

      res.json({
        success: true,
        data: result.data,
        message: 'End of day report generated successfully'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to generate EOD report',
        details: error.message
      });
    }
  }

  /**
   * Get Lead Details
   */
  static async getLeadDetails(req, res) {
    try {
      const { leadId } = req.params;
      const sseId = req.user.id;

      const lead = await StudentLead.findOne({
        _id: leadId,
        'assignment.currentSSE': sseId
      })
      .populate('sourceInfo.channelPartner', 'cpName cpPortalID')
      .populate('sourceInfo.channelPartnerRep', 'name designation')
      .populate('assignment.currentSSE', 'name employeeId')
      .populate('assignment.assignedTL', 'name employeeId')
      .populate('communications.by', 'name role');

      if (!lead) {
        return res.status(404).json({
          success: false,
          error: 'Lead not found or not assigned to you'
        });
      }

      res.json({
        success: true,
        data: lead
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to fetch lead details',
        details: error.message
      });
    }
  }

 
  static async addNote(req, res) {
  try {
    const { leadId } = req.params;
    const { note, isImportant } = req.body;
    const addedBy = req.user.id;

    const lead = await StudentLead.findOne({
      _id: leadId,
      'assignment.currentSSE': addedBy
    });

    if (!lead) {
      return res.status(404).json({
        success: false,
        error: 'Lead not found or not assigned to you'
      });
    }

    const noteData = {
      type: 'Note',
      by: addedBy,
      notes: note,
      completedAt: new Date(),
      isImportant: isImportant || false
    };

    await lead.addCommunication(noteData);

    res.json({
      success: true,
      message: 'Note added successfully',
      data: lead
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to add note',
      details: error.message
    });
  }
  }
}

module.exports = SSEController;
    

    