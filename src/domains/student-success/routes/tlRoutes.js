const express = require('express');
const TLController = require('../controllers/tlController');
const { authorize } = require('../../../middleware/auth');

const router = express.Router();

// TL routes
router.get('/dashboard', authorize(['TL']), TLController.getDashboard);
router.get('/leads', authorize(['TL']), TLController.getLeads);
router.get('/team', authorize(['TL']), TLController.getTeamPerformance);
router.post('/assign-sp', authorize(['TL']), TLController.assignToServiceProvider);

module.exports = router;