import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import './VideoForm.css';

function CreateVideo({ showToast }) {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    preview: null,
    video: null
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);

  const handleChange = (e) => {
    if (e.target.name === 'preview') {
      const file = e.target.files[0];
      setFormData({ ...formData, preview: file });
      if (file) {
        const reader = new FileReader();
        reader.onloadend = () => setPreviewImage(reader.result);
        reader.readAsDataURL(file);
      }
    } else if (e.target.name === 'video') {
      setFormData({ ...formData, video: e.target.files[0] });
    } else {
      setFormData({ ...formData, [e.target.name]: e.target.value });
    }
    setErrors({ ...errors, [e.target.name]: null });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setLoading(true);

    const formDataToSend = new FormData();
    formDataToSend.append('name', formData.name);
    formDataToSend.append('description', formData.description);
    if (formData.preview) {
      formDataToSend.append('preview', formData.preview);
    }
    if (formData.video) {
      formDataToSend.append('video', formData.video);
    }

    try {
      await api.createVideo(formDataToSend);
      showToast('Ваше видео успешно создано, и отправлено на модерацию');
      setFormData({
        name: '',
        description: '',
        preview: null,
        video: null
      });
      setPreviewImage(null);
      const fileInputs = document.querySelectorAll('input[type="file"]');
      fileInputs.forEach(input => input.value = '');
    } catch (error) {
      if (error.errors) {
        setErrors(error.errors);
      } else {
        showToast('Ошибка при создании видео');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="video-form-container">
      <div className="video-form-box">
        <h1>Создать видео</h1>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Название</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              className={errors.name ? 'error' : ''}
            />
            {errors.name && <div className="field-error">{errors.name[0]}</div>}
          </div>

          <div className="form-group">
            <label>Описание</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows="5"
              className={errors.description ? 'error' : ''}
            />
            {errors.description && <div className="field-error">{errors.description[0]}</div>}
          </div>

          <div className="form-group">
            <label>Изображение (постер)</label>
            <input
              type="file"
              name="preview"
              accept="image/*"
              onChange={handleChange}
              className={errors.preview ? 'error' : ''}
            />
            {previewImage && (
              <img src={previewImage} alt="Preview" className="preview-image" />
            )}
            {errors.preview && <div className="field-error">{errors.preview[0]}</div>}
          </div>

          <div className="form-group">
            <label>Видео</label>
            <input
              type="file"
              name="video"
              accept="video/*"
              onChange={handleChange}
              className={errors.video ? 'error' : ''}
            />
            {errors.video && <div className="field-error">{errors.video[0]}</div>}
          </div>

          <button type="submit" className="submit-button" disabled={loading}>
            {loading ? 'Добавление...' : 'Добавить'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default CreateVideo;

