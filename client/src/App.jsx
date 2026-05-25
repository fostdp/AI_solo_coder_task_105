import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import Login from './pages/Login';
import Register from './pages/Register';
import MainLayout from './layouts/MainLayout';
import MentorDashboard from './pages/mentor/Dashboard';
import MentorTaskList from './pages/mentor/TaskList';
import MentorInternList from './pages/mentor/InternList';
import InternDashboard from './pages/intern/Dashboard';
import InternTaskList from './pages/intern/TaskList';
import TaskDetail from './pages/TaskDetail';
import { isAuthenticated, isMentor, isIntern } from './utils/auth';
import './styles/index.css';

const ProtectedRoute = ({ children, requiredRole }) => {
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole === 'mentor' && !isMentor()) {
    return <Navigate to="/intern/dashboard" replace />;
  }

  if (requiredRole === 'intern' && !isIntern()) {
    return <Navigate to="/mentor/dashboard" replace />;
  }

  return children;
};

const RedirectIfAuthenticated = ({ children }) => {
  if (isAuthenticated()) {
    if (isMentor()) {
      return <Navigate to="/mentor/dashboard" replace />;
    }
    return <Navigate to="/intern/dashboard" replace />;
  }
  return children;
};

const App = () => {
  return (
    <ConfigProvider locale={zhCN}>
      <BrowserRouter>
        <Routes>
          <Route 
            path="/login" 
            element={
              <RedirectIfAuthenticated>
                <Login />
              </RedirectIfAuthenticated>
            } 
          />
          <Route 
            path="/register" 
            element={
              <RedirectIfAuthenticated>
                <Register />
              </RedirectIfAuthenticated>
            } 
          />
          
          <Route 
            path="/" 
            element={
              isAuthenticated() ? (
                <Navigate to={isMentor() ? "/mentor/dashboard" : "/intern/dashboard"} replace />
              ) : (
                <Navigate to="/login" replace />
              )
            } 
          />

          <Route 
            path="/mentor" 
            element={
              <ProtectedRoute requiredRole="mentor">
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route path="dashboard" element={<MentorDashboard />} />
            <Route path="tasks" element={<MentorTaskList />} />
            <Route path="interns" element={<MentorInternList />} />
            <Route index element={<Navigate to="dashboard" replace />} />
          </Route>

          <Route 
            path="/intern" 
            element={
              <ProtectedRoute requiredRole="intern">
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route path="dashboard" element={<InternDashboard />} />
            <Route path="tasks" element={<InternTaskList />} />
            <Route index element={<Navigate to="dashboard" replace />} />
          </Route>

          <Route 
            path="/tasks/:id" 
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<TaskDetail />} />
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </ConfigProvider>
  );
};

export default App;
