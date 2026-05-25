import { useState, useEffect, useCallback } from 'react';
import { Badge, Dropdown, List, Button, Typography, Spin, message, Empty, Tag } from 'antd';
import { BellOutlined, CheckOutlined } from '@ant-design/icons';
import { notificationApi } from '../utils/api';
import { isAuthenticated, getUser } from '../utils/auth';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';

const { Text } = Typography;

const notificationTypeConfig = {
  task_assigned: { color: 'blue', text: '新任务', icon: '📋' },
  task_submitted: { color: 'orange', text: '待审核', icon: '📤' },
  task_reviewed: { color: 'purple', text: '审核结果', icon: '✅' },
  task_overdue: { color: 'red', text: '已逾期', icon: '⏰' },
};

const NotificationBadge = () => {
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [polling, setPolling] = useState(null);
  const navigate = useNavigate();

  const fetchUnreadCount = useCallback(async () => {
    if (!isAuthenticated()) return;
    
    try {
      const res = await notificationApi.getUnreadCount();
      setUnreadCount(res.data.count);
    } catch (error) {
      console.error('获取未读通知数量失败:', error);
    }
  }, []);

  const fetchNotifications = async () => {
    if (!isAuthenticated()) return;
    
    setLoading(true);
    try {
      const res = await notificationApi.getAll();
      setNotifications(res.data);
    } catch (error) {
      message.error('获取通知列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated()) {
      fetchUnreadCount();
      
      const interval = setInterval(() => {
        fetchUnreadCount();
      }, 30000);
      
      setPolling(interval);
    }
    
    return () => {
      if (polling) {
        clearInterval(polling);
      }
    };
  }, [fetchUnreadCount]);

  const handleOpenChange = async (open) => {
    if (open) {
      await fetchNotifications();
    }
  };

  const handleMarkAsRead = async (notification) => {
    try {
      await notificationApi.markAsRead(notification.id);
      setUnreadCount(prev => Math.max(0, prev - 1));
      setNotifications(prev => 
        prev.map(n => n.id === notification.id ? { ...n, isRead: true } : n)
      );
      
      if (notification.taskId) {
        navigate(`/tasks/${notification.taskId}`);
      }
    } catch (error) {
      message.error('标记已读失败');
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationApi.markAllAsRead();
      setUnreadCount(0);
      setNotifications(prev => 
        prev.map(n => ({ ...n, isRead: true }))
      );
      message.success('已全部标记为已读');
    } catch (error) {
      message.error('操作失败');
    }
  };

  const getNotificationIcon = (type) => {
    return notificationTypeConfig[type]?.icon || '📢';
  };

  const getNotificationColor = (type) => {
    return notificationTypeConfig[type]?.color || 'default';
  };

  const menu = {
    items: [
      {
        key: 'header',
        label: (
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center',
            padding: '8px 16px',
            borderBottom: '1px solid #f0f0f0'
          }}>
            <Text strong>通知中心</Text>
            {unreadCount > 0 && (
              <Button 
                type="link" 
                size="small" 
                icon={<CheckOutlined />}
                onClick={handleMarkAllAsRead}
              >
                全部已读
              </Button>
            )}
          </div>
        ),
      },
      {
        key: 'list',
        label: (
          <div style={{ maxHeight: 400, overflowY: 'auto', minWidth: 350 }}>
            {loading ? (
              <div style={{ textAlign: 'center', padding: 20 }}>
                <Spin size="small" />
              </div>
            ) : notifications.length > 0 ? (
              <List
                dataSource={notifications}
                renderItem={(item) => (
                  <List.Item
                    key={item.id}
                    style={{
                      padding: '12px 16px',
                      background: item.isRead ? '#fff' : '#f6ffed',
                      borderBottom: '1px solid #f0f0f0',
                      cursor: 'pointer',
                    }}
                    onClick={() => handleMarkAsRead(item)}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, width: '100%' }}>
                      <span style={{ fontSize: 20 }}>
                        {getNotificationIcon(item.type)}
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                          {!item.isRead && (
                            <Badge status="processing" />
                          )}
                          <Tag color={getNotificationColor(item.type)}>
                            {notificationTypeConfig[item.type]?.text || '通知'}
                          </Tag>
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {dayjs(item.createdAt).fromNow()}
                          </Text>
                        </div>
                        <Text strong style={{ fontSize: 13 }}>
                          {item.title}
                        </Text>
                        <div>
                          <Text style={{ fontSize: 12, color: '#666' }}>
                            {item.message}
                          </Text>
                        </div>
                      </div>
                    </div>
                  </List.Item>
                )}
              />
            ) : (
              <Empty 
                description="暂无通知" 
                style={{ padding: 40 }}
                image={Empty.PRESENTED_IMAGE_SIMPLE}
              />
            )}
          </div>
        ),
      },
    ],
  };

  if (!isAuthenticated()) {
    return null;
  }

  return (
    <Dropdown
      menu={menu}
      placement="bottomRight"
      trigger={['click']}
      onOpenChange={handleOpenChange}
    >
      <Badge count={unreadCount} overflowCount={99} offset={[4, 4]}>
        <BellOutlined 
          style={{ 
            fontSize: 20, 
            color: 'white', 
            cursor: 'pointer',
            padding: '8px 12px',
            borderRadius: 4,
            transition: 'background 0.3s',
          }}
        />
      </Badge>
    </Dropdown>
  );
};

export default NotificationBadge;
