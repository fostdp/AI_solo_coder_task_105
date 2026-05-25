import { useState, useEffect } from 'react';
import { Row, Col, Card, Typography, Empty, Spin, Button, Progress, message } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import { taskApi } from '../../utils/api';
import StatsCard from '../../components/StatsCard';
import TaskCard from '../../components/TaskCard';
import TaskTimeline from '../../components/TaskTimeline';

const { Title } = Typography;

const InternDashboard = () => {
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [filteredTasks, setFilteredTasks] = useState([]);
  const [activeFilter, setActiveFilter] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, tasksRes] = await Promise.all([
        taskApi.getStats(),
        taskApi.getAll(),
      ]);
      
      setStats(statsRes.data);
      setTasks(tasksRes.data);
      setFilteredTasks(tasksRes.data);
    } catch (error) {
      message.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleFilterClick = (status) => {
    if (activeFilter === status) {
      setActiveFilter(null);
      setFilteredTasks(tasks);
    } else {
      setActiveFilter(status);
      setFilteredTasks(tasks.filter(t => t.status === status));
    }
  };

  const getInProgressTasks = () => {
    return tasks.filter(t => t.status === 'in_progress');
  };

  const getTodoTasks = () => {
    return tasks.filter(t => t.status === 'todo');
  };

  return (
    <div>
      <Row justify="space-between" align="middle" style={{ marginBottom: 24 }}>
        <Col>
          <Title level={3} style={{ margin: 0 }}>仪表盘</Title>
        </Col>
        <Col>
          <Button 
            icon={<ReloadOutlined />} 
            onClick={fetchData}
            loading={loading}
          >
            刷新
          </Button>
        </Col>
      </Row>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 50 }}>
          <Spin size="large" />
        </div>
      ) : (
        <>
          <StatsCard stats={stats} onClick={handleFilterClick} />
          
          <div className="dashboard-content">
            <Card title="任务完成进度" className="progress-container">
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <Progress
                  type="circle"
                  percent={stats?.completionRate || 0}
                  width={150}
                  format={(percent) => `${percent}%`}
                />
                <div style={{ marginTop: 20 }}>
                  <Typography.Text strong style={{ fontSize: 24 }}>
                    {stats?.completed || 0}
                  </Typography.Text>
                  <Typography.Text style={{ color: '#999', marginLeft: 8 }}>
                    / {stats?.total || 0} 任务完成
                  </Typography.Text>
                </div>
              </div>
              
              <Row gutter={[16, 16]} style={{ marginTop: 20 }}>
                <Col span={8}>
                  <Progress
                    percent={stats?.total > 0 ? Math.round((stats.todo / stats.total) * 100) : 0}
                    strokeColor="#8c8c8c"
                    format={() => `${stats?.todo || 0} 待开始`}
                  />
                </Col>
                <Col span={8}>
                  <Progress
                    percent={stats?.total > 0 ? Math.round(((stats.in_progress + stats.pending_review) / stats.total) * 100) : 0}
                    strokeColor="#1890ff"
                    format={() => `${(stats?.in_progress || 0) + (stats?.pending_review || 0)} 进行中`}
                  />
                </Col>
                <Col span={8}>
                  <Progress
                    percent={stats?.completionRate || 0}
                    strokeColor="#52c41a"
                    format={() => `${stats?.completed || 0} 已完成`}
                  />
                </Col>
              </Row>
            </Card>
            
            <TaskTimeline 
              tasks={tasks} 
              title="我的任务时间线" 
            />
          </div>
          
          <div className="dashboard-content" style={{ marginTop: 24 }}>
            <Card title="待开始任务">
              {getTodoTasks().length > 0 ? (
                getTodoTasks().map(task => (
                  <TaskCard key={task.id} task={task} />
                ))
              ) : (
                <Empty description="暂无待开始任务" />
              )}
            </Card>
            
            <Card title="进行中的任务">
              {getInProgressTasks().length > 0 ? (
                getInProgressTasks().map(task => (
                  <TaskCard key={task.id} task={task} />
                ))
              ) : (
                <Empty description="暂无进行中的任务" />
              )}
            </Card>
          </div>
          
          {activeFilter && (
            <Card 
              title={`${activeFilter === 'todo' ? '待开始' : activeFilter === 'in_progress' ? '进行中' : activeFilter === 'pending_review' ? '待审核' : activeFilter === 'completed' ? '已完成' : '已打回'}任务`}
              style={{ marginTop: 24 }}
            >
              {filteredTasks.length > 0 ? (
                <Row gutter={[16, 16]}>
                  {filteredTasks.map(task => (
                    <Col xs={24} sm={24} md={12} lg={8} key={task.id}>
                      <TaskCard task={task} />
                    </Col>
                  ))}
                </Row>
              ) : (
                <Empty description="暂无任务" />
              )}
            </Card>
          )}
        </>
      )}
    </div>
  );
};

export default InternDashboard;
