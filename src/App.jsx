// route shell — ทุก path ผูกกับหน้าในลำดับชั้น
import { useEffect } from 'react';
import { Route, Routes } from 'react-router-dom';

import AssistantPanel from './components/AssistantPanel';
import Navbar from './components/Navbar';
import { useToast } from './context/ToastContext';
import CustomersPage from './pages/CustomersPage';
import FactoriesPage from './pages/FactoriesPage';
import LinesPage from './pages/LinesPage';
import MachinesPage from './pages/MachinesPage';
import NotFoundPage from './pages/NotFoundPage';
import SensorDashboardPage from './pages/SensorDashboardPage';
import SensorsPage from './pages/SensorsPage';
import { setErrorHandler } from './services/apiClient';

export default function App() {
  // เชื่อม apiClient error → toast ทั่วทั้งแอป
  const { addToast } = useToast();
  useEffect(() => {
    setErrorHandler((err) => addToast(err.message, 'error'));
    return () => setErrorHandler(null);
  }, [addToast]);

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
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <AssistantPanel />
    </>
  );
}
