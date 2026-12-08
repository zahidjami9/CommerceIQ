import ThemeToggle from './components/common/ThemeToggle';
import VerifyEmail from './pages/VerifyEmail';
import AccountRecovery from './pages/AccountRecovery';
import Intelligence from './pages/Intelligence';
import { Routes, Route, Navigate } from 'react-router-dom';
import AdvancedTools from './pages/AdvancedTools';
import Forecast from './pages/Forecast';
import Marketplace from './pages/Marketplace';
import BusinessAnalytics from './pages/BusinessAnalytics';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Procurement from './pages/Procurement';
import Sales from './pages/Sales';
import Catalog from './pages/Catalog';
import Dashboard from './pages/Dashboard';
import Management from './pages/Management';
import AdminCheck from './pages/AdminCheck';
import ProtectedRoute from './routes/ProtectedRoute';
import RoleRoute from './routes/RoleRoute';
export default function App() {
  return <><Routes>
    <Route path="/" element={<Landing />} />
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route path="/verify-email" element={<VerifyEmail/>}/>
    { ['/forgot-password','/reset-password'].map(path=><Route key={path} path={path} element={<AccountRecovery/>}/>) }
    <Route element={<ProtectedRoute />}>
      <Route path="/tools" element={<AdvancedTools />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route element={<RoleRoute roles={['SUPPLIER','BUSINESS_OWNER','STORE_MANAGER','SUPER_ADMIN']} />}><Route path="/marketplace" element={<Marketplace />} /></Route>
      <Route element={<RoleRoute roles={['SUPER_ADMIN','BUSINESS_OWNER','STORE_MANAGER']} />}><Route path="/analytics" element={<BusinessAnalytics />} /><Route path="/intelligence" element={<Intelligence/>}/><Route path="/forecast" element={<Forecast />} /></Route>
      <Route element={<RoleRoute roles={['SUPER_ADMIN','BUSINESS_OWNER','STORE_MANAGER']} />}><Route path="/suppliers" element={<Procurement />} /><Route path="/purchase-orders" element={<Procurement />} /><Route path="/customers" element={<Sales />} /><Route path="/orders" element={<Sales />} /></Route>
      <Route element={<RoleRoute roles={['SUPER_ADMIN','BUSINESS_OWNER','STORE_MANAGER','INVENTORY_STAFF']} />}><Route path="/products" element={<Catalog />} /><Route path="/inventory" element={<Catalog />} /></Route>
      <Route element={<RoleRoute roles={['SUPER_ADMIN']} />}><Route path="/admin-check" element={<AdminCheck />} /></Route>
      <Route element={<RoleRoute roles={['SUPER_ADMIN','BUSINESS_OWNER']} />}><Route path="/stores" element={<Management />} /><Route path="/users" element={<Management />} /></Route>
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes><ThemeToggle/></>;
}
