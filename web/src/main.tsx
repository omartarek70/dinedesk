import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import './styles.css';
import ThemeToggle, { initTheme } from './ThemeToggle';
initTheme();
import Shell from './Shell';
import Login from './pages/Login';
import Floor from './pages/Floor';
import Order from './pages/Order';
import Kitchen from './pages/Kitchen';
import Reservations from './pages/Reservations';
import MenuPage from './pages/Menu';
import Reports from './pages/Reports';
import { session } from './api';
const Guard = ({ children }: { children: React.ReactElement }) => session() ? children : <Navigate to="/login" replace />;
const Home = () => <Navigate to={session()?.user.role === 'Kitchen' ? '/kitchen' : '/floor'} replace />;
createRoot(document.getElementById('root')!).render(
  <><ThemeToggle /><BrowserRouter><Routes>
    <Route path="/login" element={<Login />} />
    <Route element={<Guard><Shell /></Guard>}>
      <Route path="/" element={<Home />} />
      <Route path="/floor" element={<Floor />} /><Route path="/order/:id" element={<Order />} /><Route path="/kitchen" element={<Kitchen />} />
      <Route path="/reservations" element={<Reservations />} /><Route path="/menu" element={<MenuPage />} /><Route path="/reports" element={<Reports />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></BrowserRouter></>);
