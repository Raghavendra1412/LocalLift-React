import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'

function BusinessDetails() {
  const { id } = useParams()

  const [business, setBusiness] = useState(null)
  const [products, setProducts] = useState([])
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    loadBusiness()
  }, [id])

  async function loadBusiness() {
    setLoading(true)
    setError('')

    // Load business
    const {
      data: businessData,
      error: businessError,
    } = await supabase
      .from('businesses')
      .select('*')
      .eq('id', id)
      .single()

    if (businessError || !businessData) {
      console.error(businessError)
      setError('Business not found.')
      setLoading(false)
      return
    }

    setBusiness(businessData)

    // Load products + reviews
    const {
      data: productData,
      error: productError,
    } = await supabase
      .from('products')
      .select(`
        id,
        name,
        category,
        price,
        description,
        created_at,
        reviews (
          id,
          customer_id,
          rating,
          comment,
          created_at,
          updated_at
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

    // Load business posts
    const {
      data: postData,
      error: postError,
    } = await supabase
      .from('business_posts')
      .select(`
        id,
        business_id,
        title,
        description,
        image_url,
        created_at
      `)
      .eq('business_id', id)
      .order('created_at', {
        ascending: false,
      })

    if (postError) {
      console.error(postError)
      // Don't stop the whole page if posts fail
      console.error(
        'Unable to load business posts:',
        postError.message
      )
    } else {
      setPosts(postData || [])
    }

    setLoading(false)
  }

  function getAverageRating(product) {
    const reviews = product.reviews || []

    if (reviews.length === 0) {
      return null
    }

    const total = reviews.reduce(
      (sum, review) => sum + review.rating,
      0
    )

    return (total / reviews.length).toFixed(1)
  }

  const allReviews = products.flatMap(
    (product) => product.reviews || []
  )

  const overallRating =
    allReviews.length > 0
      ? (
          allReviews.reduce(
            (sum, review) => sum + review.rating,
            0
          ) / allReviews.length
        ).toFixed(1)
      : '—'

  if (loading) {
    return (
      <div className="business-details-page">
        <div className="business-details-loading">
          Loading business...
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="business-details-page">
        <div className="business-details-error">
          {error}
        </div>
      </div>
    )
  }

  return (
    <div className="business-details-page">

      {/* Back */}

      <div className="business-details-top">

        <Link
          to="/businesses"
          className="back-dashboard-link"
        >
          ← Back to Businesses
        </Link>

      </div>

      {/* Business Header */}

      <section className="business-details-hero">

        <div className="business-details-icon">
          🏪
        </div>

        <div className="business-details-info">

          <span className="business-category">
            {business.category}
          </span>

          <h1>
            {business.name}
          </h1>

          <p className="business-details-description">
            {business.description ||
              'No description available.'}
          </p>

          <div className="business-details-contact">

            <span>
              📍 {business.address}
            </span>

            <span>
              📞 {business.phone}
            </span>

          </div>

        </div>

        <div className="business-details-rating">

          <div className="big-rating">
            {overallRating}
          </div>

          <div className="stars">
            ★★★★★
          </div>

          <p>
            {allReviews.length} customer reviews
          </p>

        </div>

      </section>

      {/* =================================================
          BUSINESS POSTS / OFFERS
      ================================================= */}

      {posts.length > 0 && (

        <section className="public-business-posts">

          <div className="section-heading">

            <span className="section-label">
              LATEST FROM THIS BUSINESS
            </span>

            <h2>
              Offers & Updates
            </h2>

            <p>
              Check out the latest posters, offers
              and announcements from {business.name}.
            </p>

          </div>

          <div className="public-business-post-grid">

            {posts.map((post) => (

              <article
                className="public-business-post"
                key={post.id}
              >

                <div className="public-business-post-image">

                  <img
                    src={post.image_url}
                    alt={
                      post.title ||
                      `${business.name} post`
                    }
                  />

                </div>

                <div className="public-business-post-content">

                  {post.title && (
                    <h3>
                      {post.title}
                    </h3>
                  )}

                  {post.description && (
                    <p>
                      {post.description}
                    </p>
                  )}

                  <small>
                    Posted{' '}
                    {new Date(
                      post.created_at
                    ).toLocaleDateString()}
                  </small>

                </div>

              </article>

            ))}

          </div>

        </section>

      )}

      {/* Products */}

      <section className="public-products-section">

        <div className="section-heading">

          <span className="section-label">
            PRODUCTS & SERVICES
          </span>

          <h2>
            What {business.name} Offers
          </h2>

          <p>
            Explore products and see what customers
            think about them.
          </p>

        </div>

        {products.length === 0 ? (

          <div className="no-public-products">

            <div className="no-products-icon">
              📦
            </div>

            <h3>
              No products available yet
            </h3>

            <p>
              This business hasn't added any products.
            </p>

          </div>

        ) : (

          <div className="public-products-grid">

            {products.map((product) => {

              const rating =
                getAverageRating(product)

              const reviewCount =
                product.reviews?.length || 0

              return (

                <div
                  className="public-product-card"
                  key={product.id}
                >

                  <div className="public-product-header">

                    <div>

                      <span className="product-category">
                        {product.category}
                      </span>

                      <h3>
                        {product.name}
                      </h3>

                    </div>

                    <strong className="public-product-price">
                      {String(product.price)
                        .trim()
                        .startsWith('₹')
                        ? product.price
                        : `₹${product.price}`}
                    </strong>

                  </div>

                  <p className="public-product-description">
                    {product.description ||
                      'No description available.'}
                  </p>

                  <div className="public-product-rating">

                    <span className="stars">
                      ★★★★★
                    </span>

                    <strong>
                      {rating || '—'}
                    </strong>

                    <span>
                      ({reviewCount} reviews)
                    </span>

                  </div>

                  <Link
                    to={`/product/${product.id}`}
                    className="view-product-btn"
                  >
                    View & Review →
                  </Link>

                </div>

              )
            })}

          </div>

        )}

      </section>

    </div>
  )
}

export default BusinessDetails