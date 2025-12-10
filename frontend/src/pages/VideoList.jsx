import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import './VideoList.css';

function VideoList() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [query, setQuery] = useState(() => {
    return localStorage.getItem('videoList_query') || '';
  });
  const [minViews, setMinViews] = useState(() => {
    return localStorage.getItem('videoList_minViews') || '';
  });
  const [maxViews, setMaxViews] = useState(() => {
    return localStorage.getItem('videoList_maxViews') || '';
  });
  const [sort, setSort] = useState(() => {
    return localStorage.getItem('videoList_sort') || '';
  });
  const [searchInput, setSearchInput] = useState(query);

  useEffect(() => {
    const savedPage = localStorage.getItem('videoList_page');
    if (savedPage) {
      setCurrentPage(parseInt(savedPage));
    }
  }, []);

  useEffect(() => {
    loadVideos();
  }, [currentPage, query, minViews, maxViews, sort]);

  useEffect(() => {
    localStorage.setItem('videoList_query', query);
    localStorage.setItem('videoList_minViews', minViews);
    localStorage.setItem('videoList_maxViews', maxViews);
    localStorage.setItem('videoList_sort', sort);
    localStorage.setItem('videoList_page', currentPage.toString());
  }, [query, minViews, maxViews, sort, currentPage]);

  const loadVideos = async () => {
    setLoading(true);
    try {
      const params = {
        page: currentPage,
      };
      if (query) params.query = query;
      if (minViews) params.min_views = minViews;
      if (maxViews) params.max_views = maxViews;
      if (sort) params.sort = sort;

      const response = await api.getVideos(params);
      setVideos(response.data.videos);
      setCurrentPage(response.data.current_page);
      setLastPage(response.data.last_page);
    } catch (error) {
      console.error('Error loading videos:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchBlur = () => {
    setQuery(searchInput);
    setCurrentPage(1);
  };

  const handleFilterChange = (filterName, value) => {
    if (filterName === 'minViews') setMinViews(value);
    if (filterName === 'maxViews') setMaxViews(value);
    if (filterName === 'sort') setSort(value);
    setCurrentPage(1);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ru-RU');
  };

  if (loading && videos.length === 0) {
    return <div className="loading">Загрузка...</div>;
  }

  return (
    <div className="video-list-container">
      <div className="video-list-header">
        <h1>Лента всех видео</h1>
        
        <div className="filters">
          <div className="filter-group">
            <input
              type="text"
              placeholder="Поиск по названию или никнейму..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onBlur={handleSearchBlur}
              className="search-input"
            />
          </div>

          <div className="filter-group">
            <label>Мин. просмотры:</label>
            <input
              type="number"
              value={minViews}
              onChange={(e) => handleFilterChange('minViews', e.target.value)}
              className="filter-input"
            />
          </div>

          <div className="filter-group">
            <label>Макс. просмотры:</label>
            <input
              type="number"
              value={maxViews}
              onChange={(e) => handleFilterChange('maxViews', e.target.value)}
              className="filter-input"
            />
          </div>

          <div className="filter-group">
            <label>Сортировка:</label>
            <select
              value={sort}
              onChange={(e) => handleFilterChange('sort', e.target.value)}
              className="filter-select"
            >
              <option value="">По дате</option>
              <option value="asc">По просмотрам (возр.)</option>
              <option value="desc">По просмотрам (убыв.)</option>
            </select>
          </div>
        </div>
      </div>

      <div className="videos-grid">
        {videos.map((video) => (
          <div key={video.id} className="video-card">
            <Link to={`/video/${video.id}`}>
              <div className="video-preview">
                <img src={video.preview} alt={video.name} />
              </div>
              <div className="video-info">
                <h3>{video.name}</h3>
                <p className="video-author">
                  <Link to={`/channel/${video.author}`} onClick={(e) => e.stopPropagation()}>
                    {video.author}
                  </Link>
                </p>
                <p className="video-stats">
                  {video.views} просмотров • {formatDate(video.created_at)}
                </p>
              </div>
            </Link>
          </div>
        ))}
      </div>

      {videos.length === 0 && !loading && (
        <div className="no-videos">Видео не найдены</div>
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
  );
}

export default VideoList;

