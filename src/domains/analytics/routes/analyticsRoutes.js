const express = require('express');
const AnalyticsController = require('../controllers/analyticsController');
const { authorize } = require('../../../middleware/auth');

const router = express.Router();

router.get('/dashboard', authorize(['HOD-SS', 'HOD-BD', 'TL']), AnalyticsController.getDashboard);
router.get('/performance', authorize(['HOD-SS', 'HOD-BD']), AnalyticsController.getPerformance);
router.get('/reports', authorize(['HOD-SS', 'HOD-BD']), AnalyticsController.getReports);

module.exports = router;
