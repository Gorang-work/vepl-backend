const express = require('express');
const StudentController = require('../controllers/studentController');
const { authenticate } = require('../../../middleware/auth');

const router = express.Router();

router.post('/register', StudentController.register);
router.post('/login', StudentController.login);
router.use(authenticate);
router.get('/dashboard', StudentController.getDashboard);
router.get('/applications', StudentController.getApplications);
router.post('/upload-document', StudentController.uploadDocument);

module.exports = router;
