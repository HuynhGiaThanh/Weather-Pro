import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import AuthPage from './AuthPage';
import WeatherDetailsPage from './components/WeatherDetailsPage';
import HomePage from './components/HomePage';
import Layout from './components/Layout';
import { authService } from './services/authService';
import { weatherService } from './services/weatherService';
import { mockDb } from './services/mockDb';
import { AIChatProvider } from './contexts/AIChatContext';
import { User, TemperatureUnit } from './types';

// Component con để sử dụng useNavigate trong useEffect
function AppContent() {
  const [user, setUser] = useState<User | null>(null);
  const [unit, setUnit] = useState<TemperatureUnit>(
    () => (localStorage.getItem('temperature_unit') as TemperatureUnit) || 'C'
  );

  // Kiểm tra đăng nhập khi tải trang
  useEffect(() => {
    const currentUser = authService.getCurrentUser();
    if (currentUser) {
      setUser(currentUser);
    }
  }, []);

  // Periodically check for weather alerts
  useEffect(() => {
    if (!user) return;

    const checkAndNotify = async () => {
      // We need to get the latest user object before checking to have the latest notifications
      const latestUser = authService.getCurrentUser();
      if (!latestUser) return;

      const newAlerts = await weatherService.checkAlerts(latestUser);
      if (newAlerts.length > 0) {
        setUser(currentUser => {
          if (!currentUser) return null;
          // Combine and filter for uniqueness to avoid duplicates
          const allNotifications = [...currentUser.notifications, ...newAlerts];
          const uniqueNotifications = allNotifications.filter((notif, index, self) => 
            index === self.findIndex(n => n.id === notif.id)
          );

          if (uniqueNotifications.length > currentUser.notifications.length) {
            const updatedUser = { ...currentUser, notifications: uniqueNotifications };
            mockDb.updateUserInDb(updatedUser); // Persist the new notifications
            return updatedUser;
          }
          return currentUser; // No changes needed
        });
      }
    };

    checkAndNotify(); // Check immediately on login
    const intervalId = setInterval(checkAndNotify, 1000 * 60 * 5); // Check every 5 minutes

    return () => clearInterval(intervalId); // Cleanup on logout
  }, [user?._id]); // Re-run only when user logs in or out

  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
  };

  const handleLogout = () => {
    // authService.logout() is called from Layout, which handles clearing user session.
    setUser(null);
  };

  const handleUnitChange = (newUnit: TemperatureUnit) => {
    setUnit(newUnit);
    localStorage.setItem('temperature_unit', newUnit);
  };

  const updateFavorites = (newFavorites: string[]) => {
    if (user) {
      const updatedUser = { ...user, favorites: newFavorites };
      setUser(updatedUser);
    }
  };

  const defaultRedirectPath = user?.favorites?.[0] ? `/weather/${encodeURIComponent(user.favorites[0])}` : '/weather/Hanoi';

  return (
    <>
      <Routes>
        <Route 
          path="/login" 
          element={!user ? <AuthPage onLogin={handleLogin} /> : <Navigate to="/" />} 
        />
        <Route 
          path="/register" 
          element={!user ? <AuthPage onLogin={handleLogin} /> : <Navigate to="/" />} 
        />
        <Route 
          path="/" 
          element={ // Use HomePage for the root path
            user ? (
              <AIChatProvider>
                <Layout user={user} onLogout={handleLogout} onUpdateUser={setUser} unit={unit} onUnitChange={handleUnitChange}>
                  <HomePage favorites={user.favorites} unit={unit} />
                </Layout>
              </AIChatProvider>
            ) : <Navigate to="/login" />
          }
        />
        <Route
          path="/weather/:city"
          element={
            user ? (
              <AIChatProvider>
                <Layout user={user} onLogout={handleLogout} onUpdateUser={setUser} unit={unit} onUnitChange={handleUnitChange}>
                  <WeatherDetailsPage user={user} onUpdateFavorites={updateFavorites} unit={unit} />
                </Layout>
              </AIChatProvider>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
      </Routes>
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;