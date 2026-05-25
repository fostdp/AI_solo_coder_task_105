import { Card, Statistic, Row, Col, Progress } from 'antd';
import { 
  AppstoreOutlined, 
  EditOutlined, 
  ClockCircleOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
} from '@ant-design/icons';

const statusConfig = {
  todo: { label: '待开始', icon: <AppstoreOutlined />, color: '#8c8c8c' },
  in_progress: { label: '进行中', icon: <EditOutlined />, color: '#1890ff' },
  pending_review: { label: '待审核', icon: <ClockCircleOutlined />, color: '#faad14' },
  completed: { label: '已完成', icon: <CheckCircleOutlined />, color: '#52c41a' },
  rejected: { label: '已打回', icon: <ExclamationCircleOutlined />, color: '#ff4d4f' },
};

const StatsCard = ({ stats, onClick }) => {
  if (!stats) return null;

  const statItems = Object.entries(statusConfig)
    .filter(([key]) => stats[key] !== undefined)
    .map(([key, config]) => ({
      key,
      count: stats[key] || 0,
      ...config,
    }));

  return (
    <Card className="dashboard-stats">
      <Row gutter={[16, 16]}>
        {statItems.map((item) => (
          <Col xs={12} sm={12} md={8} lg={4} key={item.key}>
            <Card 
              className="stat-card" 
              size="small"
              onClick={() => onClick?.(item.key)}
            >
              <Statistic
                title={item.label}
                value={item.count}
                valueStyle={{ color: item.color }}
                prefix={item.icon}
              />
            </Card>
          </Col>
        ))}
        
        <Col xs={12} sm={12} md={8} lg={4}>
          <Card className="stat-card" size="small">
            <div style={{ textAlign: 'center' }}>
              <div style={{ marginBottom: 8 }}>
                <strong>完成率</strong>
              </div>
              <Progress
                type="circle"
                percent={stats.completionRate || 0}
                width={60}
              />
            </div>
          </Card>
        </Col>
      </Row>
    </Card>
  );
};

export default StatsCard;
