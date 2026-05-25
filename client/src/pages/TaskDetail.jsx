import { useState, useEffect } from 'react';
import { Card, Typography, Tag, Button, Descriptions, Divider, Form, Input, Space, message, Spin, Row, Col, Popconfirm, Rate, Select, Empty } from 'antd';
import { ArrowLeftOutlined, EditOutlined, DeleteOutlined, StarOutlined, StarFilled, EyeOutlined } from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import { taskApi, userApi, ratingApi } from '../utils/api';
import { isMentor, isIntern } from '../utils/auth';
import dayjs from 'dayjs';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;
const { Option } = Select;

const statusConfig = {
  todo: { text: '待开始', className: 'todo' },
  in_progress: { text: '进行中', className: 'in_progress' },
  pending_review: { text: '待审核', className: 'pending_review' },
  completed: { text: '已完成', className: 'completed' },
  rejected: { text: '已打回', className: 'rejected' },
};

const priorityConfig = {
  high: { text: '高', className: 'priority-high' },
  medium: { text: '中', className: 'priority-medium' },
  low: { text: '低', className: 'priority-low' },
};

const ratingDimensions = [
  { key: 'quality', label: '完成质量', icon: '⭐' },
  { key: 'efficiency', label: '完成效率', icon: '⚡' },
  { key: 'learning', label: '学习能力', icon: '📚' },
  { key: 'communication', label: '沟通协作', icon: '💬' },
  { key: 'initiative', label: '主动性', icon: '🚀' },
];

const TaskDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [task, setTask] = useState(null);
  const [form] = Form.useForm();
  const [ratingForm] = Form.useForm();
  const [actionLoading, setActionLoading] = useState(false);
  const [ratingLoading, setRatingLoading] = useState(false);
  const [allMentors, setAllMentors] = useState([]);
  const [showRatingForm, setShowRatingForm] = useState(false);

  const isCurrentUserMentor = isMentor();
  const isCurrentUserIntern = isIntern();

  const fetchTask = async () => {
    setLoading(true);
    try {
      const res = await taskApi.getById(id);
      setTask(res.data);
    } catch (error) {
      message.error('加载任务详情失败');
      navigate(-1);
    } finally {
      setLoading(false);
    }
  };

  const fetchMentors = async () => {
    try {
      const res = await userApi.getMentors();
      setAllMentors(res.data || []);
    } catch (error) {
      console.error('获取导师列表失败', error);
    }
  };

  useEffect(() => {
    if (id) {
      fetchTask();
    }
    if (isCurrentUserMentor) {
      fetchMentors();
    }
  }, [id]);

  const handleStart = async () => {
    setActionLoading(true);
    try {
      await taskApi.start(id);
      message.success('任务已开始');
      fetchTask();
    } catch (error) {
      const errorMsg = error.response?.data?.error || '操作失败';
      message.error(errorMsg);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSubmit = async (values) => {
    setActionLoading(true);
    try {
      await taskApi.submit(id, { submission: values.submission });
      message.success('任务已提交');
      form.resetFields();
      fetchTask();
    } catch (error) {
      const errorMsg = error.response?.data?.error || '操作失败';
      message.error(errorMsg);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReview = async (action, feedback) => {
    setActionLoading(true);
    try {
      await taskApi.review(id, { action, feedback });
      message.success(action === 'approve' ? '审核通过' : '已打回');
      form.resetFields();
      fetchTask();
    } catch (error) {
      const errorMsg = error.response?.data?.error || '操作失败';
      message.error(errorMsg);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRestart = async () => {
    setActionLoading(true);
    try {
      await taskApi.restart(id);
      message.success('任务已重新开始');
      fetchTask();
    } catch (error) {
      const errorMsg = error.response?.data?.error || '操作失败';
      message.error(errorMsg);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await taskApi.delete(id);
      message.success('任务已删除');
      navigate(-1);
    } catch (error) {
      const errorMsg = error.response?.data?.error || '删除失败';
      message.error(errorMsg);
    }
  };

  const handleRating = async (values) => {
    setRatingLoading(true);
    try {
      const scores = {};
      ratingDimensions.forEach(dim => {
        const score = values[dim.key];
        if (score > 0) {
          scores[dim.key] = score;
        }
      });
      
      if (Object.keys(scores).length === 0) {
        message.warning('请至少填写一个评分维度');
        return;
      }
      
      await ratingApi.rateTask(id, {
        scores,
        comment: values.comment || '',
      });
      
      message.success('评分成功');
      ratingForm.resetFields();
      setShowRatingForm(false);
      fetchTask();
    } catch (error) {
      const errorMsg = error.response?.data?.error || '评分失败';
      message.error(errorMsg);
    } finally {
      setRatingLoading(false);
    }
  };

  const getActionButtons = () => {
    if (!task) return null;

    const buttons = [];
    const canEdit = task.canEdit !== false;

    if (isCurrentUserIntern) {
      if (task.status === 'todo') {
        buttons.push(
          <Button 
            key="start" 
            type="primary" 
            onClick={handleStart}
            loading={actionLoading}
          >
            开始任务
          </Button>
        );
      }
      
      if (task.status === 'rejected') {
        buttons.push(
          <Button 
            key="restart" 
            type="primary" 
            onClick={handleRestart}
            loading={actionLoading}
          >
            重新开始
          </Button>
        );
      }
    }

    if (isCurrentUserMentor && canEdit) {
      if (['todo', 'completed', 'rejected'].includes(task.status)) {
        buttons.push(
          <Popconfirm
            key="delete"
            title="确定要删除这个任务吗？"
            onConfirm={handleDelete}
            okText="确定"
            cancelText="取消"
          >
            <Button danger icon={<DeleteOutlined />}>
              删除任务
            </Button>
          </Popconfirm>
        );
      }
      
      if (task.status === 'completed' && !task.ratings) {
        buttons.push(
          <Button
            key="rate"
            type="primary"
            onClick={() => setShowRatingForm(true)}
          >
            任务评分
          </Button>
        );
      }
    }

    return buttons;
  };

  const isOverdue = task?.deadline && dayjs(task.deadline).isBefore(dayjs()) && 
    task?.status !== 'completed';

  const getViewerMentorNames = () => {
    if (!task?.viewerMentorIds || task.viewerMentorIds.length === 0) {
      return '无';
    }
    const names = task.viewerMentorIds
      .map(id => {
        const mentor = allMentors.find(m => m.id === id);
        return mentor?.name || id;
      })
      .join(', ');
    return names;
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 50 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!task) {
    return (
      <Card>
        <div style={{ textAlign: 'center', padding: 50 }}>
          <Text>任务不存在</Text>
        </div>
      </Card>
    );
  }

  return (
    <div>
      <Button 
        icon={<ArrowLeftOutlined />} 
        onClick={() => navigate(-1)}
        style={{ marginBottom: 24 }}
      >
        返回
      </Button>

      <Card className="task-detail-container">
        <div className="task-detail-header">
          <Row justify="space-between" align="middle">
            <Col>
              <Title level={3} style={{ marginBottom: 16 }}>
                {task.title}
                {task.isViewer && (
                  <Tag color="blue" style={{ marginLeft: 12 }}>
                    <EyeOutlined style={{ marginRight: 4 }} />
                    围观任务
                  </Tag>
                )}
              </Title>
              <Space size="large">
                <span className={`status-badge ${statusConfig[task.status]?.className}`}>
                  {statusConfig[task.status]?.text}
                </span>
                <span>
                  优先级: 
                  <span className={priorityConfig[task.priority]?.className} style={{ fontWeight: 600, marginLeft: 4 }}>
                    {priorityConfig[task.priority]?.text}
                  </span>
                </span>
              </Space>
            </Col>
            <Col>
              <Space>
                {getActionButtons()}
              </Space>
            </Col>
          </Row>
        </div>

        <div className="task-detail-section">
          <Descriptions column={2} bordered size="small">
            <Descriptions.Item label="责任导师">
              {task.mentor?.name}
            </Descriptions.Item>
            <Descriptions.Item label="实习生">
              {task.intern?.name}
            </Descriptions.Item>
            {isCurrentUserMentor && (
              <Descriptions.Item label="围观导师" span={2}>
                {getViewerMentorNames()}
              </Descriptions.Item>
            )}
            <Descriptions.Item label="创建时间">
              {dayjs(task.createdAt).format('YYYY-MM-DD HH:mm')}
            </Descriptions.Item>
            <Descriptions.Item label="截止时间">
              <span style={{ color: isOverdue ? '#ff4d4f' : 'inherit' }}>
                {task.deadline ? dayjs(task.deadline).format('YYYY-MM-DD HH:mm') : '无'}
                {isOverdue && ' (已逾期)'}
              </span>
            </Descriptions.Item>
            {task.submittedAt && (
              <Descriptions.Item label="提交时间">
                {dayjs(task.submittedAt).format('YYYY-MM-DD HH:mm')}
              </Descriptions.Item>
            )}
            {task.reviewedAt && (
              <Descriptions.Item label="审核时间">
                {dayjs(task.reviewedAt).format('YYYY-MM-DD HH:mm')}
              </Descriptions.Item>
            )}
          </Descriptions>
        </div>

        {task.ratings && (
          <>
            <Divider />
            <div className="task-detail-section">
              <Title level={5}>任务评分</Title>
              <Row gutter={[16, 16]}>
                {ratingDimensions.map(dim => (
                  <Col span={8} key={dim.key}>
                    <Card size="small">
                      <Space>
                        <Text>{dim.label}</Text>
                        <Rate
                          disabled
                          value={task.ratings.scores?.[dim.key] || 0}
                          character={<StarFilled />}
                        />
                      </Space>
                    </Card>
                  </Col>
                ))}
              </Row>
              {task.ratings.comment && (
                <Card size="small" style={{ marginTop: 16 }}>
                  <Text strong>评分评论：</Text>
                  <Paragraph style={{ marginTop: 8 }}>{task.ratings.comment}</Paragraph>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    评分人：{task.ratings.mentorName} | 评分时间：{dayjs(task.ratings.createdAt).format('YYYY-MM-DD HH:mm')}
                  </Text>
                </Card>
              )}
            </div>
          </>
        )}

        {showRatingForm && (
          <>
            <Divider />
            <div className="task-detail-section">
              <Title level={5}>任务评分</Title>
              <Form
                form={ratingForm}
                layout="vertical"
                onFinish={handleRating}
                style={{ maxWidth: 600 }}
              >
                <Row gutter={[16, 16]}>
                  {ratingDimensions.map(dim => (
                    <Col span={12} key={dim.key}>
                      <Form.Item
                        name={dim.key}
                        label={`${dim.label} (1-5分)`}
                      >
                        <Rate
                          character={<StarOutlined />}
                        />
                      </Form.Item>
                    </Col>
                  ))}
                </Row>
                <Form.Item
                  name="comment"
                  label="评分评论"
                >
                  <TextArea
                    rows={3}
                    placeholder="请输入评分评论..."
                    maxLength={500}
                    showCount
                  />
                </Form.Item>
                <Form.Item>
                  <Space>
                    <Button
                      type="primary"
                      htmlType="submit"
                      loading={ratingLoading}
                    >
                      提交评分
                    </Button>
                    <Button
                      onClick={() => setShowRatingForm(false)}
                    >
                      取消
                    </Button>
                  </Space>
                </Form.Item>
              </Form>
            </div>
          </>
        )}

        <Divider />

        <div className="task-detail-section">
          <Title level={5}>任务描述</Title>
          <Paragraph>
            {task.description || '暂无描述'}
          </Paragraph>
        </div>

        {task.submission && (
          <>
            <Divider />
            <div className="task-detail-section">
              <Title level={5}>提交成果</Title>
              <Card className="submission-box">
                <Paragraph>{task.submission}</Paragraph>
              </Card>
            </div>
          </>
        )}

        {task.feedback && (
          <>
            <Divider />
            <div className="task-detail-section">
              <Title level={5}>导师反馈</Title>
              <div className="feedback-box">
                <Paragraph>{task.feedback}</Paragraph>
              </div>
            </div>
          </>
        )}

        {isCurrentUserIntern && task.status === 'in_progress' && (
          <>
            <Divider />
            <div className="task-detail-section">
              <Title level={5}>提交成果</Title>
              <Form
                form={form}
                layout="vertical"
                onFinish={handleSubmit}
                style={{ maxWidth: 600 }}
              >
                <Form.Item
                  name="submission"
                  rules={[{ required: true, message: '请输入成果内容' }]}
                >
                  <TextArea 
                    rows={6} 
                    placeholder="请详细描述完成的工作成果..."
                    showCount
                    maxLength={2000}
                  />
                </Form.Item>
                <Form.Item>
                  <Button 
                    type="primary" 
                    htmlType="submit" 
                    loading={actionLoading}
                  >
                    提交审核
                  </Button>
                </Form.Item>
              </Form>
            </div>
          </>
        )}

        {isCurrentUserMentor && task.canEdit !== false && task.status === 'pending_review' && (
          <>
            <Divider />
            <div className="task-detail-section">
              <Title level={5}>审核任务</Title>
              <Form
                form={form}
                layout="vertical"
                style={{ maxWidth: 600 }}
              >
                <Form.Item
                  name="feedback"
                  label="反馈意见"
                  rules={[
                    { required: true, message: '请输入审核意见' },
                    { min: 5, message: '反馈意见至少5个字符' },
                  ]}
                >
                  <TextArea 
                    rows={4} 
                    placeholder="请详细输入审核意见，特别是打回时请说明修改原因..."
                    showCount
                    maxLength={1000}
                  />
                </Form.Item>
                <Form.Item>
                  <Space>
                    <Popconfirm
                      title="确定通过审核吗？"
                      onConfirm={async () => {
                        const values = await form.validateFields();
                        handleReview('approve', values.feedback);
                      }}
                      okText="确定"
                      cancelText="取消"
                    >
                      <Button 
                        type="primary" 
                        loading={actionLoading}
                      >
                        通过审核
                      </Button>
                    </Popconfirm>
                    <Button 
                      danger 
                      loading={actionLoading}
                      onClick={async () => {
                        try {
                          const values = await form.validateFields();
                          handleReview('reject', values.feedback);
                        } catch (error) {
                          message.warning('打回时必须填写反馈意见，说明修改原因');
                        }
                      }}
                    >
                      打回修改
                    </Button>
                  </Space>
                </Form.Item>
              </Form>
            </div>
          </>
        )}
      </Card>
    </div>
  );
};

export default TaskDetail;
