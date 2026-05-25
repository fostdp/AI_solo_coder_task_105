import { useState, useEffect } from 'react';
import { Card, Typography, Empty, Spin, Button, Select, Input, Space, Row, Col, message } from 'antd';
import { ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import { taskApi } from '../../utils/api';
import TaskCard from '../../components/TaskCard';

const { Title } = Typography;
const { Option } = Select;

const InternTaskList = () => {
  const [loading, setLoading] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [filteredTasks, setFilteredTasks] = useState([]);
  
  const [statusFilter, setStatusFilter] = useState(null);
  const [keyword, setKeyword] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await taskApi.getAll();
      setTasks(res.data);
      setFilteredTasks(res.data);
    } catch (error) {
      message.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    let result = [...tasks];
    
    if (statusFilter) {
      result = result.filter(t => t.status === statusFilter);
    }
    
    if (keyword) {
      const lowerKeyword = keyword.toLowerCase();
      result = result.filter(t => 
        t.title.toLowerCase().includes(lowerKeyword) ||
        (t.description && t.description.toLowerCase().includes(lowerKeyword))
      );
    }
    
    setFilteredTasks(result);
  }, [statusFilter, keyword, tasks]);

  const getTaskActions = (task) => {
    const actions = [];
    
    if (task.status === 'todo') {
      actions.push({
        key: 'start',
        label: '开始任务',
        type: 'primary',
        onClick: async () => {
          try {
            await taskApi.start(task.id);
            message.success('任务已开始');
            fetchData();
          } catch (error) {
            const errorMsg = error.response?.data?.error || '操作失败';
            message.error(errorMsg);
          }
        },
      });
    }
    
    if (task.status === 'rejected') {
      actions.push({
        key: 'restart',
        label: '重新开始',
        type: 'primary',
        onClick: async () => {
          try {
            await taskApi.restart(task.id);
            message.success('任务已重新开始');
            fetchData();
          } catch (error) {
            const errorMsg = error.response?.data?.error || '操作失败';
            message.error(errorMsg);
          }
        },
      });
    }
    
    return actions.length > 0 ? (task) => actions : null;
  };

  return (
    <div>
      <Row justify="space-between" align="middle" style={{ marginBottom: 24 }}>
        <Col>
          <Title level={3} style={{ margin: 0 }}>我的任务</Title>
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

      <Card className="filter-section">
        <Row gutter={[16, 16]} align="middle">
          <Col>
            <Input
              prefix={<SearchOutlined />}
              placeholder="搜索任务标题或描述"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              style={{ width: 250 }}
              allowClear
            />
          </Col>
          <Col>
            <Select
              placeholder="状态筛选"
              value={statusFilter}
              onChange={setStatusFilter}
              style={{ width: 150 }}
              allowClear
            >
              <Option value="todo">待开始</Option>
              <Option value="in_progress">进行中</Option>
              <Option value="pending_review">待审核</Option>
              <Option value="completed">已完成</Option>
              <Option value="rejected">已打回</Option>
            </Select>
          </Col>
        </Row>
      </Card>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 50 }}>
          <Spin size="large" />
        </div>
      ) : filteredTasks.length > 0 ? (
        <Row gutter={[16, 16]}>
          {filteredTasks.map(task => (
            <Col xs={24} sm={24} md={12} lg={8} key={task.id}>
              <TaskCard 
                task={task} 
                onAction={getTaskActions(task)}
              />
            </Col>
          ))}
        </Row>
      ) : (
        <Empty description="暂无任务" />
      )}
    </div>
  );
};

export default InternTaskList;
