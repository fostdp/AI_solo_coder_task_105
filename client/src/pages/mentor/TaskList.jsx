import { useState, useEffect } from 'react';
import { Card, Typography, Empty, Spin, Button, Select, DatePicker, Input, Space, Row, Col, Tag, message, Popconfirm, Modal, Form, Input as AntInput, DatePicker as AntDatePicker, Select as AntSelect } from 'antd';
import { PlusOutlined, ReloadOutlined, SearchOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { taskApi, userApi } from '../../utils/api';
import TaskCard from '../../components/TaskCard';
import dayjs from 'dayjs';

const { Title } = Typography;
const { RangePicker } = DatePicker;
const { Option } = Select;
const { TextArea: AntTextArea } = AntInput;

const TaskList = () => {
  const [loading, setLoading] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [interns, setInterns] = useState([]);
  const [filteredTasks, setFilteredTasks] = useState([]);
  
  const [statusFilter, setStatusFilter] = useState(null);
  const [internFilter, setInternFilter] = useState(null);
  const [keyword, setKeyword] = useState('');
  
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [form] = Form.useForm();

  const fetchData = async () => {
    setLoading(true);
    try {
      const [tasksRes, internsRes] = await Promise.all([
        taskApi.getAll(),
        userApi.getInterns(),
      ]);
      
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

  useEffect(() => {
    let result = [...tasks];
    
    if (statusFilter) {
      result = result.filter(t => t.status === statusFilter);
    }
    
    if (internFilter) {
      result = result.filter(t => t.internId === internFilter);
    }
    
    if (keyword) {
      const lowerKeyword = keyword.toLowerCase();
      result = result.filter(t => 
        t.title.toLowerCase().includes(lowerKeyword) ||
        (t.description && t.description.toLowerCase().includes(lowerKeyword))
      );
    }
    
    setFilteredTasks(result);
  }, [statusFilter, internFilter, keyword, tasks]);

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
      setCreateModalVisible(false);
      form.resetFields();
      fetchData();
    } catch (error) {
      const errorMsg = error.response?.data?.error || '创建任务失败';
      message.error(errorMsg);
    } finally {
      setFormLoading(false);
    }
  };

  const handleEditTask = async (values) => {
    setFormLoading(true);
    try {
      await taskApi.update(editingTask.id, {
        title: values.title,
        description: values.description,
        priority: values.priority,
        deadline: values.deadline ? values.deadline.toISOString() : null,
        internId: values.internId,
      });
      
      message.success('任务更新成功');
      setEditModalVisible(false);
      setEditingTask(null);
      form.resetFields();
      fetchData();
    } catch (error) {
      const errorMsg = error.response?.data?.error || '更新任务失败';
      message.error(errorMsg);
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteTask = async (task) => {
    try {
      await taskApi.delete(task.id);
      message.success('任务已删除');
      fetchData();
    } catch (error) {
      const errorMsg = error.response?.data?.error || '删除任务失败';
      message.error(errorMsg);
    }
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    form.setFieldsValue({
      title: task.title,
      description: task.description,
      priority: task.priority,
      deadline: task.deadline ? dayjs(task.deadline) : null,
      internId: task.internId,
    });
    setEditModalVisible(true);
  };

  const getTaskActions = (task) => {
    const actions = [];
    
    if (task.status === 'todo' || task.status === 'completed' || task.status === 'rejected') {
      actions.push({
        key: 'edit',
        label: '编辑',
        icon: <EditOutlined />,
        onClick: () => openEditModal(task),
      });
    }
    
    if (task.status === 'todo' || task.status === 'completed' || task.status === 'rejected') {
      actions.push({
        key: 'delete',
        label: '删除',
        danger: true,
        onClick: () => handleDeleteTask(task),
      });
    }
    
    return actions.length > 0 ? (task) => actions : null;
  };

  return (
    <div>
      <Row justify="space-between" align="middle" style={{ marginBottom: 24 }}>
        <Col>
          <Title level={3} style={{ margin: 0 }}>任务管理</Title>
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
              onClick={() => setCreateModalVisible(true)}
            >
              新建任务
            </Button>
          </Space>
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
          <Col>
            <Select
              placeholder="实习生筛选"
              value={internFilter}
              onChange={setInternFilter}
              style={{ width: 180 }}
              allowClear
            >
              {interns.map(intern => (
                <Option key={intern.id} value={intern.id}>
                  {intern.name}
                </Option>
              ))}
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
            <AntInput placeholder="请输入任务标题" />
          </Form.Item>

          <Form.Item
            name="description"
            label="任务描述"
          >
            <AntTextArea 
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
                <AntSelect>
                  <Option value="low">低</Option>
                  <Option value="medium">中</Option>
                  <Option value="high">高</Option>
                </AntSelect>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="deadline"
                label="截止时间"
              >
                <AntDatePicker 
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
            <AntSelect placeholder="请选择实习生">
              {interns.map(intern => (
                <Option key={intern.id} value={intern.id}>
                  {intern.name} ({intern.username})
                </Option>
              ))}
            </AntSelect>
          </Form.Item>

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

      <Modal
        title="编辑任务"
        open={editModalVisible}
        onCancel={() => {
          setEditModalVisible(false);
          setEditingTask(null);
          form.resetFields();
        }}
        footer={null}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleEditTask}
          className="form-container"
        >
          <Form.Item
            name="title"
            label="任务标题"
            rules={[{ required: true, message: '请输入任务标题' }]}
          >
            <AntInput placeholder="请输入任务标题" />
          </Form.Item>

          <Form.Item
            name="description"
            label="任务描述"
          >
            <AntTextArea 
              rows={4} 
              placeholder="请输入任务详细描述" 
            />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="priority"
                label="优先级"
              >
                <AntSelect>
                  <Option value="low">低</Option>
                  <Option value="medium">中</Option>
                  <Option value="high">高</Option>
                </AntSelect>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="deadline"
                label="截止时间"
              >
                <AntDatePicker 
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
            <AntSelect placeholder="请选择实习生">
              {interns.map(intern => (
                <Option key={intern.id} value={intern.id}>
                  {intern.name} ({intern.username})
                </Option>
              ))}
            </AntSelect>
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => {
                setEditModalVisible(false);
                setEditingTask(null);
                form.resetFields();
              }}>
                取消
              </Button>
              <Button type="primary" htmlType="submit" loading={formLoading}>
                保存
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default TaskList;
