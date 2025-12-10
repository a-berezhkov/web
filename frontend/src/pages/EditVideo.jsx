import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import './VideoForm.css';

function EditVideo({ showToast }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    preview: null,
    video: null
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [loadingVideo, setLoadingVideo] = useState(true);
  const [previewImage, setPreviewImage] = useState(null);
  const [currentPreview, setCurrentPreview] = useState(null);

  useEffect(() => {
    loadVideo();
  }, [id]);

  const loadVideo = async () => {
    try {
      const response = await api.getVideo(id);
      const video = response.data.video;
      setFormData({
        name: video.name,
        description: video.description || '',
        preview: null,
        video: null
      });
      setCurrentPreview(video.preview);
    } catch (error) {
      console.error('Error loading video:', error);
      showToast('Ошибка загрузки видео');
      navigate('/my-channel');
    } finally {
      setLoadingVideo(false);
    }
  };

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
      await api.updateVideo(id, formDataToSend);
      showToast('Ваше видео успешно отредактировано, и отправлено на модерацию');
      navigate('/my-channel');
    } catch (error) {
      if (error.errors) {
        setErrors(error.errors);
      } else {
        showToast('Ошибка при редактировании видео');
      }
    } finally {
      setLoading(false);
    }
  };

  if (loadingVideo) {
    return <div className="loading">Загрузка...</div>;
  }

  return (
    <div className="video-form-container">
      <div className="video-form-box">
        <h1>Редактировать видео</h1>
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
            {currentPreview && !previewImage && (
              <div className="current-preview">
                <p>Текущее изображение:</p>
                <img src={currentPreview} alt="Current preview" className="preview-image" />
              </div>
            )}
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
            {loading ? 'Редактирование...' : 'Редактировать'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default EditVideo;

