const User = require('../models/User');

class UserController {
  static async getProfile(req, res) {
    try {
      const user = await User.findById(req.user.id)
        .select('-password')
        .populate('reportsTo', 'name employeeId')
        .lean();

      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      res.json({
        success: true,
        data: user
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to fetch profile',
        details: error.message
      });
    }
  }

  static async updateProfile(req, res) {
    try {
      const { name, phone } = req.body;
      
      const user = await User.findByIdAndUpdate(
        req.user.id,
        { name, phone },
        { new: true, runValidators: true }
      ).select('-password');

      res.json({
        success: true,
        message: 'Profile updated successfully',
        data: user
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to update profile',
        details: error.message
      });
    }
  }

  static async getTeamMembers(req, res) {
    try {
      let query = {};
      
      if (req.user.role === 'TL') {
        query.reportsTo = req.user.id;
      } else if (req.user.role === 'HOD-SS') {
        query.department = 'Student Success';
      } else if (req.user.role === 'HOD-BD') {
        query.department = 'Business Development';
      }

      const teamMembers = await User.find(query)
        .select('name email role employeeId isActive')
        .sort({ role: 1, name: 1 });

      res.json({
        success: true,
        data: teamMembers,
        count: teamMembers.length
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to fetch team members',
        details: error.message
      });
    }
  }

  static async getAllUsers(req, res) {
    try {
      const users = await User.find({})
        .select('name email role department employeeId isActive')
        .populate('reportsTo', 'name')
        .sort({ department: 1, role: 1, name: 1 });

      res.json({
        success: true,
        data: users,
        count: users.length
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to fetch users',
        details: error.message
      });
    }
  }
}

module.exports = UserController;
