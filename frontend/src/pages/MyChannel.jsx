import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import './MyChannel.css';

function MyChannel({ user, showToast }) {
  const navigate = useNavigate();
  const [channel, setChannel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);

  useEffect(() => {
    loadChannel();
  }, [currentPage]);

  const loadChannel = async () => {
    try {
      const response = await api.me();
      const videos = response.data.videos;
      const perPage = 12;
      const totalPages = Math.ceil(videos.length / perPage);
      const startIndex = (currentPage - 1) * perPage;
      const endIndex = startIndex + perPage;
      const paginatedVideos = videos.slice(startIndex, endIndex);

      setChannel({
        profile: response.data.profile,
        videos: paginatedVideos,
        donations: response.data.donations,
      });
      setLastPage(totalPages || 1);
    } catch (error) {
      console.error('Error loading channel:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (videoId) => {
    if (!window.confirm('Вы уверены, что хотите удалить это видео?')) {
      return;
    }

    try {
      await api.deleteVideo(videoId);
      showToast('Видео удалено');
      loadChannel();
    } catch (error) {
      showToast('Ошибка при удалении видео');
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ru-RU');
  };

  const topDonations = channel?.donations
    ?.sort((a, b) => parseFloat(b.sum) - parseFloat(a.sum))
    .slice(0, 3) || [];

  if (loading) {
    return <div className="loading">Загрузка...</div>;
  }

  if (!channel) {
    return <div className="error">Ошибка загрузки канала</div>;
  }

  return (
    <div className="my-channel-container">
      <div className="channel-header">
        <div className="channel-avatar">
          {channel.profile.avatar ? (
            <img src={channel.profile.avatar} alt={channel.profile.nickname} />
          ) : (
            <div className="avatar-placeholder">{channel.profile.nickname[0]}</div>
          )}
        </div>
        <div className="channel-info">
          <h1>{channel.profile.nickname}</h1>
          <div className="channel-stats">
            <span>{channel.profile.count_videos} видео</span>
            <span>•</span>
            <span>{channel.profile.count_views} просмотров</span>
            <span>•</span>
            <span>Баланс: {channel.profile.balance.toFixed(2)} ₽</span>
          </div>
        </div>
      </div>

      <div className="channel-content">
        <div className="channel-videos">
          <h2>Мои видео</h2>
          <div className="videos-grid">
            {channel.videos.map((video) => (
              <div key={video.id} className="video-card">
                <Link to={`/video/${video.id}`}>
                  <div className="video-preview">
                    <img src={video.preview} alt={video.name} />
                  </div>
                  <div className="video-info">
                    <h3>{video.name}</h3>
                    <p className="video-stats">
                      {video.views} просмотров • {formatDate(video.created_at)}
                    </p>
                    {video.status && (
                      <p className="video-status">Статус: {video.status}</p>
                    )}
                  </div>
                </Link>
                <div className="video-actions">
                  <Link
                    to={`/edit-video/${video.id}`}
                    className="edit-button"
                  >
                    Редактировать
                  </Link>
                  <button
                    onClick={() => handleDelete(video.id)}
                    className="delete-button"
                  >
                    Удалить
                  </button>
                </div>
              </div>
            ))}
          </div>

          {channel.videos.length === 0 && (
            <div className="no-videos">Нет видео</div>
          )}

          {lastPage > 1 && (
            <div className="pagination">
              <button
                onClick={() => setCurrentPage(currentPage - 1)}
                disabled={currentPage === 1}
                className="pagination-button"
              >
                Назад
              </button>
              <span className="pagination-info">
                Страница {currentPage} из {lastPage}
              </span>
              <button
                onClick={() => setCurrentPage(currentPage + 1)}
                disabled={currentPage === lastPage}
                className="pagination-button"
              >
                Вперед
              </button>
            </div>
          )}
        </div>

        {topDonations.length > 0 && (
          <div className="channel-donations">
            <h2>Топ 3 донатеров</h2>
            <div className="donations-list">
              {topDonations.map((donation, index) => (
                <div key={index} className="donation-card">
                  <div className="donation-sum">{parseFloat(donation.sum).toFixed(2)} ₽</div>
                  <div className="donation-donater">{donation.donater}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default MyChannel;

