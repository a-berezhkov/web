import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { api } from './services/api';
import './App.css';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import VideoList from './pages/VideoList';
import VideoDetail from './pages/VideoDetail';
import Channel from './pages/Channel';
import MyChannel from './pages/MyChannel';
import CreateVideo from './pages/CreateVideo';
import EditVideo from './pages/EditVideo';

// Components
import Navbar from './components/Navbar';
import Toast from './components/Toast';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      api.me()
        .then((response) => {
          setUser(response.data.profile);
        })
        .catch(() => {
          localStorage.removeItem('token');
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const handleLogin = (token) => {
    localStorage.setItem('token', token);
    api.me()
      .then((response) => {
        setUser(response.data.profile);
      });
  };

  const handleLogout = () => {
    api.logout()
      .finally(() => {
        localStorage.removeItem('token');
        setUser(null);
      });
  };

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(null), 3000);
  };

  if (loading) {
    return <div className="loading">Загрузка...</div>;
  }

  return (
    <BrowserRouter>
      <div className="app">
        <Navbar user={user} onLogout={handleLogout} />
        <Routes>
          <Route path="/" element={<VideoList />} />
          <Route path="/login" element={
            user ? <Navigate to="/my-channel" /> : <Login onLogin={handleLogin} />
          } />
          <Route path="/register" element={
            user ? <Navigate to="/my-channel" /> : <Register showToast={showToast} />
          } />
          <Route path="/video/:id" element={<VideoDetail />} />
          <Route path="/channel/:nickname" element={<Channel user={user} showToast={showToast} />} />
          <Route path="/my-channel" element={
            user ? <MyChannel user={user} showToast={showToast} /> : <Navigate to="/login" />
          } />
          <Route path="/create-video" element={
            user ? <CreateVideo showToast={showToast} /> : <Navigate to="/login" />
          } />
          <Route path="/edit-video/:id" element={
            user ? <EditVideo showToast={showToast} /> : <Navigate to="/login" />
          } />
        </Routes>
        {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      </div>
    </BrowserRouter>
  );
}

export default App;

