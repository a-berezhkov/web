import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../services/api';
import DonateModal from '../components/DonateModal';
import './Channel.css';

function Channel({ user, showToast }) {
  const { nickname } = useParams();
  const [channel, setChannel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [showDonateModal, setShowDonateModal] = useState(false);
  const [payUrl, setPayUrl] = useState(null);

  useEffect(() => {
    loadChannel();
  }, [nickname, currentPage]);

  const loadChannel = async () => {
    try {
      const response = await api.getChannel(nickname, currentPage);
      setChannel(response.data);
      setCurrentPage(response.data.current_page);
      setLastPage(response.data.last_page);
    } catch (error) {
      console.error('Error loading channel:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDonate = async (sum) => {
    try {
      const response = await api.supportAuthor(nickname, sum);
      setPayUrl(response.pay_url);
    } catch (error) {
      if (error.errors) {
        throw error;
      }
      showToast('Ошибка при создании доната');
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ru-RU');
  };

  if (loading) {
    return <div className="loading">Загрузка...</div>;
  }

  if (!channel) {
    return <div className="error">Канал не найден</div>;
  }

  return (
    <div className="channel-container">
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
          </div>
        </div>
        {user && (
          <button
            onClick={() => setShowDonateModal(true)}
            className="donate-button"
          >
            Задонатить
          </button>
        )}
      </div>

      <div className="channel-videos">
        <h2>Видео</h2>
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
                </div>
              </Link>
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

      {showDonateModal && (
        <DonateModal
          onClose={() => {
            setShowDonateModal(false);
            setPayUrl(null);
          }}
          onDonate={handleDonate}
          payUrl={payUrl}
        />
      )}
    </div>
  );
}

export default Channel;

