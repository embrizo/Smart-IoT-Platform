// route shell — ทุก path ผูกกับหน้าในลำดับชั้น
// SensorDashboardPage เป็น placeholder ที่จะเชื่อมกับหน้า chart ใน Phase 4
import { Route, Routes } from 'react-router-dom';

import AssistantPanel from './components/AssistantPanel';
import Navbar from './components/Navbar';
import CustomersPage from './pages/CustomersPage';
import FactoriesPage from './pages/FactoriesPage';
import LinesPage from './pages/LinesPage';
import MachinesPage from './pages/MachinesPage';
import SensorDashboardPage from './pages/SensorDashboardPage';
import SensorsPage from './pages/SensorsPage';

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<CustomersPage />} />
        <Route path="/c/:customerId" element={<FactoriesPage />} />
        <Route path="/c/:customerId/f/:factoryId" element={<LinesPage />} />
        <Route path="/c/:customerId/f/:factoryId/l/:lineId" element={<MachinesPage />} />
        <Route path="/c/:customerId/f/:factoryId/l/:lineId/m/:machineId" element={<SensorsPage />} />
        <Route
          path="/c/:customerId/f/:factoryId/l/:lineId/m/:machineId/s/:sensorId"
          element={<SensorDashboardPage />}
        />
        {/* fallback ให้ URL แปลก ๆ กลับไปหน้าแรก */}
        <Route path="*" element={<CustomersPage />} />
      </Routes>
      {/* แผงแชท AI assistant — ลอยอยู่ทุกหน้า, scope มาจาก useParams() ของ route ปัจจุบัน */}
      <AssistantPanel />
    </>
  );
}
