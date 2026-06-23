import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  TextField,
  Select,
  MenuItem,
  Button,
  Alert,
} from '@mui/material';
import { Search as SearchIcon, Add as AddIcon, Clear as ClearIcon } from '@mui/icons-material';
import API from '../api/axios';
import '../styles/Listings.css';

const CATEGORIES = [
  'Electronics',
  'Books',
  'Bicycles',
  'Hostel Essentials',
  'Clothing',
  'Sports',
  'Others',
];

const CONDITIONS = ['New', 'Like New', 'Good', 'Fair'];

const Listings = () => {
  const navigate = useNavigate();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [condition, setCondition] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const fetchListings = async (overrideParams = null) => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      const currentSearch = overrideParams && 'search' in overrideParams ? overrideParams.search : search;
      const currentCategory = overrideParams && 'category' in overrideParams ? overrideParams.category : category;
      const currentCondition = overrideParams && 'condition' in overrideParams ? overrideParams.condition : condition;
      const currentMinPrice = overrideParams && 'minPrice' in overrideParams ? overrideParams.minPrice : minPrice;
      const currentMaxPrice = overrideParams && 'maxPrice' in overrideParams ? overrideParams.maxPrice : maxPrice;

      if (currentSearch) params.search = currentSearch;
      if (currentCategory) params.category = currentCategory;
      if (currentCondition) params.condition = currentCondition;
      if (currentMinPrice) params.minPrice = currentMinPrice;
      if (currentMaxPrice) params.maxPrice = currentMaxPrice;

      const res = await API.get('/listings', { params });
      if (res.data.success) {
        setListings(res.data.data);
      } else {
        setError('Failed to fetch listings');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Server error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchListings();
  }, [category, condition]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchListings();
  };

  const handleClearFilters = () => {
    setSearch('');
    setCategory('');
    setCondition('');
    setMinPrice('');
    setMaxPrice('');
    fetchListings({
      search: '',
      category: '',
      condition: '',
      minPrice: '',
      maxPrice: '',
    });
  };

  return (
    <div className="listings-page">
      <div className="listings-header">
        <div>
          <h1 className="listings-title">Campus Marketplace</h1>
          <p className="listings-subtitle">Buy and sell items with students from NIT Warangal</p>
        </div>
        <Button
          component={Link}
          to="/listings/create"
          variant="contained"
          color="primary"
          startIcon={<AddIcon />}
          className="sell-button"
        >
          Sell Item
        </Button>
      </div>

      <div className="listings-content">
        {/* Search & Filter Sidebar */}
        <aside className="filters-sidebar">
          <form onSubmit={handleSearchSubmit} className="filters-form">
            <h3 className="sidebar-title">Filters</h3>

            <div className="filter-group">
              <label className="filter-label">Search</label>
              <TextField
                placeholder="Search items..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                size="small"
                fullWidth
                InputProps={{
                  startAdornment: <SearchIcon style={{ color: '#8899aa', marginRight: '8px' }} />,
                }}
              />
            </div>

            <div className="filter-group">
              <label className="filter-label">Category</label>
              <Select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                displayEmpty
                size="small"
                fullWidth
              >
                <MenuItem value="">All Categories</MenuItem>
                {CATEGORIES.map((cat) => (
                  <MenuItem key={cat} value={cat}>
                    {cat}
                  </MenuItem>
                ))}
              </Select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Condition</label>
              <Select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                displayEmpty
                size="small"
                fullWidth
              >
                <MenuItem value="">All Conditions</MenuItem>
                {CONDITIONS.map((cond) => (
                  <MenuItem key={cond} value={cond}>
                    {cond}
                  </MenuItem>
                ))}
              </Select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Price Range (₹)</label>
              <div className="price-inputs">
                <TextField
                  placeholder="Min"
                  type="number"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  size="small"
                />
                <span className="price-separator">-</span>
                <TextField
                  placeholder="Max"
                  type="number"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  size="small"
                />
              </div>
            </div>

            <div className="filter-actions">
              <Button type="submit" variant="contained" color="primary" fullWidth>
                Apply Filters
              </Button>
              <Button
                type="button"
                variant="outlined"
                color="secondary"
                startIcon={<ClearIcon />}
                onClick={handleClearFilters}
                fullWidth
              >
                Clear
              </Button>
            </div>
          </form>
        </aside>

        {/* Listings Display Section */}
        <main className="listings-container">
          {error && <Alert severity="error" className="alert" onClose={()=>setError('')}>{error}</Alert>}

          {loading ? (
            <>
              <div className='spinBox'>
                <div className="spinner"></div>
              </div>
            </>
          ) : listings.length === 0 ? (
            <div className="empty-listings">
              <h2>No Listings Found</h2>
              <p>Try broadening your keywords or adjusting filters.</p>
            </div>
          ) : (
            <div className="listings-grid">
              {listings.map((listing) => (
                <div
                  key={listing._id}
                  className="listing-card"
                  onClick={() => navigate(`/listings/${listing._id}`)}
                >
                  <div className="card-image-wrapper">
                    <img
                      src={listing.image}
                      alt={listing.title}
                      className="card-image"
                    />
                    <span className="card-category">{listing.category}</span>
                  </div>
                  <div className="card-details">
                    <h3 className="card-title">{listing.title}</h3>
                    <div className="card-meta">
                      <span className="card-price">₹{listing.price}</span>
                      <span className={`card-condition cond-${listing.condition.toLowerCase().replace(' ', '-')}`}>
                        {listing.condition}
                      </span>
                    </div>
                    <div className="card-seller">
                      <span className="seller-name">Seller: {listing.seller?.fullName}</span>
                      <span className="seller-score">★ {listing.seller?.trustScore || 0}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Listings;
