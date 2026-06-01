import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';

function App() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [posts, setPosts] = useState([]);
  const [meta, setMeta] = useState({});
  const [loading, setLoading] = useState(false);

  // Scroll States
  const [hideHeader, setHideHeader] = useState(false);
  const [transparentHeader, setTransparentHeader] = useState(false);
  const [bannerOffset, setBannerOffset] = useState(0);

  // Initialize states from URL or defaults
  const page = parseInt(searchParams.get('page')) || 1;
  const size = parseInt(searchParams.get('size')) || 10;
  const sort = searchParams.get('sort') || '-published_at';

  useEffect(() => {
    let lastScrollTop = window.pageYOffset || document.documentElement.scrollTop;

    const handleScroll = () => {
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      
      // Header Logic
      if (scrollTop > lastScrollTop) {
        setHideHeader(true);
      } else {
        setHideHeader(false);
        setTransparentHeader(scrollTop > 50);
      }
      lastScrollTop = scrollTop <= 0 ? 0 : scrollTop;

      // Banner Parallax Logic
      if (scrollTop < 600) {
        setBannerOffset(scrollTop * 0.4);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    fetchData();
  }, [page, size, sort]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // NOTE: We use /api to hit the proxy configured in vite.config.js
      const response = await axios.get('/api/ideas', {
        params: {
          'page[number]': page,
          'page[size]': size,
          'append[]': ['small_image', 'medium_image'],
          'sort': sort
        },
        paramsSerializer: { indexes: null } // ensures append[]=small_image&append[]=medium_image
      });
      setPosts(response.data.data);
      setMeta(response.data.meta);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateParams = (newParams) => {
    const current = Object.fromEntries([...searchParams]);
    setSearchParams({ ...current, ...newParams });
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase();
  };

  const renderPagination = () => {
    if (!meta || meta.last_page <= 1) return null;
    const totalPages = meta.last_page;
    const currentPage = meta.current_page;
    
    let startPage = Math.max(1, currentPage - 2);
    let endPage = Math.min(totalPages, startPage + 4);
    if (endPage - startPage < 4) startPage = Math.max(1, endPage - 4);

    const pages = [];
    for (let i = startPage; i <= endPage; i++) {
      pages.push(
        <button key={i} className={`page-btn ${i === currentPage ? 'active' : ''}`} onClick={() => updateParams({ page: i })}>
          {i}
        </button>
      );
    }

    return (
      <div className="pagination">
        <button className="page-btn" disabled={currentPage === 1} onClick={() => updateParams({ page: 1 })}>&laquo;</button>
        <button className="page-btn" disabled={currentPage === 1} onClick={() => updateParams({ page: currentPage - 1 })}>&lsaquo;</button>
        {pages}
        <button className="page-btn" disabled={currentPage === totalPages} onClick={() => updateParams({ page: currentPage + 1 })}>&rsaquo;</button>
        <button className="page-btn" disabled={currentPage === totalPages} onClick={() => updateParams({ page: totalPages })}>&raquo;</button>
      </div>
    );
  };

  return (
    <div>
      <header className={`header ${hideHeader ? 'hidden' : ''} ${transparentHeader ? 'transparent' : ''}`}>
        <div className="container header-content">
          <div className="logo">
            <img src="https://suitmedia.com/assets/img/suitmedia-logo-white.svg" alt="Suitmedia" height="40" />
          </div>
          <nav className="main-nav">
            <ul>
              <li><a href="#">Work</a></li>
              <li><a href="#">About</a></li>
              <li><a href="#">Services</a></li>
              <li><a href="#" className="active">Ideas</a></li>
              <li><a href="#">Careers</a></li>
              <li><a href="#">Contact</a></li>
            </ul>
          </nav>
        </div>
      </header>

      <main>
        <section className="banner">
          <div className="banner-image" style={{ transform: `translateY(${bannerOffset}px)` }}></div>
          <div className="banner-content">
            <h1>Ideas</h1>
            <p>Where all our great things begin</p>
          </div>
        </section>

        <section className="list-post-section container">
          <div className="controls-bar">
            <div className="showing-text">
              Showing {meta.from || 0} - {meta.to || 0} of {meta.total || 0}
            </div>
            <div className="controls">
              <div className="control-group">
                <label>Show per page:</label>
                <select value={size} onChange={(e) => updateParams({ size: e.target.value, page: 1 })}>
                  <option value="10">10</option>
                  <option value="20">20</option>
                  <option value="50">50</option>
                </select>
              </div>
              <div className="control-group">
                <label>Sort by:</label>
                <select value={sort} onChange={(e) => updateParams({ sort: e.target.value, page: 1 })}>
                  <option value="-published_at">Newest</option>
                  <option value="published_at">Oldest</option>
                </select>
              </div>
            </div>
          </div>

          {loading ? (
            <p>Loading...</p>
          ) : (
            <div className="grid">
              {posts.map(post => {
                let imageUrl = '';
                if (post.medium_image?.length) imageUrl = post.medium_image[0].url;
                else if (post.small_image?.length) imageUrl = post.small_image[0].url;

                return (
                  <div key={post.id} className="card">
                    <img src={imageUrl || 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs='} alt={post.title} className="card-image" loading="lazy" />
                    <div className="card-content">
                      <div className="card-date">{formatDate(post.published_at)}</div>
                      <div className="card-title">{post.title}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {renderPagination()}
        </section>
      </main>
    </div>
  );
}

export default App;
