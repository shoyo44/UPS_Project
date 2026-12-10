import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import EmployeeLayout from './components/EmployeeLayout';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import AdminAddEmployeePage from './pages/AdminAddEmployeePage';
import EmployeeHomePage from './pages/EmployeeHomePage';
import EmployeeProfilePage from './pages/EmployeeProfilePage';
import LoginPage from './pages/LoginPage';
import UnauthorizedPage from './pages/UnauthorizedPage';

function RootRedirect() {
  const { isAuthenticated, auth } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return (
    <Navigate
      to={auth?.role === 'Admin' ? '/admin/add-employee' : '/employee/home'}
      replace
    />
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />

          <Route
            path="/admin/add-employee"
            element={
              <ProtectedRoute allowedRole="Admin" requiredPermission="employee:register">
                <AdminAddEmployeePage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/employee"
            element={
              <ProtectedRoute allowedRole="Employee">
                <EmployeeLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="home" replace />} />
            <Route
              path="home"
              element={
                <ProtectedRoute allowedRole="Employee" requiredPermission="home:crud">
                  <EmployeeHomePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="profile"
              element={
                <ProtectedRoute allowedRole="Employee" requiredPermission="profile:read">
                  <EmployeeProfilePage />
                </ProtectedRoute>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
