const express = require('express');
const { User, UserWithRelations, Task } = require('../models');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/interns', authenticate, requireRole(['mentor']), async (req, res) => {
  try {
    const interns = await UserWithRelations.findAllWithStats({ role: 'intern' });
    
    const internsWithStats = interns.map(intern => ({
      id: intern.id,
      username: intern.username,
      name: intern.name,
      email: intern.email,
      createdAt: intern.createdAt,
      stats: intern.stats,
    }));
    
    res.json(internsWithStats);
  } catch (error) {
    console.error('获取实习生列表错误:', error);
    res.status(500).json({ error: '获取实习生列表失败' });
  }
});

router.get('/mentors', authenticate, async (req, res) => {
  try {
    const mentors = await User.findAll({ role: 'mentor' });
    
    res.json(mentors);
  } catch (error) {
    console.error('获取导师列表错误:', error);
    res.status(500).json({ error: '获取导师列表失败' });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    
    if (!user) {
      return res.status(404).json({ error: '用户不存在' });
    }
    
    res.json(user);
  } catch (error) {
    console.error('获取用户信息错误:', error);
    res.status(500).json({ error: '获取用户信息失败' });
  }
});

module.exports = router;
