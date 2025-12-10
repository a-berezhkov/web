import React from 'react';
import { Link } from 'react-router-dom';
import './Navbar.css';

function Navbar({ user, onLogout }) {
  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-logo">RTub</Link>
        <div className="navbar-links">
          {user ? (
            <>
              <Link to="/my-channel">Мой канал</Link>
              <Link to="/create-video">Создать видео</Link>
              <span className="navbar-user">{user.nickname}</span>
              <button onClick={onLogout} className="navbar-logout">Выйти</button>
            </>
          ) : (
            <>
              <Link to="/login">Войти</Link>
              <Link to="/register">Регистрация</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

export default Navbar;

