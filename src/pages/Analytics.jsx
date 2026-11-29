import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'

function Analytics() {
  const { id } = useParams()

  const [business, setBusiness] = useState(null)
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    loadAnalytics()
  }, [id])

  async function loadAnalytics() {
    setLoading(true)
    setError('')

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      setError('Please login to view analytics.')
      setLoading(false)
      return
    }

    const { data: businessData, error: businessError } =
      await supabase
        .from('businesses')
        .select('id, name, category')
        .eq('id', id)
        .eq('owner_id', user.id)
        .single()

    if (businessError || !businessData) {
      console.error(businessError)
      setError('Business not found or you do not have access.')
      setLoading(false)
      return
    }

    setBusiness(businessData)

    const { data: productData, error: productError } =
      await supabase
        .from('products')
        .select(`
          id,
          name,
          category,
          price,
          reviews (
            id,
            rating,
            comment,
            created_at
          )
        `)
        .eq('business_id', id)
        .order('created_at', {
          ascending: true,
        })

    if (productError) {
      console.error(productError)
      setError(productError.message)
      setLoading(false)
      return
    }

    setProducts(productData || [])
    setLoading(false)
  }

  const allReviews = useMemo(() => {
    return products.flatMap(
      (product) => product.reviews || []
    )
  }, [products])

  const totalReviews = allReviews.length

  const averageRating =
    totalReviews > 0
      ? (
          allReviews.reduce(
            (sum, review) =>
              sum + Number(review.rating),
            0
          ) / totalReviews
        ).toFixed(1)
      : '0.0'

  const positiveReviews =
    totalReviews > 0
      ? Math.round(
          (allReviews.filter(
            (review) => review.rating >= 4
          ).length /
            totalReviews) *
            100
        )
      : 0

  const ratingCounts = {
    5: allReviews.filter(
      (review) => Number(review.rating) === 5
    ).length,

    4: allReviews.filter(
      (review) => Number(review.rating) === 4
    ).length,

    3: allReviews.filter(
      (review) => Number(review.rating) === 3
    ).length,

    2: allReviews.filter(
      (review) => Number(review.rating) === 2
    ).length,

    1: allReviews.filter(
      (review) => Number(review.rating) === 1
    ).length,
  }

  const topProducts = useMemo(() => {
    return products
      .map((product) => {
        const reviews = product.reviews || []

        const average =
          reviews.length > 0
            ? reviews.reduce(
                (sum, review) =>
                  sum + Number(review.rating),
                0
              ) / reviews.length
            : 0

        return {
          ...product,
          reviewCount: reviews.length,
          average,
        }
      })
      .filter((product) => product.reviewCount > 0)
      .sort(
        (a, b) => b.average - a.average
      )
      .slice(0, 5)
  }, [products])

  const improvementProducts = useMemo(() => {
    return products
      .map((product) => {
        const reviews = product.reviews || []

        const average =
          reviews.length > 0
            ? reviews.reduce(
                (sum, review) =>
                  sum + Number(review.rating),
                0
              ) / reviews.length
            : 0

        return {
          ...product,
          reviewCount: reviews.length,
          average,
        }
      })
      .filter(
        (product) =>
          product.reviewCount > 0
      )
      .sort(
        (a, b) => a.average - b.average
      )
      .slice(0, 5)
  }, [products])

  const categoryData = useMemo(() => {
    const categories = {}

    products.forEach((product) => {
      const category =
        product.category || 'Other'

      if (!categories[category]) {
        categories[category] = {
          name: category,
          products: 0,
          reviews: 0,
          ratingTotal: 0,
        }
      }

      categories[category].products += 1

      const reviews =
        product.reviews || []

      categories[category].reviews +=
        reviews.length

      reviews.forEach((review) => {
        categories[category].ratingTotal +=
          Number(review.rating)
      })
    })

    return Object.values(categories)
      .map((category) => ({
        ...category,
        average:
          category.reviews > 0
            ? category.ratingTotal /
              category.reviews
            : 0,
      }))
      .sort(
        (a, b) => b.average - a.average
      )
  }, [products])

  const maxRatingCount = Math.max(
    ...Object.values(ratingCounts),
    1
  )

  function getPercent(count) {
    if (totalReviews === 0) return 0

    return Math.round(
      (count / totalReviews) * 100
    )
  }

  function formatDate(date) {
    return new Date(date).toLocaleDateString(
      'en-IN',
      {
        day: 'numeric',
        month: 'short',
      }
    )
  }

  if (loading) {
    return (
      <div className="analytics-loading">
        <div className="analytics-spinner"></div>
        <p>Loading analytics...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="analytics-error-page">
        <div className="analytics-error-card">
          <div>⚠️</div>
          <h2>Unable to load analytics</h2>
          <p>{error}</p>

          <Link
            to="/business-dashboard"
            className="analytics-back-btn"
          >
            ← Back to Business Dashboard
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="analytics-page">

      {/* SIDEBAR */}

      <aside className="analytics-sidebar">

        <Link
          to="/"
          className="analytics-brand"
        >
          <span className="analytics-brand-icon">
            L
          </span>

          <div>
            <strong>LocalLift</strong>
            <small>
              Local Community Platform
            </small>
          </div>
        </Link>

        <nav className="analytics-nav">

          <Link to="/">
            <span>⌂</span>
            Home
          </Link>

          <Link to="/businesses">
            <span>▣</span>
            Businesses
          </Link>

          <Link to="/business-dashboard">
            <span>▤</span>
            My Businesses
          </Link>

          <Link to="/profile">
            <span>▧</span>
            My Posts
          </Link>

          <Link
            to={`/business/${business.id}/analytics`}
            className="analytics-active"
          >
            <span>▥</span>
            Analytics
          </Link>

          <Link to="/profile">
            <span>●</span>
            Profile
          </Link>

        </nav>

        <div className="analytics-sidebar-bottom">

          <Link to="/profile">
            <span>⚙</span>
            Settings
          </Link>

          <Link
            to="/profile"
            className="analytics-logout"
          >
            <span>⇥</span>
            Logout
          </Link>

        </div>

      </aside>

      {/* MAIN */}

      <main className="analytics-main">

        {/* HEADER */}

        <header className="analytics-topbar">

          <div className="analytics-search">
            🔍
            <span>
              Search for businesses, products, or services...
            </span>
          </div>

          <div className="analytics-account">

            <button>
              🔔
            </button>

            <div className="analytics-user-avatar">
              {business.name
                ?.charAt(0)
                ?.toUpperCase()}
            </div>

            <strong>
              {business.name}
            </strong>

            <span>▾</span>

          </div>

        </header>

        {/* CONTENT */}

        <div className="analytics-content">

          {/* PAGE TITLE */}

          <section className="analytics-heading">

            <div>

              <div className="analytics-title-icon">
                ▥
              </div>

              <div>
                <h1>
                  Business Analytics
                </h1>

                <p>
                  Track customer reviews and
                  product performance.
                </p>
              </div>

            </div>

            <div className="analytics-filters">

              <div className="analytics-business-selector">
                🏪 {business.name}
              </div>

              <div className="analytics-date-selector">
                📅 All Time
              </div>

            </div>

          </section>

          {/* KPI CARDS */}

          <section className="analytics-kpis">

            <div className="analytics-kpi-card">

              <div className="kpi-icon purple">
                💬
              </div>

              <div>
                <strong>
                  {totalReviews}
                </strong>

                <span>
                  Total Reviews
                </span>
              </div>

            </div>

            <div className="analytics-kpi-card">

              <div className="kpi-icon yellow">
                ★
              </div>

              <div>
                <strong>
                  {averageRating}
                </strong>

                <span>
                  Average Rating
                </span>
              </div>

            </div>

            <div className="analytics-kpi-card">

              <div className="kpi-icon green">
                👍
              </div>

              <div>
                <strong>
                  {positiveReviews}%
                </strong>

                <span>
                  Positive Reviews
                </span>
              </div>

            </div>

            <div className="analytics-kpi-card">

              <div className="kpi-icon blue">
                📦
              </div>

              <div>
                <strong>
                  {products.length}
                </strong>

                <span>
                  Total Products
                </span>
              </div>

            </div>

          </section>

          {/* CHART ROW */}

          <section className="analytics-chart-grid">

            {/* RATING DISTRIBUTION */}

            <div className="analytics-card">

              <div className="analytics-card-title">
                <span>★</span>

                <div>
                  <h2>
                    Rating Distribution
                  </h2>

                  <p>
                    How customers rate your products
                  </p>
                </div>
              </div>

              <div className="rating-distribution">

                {[5, 4, 3, 2, 1].map(
                  (rating) => (
                    <div
                      className="rating-row"
                      key={rating}
                    >

                      <div className="rating-label">
                        {rating}
                        <span>★</span>
                      </div>

                      <div className="rating-bar">
                        <div
                          style={{
                            width: `${
                              totalReviews > 0
                                ? (ratingCounts[
                                    rating
                                  ] /
                                    maxRatingCount) *
                                  100
                                : 0
                            }%`,
                          }}
                        ></div>
                      </div>

                      <strong>
                        {ratingCounts[rating]}
                      </strong>

                      <small>
                        {getPercent(
                          ratingCounts[rating]
                        )}
                        %
                      </small>

                    </div>
                  )
                )}

              </div>

            </div>

            {/* REVIEW TREND */}

            <div className="analytics-card">

              <div className="analytics-card-title">

                <span>↗</span>

                <div>
                  <h2>
                    Review Trend
                  </h2>

                  <p>
                    Your customer feedback activity
                  </p>
                </div>

              </div>

              <div className="review-trend">

                {allReviews.length === 0 ? (

                  <div className="chart-empty">
                    No reviews yet
                  </div>

                ) : (

                  <div className="trend-bars">

                    {allReviews
                      .slice()
                      .sort(
                        (a, b) =>
                          new Date(
                            a.created_at
                          ) -
                          new Date(
                            b.created_at
                          )
                      )
                      .slice(-7)
                      .map(
                        (review, index) => (
                          <div
                            className="trend-column"
                            key={review.id}
                          >

                            <div
                              className="trend-bar"
                              style={{
                                height: `${
                                  35 +
                                  Number(
                                    review.rating
                                  ) *
                                    10
                                }%`,
                              }}
                            ></div>

                            <small>
                              {formatDate(
                                review.created_at
                              )}
                            </small>

                          </div>
                        )
                      )}

                  </div>

                )}

              </div>

            </div>

            {/* REVIEW BREAKDOWN */}

            <div className="analytics-card">

              <div className="analytics-card-title">

                <span>★</span>

                <div>
                  <h2>
                    Review Breakdown
                  </h2>

                  <p>
                    Overall customer sentiment
                  </p>
                </div>

              </div>

              <div className="review-breakdown">

                <div
                  className="review-donut"
                  style={{
                    background: `conic-gradient(
                      #22c55e 0 ${
                        getPercent(
                          ratingCounts[5]
                        )
                      }%,
                      #3b82f6 ${
                        getPercent(
                          ratingCounts[5]
                        )}%
                        ${
                          getPercent(
                            ratingCounts[5] +
                              ratingCounts[4]
                          )
                        }%,
                      #facc15 ${
                        getPercent(
                          ratingCounts[5] +
                            ratingCounts[4]
                        )}%
                        ${
                          getPercent(
                            ratingCounts[5] +
                              ratingCounts[4] +
                              ratingCounts[3]
                          )
                        }%,
                      #f97316 ${
                        getPercent(
                          ratingCounts[5] +
                            ratingCounts[4] +
                            ratingCounts[3]
                        )}%
                        ${
                          getPercent(
                            ratingCounts[5] +
                              ratingCounts[4] +
                              ratingCounts[3] +
                              ratingCounts[2]
                          )
                        }%,
                      #ef4444 ${
                        getPercent(
                          ratingCounts[5] +
                            ratingCounts[4] +
                            ratingCounts[3] +
                            ratingCounts[2]
                        )}%
                        100%
                    )`,
                  }}
                >
                  <div>
                    <strong>
                      {totalReviews}
                    </strong>

                    <span>
                      Reviews
                    </span>
                  </div>
                </div>

                <div className="review-legend">

                  <span>
                    <i className="five"></i>
                    5 Star —{' '}
                    {getPercent(
                      ratingCounts[5]
                    )}
                    %
                  </span>

                  <span>
                    <i className="four"></i>
                    4 Star —{' '}
                    {getPercent(
                      ratingCounts[4]
                    )}
                    %
                  </span>

                  <span>
                    <i className="three"></i>
                    3 Star —{' '}
                    {getPercent(
                      ratingCounts[3]
                    )}
                    %
                  </span>

                  <span>
                    <i className="two"></i>
                    2 Star —{' '}
                    {getPercent(
                      ratingCounts[2]
                    )}
                    %
                  </span>

                  <span>
                    <i className="one"></i>
                    1 Star —{' '}
                    {getPercent(
                      ratingCounts[1]
                    )}
                    %
                  </span>

                </div>

              </div>

            </div>

          </section>

          {/* PRODUCT ROW */}

          <section className="analytics-product-grid">

            {/* TOP PRODUCTS */}

            <div className="analytics-card">

              <div className="analytics-card-title">

                <span>🏆</span>

                <div>
                  <h2>
                    Top Rated Products
                  </h2>

                  <p>
                    Products customers rate highest
                  </p>
                </div>

              </div>

              <div className="analytics-product-list">

                {topProducts.length === 0 ? (

                  <div className="analytics-no-data">
                    No reviewed products yet.
                  </div>

                ) : (

                  topProducts.map(
                    (product) => (
                      <div
                        className="analytics-product-row"
                        key={product.id}
                      >

                        <div className="product-placeholder">
                          📦
                        </div>

                        <div className="analytics-product-info">

                          <strong>
                            {product.name}
                          </strong>

                          <span>
                            ★{' '}
                            {product.average.toFixed(
                              1
                            )}{' '}
                            (
                            {
                              product.reviewCount
                            }{' '}
                            reviews)
                          </span>

                        </div>

                        <span className="top-rated-badge">
                          ↑ Top Rated
                        </span>

                      </div>
                    )
                  )

                )}

              </div>

            </div>

            {/* IMPROVEMENT */}

            <div className="analytics-card">

              <div className="analytics-card-title">

                <span>🎯</span>

                <div>
                  <h2>
                    Needs Improvement
                  </h2>

                  <p>
                    Products with lower ratings
                  </p>
                </div>

              </div>

              <div className="analytics-product-list">

                {improvementProducts.length ===
                0 ? (

                  <div className="analytics-no-data">
                    No reviewed products yet.
                  </div>

                ) : (

                  improvementProducts.map(
                    (product) => (
                      <div
                        className="analytics-product-row"
                        key={product.id}
                      >

                        <div className="product-placeholder improvement">
                          📦
                        </div>

                        <div className="analytics-product-info">

                          <strong>
                            {product.name}
                          </strong>

                          <span>
                            ★{' '}
                            {product.average.toFixed(
                              1
                            )}{' '}
                            (
                            {
                              product.reviewCount
                            }{' '}
                            reviews)
                          </span>

                        </div>

                        <span className="improve-badge">
                          ↓ Improve
                        </span>

                      </div>
                    )
                  )

                )}

              </div>

            </div>

          </section>

          {/* CATEGORY */}

          <section className="analytics-bottom-grid">

            <div className="analytics-card">

              <div className="analytics-card-title">

                <span>▱</span>

                <div>
                  <h2>
                    Category Performance
                  </h2>

                  <p>
                    Performance by product category
                  </p>
                </div>

              </div>

              {categoryData.length === 0 ? (

                <div className="analytics-no-data">
                  No category data available.
                </div>

              ) : (

                <div className="category-list">

                  {categoryData.map(
                    (category) => (
                      <div
                        className="category-row"
                        key={category.name}
                      >

                        <div className="category-name">
                          <span>
                            {category.name}
                          </span>

                          <small>
                            {
                              category.products
                            }{' '}
                            products ·{' '}
                            {
                              category.reviews
                            }{' '}
                            reviews
                          </small>
                        </div>

                        <div className="category-rating">
                          ★{' '}
                          {category.average.toFixed(
                            1
                          )}
                        </div>

                        <div className="category-bar">
                          <div
                            style={{
                              width: `${
                                (category.average /
                                  5) *
                                100
                              }%`,
                            }}
                          ></div>
                        </div>

                      </div>
                    )
                  )}

                </div>

              )}

            </div>

            {/* INSIGHTS */}

            <div className="analytics-card insights-card">

              <div className="analytics-card-title">

                <span>💡</span>

                <div>
                  <h2>
                    Insights & Suggestions
                  </h2>

                  <p>
                    Simple insights from customer feedback
                  </p>
                </div>

              </div>

              <div className="insight-list">

                {totalReviews === 0 ? (

                  <div className="insight neutral">
                    <div>💡</div>

                    <div>
                      <strong>
                        Start collecting reviews
                      </strong>

                      <p>
                        Customer feedback will
                        appear here as your
                        products receive ratings.
                      </p>
                    </div>
                  </div>

                ) : (

                  <>
                    <div className="insight positive">

                      <div>↗</div>

                      <div>

                        <strong>
                          Customer feedback
                        </strong>

                        <p>
                          You currently have{' '}
                          {totalReviews}{' '}
                          customer review
                          {totalReviews !== 1
                            ? 's'
                            : ''}.
                        </p>

                      </div>

                    </div>

                    <div className="insight blue">

                      <div>★</div>

                      <div>

                        <strong>
                          Average rating
                        </strong>

                        <p>
                          Your products have
                          an average rating of{' '}
                          {averageRating}{' '}
                          out of 5.
                        </p>

                      </div>

                    </div>

                    <div className="insight warning">

                      <div>🎯</div>

                      <div>

                        <strong>
                          Focus area
                        </strong>

                        <p>
                          {improvementProducts.length >
                          0
                            ? `${improvementProducts[0].name} has your lowest average rating.`
                            : 'Add more products and collect customer feedback.'}
                        </p>

                      </div>

                    </div>
                  </>

                )}

              </div>

            </div>

          </section>

        </div>

      </main>

    </div>
  )
}

export default Analytics