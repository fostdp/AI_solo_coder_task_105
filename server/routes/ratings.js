const express = require('express');
const { 
  TaskRating, 
  Task, 
  TaskStatus,
  User,
  RatingDimensions,
  RatingDimensionNames,
  InternEvaluation,
} = require('../models');
const { authenticate, requireMentor } = require('../middleware/auth');

const router = express.Router();

router.get('/dimensions', authenticate, (req, res) => {
  res.json({
    dimensions: Object.values(RatingDimensions),
    names: RatingDimensionNames,
  });
});

router.post('/task/:taskId', authenticate, requireMentor, async (req, res) => {
  try {
    const { taskId } = req.params;
    const { scores, comment } = req.body;
    
    const task = await Task.findByPk(taskId);
    
    if (!task) {
      return res.status(404).json({ error: '任务不存在' });
    }
    
    if (task.mentorId !== req.user.id) {
      return res.status(403).json({ error: '不是您负责的任务，无法评分' });
    }
    
    if (task.status !== TaskStatus.COMPLETED) {
      return res.status(400).json({ error: '只能对已完成的任务评分' });
    }
    
    if (!scores || Object.keys(scores).length === 0) {
      return res.status(400).json({ error: '请至少填写一个评分维度' });
    }
    
    const validDimensions = Object.values(RatingDimensions);
    for (const [dim, score] of Object.entries(scores)) {
      if (!validDimensions.includes(dim)) {
        return res.status(400).json({ error: `无效的评分维度: ${dim}` });
      }
      if (score < 1 || score > 5) {
        return res.status(400).json({ error: `评分必须在 1-5 之间: ${dim}` });
      }
    }
    
    const existingRatings = await TaskRating.findByTaskId(taskId);
    if (existingRatings.length > 0) {
      return res.status(400).json({ error: '该任务已评分，不可重复评分' });
    }
    
    const mentor = await User.findByPk(req.user.id);
    
    const rating = await TaskRating.create({
      taskId,
      internId: task.internId,
      mentorId: req.user.id,
      mentorName: mentor?.name,
      scores,
      comment: comment || '',
    });
    
    res.json(rating);
  } catch (error) {
    console.error('创建任务评分错误:', error);
    res.status(500).json({ error: '创建任务评分失败' });
  }
});

router.get('/task/:taskId', authenticate, async (req, res) => {
  try {
    const { taskId } = req.params;
    const ratings = await TaskRating.findByTaskId(taskId);
    
    res.json(ratings);
  } catch (error) {
    console.error('获取任务评分错误:', error);
    res.status(500).json({ error: '获取任务评分失败' });
  }
});

router.get('/intern/:internId', authenticate, async (req, res) => {
  try {
    const { internId } = req.params;
    const ratings = await TaskRating.findByInternId(internId);
    
    res.json(ratings);
  } catch (error) {
    console.error('获取实习生评分错误:', error);
    res.status(500).json({ error: '获取实习生评分失败' });
  }
});

router.get('/stats/intern/:internId', authenticate, async (req, res) => {
  try {
    const { internId } = req.params;
    
    const intern = await User.findByPk(internId);
    if (!intern || intern.role !== 'intern') {
      return res.status(404).json({ error: '实习生不存在' });
    }
    
    const stats = await TaskRating.calculateAvgScores(internId);
    
    const dimensionLabels = {};
    Object.entries(RatingDimensionNames).forEach(([key, value]) => {
      dimensionLabels[key] = value;
    });
    
    res.json({
      intern: { id: intern.id, name: intern.name },
      stats,
      dimensionLabels,
    });
  } catch (error) {
    console.error('获取实习生评分统计错误:', error);
    res.status(500).json({ error: '获取实习生评分统计失败' });
  }
});

router.post('/evaluation', authenticate, requireMentor, async (req, res) => {
  try {
    const { internId, overallComment, recommendedScore } = req.body;
    
    if (!internId) {
      return res.status(400).json({ error: '缺少实习生ID' });
    }
    
    const intern = await User.findByPk(internId);
    if (!intern || intern.role !== 'intern') {
      return res.status(404).json({ error: '实习生不存在' });
    }
    
    const existingEvaluation = await InternEvaluation.findByInternId(internId);
    if (existingEvaluation) {
      return res.status(400).json({ error: '该实习生已有综合评价' });
    }
    
    const ratingStats = await TaskRating.calculateAvgScores(internId);
    
    const mentor = await User.findByPk(req.user.id);
    
    const finalScore = recommendedScore || ratingStats.overall;
    
    const radarData = [];
    Object.entries(RatingDimensionNames).forEach(([dim, label]) => {
      radarData.push({
        dimension: dim,
        label,
        score: ratingStats.dimensions[dim] || 0,
      });
    });
    
    const evaluation = await InternEvaluation.create({
      internId,
      internName: intern.name,
      mentorId: req.user.id,
      mentorName: mentor?.name,
      radarData,
      overallScore: finalScore,
      taskRatingStats: ratingStats,
      overallComment: overallComment || '',
    });
    
    res.json(evaluation);
  } catch (error) {
    console.error('创建综合评价错误:', error);
    res.status(500).json({ error: '创建综合评价失败' });
  }
});

router.get('/evaluation/intern/:internId', authenticate, async (req, res) => {
  try {
    const { internId } = req.params;
    const evaluation = await InternEvaluation.findByInternId(internId);
    
    if (!evaluation) {
      return res.status(404).json({ error: '综合评价不存在' });
    }
    
    res.json(evaluation);
  } catch (error) {
    console.error('获取综合评价错误:', error);
    res.status(500).json({ error: '获取综合评价失败' });
  }
});

module.exports = router;
