const express = require('express');
const { Task, TaskStatus, User, Notification, NotificationType, TaskRating } = require('../models');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

const includeOptions = [
  { as: 'mentor' },
  { as: 'intern' },
];

const canViewTask = (task, userId, userRole) => {
  if (userRole === 'intern') {
    return task.internId === userId;
  }
  if (userRole === 'mentor') {
    if (task.mentorId === userId) return true;
    if (task.viewerMentorIds && task.viewerMentorIds.includes(userId)) return true;
    return false;
  }
  return false;
};

const canEditTask = (task, userId, userRole) => {
  if (userRole !== 'mentor') return false;
  return task.mentorId === userId;
};

const getTasksForUser = async (userId, userRole, additionalWhere = {}) => {
  const allTasks = await Task.findAll(additionalWhere, includeOptions);
  
  if (userRole === 'intern') {
    return allTasks.filter(t => t.internId === userId);
  }
  
  if (userRole === 'mentor') {
    return allTasks.filter(t => 
      t.mentorId === userId || 
      (t.viewerMentorIds && t.viewerMentorIds.includes(userId))
    );
  }
  
  return allTasks;
};

router.post('/', authenticate, requireRole(['mentor']), async (req, res) => {
  try {
    const { title, description, priority, deadline, internId, viewerMentorIds } = req.body;
    
    if (!title || !internId) {
      return res.status(400).json({ error: '标题和实习生ID为必填项' });
    }
    
    const intern = await User.findOne({ id: internId, role: 'intern' });
    
    if (!intern) {
      return res.status(400).json({ error: '无效的实习生ID' });
    }
    
    if (viewerMentorIds && !Array.isArray(viewerMentorIds)) {
      return res.status(400).json({ error: '围观导师ID必须是数组' });
    }
    
    const validViewerMentors = [];
    if (viewerMentorIds) {
      for (const mentorId of viewerMentorIds) {
        if (mentorId === req.user.id) continue;
        const mentor = await User.findOne({ id: mentorId, role: 'mentor' });
        if (mentor) {
          validViewerMentors.push(mentorId);
        }
      }
    }
    
    const task = await Task.create({
      title,
      description,
      priority: priority || 'medium',
      deadline: deadline || null,
      internId,
      mentorId: req.user.id,
      viewerMentorIds: validViewerMentors,
      status: TaskStatus.TODO,
    });
    
    const taskWithDetails = await Task.findByPk(task.id, { include: includeOptions });
    
    const mentor = await User.findByPk(req.user.id);
    await Notification.create({
      userId: internId,
      taskId: task.id,
      type: NotificationType.TASK_ASSIGNED,
      title: '新任务分配',
      message: `导师 ${mentor?.name || req.user.name} 给你分配了新任务: ${task.title}`,
    });
    
    for (const viewerMentorId of validViewerMentors) {
      await Notification.create({
        userId: viewerMentorId,
        taskId: task.id,
        type: NotificationType.TASK_ASSIGNED,
        title: '新围观任务',
        message: `导师 ${mentor?.name || req.user.name} 分配了新任务给 ${intern.name}，您可以围观此任务: ${task.title}`,
      });
    }
    
    res.status(201).json(taskWithDetails);
  } catch (error) {
    console.error('创建任务错误:', error);
    res.status(500).json({ error: '创建任务失败' });
  }
});

router.get('/', authenticate, async (req, res) => {
  try {
    const { status, internId } = req.query;
    const userRole = req.user.role;
    
    const additionalWhere = {};
    if (internId) {
      additionalWhere.internId = internId;
    }
    
    let tasks = await getTasksForUser(req.user.id, userRole, additionalWhere);
    
    if (status) {
      tasks = tasks.filter(t => t.status === status);
    }
    
    const tasksWithRatings = await Promise.all(
      tasks.map(async (task) => {
        const ratings = await TaskRating.findByTaskId(task.id);
        return {
          ...task,
          ratings: ratings.length > 0 ? ratings[0] : null,
        };
      })
    );
    
    res.json(tasksWithRatings);
  } catch (error) {
    console.error('获取任务列表错误:', error);
    res.status(500).json({ error: '获取任务列表失败' });
  }
});

router.get('/stats', authenticate, async (req, res) => {
  try {
    const userRole = req.user.role;
    
    let tasks = await getTasksForUser(req.user.id, userRole);
    
    const allStatuses = Object.values(TaskStatus);
    const stats = {};
    
    for (const status of allStatuses) {
      stats[status] = tasks.filter(t => t.status === status).length;
    }
    
    const total = tasks.length;
    const completed = stats[TaskStatus.COMPLETED] || 0;
    
    res.json({
      ...stats,
      total,
      completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
    });
  } catch (error) {
    console.error('获取任务统计错误:', error);
    res.status(500).json({ error: '获取任务统计失败' });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const task = await Task.findByPk(req.params.id, { include: includeOptions });
    
    if (!task) {
      return res.status(404).json({ error: '任务不存在' });
    }
    
    if (!canViewTask(task, req.user.id, req.user.role)) {
      return res.status(403).json({ error: '无权访问此任务' });
    }
    
    const ratings = await TaskRating.findByTaskId(task.id);
    
    res.json({
      ...task,
      ratings: ratings.length > 0 ? ratings[0] : null,
      canEdit: canEditTask(task, req.user.id, req.user.role),
      isViewer: task.mentorId !== req.user.id && task.viewerMentorIds?.includes(req.user.id),
    });
  } catch (error) {
    console.error('获取任务详情错误:', error);
    res.status(500).json({ error: '获取任务详情失败' });
  }
});

router.put('/:id', authenticate, requireRole(['mentor']), async (req, res) => {
  try {
    const { title, description, priority, deadline, internId, viewerMentorIds } = req.body;
    
    const task = await Task.findByPk(req.params.id);
    if (!task) {
      return res.status(404).json({ error: '任务不存在' });
    }
    
    if (!canEditTask(task, req.user.id, req.user.role)) {
      return res.status(403).json({ error: '无权修改此任务' });
    }
    
    if ([TaskStatus.IN_PROGRESS, TaskStatus.PENDING_REVIEW].includes(task.status)) {
      return res.status(400).json({ error: '任务进行中，无法修改' });
    }
    
    if (internId) {
      const intern = await User.findOne({ id: internId, role: 'intern' });
      if (!intern) {
        return res.status(400).json({ error: '无效的实习生ID' });
      }
    }
    
    const updateData = {};
    if (title) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (priority) updateData.priority = priority;
    if (deadline !== undefined) updateData.deadline = deadline;
    if (internId) updateData.internId = internId;
    
    if (viewerMentorIds !== undefined) {
      const validViewerMentors = [];
      if (Array.isArray(viewerMentorIds)) {
        for (const mentorId of viewerMentorIds) {
          if (mentorId === req.user.id) continue;
          const mentor = await User.findOne({ id: mentorId, role: 'mentor' });
          if (mentor) {
            validViewerMentors.push(mentorId);
          }
        }
      }
      updateData.viewerMentorIds = validViewerMentors;
    }
    
    await Task.update(updateData, { where: { id: req.params.id } });
    
    const updatedTask = await Task.findByPk(req.params.id, { include: includeOptions });
    
    res.json(updatedTask);
  } catch (error) {
    console.error('更新任务错误:', error);
    res.status(500).json({ error: '更新任务失败' });
  }
});

router.delete('/:id', authenticate, requireRole(['mentor']), async (req, res) => {
  try {
    const task = await Task.findByPk(req.params.id);
    if (!task) {
      return res.status(404).json({ error: '任务不存在' });
    }
    
    if (!canEditTask(task, req.user.id, req.user.role)) {
      return res.status(403).json({ error: '无权删除此任务' });
    }
    
    if (task.status !== TaskStatus.TODO && task.status !== TaskStatus.COMPLETED && task.status !== TaskStatus.REJECTED) {
      return res.status(400).json({ error: '任务进行中，无法删除' });
    }
    
    await Task.destroy({ where: { id: req.params.id } });
    res.json({ message: '任务已删除' });
  } catch (error) {
    console.error('删除任务错误:', error);
    res.status(500).json({ error: '删除任务失败' });
  }
});

router.post('/:id/start', authenticate, requireRole(['intern']), async (req, res) => {
  try {
    const task = await Task.findByPk(req.params.id);
    if (!task) {
      return res.status(404).json({ error: '任务不存在' });
    }
    
    if (task.internId !== req.user.id) {
      return res.status(403).json({ error: '无权操作此任务' });
    }
    
    if (task.status !== TaskStatus.TODO) {
      return res.status(400).json({ error: '只能开始待开始的任务' });
    }
    
    await Task.update(
      { status: TaskStatus.IN_PROGRESS },
      { where: { id: req.params.id } }
    );
    
    const updatedTask = await Task.findByPk(req.params.id, { include: includeOptions });
    
    res.json(updatedTask);
  } catch (error) {
    console.error('开始任务错误:', error);
    res.status(500).json({ error: '开始任务失败' });
  }
});

router.post('/:id/submit', authenticate, requireRole(['intern']), async (req, res) => {
  try {
    const { submission } = req.body;
    
    if (!submission) {
      return res.status(400).json({ error: '请提交成果内容' });
    }
    
    const task = await Task.findByPk(req.params.id);
    if (!task) {
      return res.status(404).json({ error: '任务不存在' });
    }
    
    if (task.internId !== req.user.id) {
      return res.status(403).json({ error: '无权操作此任务' });
    }
    
    if (task.status !== TaskStatus.IN_PROGRESS) {
      return res.status(400).json({ error: '只能提交进行中的任务' });
    }
    
    await Task.update(
      { 
        status: TaskStatus.PENDING_REVIEW,
        submission,
        submittedAt: new Date().toISOString(),
      },
      { where: { id: req.params.id } }
    );
    
    const updatedTask = await Task.findByPk(req.params.id, { include: includeOptions });
    
    const intern = await User.findByPk(req.user.id);
    await Notification.create({
      userId: task.mentorId,
      taskId: task.id,
      type: NotificationType.TASK_SUBMITTED,
      title: '任务提交审核',
      message: `实习生 ${intern?.name || req.user.name} 提交了任务审核: ${task.title}`,
    });
    
    if (task.viewerMentorIds) {
      for (const viewerMentorId of task.viewerMentorIds) {
        await Notification.create({
          userId: viewerMentorId,
          taskId: task.id,
          type: NotificationType.TASK_SUBMITTED,
          title: '围观任务待审核',
          message: `实习生 ${intern?.name || req.user.name} 提交了任务审核: ${task.title}`,
        });
      }
    }
    
    res.json(updatedTask);
  } catch (error) {
    console.error('提交任务错误:', error);
    res.status(500).json({ error: '提交任务失败' });
  }
});

router.post('/:id/review', authenticate, requireRole(['mentor']), async (req, res) => {
  try {
    const { action, feedback } = req.body;
    
    if (!action || !['approve', 'reject'].includes(action)) {
      return res.status(400).json({ error: '无效的审核操作' });
    }
    
    if (action === 'reject' && (!feedback || feedback.length < 5)) {
      return res.status(400).json({ error: '打回任务时必须填写反馈意见（至少5个字符）' });
    }
    
    const task = await Task.findByPk(req.params.id);
    if (!task) {
      return res.status(404).json({ error: '任务不存在' });
    }
    
    if (!canEditTask(task, req.user.id, req.user.role)) {
      return res.status(403).json({ error: '无权审核此任务，只有责任导师可以审核' });
    }
    
    if (task.status !== TaskStatus.PENDING_REVIEW) {
      return res.status(400).json({ error: '只能审核待审核的任务' });
    }
    
    const newStatus = action === 'approve' ? TaskStatus.COMPLETED : TaskStatus.REJECTED;
    
    await Task.update(
      { 
        status: newStatus,
        feedback: feedback || null,
        reviewedAt: new Date().toISOString(),
      },
      { where: { id: req.params.id } }
    );
    
    const updatedTask = await Task.findByPk(req.params.id, { include: includeOptions });
    
    const mentor = await User.findByPk(req.user.id);
    const actionText = action === 'approve' ? '审核通过' : '已打回';
    await Notification.create({
      userId: task.internId,
      taskId: task.id,
      type: NotificationType.TASK_REVIEWED,
      title: `任务${actionText}`,
      message: `导师 ${mentor?.name || req.user.name} 对你的任务 \"${task.title}\" 进行了审核: ${actionText}`,
    });
    
    if (task.viewerMentorIds) {
      for (const viewerMentorId of task.viewerMentorIds) {
        await Notification.create({
          userId: viewerMentorId,
          taskId: task.id,
          type: NotificationType.TASK_REVIEWED,
          title: `围观任务${actionText}`,
          message: `任务 \"${task.title}\" 已被 ${mentor?.name || req.user.name} ${actionText}`,
        });
      }
    }
    
    res.json(updatedTask);
  } catch (error) {
    console.error('审核任务错误:', error);
    res.status(500).json({ error: '审核任务失败' });
  }
});

router.post('/:id/restart', authenticate, requireRole(['intern']), async (req, res) => {
  try {
    const task = await Task.findByPk(req.params.id);
    if (!task) {
      return res.status(404).json({ error: '任务不存在' });
    }
    
    if (task.internId !== req.user.id) {
      return res.status(403).json({ error: '无权操作此任务' });
    }
    
    if (task.status !== TaskStatus.REJECTED) {
      return res.status(400).json({ error: '只能重新开始被打回的任务' });
    }
    
    await Task.update(
      { 
        status: TaskStatus.IN_PROGRESS,
        submission: null,
        submittedAt: null,
        feedback: null,
        reviewedAt: null,
      },
      { where: { id: req.params.id } }
    );
    
    const updatedTask = await Task.findByPk(req.params.id, { include: includeOptions });
    
    res.json(updatedTask);
  } catch (error) {
    console.error('重新开始任务错误:', error);
    res.status(500).json({ error: '重新开始任务失败' });
  }
});

module.exports = router;
