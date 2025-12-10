import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../services/api';
import './Auth.css';

function Register({ showToast }) {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    nickname: '',
    email: '',
    password: '',
    birthdate: '',
    avatar: null
  });
  const [errors, setErrors] = useState({});
  const [avatarPreview, setAvatarPreview] = useState(null);

  const handleChange = (e) => {
    if (e.target.name === 'avatar') {
      const file = e.target.files[0];
      setFormData({ ...formData, avatar: file });
      if (file) {
        const reader = new FileReader();
        reader.onloadend = () => setAvatarPreview(reader.result);
        reader.readAsDataURL(file);
      }
    } else {
      setFormData({ ...formData, [e.target.name]: e.target.value });
    }
    setErrors({ ...errors, [e.target.name]: null });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});

    const formDataToSend = new FormData();
    formDataToSend.append('nickname', formData.nickname);
    formDataToSend.append('email', formData.email);
    formDataToSend.append('password', formData.password);
    formDataToSend.append('birthdate', formData.birthdate);
    if (formData.avatar) {
      formDataToSend.append('avatar', formData.avatar);
    }

    try {
      await api.registration(formDataToSend);
      showToast('Регистрация успешна!');
      navigate('/login');
    } catch (error) {
      if (error.errors) {
        setErrors(error.errors);
      } else {
        setErrors({ general: error.message || 'Ошибка регистрации' });
      }
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-box">
        <h1>Регистрация</h1>
        <form onSubmit={handleSubmit}>
          {errors.general && <div className="error-message">{errors.general}</div>}
          
          <div className="form-group">
            <label>Никнейм</label>
            <input
              type="text"
              name="nickname"
              value={formData.nickname}
              onChange={handleChange}
              className={errors.nickname ? 'error' : ''}
            />
            {errors.nickname && <div className="field-error">{errors.nickname[0]}</div>}
          </div>

          <div className="form-group">
            <label>Почта</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className={errors.email ? 'error' : ''}
            />
            {errors.email && <div className="field-error">{errors.email[0]}</div>}
          </div>

          <div className="form-group">
            <label>Пароль</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              className={errors.password ? 'error' : ''}
            />
            {errors.password && <div className="field-error">{errors.password[0]}</div>}
          </div>

          <div className="form-group">
            <label>Дата рождения</label>
            <input
              type="date"
              name="birthdate"
              value={formData.birthdate}
              onChange={handleChange}
              className={errors.birthdate ? 'error' : ''}
            />
            {errors.birthdate && <div className="field-error">{errors.birthdate[0]}</div>}
          </div>

          <div className="form-group">
            <label>Аватарка</label>
            <input
              type="file"
              name="avatar"
              accept="image/*"
              onChange={handleChange}
              className={errors.avatar ? 'error' : ''}
            />
            {avatarPreview && (
              <img src={avatarPreview} alt="Preview" className="avatar-preview" />
            )}
            {errors.avatar && <div className="field-error">{errors.avatar[0]}</div>}
          </div>

          <button type="submit" className="auth-button">Зарегистрироваться</button>
        </form>
        <p className="auth-link">
          Уже есть аккаунт? <Link to="/login">Войти</Link>
        </p>
      </div>
    </div>
  );
}

export default Register;

