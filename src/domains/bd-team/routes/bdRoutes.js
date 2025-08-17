const express = require('express');
const BDController = require('../controllers/bdController');
const { authorize } = require('../../../middleware/auth');

const router = express.Router();

// BD Team routes
router.get('/dashboard', authorize(['HOD-BD', 'BDM', 'BDE']), BDController.getDashboard);
router.get('/cp-leads', authorize(['HOD-BD', 'BDM', 'BDE']), BDController.getCPLeads);
router.post('/cp-leads', authorize(['HOD-BD', 'BDM', 'BDE']), BDController.createCPLead);
router.put('/cp-leads/:id', authorize(['HOD-BD', 'BDM', 'BDE']), BDController.updateCPLead);
router.post('/cp-onboard', authorize(['HOD-BD', 'BDM']), BDController.onboardCP);

module.exports = router;
