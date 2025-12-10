import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../services/api';
import './VideoDetail.css';

function VideoDetail() {
  const { id } = useParams();
  const [video, setVideo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    loadVideo();
  }, [id]);

  const loadVideo = async () => {
    try {
      const response = await api.getVideo(id);
      setVideo(response.data.video);
    } catch (error) {
      console.error('Error loading video:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ru-RU');
  };

  if (loading) {
    return <div className="loading">Загрузка...</div>;
  }

  if (!video) {
    return <div className="error">Видео не найдено</div>;
  }

  return (
    <div className="video-detail-container">
      <div className="video-player-container">
        {!playing && video.preview && (
          <div className="video-poster" onClick={() => setPlaying(true)}>
            <img src={video.preview} alt={video.name} />
            <div className="play-button">▶</div>
          </div>
        )}
        {playing && (
          <video
            controls
            autoPlay
            className="video-player"
            poster={video.preview}
          >
            <source src={video.video} type="video/mp4" />
            Ваш браузер не поддерживает видео.
          </video>
        )}
      </div>

      <div className="video-detail-info">
        <h1>{video.name}</h1>
        <div className="video-meta">
          <span>{video.views} просмотров</span>
          <span>•</span>
          <span>{formatDate(video.created_at)}</span>
          <span>•</span>
          <Link to={`/channel/${video.author}`} className="video-author-link">
            {video.author}
          </Link>
        </div>
        <div className="video-description">
          <h3>Описание</h3>
          <p>{video.description || 'Нет описания'}</p>
        </div>
      </div>
    </div>
  );
}

export default VideoDetail;

