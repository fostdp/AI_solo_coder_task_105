import { Card, Tag, Button, Space, Typography, Tooltip } from 'antd';
import { ClockCircleOutlined, UserOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { isIntern } from '../utils/auth';
import { useNavigate } from 'react-router-dom';

const { Text, Paragraph } = Typography;

const statusConfig = {
  todo: { text: '待开始', color: 'default' },
  in_progress: { text: '进行中', color: 'processing' },
  pending_review: { text: '待审核', color: 'warning' },
  completed: { text: '已完成', color: 'success' },
  rejected: { text: '已打回', color: 'error' },
};

const priorityConfig = {
  high: { text: '高优先级', color: 'red' },
  medium: { text: '中优先级', color: 'orange' },
  low: { text: '低优先级', color: 'green' },
};

const TaskCard = ({ task, onAction }) => {
  const navigate = useNavigate();
  const isCurrentUserIntern = isIntern();
  
  const handleClick = () => {
    navigate(`/tasks/${task.id}`);
  };

  const isOverdue = task.deadline && dayjs(task.deadline).isBefore(dayjs()) && 
    task.status !== 'completed';

  return (
    <Card
      className={`task-card ${task.status}`}
      hoverable
      onClick={handleClick}
      actions={onAction ? onAction(task).map(action => (
        <Button 
          key={action.key}
          type={action.type || 'default'}
          danger={action.danger}
          onClick={(e) => {
            e.stopPropagation();
            action.onClick();
          }}
        >
          {action.label}
        </Button>
      )) : undefined}
    >
      <div style={{ marginBottom: 12 }}>
        <Space style={{ marginBottom: 8, width: '100%', justifyContent: 'space-between' }}>
          <Tag color={statusConfig[task.status]?.color}>
            {statusConfig[task.status]?.text}
          </Tag>
          <Tag color={priorityConfig[task.priority]?.color}>
            {priorityConfig[task.priority]?.text}
          </Tag>
        </Space>
      </div>
      
      <Typography.Title level={5} style={{ marginBottom: 8 }}>
        {task.title}
      </Typography.Title>
      
      {task.description && (
        <Paragraph 
          ellipsis={{ rows: 2 }} 
          style={{ marginBottom: 12, color: '#666' }}
        >
          {task.description}
        </Paragraph>
      )}
      
      <Space direction="vertical" size="small" style={{ width: '100%' }}>
        <Space>
          <UserOutlined style={{ color: '#999' }} />
          <Text type="secondary">
            {isCurrentUserIntern ? `导师: ${task.mentor?.name}` : `实习生: ${task.intern?.name}`}
          </Text>
        </Space>
        
        {task.deadline && (
          <Space>
            <ClockCircleOutlined style={{ color: isOverdue ? '#ff4d4f' : '#999' }} />
            <Text style={{ color: isOverdue ? '#ff4d4f' : '#666' }}>
              截止: {dayjs(task.deadline).format('YYYY-MM-DD')}
              {isOverdue && ' (已逾期)'}
            </Text>
          </Space>
        )}
      </Space>
    </Card>
  );
};

export default TaskCard;
