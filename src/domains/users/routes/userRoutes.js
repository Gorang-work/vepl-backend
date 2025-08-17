const express = require('express');
const UserController = require('../controllers/userController');
const { authorize } = require('../../../middleware/auth');

const router = express.Router();

router.get('/profile', UserController.getProfile);
router.put('/profile', UserController.updateProfile);
router.get('/team', authorize(['HOD-SS', 'HOD-BD', 'TL']), UserController.getTeamMembers);
router.get('/all', authorize(['HOD-SS', 'HOD-BD']), UserController.getAllUsers);

module.exports = router;
