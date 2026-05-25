const express = require('express');
const { Notification, Task, User, NotificationType, TaskStatus } = require('../models');
const { authenticate } = require('../middleware/auth');

const checkOverdueTasks = async (userId, isMentor) => {
  const now = new Date();
  const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  
  const activeStatuses = [TaskStatus.TODO, TaskStatus.IN_PROGRESS, TaskStatus.PENDING_REVIEW];
  
  let tasks;
  
  const whereClause = {};
  if (isMentor) {
    whereClause.mentorId = userId;
  } else {
    whereClause.internId = userId;
  }
  
  const allTasks = await Task.findAll(whereClause);
  
  const activeTasks = allTasks.filter(t => activeStatuses.includes(t.status));
  
  for (const task of activeTasks) {
    if (!task.deadline) continue;
    
    const deadline = new Date(task.deadline);
    const isOverdue = deadline < now;
    const isAlmostOverdue = deadline > twentyFourHoursAgo;
    
    if (isOverdue && isAlmostOverdue) {
      const existingNotifications = await Notification.findByUserId(userId);
      const hasRecentOverdueNotification = existingNotifications.some(n => 
        n.taskId === task.id && 
        n.type === NotificationType.TASK_OVERDUE &&
        new Date(n.createdAt) > twentyFourHoursAgo
      );
      
      if (!hasRecentOverdueNotification) {
        const intern = await User.findByPk(task.internId);
        await Notification.create({
          userId: userId,
          taskId: task.id,
          type: NotificationType.TASK_OVERDUE,
          title: '任务已逾期',
          message: `任务 \"${task.title}\" 的截止时间已到，请及时处理。${intern ? `负责人：${intern.name}` : ''}`,
        });
      }
    }
  }
};

const router = express.Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const notifications = await Notification.findByUserId(req.user.id);
    
    const notificationsWithDetails = await Promise.all(
      notifications.map(async (n) => {
        const notification = { ...n };
        
        if (n.taskId) {
          const task = await Task.findByPk(n.taskId);
          if (task) {
            notification.taskTitle = task.title;
          }
        }
        
        return notification;
      })
    );
    
    res.json(notificationsWithDetails);
  } catch (error) {
    console.error('获取通知列表错误:', error);
    res.status(500).json({ error: '获取通知列表失败' });
  }
});

router.get('/unread-count', authenticate, async (req, res) => {
  try {
    const isMentor = req.user.role === 'mentor';
    await checkOverdueTasks(req.user.id, isMentor);
    
    const count = await Notification.countUnread(req.user.id);
    res.json({ count });
  } catch (error) {
    console.error('获取未读通知数量错误:', error);
    res.status(500).json({ error: '获取未读通知数量失败' });
  }
});

router.post('/:id/read', authenticate, async (req, res) => {
  try {
    const notification = await Notification.markAsRead(req.params.id);
    if (!notification) {
      return res.status(404).json({ error: '通知不存在' });
    }
    
    if (notification.userId !== req.user.id) {
      return res.status(403).json({ error: '无权操作此通知' });
    }
    
    res.json(notification);
  } catch (error) {
    console.error('标记通知为已读错误:', error);
    res.status(500).json({ error: '标记通知为已读失败' });
  }
});

router.post('/read-all', authenticate, async (req, res) => {
  try {
    const count = await Notification.markAllAsRead(req.user.id);
    res.json({ markedCount: count });
  } catch (error) {
    console.error('标记所有通知为已读错误:', error);
    res.status(500).json({ error: '标记所有通知为已读失败' });
  }
});

module.exports = router;
