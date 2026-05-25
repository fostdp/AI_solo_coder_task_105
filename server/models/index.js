const { readDB, writeDB } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

const TaskStatus = {
  TODO: 'todo',
  IN_PROGRESS: 'in_progress',
  PENDING_REVIEW: 'pending_review',
  COMPLETED: 'completed',
  REJECTED: 'rejected',
};

const RatingDimensions = {
  QUALITY: 'quality',
  EFFICIENCY: 'efficiency',
  LEARNING: 'learning',
  COMMUNICATION: 'communication',
  INITIATIVE: 'initiative',
};

const RatingDimensionNames = {
  [RatingDimensions.QUALITY]: '完成质量',
  [RatingDimensions.EFFICIENCY]: '完成效率',
  [RatingDimensions.LEARNING]: '学习能力',
  [RatingDimensions.COMMUNICATION]: '沟通协作',
  [RatingDimensions.INITIATIVE]: '主动性',
};

const ReportStatus = {
  DRAFT: 'draft',
  SUBMITTED: 'submitted',
  REVIEWED: 'reviewed',
};

const User = {
  async findAll(where = {}) {
    const data = readDB();
    let users = [...data.users];
    
    if (where.role) {
      users = users.filter(u => u.role === where.role);
    }
    
    return users.map(u => {
      const { password, ...userWithoutPassword } = u;
      return userWithoutPassword;
    });
  },
  
  async findOne(where = {}) {
    const data = readDB();
    const user = data.users.find(u => {
      if (where.id && u.id !== where.id) return false;
      if (where.username && u.username !== where.username) return false;
      if (where.role && u.role !== where.role) return false;
      return true;
    });
    
    return user || null;
  },
  
  async findByPk(id) {
    return await this.findOne({ id });
  },
  
  async create(data) {
    const db = readDB();
    const newUser = {
      id: uuidv4(),
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    db.users.push(newUser);
    await writeDB(db);
    
    return newUser;
  },
  
  async count(where = {}) {
    const users = await this.findAll(where);
    return users.length;
  },
};

const Task = {
  async findAll(where = {}, include = []) {
    const data = readDB();
    let tasks = [...data.tasks];
    
    if (where.mentorId) {
      tasks = tasks.filter(t => t.mentorId === where.mentorId);
    }
    if (where.internId) {
      tasks = tasks.filter(t => t.internId === where.internId);
    }
    if (where.status) {
      tasks = tasks.filter(t => t.status === where.status);
    }
    
    if (include.length > 0) {
      tasks = tasks.map(task => {
        const taskClone = { ...task };
        
        if (include.some(i => i.as === 'mentor')) {
          const mentor = data.users.find(u => u.id === task.mentorId);
          if (mentor) {
            const { password, ...mentorWithoutPassword } = mentor;
            taskClone.mentor = mentorWithoutPassword;
          }
        }
        
        if (include.some(i => i.as === 'intern')) {
          const intern = data.users.find(u => u.id === task.internId);
          if (intern) {
            const { password, ...internWithoutPassword } = intern;
            taskClone.intern = internWithoutPassword;
          }
        }
        
        return taskClone;
      });
    }
    
    return tasks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },
  
  async findByPk(id, options = {}) {
    const data = readDB();
    const task = data.tasks.find(t => t.id === id);
    
    if (!task) return null;
    
    const taskClone = { ...task };
    
    if (options.include) {
      if (options.include.some(i => i.as === 'mentor')) {
        const mentor = data.users.find(u => u.id === task.mentorId);
        if (mentor) {
          const { password, ...mentorWithoutPassword } = mentor;
          taskClone.mentor = mentorWithoutPassword;
        }
      }
      
      if (options.include.some(i => i.as === 'intern')) {
        const intern = data.users.find(u => u.id === task.internId);
        if (intern) {
          const { password, ...internWithoutPassword } = intern;
          taskClone.intern = internWithoutPassword;
        }
      }
    }
    
    return taskClone;
  },
  
  async create(data) {
    const db = readDB();
    const newTask = {
      id: uuidv4(),
      status: TaskStatus.TODO,
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    db.tasks.push(newTask);
    await writeDB(db);
    
    return newTask;
  },
  
  async update(data, where = {}) {
    const db = readDB();
    const taskIndex = db.tasks.findIndex(t => t.id === where.where.id);
    
    if (taskIndex === -1) return [0];
    
    db.tasks[taskIndex] = {
      ...db.tasks[taskIndex],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    
    await writeDB(db);
    
    return [1];
  },
  
  async destroy(where = {}) {
    const db = readDB();
    const taskIndex = db.tasks.findIndex(t => t.id === where.where.id);
    
    if (taskIndex === -1) return 0;
    
    db.tasks.splice(taskIndex, 1);
    await writeDB(db);
    
    return 1;
  },
  
  async count(where = {}) {
    const tasks = await this.findAll(where);
    return tasks.length;
  },
};

const UserWithRelations = {
  ...User,
  
  async findAllWithStats(where = {}) {
    const users = await User.findAll(where);
    const allTasks = await Task.findAll();
    
    return users.map(user => {
      const userTasks = allTasks.filter(t => t.internId === user.id);
      
      return {
        ...user,
        stats: {
          total: userTasks.length,
          completed: userTasks.filter(t => t.status === TaskStatus.COMPLETED).length,
          inProgress: userTasks.filter(t => t.status === TaskStatus.IN_PROGRESS).length,
          pendingReview: userTasks.filter(t => t.status === TaskStatus.PENDING_REVIEW).length,
          todo: userTasks.filter(t => t.status === TaskStatus.TODO).length,
          rejected: userTasks.filter(t => t.status === TaskStatus.REJECTED).length,
        },
        receivedTasks: userTasks,
      };
    });
  },
};

const NotificationType = {
  TASK_SUBMITTED: 'task_submitted',
  TASK_REVIEWED: 'task_reviewed',
  TASK_OVERDUE: 'task_overdue',
  TASK_ASSIGNED: 'task_assigned',
};

const Notification = {
  async create(data) {
    const db = readDB();
    const notification = {
      id: uuidv4(),
      ...data,
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    
    if (!db.notifications) {
      db.notifications = [];
    }
    
    db.notifications.push(notification);
    await writeDB(db);
    
    return notification;
  },
  
  async findByUserId(userId) {
    const db = readDB();
    if (!db.notifications) return [];
    
    return db.notifications
      .filter(n => n.userId === userId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },
  
  async countUnread(userId) {
    const notifications = await this.findByUserId(userId);
    return notifications.filter(n => !n.isRead).length;
  },
  
  async markAsRead(notificationId) {
    const db = readDB();
    if (!db.notifications) return null;
    
    const index = db.notifications.findIndex(n => n.id === notificationId);
    if (index === -1) return null;
    
    db.notifications[index].isRead = true;
    await writeDB(db);
    
    return db.notifications[index];
  },
  
  async markAllAsRead(userId) {
    const db = readDB();
    if (!db.notifications) return 0;
    
    let count = 0;
    db.notifications.forEach(n => {
      if (n.userId === userId && !n.isRead) {
        n.isRead = true;
        count++;
      }
    });
    
    await writeDB(db);
    return count;
  },
};

const TaskRating = {
  async create(data) {
    const db = readDB();
    const rating = {
      id: uuidv4(),
      ...data,
      createdAt: new Date().toISOString(),
    };
    
    if (!db.taskRatings) {
      db.taskRatings = [];
    }
    
    db.taskRatings.push(rating);
    await writeDB(db);
    
    return rating;
  },
  
  async findByTaskId(taskId) {
    const db = readDB();
    if (!db.taskRatings) return [];
    
    return db.taskRatings.filter(r => r.taskId === taskId);
  },
  
  async findByInternId(internId) {
    const db = readDB();
    if (!db.taskRatings) return [];
    
    return db.taskRatings.filter(r => r.internId === internId);
  },
  
  async findByPk(id) {
    const db = readDB();
    if (!db.taskRatings) return null;
    
    return db.taskRatings.find(r => r.id === id) || null;
  },
  
  async calculateAvgScores(internId) {
    const ratings = await this.findByInternId(internId);
    if (ratings.length === 0) {
      return {
        overall: 0,
        dimensions: {},
        totalTasks: 0,
      };
    }
    
    const dimensionScores = {};
    const dimensionCounts = {};
    
    Object.values(RatingDimensions).forEach(dim => {
      dimensionScores[dim] = 0;
      dimensionCounts[dim] = 0;
    });
    
    let totalScore = 0;
    let totalCount = 0;
    
    ratings.forEach(rating => {
      if (rating.scores) {
        Object.entries(rating.scores).forEach(([dim, score]) => {
          if (dimensionScores[dim] !== undefined && score > 0) {
            dimensionScores[dim] += score;
            dimensionCounts[dim] += 1;
            totalScore += score;
            totalCount += 1;
          }
        });
      }
    });
    
    const result = {
      overall: totalCount > 0 ? Math.round(totalScore / totalCount * 10) / 10 : 0,
      dimensions: {},
      totalTasks: ratings.length,
    };
    
    Object.entries(dimensionScores).forEach(([dim, score]) => {
      if (dimensionCounts[dim] > 0) {
        result.dimensions[dim] = Math.round(score / dimensionCounts[dim] * 10) / 10;
      }
    });
    
    return result;
  },
};

const WeeklyReport = {
  async create(data) {
    const db = readDB();
    const report = {
      id: uuidv4(),
      status: ReportStatus.DRAFT,
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    if (!db.weeklyReports) {
      db.weeklyReports = [];
    }
    
    db.weeklyReports.push(report);
    await writeDB(db);
    
    return report;
  },
  
  async findAll(where = {}) {
    const db = readDB();
    if (!db.weeklyReports) return [];
    
    let reports = [...db.weeklyReports];
    
    if (where.internId) {
      reports = reports.filter(r => r.internId === where.internId);
    }
    if (where.mentorId) {
      reports = reports.filter(r => r.mentorId === where.mentorId);
    }
    if (where.weekNumber) {
      reports = reports.filter(r => r.weekNumber === where.weekNumber);
    }
    if (where.year) {
      reports = reports.filter(r => r.year === where.year);
    }
    
    return reports.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },
  
  async findByPk(id) {
    const db = readDB();
    if (!db.weeklyReports) return null;
    
    return db.weeklyReports.find(r => r.id === id) || null;
  },
  
  async findByWeek(internId, year, weekNumber) {
    const reports = await this.findAll({ internId, year, weekNumber });
    return reports.length > 0 ? reports[0] : null;
  },
  
  async update(id, data) {
    const db = readDB();
    if (!db.weeklyReports) return null;
    
    const index = db.weeklyReports.findIndex(r => r.id === id);
    if (index === -1) return null;
    
    db.weeklyReports[index] = {
      ...db.weeklyReports[index],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    
    await writeDB(db);
    return db.weeklyReports[index];
  },
};

const InternEvaluation = {
  async create(data) {
    const db = readDB();
    const evaluation = {
      id: uuidv4(),
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    if (!db.internEvaluations) {
      db.internEvaluations = [];
    }
    
    db.internEvaluations.push(evaluation);
    await writeDB(db);
    
    return evaluation;
  },
  
  async findAll(where = {}) {
    const db = readDB();
    if (!db.internEvaluations) return [];
    
    let evaluations = [...db.internEvaluations];
    
    if (where.internId) {
      evaluations = evaluations.filter(e => e.internId === where.internId);
    }
    if (where.mentorId) {
      evaluations = evaluations.filter(e => e.mentorId === where.mentorId);
    }
    
    return evaluations.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },
  
  async findByPk(id) {
    const db = readDB();
    if (!db.internEvaluations) return null;
    
    return db.internEvaluations.find(e => e.id === id) || null;
  },
  
  async findByInternId(internId) {
    const evaluations = await this.findAll({ internId });
    return evaluations.length > 0 ? evaluations[0] : null;
  },
};

module.exports = {
  User,
  UserWithRelations,
  Task,
  TaskStatus,
  Notification,
  NotificationType,
  TaskRating,
  RatingDimensions,
  RatingDimensionNames,
  WeeklyReport,
  ReportStatus,
  InternEvaluation,
};
