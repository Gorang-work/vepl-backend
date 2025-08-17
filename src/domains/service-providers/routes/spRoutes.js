const express = require('express');
const SPController = require('../controllers/spController');
const { authenticate } = require('../../../middleware/auth');

const router = express.Router();

// Public SP routes
router.post('/register', SPController.register);
router.post('/login', SPController.login);

// Protected SP routes
router.use(authenticate);
router.get('/dashboard', SPController.getDashboard);
router.get('/cases', SPController.getCases);
router.post('/cases/:id/update', SPController.updateCase);

module.exports = router;