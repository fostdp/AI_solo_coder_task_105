const express = require('express');
const { 
  WeeklyReport, 
  Task, 
  TaskStatus, 
  User, 
  TaskRating,
  ReportStatus 
} = require('../models');
const { authenticate, requireMentor, requireIntern } = require('../middleware/auth');

const router = express.Router();

const getWeekNumber = (date) => {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
};

const getWeekDateRange = (year, weekNumber) => {
  const d = new Date(Date.UTC(year, 0, 1 + (weekNumber - 1) * 7));
  const day = d.getUTCDay();
  const start = new Date(d);
  if (day === 0) {
    start.setUTCDate(d.getUTCDate() - 6);
  } else {
    start.setUTCDate(d.getUTCDate() - day + 1);
  }
  const end = new Date(start);
  end.setUTCDate(start.getUTCDate() + 6);
  
  return { start, end };
};

const isDateInWeek = (dateStr, weekStart, weekEnd) => {
  const date = new Date(dateStr);
  return date >= weekStart && date <= weekEnd;
};

router.get('/generate', authenticate, requireMentor, async (req, res) => {
  try {
    const { internId } = req.query;
    
    if (!internId) {
      return res.status(400).json({ error: '缺少实习生ID' });
    }
    
    const intern = await User.findByPk(internId);
    if (!intern || intern.role !== 'intern') {
      return res.status(404).json({ error: '实习生不存在' });
    }
    
    const now = new Date();
    const year = now.getFullYear();
    const weekNumber = getWeekNumber(now);
    
    const existingReport = await WeeklyReport.findByWeek(internId, year, weekNumber);
    if (existingReport) {
      return res.json(existingReport);
    }
    
    const { start, end } = getWeekDateRange(year, weekNumber);
    
    const allTasks = await Task.findAll({ internId });
    
    const weeklyTasks = allTasks.filter(task => {
      if (task.createdAt && isDateInWeek(task.createdAt, start, end)) {
        return true;
      }
      if (task.completedAt && isDateInWeek(task.completedAt, start, end)) {
        return true;
      }
      if (task.status !== TaskStatus.COMPLETED && task.status !== TaskStatus.TODO) {
        return true;
      }
      return false;
    });
    
    const completedTasks = weeklyTasks.filter(t => 
      t.status === TaskStatus.COMPLETED && t.completedAt && isDateInWeek(t.completedAt, start, end)
    );
    
    const inProgressTasks = weeklyTasks.filter(t => 
      t.status === TaskStatus.IN_PROGRESS || t.status === TaskStatus.PENDING_REVIEW
    );
    
    const newTasks = weeklyTasks.filter(t => 
      t.createdAt && isDateInWeek(t.createdAt, start, end)
    );
    
    const overdueTasks = weeklyTasks.filter(t => {
      if (t.deadline && t.status !== TaskStatus.COMPLETED) {
        return new Date(t.deadline) < now;
      }
      return false;
    });
    
    const ratings = await TaskRating.findByInternId(internId);
    const weeklyRatings = ratings.filter(r => 
      r.createdAt && isDateInWeek(r.createdAt, start, end)
    );
    
    let avgScore = 0;
    if (weeklyRatings.length > 0) {
      let total = 0;
      let count = 0;
      weeklyRatings.forEach(r => {
        if (r.scores) {
          Object.values(r.scores).forEach(s => {
            if (s > 0) {
              total += s;
              count++;
            }
          });
        }
      });
      avgScore = count > 0 ? Math.round(total / count * 10) / 10 : 0;
    }
    
    const reportContent = {
      summary: `本周 ${intern.name} 共完成 ${completedTasks.length} 个任务，进行中 ${inProgressTasks.length} 个任务，新分配 ${newTasks.length} 个任务。`,
      completedTasks: completedTasks.map(t => ({
        id: t.id,
        title: t.title,
        completedAt: t.completedAt,
        feedback: t.feedback,
      })),
      inProgressTasks: inProgressTasks.map(t => ({
        id: t.id,
        title: t.title,
        status: t.status,
        deadline: t.deadline,
      })),
      newTasks: newTasks.map(t => ({
        id: t.id,
        title: t.title,
        deadline: t.deadline,
      })),
      overdueTasks: overdueTasks.map(t => ({
        id: t.id,
        title: t.title,
        deadline: t.deadline,
      })),
      avgScore,
      ratedTasks: weeklyRatings.length,
      plan: [
        '继续推进进行中的任务',
        '及时处理逾期任务',
        '下周计划：根据导师安排调整'
      ],
    };
    
    const mentor = await User.findByPk(req.user.id);
    
    const report = await WeeklyReport.create({
      internId,
      mentorId: req.user.id,
      mentorName: mentor?.name,
      internName: intern.name,
      year,
      weekNumber,
      weekStart: start.toISOString(),
      weekEnd: end.toISOString(),
      content: reportContent,
      internComment: '',
      mentorComment: '',
    });
    
    res.json(report);
  } catch (error) {
    console.error('生成周报错误:', error);
    res.status(500).json({ error: '生成周报失败' });
  }
});

router.get('/', authenticate, async (req, res) => {
  try {
    const where = {};
    
    if (req.user.role === 'mentor') {
      where.mentorId = req.user.id;
    } else {
      where.internId = req.user.id;
    }
    
    if (req.query.internId) {
      where.internId = req.query.internId;
    }
    
    const reports = await WeeklyReport.findAll(where);
    
    res.json(reports);
  } catch (error) {
    console.error('获取周报列表错误:', error);
    res.status(500).json({ error: '获取周报列表失败' });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const report = await WeeklyReport.findByPk(req.params.id);
    
    if (!report) {
      return res.status(404).json({ error: '周报不存在' });
    }
    
    if (req.user.role === 'intern' && report.internId !== req.user.id) {
      return res.status(403).json({ error: '无权查看此周报' });
    }
    
    if (req.user.role === 'mentor' && report.mentorId !== req.user.id) {
      return res.status(403).json({ error: '无权查看此周报' });
    }
    
    res.json(report);
  } catch (error) {
    console.error('获取周报详情错误:', error);
    res.status(500).json({ error: '获取周报详情失败' });
  }
});

router.put('/:id/intern-comment', authenticate, requireIntern, async (req, res) => {
  try {
    const { comment } = req.body;
    const report = await WeeklyReport.findByPk(req.params.id);
    
    if (!report) {
      return res.status(404).json({ error: '周报不存在' });
    }
    
    if (report.internId !== req.user.id) {
      return res.status(403).json({ error: '无权修改此周报' });
    }
    
    const updated = await WeeklyReport.update(report.id, {
      internComment: comment || '',
      status: ReportStatus.SUBMITTED,
    });
    
    res.json(updated);
  } catch (error) {
    console.error('提交周报评论错误:', error);
    res.status(500).json({ error: '提交周报评论失败' });
  }
});

router.put('/:id/mentor-comment', authenticate, requireMentor, async (req, res) => {
  try {
    const { comment } = req.body;
    const report = await WeeklyReport.findByPk(req.params.id);
    
    if (!report) {
      return res.status(404).json({ error: '周报不存在' });
    }
    
    if (report.mentorId !== req.user.id) {
      return res.status(403).json({ error: '无权修改此周报' });
    }
    
    const updated = await WeeklyReport.update(report.id, {
      mentorComment: comment || '',
      status: ReportStatus.REVIEWED,
    });
    
    res.json(updated);
  } catch (error) {
    console.error('提交导师评论错误:', error);
    res.status(500).json({ error: '提交导师评论失败' });
  }
});

module.exports = router;
