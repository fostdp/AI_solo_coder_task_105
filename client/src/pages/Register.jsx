import { useState } from 'react';
import { Form, Input, Button, Card, Typography, message, Radio } from 'antd';
import { UserOutlined, LockOutlined, MailOutlined } from '@ant-design/icons';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../utils/api';
import { setAuth } from '../utils/auth';

const { Title, Text } = Typography;

const Register = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [form] = Form.useForm();

  const handleRegister = async (values) => {
    if (values.password !== values.confirmPassword) {
      message.error('两次输入的密码不一致');
      return;
    }
    
    setLoading(true);
    try {
      const response = await authApi.register({
        username: values.username,
        password: values.password,
        name: values.name,
        role: values.role,
        email: values.email || null,
      });
      
      const { token, user } = response.data;
      setAuth(token, user);
      
      message.success('注册成功');
      
      if (user.role === 'mentor') {
        navigate('/mentor/dashboard');
      } else {
        navigate('/intern/dashboard');
      }
    } catch (error) {
      const errorMsg = error.response?.data?.error || '注册失败';
      message.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-box">
        <Title level={3} className="login-title">
          用户注册
        </Title>
        
        <Card>
          <Form
            form={form}
            onFinish={handleRegister}
            layout="vertical"
          >
            <Form.Item
              name="name"
              label="姓名"
              rules={[{ required: true, message: '请输入姓名' }]}
            >
              <Input 
                prefix={<UserOutlined />} 
                placeholder="请输入真实姓名" 
                size="large"
              />
            </Form.Item>
            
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
              name="role"
              label="角色"
              rules={[{ required: true, message: '请选择角色' }]}
              initialValue="intern"
            >
              <Radio.Group size="large">
                <Radio.Button value="intern">实习生</Radio.Button>
                <Radio.Button value="mentor">导师</Radio.Button>
              </Radio.Group>
            </Form.Item>
            
            <Form.Item
              name="email"
              label="邮箱（选填）"
              rules={[{ type: 'email', message: '请输入有效的邮箱地址' }]}
            >
              <Input 
                prefix={<MailOutlined />} 
                placeholder="请输入邮箱地址" 
                size="large"
              />
            </Form.Item>
            
            <Form.Item
              name="password"
              label="密码"
              rules={[
                { required: true, message: '请输入密码' },
                { min: 6, message: '密码至少6位' },
              ]}
            >
              <Input.Password 
                prefix={<LockOutlined />} 
                placeholder="请输入密码（至少6位）" 
                size="large"
              />
            </Form.Item>
            
            <Form.Item
              name="confirmPassword"
              label="确认密码"
              rules={[{ required: true, message: '请再次输入密码' }]}
            >
              <Input.Password 
                prefix={<LockOutlined />} 
                placeholder="请再次输入密码" 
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
                注册
              </Button>
            </Form.Item>
            
            <div style={{ textAlign: 'center' }}>
              <Text type="secondary">
                已有账号？<Link to="/login">立即登录</Link>
              </Text>
            </div>
          </Form>
        </Card>
      </div>
    </div>
  );
};

export default Register;
