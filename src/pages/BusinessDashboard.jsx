import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'

function BusinessDashboard() {
  const navigate = useNavigate()

  const [businesses, setBusinesses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    loadBusinesses()
  }, [])

  async function loadBusinesses() {
    setLoading(true)
    setError('')

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      navigate('/login')
      return
    }

    try {
      const { data: businessData, error: businessError } =
        await supabase
          .from('businesses')
          .select('*')
          .eq('owner_id', user.id)
          .order('created_at', { ascending: false })

      if (businessError) {
        throw businessError
      }

      const businessList = businessData || []

      let products = []

      if (businessList.length > 0) {
        const businessIds = businessList.map(
          (business) => business.id
        )

        const { data: productData, error: productError } =
          await supabase
            .from('products')
            .select('id, business_id')
            .in('business_id', businessIds)

        if (productError) {
          console.error(productError)
        } else {
          products = productData || []
        }
      }

      let reviews = []

      if (products.length > 0) {
        const productIds = products.map(
          (product) => product.id
        )

        const { data: reviewData, error: reviewError } =
          await supabase
            .from('reviews')
            .select('product_id, rating')
            .in('product_id', productIds)

        if (reviewError) {
          console.error(reviewError)
        } else {
          reviews = reviewData || []
        }
      }

      const businessesWithRatings =
        businessList.map((business) => {
          const businessProductIds = products
            .filter(
              (product) =>
                product.business_id === business.id
            )
            .map((product) => product.id)

          const businessReviews = reviews.filter(
            (review) =>
              businessProductIds.includes(
                review.product_id
              )
          )

          const reviewCount =
            businessReviews.length

          const averageRating =
            reviewCount > 0
              ? (
                  businessReviews.reduce(
                    (sum, review) =>
                      sum + Number(review.rating),
                    0
                  ) / reviewCount
                ).toFixed(1)
              : null

          return {
            ...business,
            productCount:
              businessProductIds.length,
            reviewCount,
            averageRating,
          }
        })

      setBusinesses(businessesWithRatings)

    } catch (err) {
      console.error(err)
      setError(
        err.message ||
          'Unable to load businesses.'
      )
    } finally {
      setLoading(false)
    }
  }

  async function handleRemoveBusiness(business) {
    const confirmed = window.confirm(
      `Are you sure you want to remove "${business.name}"?`
    )

    if (!confirmed) {
      return
    }

    try {
      setError('')

      const { error: productDeleteError } =
        await supabase
          .from('products')
          .delete()
          .eq('business_id', business.id)

      if (productDeleteError) {
        throw productDeleteError
      }

      const { error: businessDeleteError } =
        await supabase
          .from('businesses')
          .delete()
          .eq('id', business.id)

      if (businessDeleteError) {
        throw businessDeleteError
      }

      await loadBusinesses()

    } catch (err) {
      console.error(err)

      setError(
        err.message ||
          'Unable to remove this business.'
      )
    }
  }

  function getBusinessIcon(category) {
    const icons = {
      Food: '🍴',
      Restaurant: '🍽️',
      Bakery: '🥐',
      Electronics: '💻',
      Clothing: '👕',
      Medical: '⚕️',
      Services: '🎓',
      Other: '🏪',
    }

    return icons[category] || '🏪'
  }

  function getCategoryClass(category) {
    return (
      category
        ?.toLowerCase()
        .replace(/\s+/g, '-') ||
      'other'
    )
  }

  const totalProducts =
    businesses.reduce(
      (sum, business) =>
        sum +
        (business.productCount || 0),
      0
    )

  const totalReviews =
    businesses.reduce(
      (sum, business) =>
        sum +
        (business.reviewCount || 0),
      0
    )

  const allRatings = businesses
    .filter(
      (business) =>
        business.averageRating
    )
    .map((business) =>
      Number(business.averageRating)
    )

  const overallRating =
    allRatings.length > 0
      ? (
          allRatings.reduce(
            (sum, rating) =>
              sum + rating,
            0
          ) / allRatings.length
        ).toFixed(1)
      : '—'

  return (
    <div className="business-dashboard">

      {/* SIDEBAR */}

      <aside className="dashboard-sidebar">

        <div className="dashboard-brand">

          <div className="dashboard-logo">
            🛍️
          </div>

          <div>
            <h2>
              LocalLift
            </h2>

            <span>
              Your Campus Marketplace
            </span>
          </div>

        </div>

        <nav className="dashboard-nav">

          <Link
            to="/"
            className="dashboard-nav-item dashboard-nav-visible"
          >
            <span>⌂</span>
            Home
          </Link>

          <Link
            to="/business-dashboard"
            className="dashboard-nav-item dashboard-nav-visible active"
          >
            <span>▣</span>
            Business Dashboard
          </Link>

          <Link
            to="/register-business"
            className="dashboard-nav-item dashboard-nav-visible"
          >
            <span>⊕</span>
            Register Business
          </Link>

          <Link
            to="/business-dashboard"
            className="dashboard-nav-item dashboard-nav-visible"
          >
            <span>♜</span>
            My Businesses
          </Link>

          <Link
            to="/profile"
            className="dashboard-nav-item dashboard-nav-visible"
          >
            <span>♙</span>
            Profile
          </Link>

        </nav>

      </aside>


      {/* MAIN CONTENT */}

      <main className="dashboard-main">

        {/* TOP BAR */}

        <div className="dashboard-topbar">

          <div className="dashboard-search">

            🔍

            <input
              type="text"
              placeholder="Search businesses, products, or services..."
            />

          </div>

          <div className="dashboard-user">

            <span className="dashboard-bell">
              🔔
            </span>

            <div className="dashboard-user-avatar">
              R
            </div>

            <div className="dashboard-user-info">

              <strong>
                Raghvendra
              </strong>

              <span>
                Business Owner
              </span>

            </div>

          </div>

        </div>


        {/* HERO */}

        <section className="dashboard-hero">

          <Link
            to="/profile"
            className="dashboard-back-profile"
          >
            ← Back to Profile
          </Link>

          <div className="dashboard-hero-content">

            <div>

              <span className="dashboard-label">
                BUSINESS DASHBOARD
              </span>

              <h1>
                My Businesses
              </h1>

              <p>
                Manage, grow and showcase your local
                businesses from one place.
              </p>

            </div>

            <Link
              to="/register-business"
              className="dashboard-register-btn"
            >
              ＋ Register Business
            </Link>

          </div>

        </section>


        {/* ERROR */}

        {error && (
          <div className="dashboard-error">
            {error}
          </div>
        )}


        {/* STATISTICS */}

        <section className="dashboard-stats">

          <div className="dashboard-stat-card">

            <div className="dashboard-stat-icon business-stat">
              🏪
            </div>

            <div>
              <span>
                Your Businesses
              </span>

              <strong>
                {businesses.length}
              </strong>
            </div>

          </div>


          <div className="dashboard-stat-card">

            <div className="dashboard-stat-icon product-stat">
              📦
            </div>

            <div>
              <span>
                Total Products
              </span>

              <strong>
                {totalProducts}
              </strong>
            </div>

          </div>


          <div className="dashboard-stat-card">

            <div className="dashboard-stat-icon rating-stat">
              ⭐
            </div>

            <div>
              <span>
                Average Rating
              </span>

              <strong>
                {overallRating}
              </strong>
            </div>

          </div>


          <div className="dashboard-stat-card">

            <div className="dashboard-stat-icon review-stat">
              👥
            </div>

            <div>
              <span>
                Total Reviews
              </span>

              <strong>
                {totalReviews}
              </strong>
            </div>

          </div>

        </section>


        {/* BUSINESS SECTION */}

        <section className="dashboard-business-section">

          <div className="dashboard-section-heading">

            <div>

              <div className="dashboard-section-title">

                <span className="section-title-icon">
                  🏪
                </span>

                <div>

                  <h2>
                    Manage Your Businesses
                  </h2>

                  <p>
                    View, update and manage all your
                    registered businesses.
                  </p>

                </div>

              </div>

            </div>

            <span className="business-count-badge">

              {businesses.length} Business

              {businesses.length !== 1
                ? 'es'
                : ''}

            </span>

          </div>


          {/* LOADING */}

          {loading && (
            <div className="dashboard-loading">
              Loading your businesses...
            </div>
          )}


          {/* EMPTY */}

          {!loading &&
            businesses.length === 0 && (

              <div className="dashboard-empty">

                <div className="empty-business-icon">
                  🏪
                </div>

                <h2>
                  No businesses registered
                </h2>

                <p>
                  Register your first business and
                  start building your local presence.
                </p>

                <Link
                  to="/register-business"
                  className="dashboard-register-btn"
                >
                  ＋ Register Your Business
                </Link>

              </div>

            )}


          {/* BUSINESS CARDS */}

          {!loading &&
            businesses.length > 0 && (

              <div className="dashboard-business-grid">

                {businesses.map((business) => (

                  <article
                    className={`dashboard-business-card ${getCategoryClass(
                      business.category
                    )}`}
                    key={business.id}
                  >

                    {/* CARD COVER */}

                    <div className="business-card-cover">

                      {/* RATING - TOP LEFT */}

                      <div
                        className="business-rating-badge"
                        style={{
                          position: 'absolute',
                          top: '18px',
                          left: '18px',
                          zIndex: 5,
                        }}
                      >

                        <span>
                          ⭐
                        </span>

                        <strong>
                          {business.averageRating ||
                            '—'}
                        </strong>

                        <small>
                          (
                          {business.reviewCount}{' '}

                          {business.reviewCount === 1
                            ? 'review'
                            : 'reviews'}

                          )
                        </small>

                      </div>


                      <span className="business-category-pill">

                        {getBusinessIcon(
                          business.category
                        )}

                        {' '}

                        {business.category}

                      </span>

                    </div>


                    {/* CARD BODY */}

                    <div className="business-card-body">

                      <div className="business-card-main">

                        <div className="business-card-icon">

                          {getBusinessIcon(
                            business.category
                          )}

                        </div>


                        <div className="business-card-title">

                          <h3>
                            {business.name}
                          </h3>

                          <p>
                            {business.description ||
                              'Local business'}
                          </p>

                        </div>

                      </div>


                      {/* CONTACT */}

                      <div className="business-contact-row">

                        <span>
                          📍 {business.address}
                        </span>

                        <span className="contact-divider">
                          |
                        </span>

                        <span>
                          📞 {business.phone}
                        </span>

                      </div>


                      {/* ACTIONS */}

                      <div className="business-card-actions">

                        <Link
                          to={`/business/${business.id}`}
                          className="view-business-dashboard-btn"
                        >
                          ◉&nbsp; View Business
                        </Link>

                        <Link
                          to={`/business/${business.id}/manage`}
                          className="manage-business-dashboard-btn"
                        >
                          ✎&nbsp; Manage Business
                        </Link>

                        <Link
                          to={`/business/${business.id}/analytics`}
                          className="analytics-business-dashboard-btn"
                        >
                          📊&nbsp; Analytics
                        </Link>

                      </div>


                      {/* REMOVE */}

                      <button
                        className="remove-business-btn"
                        onClick={() =>
                          handleRemoveBusiness(
                            business
                          )
                        }
                      >
                        🗑 Remove Business
                      </button>

                    </div>

                  </article>

                ))}

              </div>

            )}


          {/* GROWTH BANNER */}

          {!loading &&
            businesses.length > 0 && (

              <div className="dashboard-growth-banner">

                <div className="growth-icon">
                  🚀
                </div>

                <div>

                  <h3>
                    Grow your local presence
                  </h3>

                  <p>
                    Add products, collect customer
                    reviews and use feedback to
                    improve your business.
                  </p>

                </div>

                <div className="growth-decoration">
                  🏪
                </div>

              </div>

            )}

        </section>

      </main>

    </div>
  )
}

export default BusinessDashboard