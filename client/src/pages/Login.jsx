import { useState } from 'react';
import { Form, Input, Button, Card, Typography, message, Select } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../utils/api';
import { setAuth, isAuthenticated } from '../utils/auth';

const { Title, Text } = Typography;
const { Option } = Select;

const Login = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [form] = Form.useForm();

  const handleLogin = async (values) => {
    setLoading(true);
    try {
      const response = await authApi.login({
        username: values.username,
        password: values.password,
      });
      
      const { token, user } = response.data;
      setAuth(token, user);
      
      message.success('登录成功');
      
      if (user.role === 'mentor') {
        navigate('/mentor/dashboard');
      } else {
        navigate('/intern/dashboard');
      }
    } catch (error) {
      const errorMsg = error.response?.data?.error || '登录失败';
      message.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAccount = (role) => {
    if (role === 'mentor') {
      form.setFieldsValue({ username: 'mentor1', password: '123456' });
    } else {
      form.setFieldsValue({ username: 'intern1', password: '123456' });
    }
  };

  return (
    <div className="login-container">
      <div className="login-box">
        <Title level={3} className="login-title">
          实习生任务跟踪系统
        </Title>
        
        <Card>
          <Form
            form={form}
            onFinish={handleLogin}
            layout="vertical"
          >
            <Form.Item
              name="username"
              label="用户名"
              rules={[{ required: true, message: '请输入用户名' }]}
            >
              <Input 
                prefix={<UserOutlined />} 
                placeholder="请输入用户名" 
                size="large"
              />
            </Form.Item>
            
            <Form.Item
              name="password"
              label="密码"
              rules={[{ required: true, message: '请输入密码' }]}
            >
              <Input.Password 
                prefix={<LockOutlined />} 
                placeholder="请输入密码" 
                size="large"
              />
            </Form.Item>
            
            <Form.Item style={{ marginBottom: 8 }}>
              <Button 
                type="primary" 
                htmlType="submit" 
                loading={loading}
                size="large"
                block
              >
                登录
              </Button>
            </Form.Item>
            
            <div style={{ textAlign: 'center', marginBottom: 16 }}>
              <Text type="secondary">
                还没有账号？<Link to="/register">立即注册</Link>
              </Text>
            </div>
            
            <div style={{ textAlign: 'center' }}>
              <Text type="secondary" style={{ display: 'block', marginBottom: 8 }}>
                快速填充演示账号：
              </Text>
              <Select 
                placeholder="选择角色" 
                style={{ width: 200 }}
                onChange={fillDemoAccount}
              >
                <Option value="mentor">导师账号 (mentor1/123456)</Option>
                <Option value="intern">实习生账号 (intern1/123456)</Option>
              </Select>
            </div>
          </Form>
        </Card>
      </div>
    </div>
  );
};

export default Login;
