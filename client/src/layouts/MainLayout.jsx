import { Layout, Menu, Dropdown, Avatar, Button, Space, Typography } from 'antd';
import { 
  HomeOutlined, 
  TeamOutlined, 
  LogoutOutlined, 
  UserOutlined,
  FileTextOutlined,
} from '@ant-design/icons';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { getUser, clearAuth, isMentor } from '../utils/auth';
import NotificationBadge from '../components/NotificationBadge';

const { Header, Content, Sider } = Layout;
const { Text } = Typography;

const MainLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const user = getUser();
  const isCurrentUserMentor = isMentor();

  const handleLogout = () => {
    clearAuth();
    navigate('/login');
  };

  const getMenuItems = () => {
    if (isCurrentUserMentor) {
      return [
        {
          key: '/mentor/dashboard',
          icon: <HomeOutlined />,
          label: '仪表盘',
          onClick: () => navigate('/mentor/dashboard'),
        },
        {
          key: '/mentor/interns',
          icon: <TeamOutlined />,
          label: '实习生管理',
          onClick: () => navigate('/mentor/interns'),
        },
        {
          key: '/mentor/tasks',
          icon: <FileTextOutlined />,
          label: '任务管理',
          onClick: () => navigate('/mentor/tasks'),
        },
      ];
    } else {
      return [
        {
          key: '/intern/dashboard',
          icon: <HomeOutlined />,
          label: '仪表盘',
          onClick: () => navigate('/intern/dashboard'),
        },
        {
          key: '/intern/tasks',
          icon: <FileTextOutlined />,
          label: '我的任务',
          onClick: () => navigate('/intern/tasks'),
        },
      ];
    }
  };

  const userMenu = {
    items: [
      {
        key: 'user-info',
        label: (
          <Space direction="vertical" size="small" style={{ padding: '8px 0' }}>
            <Text strong>{user?.name}</Text>
            <Text type="secondary">{isCurrentUserMentor ? '导师' : '实习生'}</Text>
          </Space>
        ),
        disabled: true,
        style: { pointerEvents: 'none' },
      },
      {
        type: 'divider',
      },
      {
        key: 'logout',
        icon: <LogoutOutlined />,
        label: '退出登录',
        onClick: handleLogout,
      },
    ],
  };

  const getSelectedKeys = () => {
    const pathname = location.pathname;
    if (pathname.startsWith('/tasks/')) {
      return [isCurrentUserMentor ? '/mentor/tasks' : '/intern/tasks'];
    }
    return [pathname];
  };

  return (
    <Layout className="layout-container">
      <Header style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between',
        padding: '0 24px',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <FileTextOutlined style={{ fontSize: 24, color: 'white', marginRight: 12 }} />
          <Typography.Title level={4} style={{ color: 'white', margin: 0 }}>
            实习生任务跟踪系统
          </Typography.Title>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <NotificationBadge />
          
          <Dropdown menu={userMenu} placement="bottomRight">
            <div style={{ cursor: 'pointer' }} className="user-info">
              <Avatar 
                size={40}
                icon={<UserOutlined />}
                style={{ 
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  border: '2px solid rgba(255,255,255,0.3)',
                }}
              />
              <div style={{ color: 'white' }}>
                <div style={{ fontWeight: 500 }}>{user?.name}</div>
                <div style={{ fontSize: 12, opacity: 0.8 }}>
                  {isCurrentUserMentor ? '导师' : '实习生'}
                </div>
              </div>
            </div>
          </Dropdown>
        </div>
      </Header>
      
      <Layout>
        <Sider 
          width={200} 
          theme="light"
          style={{ background: '#fff' }}
        >
          <Menu
            mode="inline"
            selectedKeys={getSelectedKeys()}
            style={{ height: '100%', borderRight: 0 }}
            items={getMenuItems()}
          />
        </Sider>
        
        <Layout style={{ padding: '24px' }}>
          <Content
            className="site-layout-content"
            style={{
              background: '#f5f5f5',
              margin: 0,
              minHeight: 'calc(100vh - 180px)',
              borderRadius: 8,
            }}
          >
            <Outlet />
          </Content>
        </Layout>
      </Layout>
    </Layout>
  );
};

export default MainLayout;
