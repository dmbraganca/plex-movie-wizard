import React, { createContext, useContext, useState, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Layout/Sidebar.jsx';
import TopBar from './components/Layout/TopBar.jsx';
import Notification from './components/Notification.jsx';
import SearchPage from './pages/SearchPage.jsx';
import QueuePage from './pages/QueuePage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';

const NotificationContext = createContext(null);

export function useNotification() {
  return useContext(NotificationContext);
}

export default function App() {
  const [notification, setNotification] = useState(null);

  const notify = useCallback((message, type = 'success') => {
    setNotification({ message, type, id: Date.now() });
    setTimeout(() => setNotification(null), 4000);
  }, []);

  return (
    <NotificationContext.Provider value={notify}>
      <BrowserRouter>
        <div className="app-shell">
          <Sidebar />
          <div className="main-content">
            <TopBar />
            <div className="page-content">
              <Routes>
                <Route path="/" element={<SearchPage />} />
                <Route path="/queue" element={<QueuePage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
          </div>
        </div>
        {notification && <Notification key={notification.id} {...notification} />}
      </BrowserRouter>
    </NotificationContext.Provider>
  );
}
