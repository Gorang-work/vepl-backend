const express = require('express');
const CPController = require('../controllers/cpController');
const { authenticate } = require('../../../middleware/auth');

const router = express.Router();

// Public CP routes (registration, etc.)
router.post('/register', CPController.register);
router.post('/login', CPController.login);

// Protected CP routes
router.use(authenticate); // All routes below require authentication

router.get('/dashboard', CPController.getDashboard);
router.get('/leads', CPController.getLeads);
router.post('/leads', CPController.uploadLead);
router.post('/leads/bulk', CPController.bulkUpload);
router.get('/performance', CPController.getPerformance);

module.exports = router;