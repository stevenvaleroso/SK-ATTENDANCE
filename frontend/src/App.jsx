import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import KioskAttendance from './pages/KioskAttendance';
import AdminLogin from './pages/AdminLogin';
import AdminWorkspace from './pages/AdminWorkspace';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<KioskAttendance />} />
        <Route path="/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminWorkspace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}