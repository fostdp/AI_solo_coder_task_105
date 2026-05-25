import { useState, useEffect } from 'react';
import { Row, Col, Card, Typography, Empty, Spin, Button, Modal, Form, Input, Select, DatePicker, message, Space } from 'antd';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { taskApi, userApi } from '../../utils/api';
import StatsCard from '../../components/StatsCard';
import TaskCard from '../../components/TaskCard';
import TaskTimeline from '../../components/TaskTimeline';
import dayjs from 'dayjs';

const { Title } = Typography;
const { TextArea } = Input;
const { Option } = Select;

const MentorDashboard = () => {
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [interns, setInterns] = useState([]);
  const [filteredTasks, setFilteredTasks] = useState([]);
  const [activeFilter, setActiveFilter] = useState(null);
  
  const [modalVisible, setModalVisible] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [form] = Form.useForm();

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, tasksRes, internsRes] = await Promise.all([
        taskApi.getStats(),
        taskApi.getAll(),
        userApi.getInterns(),
      ]);
      
      setStats(statsRes.data);
      setTasks(tasksRes.data);
      setFilteredTasks(tasksRes.data);
      setInterns(internsRes.data);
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

  const handleCreateTask = async (values) => {
    setFormLoading(true);
    try {
      await taskApi.create({
        title: values.title,
        description: values.description,
        priority: values.priority,
        deadline: values.deadline ? values.deadline.toISOString() : null,
        internId: values.internId,
      });
      
      message.success('任务创建成功');
      setModalVisible(false);
      form.resetFields();
      fetchData();
    } catch (error) {
      const errorMsg = error.response?.data?.error || '创建任务失败';
      message.error(errorMsg);
    } finally {
      setFormLoading(false);
    }
  };

  const pendingReviewTasks = tasks.filter(t => t.status === 'pending_review');

  return (
    <div>
      <Row justify="space-between" align="middle" style={{ marginBottom: 24 }}>
        <Col>
          <Title level={3} style={{ margin: 0 }}>仪表盘</Title>
        </Col>
        <Col>
          <Space>
            <Button 
              icon={<ReloadOutlined />} 
              onClick={fetchData}
              loading={loading}
            >
              刷新
            </Button>
            <Button 
              type="primary" 
              icon={<PlusOutlined />}
              onClick={() => setModalVisible(true)}
            >
              新建任务
            </Button>
          </Space>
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
            <Card 
              title={
                <span>
                  待审核任务 
                  {pendingReviewTasks.length > 0 && (
                    <span style={{ 
                      background: '#ff4d4f', 
                      color: 'white', 
                      fontSize: 12, 
                      padding: '2px 8px', 
                      borderRadius: 10,
                      marginLeft: 8 
                    }}>
                      {pendingReviewTasks.length}
                    </span>
                  )}
                </span>
              }
              style={{ minHeight: 400 }}
            >
              {pendingReviewTasks.length > 0 ? (
                pendingReviewTasks.map(task => (
                  <TaskCard key={task.id} task={task} />
                ))
              ) : (
                <Empty description="暂无待审核任务" />
              )}
            </Card>
            
            <TaskTimeline 
              tasks={tasks} 
              title="任务时间线" 
            />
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

      <Modal
        title="新建任务"
        open={modalVisible}
        onCancel={() => {
          setModalVisible(false);
          form.resetFields();
        }}
        footer={null}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleCreateTask}
          className="form-container"
        >
          <Form.Item
            name="title"
            label="任务标题"
            rules={[{ required: true, message: '请输入任务标题' }]}
          >
            <Input placeholder="请输入任务标题" />
          </Form.Item>

          <Form.Item
            name="description"
            label="任务描述"
          >
            <TextArea 
              rows={4} 
              placeholder="请输入任务详细描述" 
            />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="priority"
                label="优先级"
                initialValue="medium"
              >
                <Select>
                  <Option value="low">低</Option>
                  <Option value="medium">中</Option>
                  <Option value="high">高</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="deadline"
                label="截止时间"
              >
                <DatePicker 
                  showTime 
                  style={{ width: '100%' }}
                  disabledDate={(current) => current && current < dayjs().startOf('day')}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="internId"
            label="分配给"
            rules={[{ required: true, message: '请选择实习生' }]}
          >
            <Select placeholder="请选择实习生">
              {interns.map(intern => (
                <Option key={intern.id} value={intern.id}>
                  {intern.name} ({intern.username})
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => {
                setModalVisible(false);
                form.resetFields();
              }}>
                取消
              </Button>
              <Button type="primary" htmlType="submit" loading={formLoading}>
                创建任务
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default MentorDashboard;
