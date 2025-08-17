const express = require('express');
const { body, param, query } = require('express-validator');
const SSEController = require('../controllers/sseController');
const { authenticate, authorize } = require('../../../middleware/auth');

const router = express.Router();

// Middleware: All SSE routes require authentication and SSE role
router.use(authenticate);
router.use(authorize('SSE', 'TL', 'HOD-SS')); // SSE and above can access

/**
 * SSE Dashboard Routes
 */

// GET /api/v1/sse/dashboard - Get SSE dashboard data
router.get('/dashboard', SSEController.getDashboard);

// GET /api/v1/sse/performance - Get SSE performance metrics
router.get('/performance', [
  query('timeRange').optional().isIn(['7days', '30days', '90days'])
], SSEController.getPerformance);

/**
 * Lead Management Routes
 */

// GET /api/v1/sse/leads - Get leads with filters
router.get('/leads', [
  query('funnel').optional().isIn(['Pre-Touch Base', 'Progressive', 'Positive', 'Negative', 'Future Prospect']),
  query('service').optional().isIn(['Education Loan', 'Accommodation', 'Insurance', 'Forex', 'SIM', 'Bank Account'])
], SSEController.getLeads);

// GET /api/v1/sse/leads/:leadId - Get specific lead details
router.get('/leads/:leadId', [
  param('leadId').isMongoId().withMessage('Invalid lead ID')
], SSEController.getLeadDetails);

// PUT /api/v1/sse/leads/:leadId - Update lead information
router.put('/leads/:leadId', [
  param('leadId').isMongoId().withMessage('Invalid lead ID'),
  body('personalInfo').optional().isObject(),
  body('academicInfo').optional().isObject(),
  body('studyDestination').optional().isObject(),
  body('financialInfo').optional().isObject()
], SSEController.updateLead);

// PUT /api/v1/sse/leads/:leadId/funnel - Update lead funnel stage
router.put('/leads/:leadId/funnel', [
  param('leadId').isMongoId().withMessage('Invalid lead ID'),
  body('newFunnel').isIn(['Pre-Touch Base', 'Progressive', 'Positive', 'Negative', 'Future Prospect']),
  body('newSubStage').optional().isIn(['NC-1', 'NC-2', 'NC-3', 'NC-4', 'NC-5', 'NC-6', 'Callback']),
  body('reason').isString().isLength({ min: 1 }).withMessage('Reason is required')
], SSEController.updateLeadFunnel);

/**
 * Communication Routes
 */

// POST /api/v1/sse/leads/:leadId/call-log - Add call log
router.post('/leads/:leadId/call-log', [
  param('leadId').isMongoId().withMessage('Invalid lead ID'),
  body('duration').optional().isNumeric().withMessage('Duration must be a number'),
  body('outcome').isIn(['Connected', 'Not Connected', 'Busy', 'No Answer', 'Wrong Number', 'Callback Requested']),
  body('notes').optional().isString()
], SSEController.addCallLog);

// POST /api/v1/sse/leads/:leadId/notes - Add internal note
router.post('/leads/:leadId/notes', [
  param('leadId').isMongoId().withMessage('Invalid lead ID'),
  body('note').isString().isLength({ min: 1 }).withMessage('Note cannot be empty'),
  body('isImportant').optional().isBoolean()
], SSEController.addNote);

/**
 * Reporting Routes
 */

// POST /api/v1/sse/eod-report - Generate End of Day report
router.post('/eod-report', [
  body('date').optional().isISO8601().withMessage('Invalid date format')
], SSEController.generateEODReport);

module.exports = router;