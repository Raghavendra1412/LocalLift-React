import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'

function Businesses() {
  const [businesses, setBusinesses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [sortBy, setSortBy] = useState('Highest Rated')

  const categories = [
    'All',
    'Food',
    'Electronics',
    'Restaurants',
    'Clothing',
    'Bakery',
    'Medical',
    'Services',
    'Other',
  ]

  useEffect(() => {
    loadBusinesses()
  }, [])

  async function loadBusinesses() {
    setLoading(true)
    setError('')

    const { data, error } = await supabase
      .from('businesses')
      .select(`
        *,
        products (
          id,
          reviews (
            id,
            rating
          )
        )
      `)
      .order('created_at', { ascending: false })

    if (error) {
      console.error(error)
      setError(error.message)
      setBusinesses([])
    } else {
      const businessesWithRatings = (data || []).map(
        (business) => {
          const reviews = (business.products || []).flatMap(
            (product) => product.reviews || []
          )

          const reviewCount = reviews.length

          const averageRating =
            reviewCount > 0
              ? reviews.reduce(
                  (sum, review) =>
                    sum + Number(review.rating),
                  0
                ) / reviewCount
              : null

          return {
            ...business,
            rating: averageRating,
            reviews: reviewCount,
          }
        }
      )

      setBusinesses(businessesWithRatings)
    }

    setLoading(false)
  }

  const filteredBusinesses = useMemo(() => {
    let result = [...businesses]

    if (search.trim()) {
      const term = search.toLowerCase()

      result = result.filter((business) => {
        return (
          business.name?.toLowerCase().includes(term) ||
          business.category?.toLowerCase().includes(term) ||
          business.description?.toLowerCase().includes(term) ||
          business.location?.toLowerCase().includes(term) ||
          business.address?.toLowerCase().includes(term)
        )
      })
    }

    if (category !== 'All') {
      result = result.filter(
        (business) =>
          business.category?.toLowerCase() ===
          category.toLowerCase()
      )
    }

    if (sortBy === 'Highest Rated') {
      result.sort(
        (a, b) =>
          Number(b.rating || 0) -
          Number(a.rating || 0)
      )
    }

    if (sortBy === 'Most Reviewed') {
      result.sort(
        (a, b) =>
          Number(b.reviews || 0) -
          Number(a.reviews || 0)
      )
    }

    if (sortBy === 'Newest') {
      result.sort(
        (a, b) =>
          new Date(b.created_at) -
          new Date(a.created_at)
      )
    }

    return result
  }, [businesses, search, category, sortBy])

  function getCategoryIcon(category) {
    const icons = {
      Food: '🍴',
      Electronics: '💻',
      Restaurants: '🍽️',
      Clothing: '👕',
      Bakery: '🥐',
      Medical: '⚕️',
      Services: '🛠️',
      Other: '•••',
    }

    return icons[category] || '🏪'
  }

  function getBusinessImage(business) {
    return (
      business.image_url ||
      business.image ||
      null
    )
  }

  return (
    <div className="businesses-page">

      {/* HERO */}
      <section className="businesses-hero">

        <div className="businesses-hero-content">

          <h1>
            Explore{' '}
            <span>Businesses</span>
          </h1>

          <p>
            Discover local businesses, explore their
            products, read reviews and support your
            campus community.
          </p>

        </div>

        <div className="businesses-hero-store">
          <div className="store-sign">
            LocalLift
          </div>

          <div className="store-roof">
            <span></span>
            <span></span>
            <span></span>
            <span></span>
            <span></span>
          </div>

          <div className="store-body">

            <div className="store-door">
              <span>OPEN</span>
            </div>

            <div className="store-window"></div>

          </div>

          <div className="store-plant plant-left">
            🌿
          </div>

          <div className="store-plant plant-right">
            🌿
          </div>
        </div>

      </section>

      {/* SEARCH + FILTER */}
      <section className="businesses-controls">

        <div className="business-search">

          <span className="search-icon">
            🔍
          </span>

          <input
            type="text"
            placeholder="Search for businesses, products or categories..."
            value={search}
            onChange={(e) =>
              setSearch(e.target.value)
            }
          />

        </div>

        <select
          className="category-select"
          value={category}
          onChange={(e) =>
            setCategory(e.target.value)
          }
        >
          {categories.map((item) => (
            <option key={item} value={item}>
              {item === 'All'
                ? 'All Categories'
                : item}
            </option>
          ))}
        </select>

      </section>

      {/* CATEGORY PILLS */}
      <section className="business-category-row">

        {categories.map((item) => (
          <button
            key={item}
            type="button"
            className={
              category === item
                ? 'business-category-btn active'
                : 'business-category-btn'
            }
            onClick={() => setCategory(item)}
          >
            <span>
              {item === 'All'
                ? '▦'
                : getCategoryIcon(item)}
            </span>

            {item}
          </button>
        ))}

      </section>

      {/* BUSINESS HEADER */}
      <section className="business-list-header">

        <div>
          <h2>
            All Businesses{' '}
            <span>
              ({filteredBusinesses.length})
            </span>
          </h2>
        </div>

        <div className="business-sort">

          <label>
            Sort by:
          </label>

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value)
            }
          >
            <option>
              Highest Rated
            </option>

            <option>
              Most Reviewed
            </option>

            <option>
              Newest
            </option>
          </select>

        </div>

      </section>

      {/* BUSINESS LIST */}
      {loading ? (

        <div className="businesses-message">
          <div className="businesses-spinner"></div>
          <p>Loading businesses...</p>
        </div>

      ) : error ? (

        <div className="businesses-message error">

          <h3>
            Unable to load businesses
          </h3>

          <p>
            {error}
          </p>

          <button
            type="button"
            onClick={loadBusinesses}
            className="business-retry-btn"
          >
            Try Again
          </button>

        </div>

      ) : filteredBusinesses.length === 0 ? (

        <div className="businesses-empty">

          <div className="empty-business-icon">
            🏪
          </div>

          <h3>
            No businesses found
          </h3>

          <p>
            Try another search or category.
          </p>

        </div>

      ) : (

        <div className="business-grid">

          {filteredBusinesses.map((business) => {

            const image =
              getBusinessImage(business)

            const rating =
              Number(business.rating || 0)

            const reviewCount =
              Number(business.reviews || 0)

            return (
              <article
                className="business-modern-card"
                key={business.id}
              >

                {/* IMAGE */}
                <div className="business-card-image">

                  {image ? (

                    <img
                      src={image}
                      alt={business.name}
                    />

                  ) : (

                    <div className="business-image-placeholder">
                      <span>
                        {getCategoryIcon(
                          business.category
                        )}
                      </span>
                    </div>

                  )}

                  <button
                    type="button"
                    className="business-favorite-btn"
                    aria-label="Favorite business"
                  >
                    ♡
                  </button>

                  <span className="business-card-category">
                    {getCategoryIcon(
                      business.category
                    )}{' '}
                    {business.category}
                  </span>

                </div>

                {/* CONTENT */}
                <div className="business-card-content">

                  <h3>
                    {business.name}
                  </h3>

                  <div className="business-rating-row">

                    <span className="business-star">
                      ★
                    </span>

                    <strong>
                      {rating
                        ? rating.toFixed(1)
                        : '—'}
                    </strong>

                    <span className="business-review-count">
                      ({reviewCount} reviews)
                    </span>

                  </div>

                  <p className="business-card-description">
                    {business.description ||
                      'Explore products and services from this local business.'}
                  </p>

                  <div className="business-card-bottom">

                    <span className="business-open">
                      <span className="open-dot"></span>
                      Open
                    </span>

                    <span className="business-location-small">
                      📍{' '}
                      {business.location ||
                        business.address ||
                        'Location unavailable'}
                    </span>

                  </div>

                  <Link
                    to={`/business/${business.id}`}
                    className="business-view-btn"
                  >
                    View Business
                    <span>→</span>
                  </Link>

                </div>

              </article>
            )
          })}

        </div>
      )}

    </div>
  )
}

export default Businesses