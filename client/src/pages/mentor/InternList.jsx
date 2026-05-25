import { useState, useEffect } from 'react';
import { Card, Typography, Empty, Spin, Button, Tag, Row, Col, Modal, Form, Input, Select, DatePicker, message, Space } from 'antd';
import { PlusOutlined, EyeOutlined } from '@ant-design/icons';
import { userApi, taskApi } from '../../utils/api';
import TaskCard from '../../components/TaskCard';
import dayjs from 'dayjs';

const { Title } = Typography;
const { Option } = Select;

const InternList = () => {
  const [loading, setLoading] = useState(false);
  const [interns, setInterns] = useState([]);
  const [selectedIntern, setSelectedIntern] = useState(null);
  const [internTasks, setInternTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(false);
  
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [form] = Form.useForm();

  const fetchInterns = async () => {
    setLoading(true);
    try {
      const res = await userApi.getInterns();
      setInterns(res.data);
    } catch (error) {
      message.error('加载实习生列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInterns();
  }, []);

  const handleViewIntern = async (intern) => {
    setSelectedIntern(intern);
    setTasksLoading(true);
    try {
      const res = await taskApi.getAll({ internId: intern.id });
      setInternTasks(res.data);
    } catch (error) {
      message.error('加载任务列表失败');
    } finally {
      setTasksLoading(false);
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
        internId: selectedIntern.id,
      });
      
      message.success('任务创建成功');
      setCreateModalVisible(false);
      form.resetFields();
      handleViewIntern(selectedIntern);
      fetchInterns();
    } catch (error) {
      const errorMsg = error.response?.data?.error || '创建任务失败';
      message.error(errorMsg);
    } finally {
      setFormLoading(false);
    }
  };

  const getStatTag = (value, type) => {
    if (type === 'completed') {
      return <Tag color="success">{value}</Tag>;
    }
    if (type === 'inProgress' || type === 'pendingReview') {
      return <Tag color="processing">{value}</Tag>;
    }
    if (type === 'rejected') {
      return <Tag color="error">{value}</Tag>;
    }
    return <Tag>{value}</Tag>;
  };

  return (
    <div>
      <Row justify="space-between" align="middle" style={{ marginBottom: 24 }}>
        <Col>
          <Title level={3} style={{ margin: 0 }}>实习生管理</Title>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={24} md={8}>
          <Card title="实习生列表" style={{ minHeight: 600 }}>
            {loading ? (
              <div style={{ textAlign: 'center', padding: 50 }}>
                <Spin size="large" />
              </div>
            ) : interns.length > 0 ? (
              interns.map(intern => (
                <Card
                  key={intern.id}
                  className="intern-card"
                  size="small"
                  bordered
                  hoverable
                  onClick={() => handleViewIntern(intern)}
                  style={{ 
                    borderLeft: selectedIntern?.id === intern.id ? '4px solid #1890ff' : 'none'
                  }}
                >
                  <Row justify="space-between" align="middle">
                    <Col>
                      <Typography.Text strong>{intern.name}</Typography.Text>
                      <div style={{ fontSize: 12, color: '#999' }}>
                        {intern.username}
                      </div>
                    </Col>
                    <Col>
                      <Button 
                        type="text" 
                        icon={<EyeOutlined />}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewIntern(intern);
                        }}
                      />
                    </Col>
                  </Row>
                  
                  <div className="intern-stats">
                    <div className="intern-stat-item">
                      <span className="value">{getStatTag(intern.stats.total, 'total')}</span>
                      <span className="label">总任务</span>
                    </div>
                    <div className="intern-stat-item">
                      <span className="value">{getStatTag(intern.stats.completed, 'completed')}</span>
                      <span className="label">已完成</span>
                    </div>
                    <div className="intern-stat-item">
                      <span className="value">{getStatTag(intern.stats.inProgress + intern.stats.pendingReview, 'inProgress')}</span>
                      <span className="label">进行中</span>
                    </div>
                  </div>
                </Card>
              ))
            ) : (
              <Empty description="暂无实习生" />
            )}
          </Card>
        </Col>
        
        <Col xs={24} sm={24} md={16}>
          {selectedIntern ? (
            <Card 
              title={
                <Space>
                  <span>{selectedIntern.name} 的任务</span>
                  <Button 
                    type="primary" 
                    size="small" 
                    icon={<PlusOutlined />}
                    onClick={() => setCreateModalVisible(true)}
                  >
                    新建任务
                  </Button>
                </Space>
              }
              style={{ minHeight: 600 }}
            >
              {tasksLoading ? (
                <div style={{ textAlign: 'center', padding: 50 }}>
                  <Spin size="large" />
                </div>
              ) : internTasks.length > 0 ? (
                <Row gutter={[16, 16]}>
                  {internTasks.map(task => (
                    <Col xs={24} sm={24} md={12} key={task.id}>
                      <TaskCard task={task} />
                    </Col>
                  ))}
                </Row>
              ) : (
                <div style={{ textAlign: 'center', padding: 60 }}>
                  <Empty description="暂无任务">
                    <Button 
                      type="primary" 
                      icon={<PlusOutlined />}
                      onClick={() => setCreateModalVisible(true)}
                    >
                      分配第一个任务
                    </Button>
                  </Empty>
                </div>
              )}
            </Card>
          ) : (
            <Card style={{ minHeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Empty description="请选择一位实习生查看其任务" />
            </Card>
          )}
        </Col>
      </Row>

      <Modal
        title="新建任务"
        open={createModalVisible}
        onCancel={() => {
          setCreateModalVisible(false);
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
            <Input.TextArea 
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

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => {
                setCreateModalVisible(false);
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

export default InternList;
