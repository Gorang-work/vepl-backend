const express = require('express');
const HODController = require('../controllers/hodController');
const { authorize } = require('../../../middleware/auth');

const router = express.Router();

// HOD routes
router.get('/dashboard', authorize(['HOD-SS']), HODController.getDashboard);
router.get('/all-leads', authorize(['HOD-SS']), HODController.getAllLeads);
router.get('/team-performance', authorize(['HOD-SS']), HODController.getTeamPerformance);
router.post('/manage-sps', authorize(['HOD-SS']), HODController.manageServiceProviders);

module.exports = router;