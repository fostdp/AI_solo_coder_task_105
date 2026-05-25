import { Timeline, Card, Typography, Tag, Empty } from 'antd';
import { 
  CheckCircleOutlined, 
  ClockCircleOutlined, 
  EditOutlined,
  SendOutlined,
  RollbackOutlined,
  AppstoreAddOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';

const { Text } = Typography;

const getStatusColor = (status) => {
  const colors = {
    todo: 'gray',
    in_progress: 'blue',
    pending_review: 'orange',
    completed: 'green',
    rejected: 'red',
  };
  return colors[status] || 'gray';
};

const getStatusIcon = (status) => {
  const icons = {
    todo: <ClockCircleOutlined />,
    in_progress: <EditOutlined />,
    pending_review: <SendOutlined />,
    completed: <CheckCircleOutlined />,
    rejected: <RollbackOutlined />,
  };
  return icons[status] || <ClockCircleOutlined />;
};

const getStatusText = (status) => {
  const texts = {
    todo: '任务创建',
    in_progress: '开始任务',
    pending_review: '提交审核',
    completed: '审核通过',
    rejected: '被打回',
  };
  return texts[status] || '未知状态';
};

const TaskTimeline = ({ tasks, title = '任务时间线' }) => {
  if (!tasks || tasks.length === 0) {
    return (
      <Card className="timeline-container" title={title}>
        <Empty description="暂无任务记录" />
      </Card>
    );
  }

  const sortedTasks = [...tasks].sort((a, b) => {
    const dateA = a.createdAt ? new Date(a.createdAt) : new Date(0);
    const dateB = b.createdAt ? new Date(b.createdAt) : new Date(0);
    return dateB - dateA;
  });

  return (
    <Card className="timeline-container" title={title}>
      <Timeline
        mode="left"
        items={sortedTasks.slice(0, 10).map((task, index) => ({
          color: getStatusColor(task.status),
          dot: getStatusIcon(task.status),
          children: (
            <div>
              <div style={{ marginBottom: 4 }}>
                <Text strong>{task.title}</Text>
                <Tag color={getStatusColor(task.status)} style={{ marginLeft: 8 }}>
                  {getStatusText(task.status)}
                </Tag>
              </div>
              {task.status === 'pending_review' && task.submittedAt && (
                <div style={{ marginBottom: 4 }}>
                  <Text type="secondary">
                    提交时间: {dayjs(task.submittedAt).format('YYYY-MM-DD HH:mm')}
                  </Text>
                </div>
              )}
              {task.status === 'completed' && task.reviewedAt && (
                <div style={{ marginBottom: 4 }}>
                  <Text type="secondary">
                    完成时间: {dayjs(task.reviewedAt).format('YYYY-MM-DD HH:mm')}
                  </Text>
                </div>
              )}
              <Text type="secondary">
                创建时间: {dayjs(task.createdAt).format('YYYY-MM-DD HH:mm')}
              </Text>
            </div>
          ),
        }))}
      />
      {sortedTasks.length > 10 && (
        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <Text type="secondary">还有 {sortedTasks.length - 10} 条记录...</Text>
        </div>
      )}
    </Card>
  );
};

export default TaskTimeline;
