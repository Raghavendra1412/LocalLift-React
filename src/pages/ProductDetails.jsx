import { useEffect, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'

function ProductDetails() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [product, setProduct] = useState(null)
  const [business, setBusiness] = useState(null)
  const [reviews, setReviews] = useState([])
  const [myReview, setMyReview] = useState(null)

  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    loadProduct()
  }, [id])

  async function loadProduct() {
    setLoading(true)
    setError('')

    const { data: productData, error: productError } =
      await supabase
        .from('products')
        .select(`
          id,
          business_id,
          name,
          category,
          price,
          description
        `)
        .eq('id', id)
        .single()

    if (productError || !productData) {
      console.error(productError)
      setError('Product not found.')
      setLoading(false)
      return
    }

    setProduct(productData)

    const { data: businessData, error: businessError } =
      await supabase
        .from('businesses')
        .select('id, name, category, address')
        .eq('id', productData.business_id)
        .single()

    if (!businessError) {
      setBusiness(businessData)
    }

    const { data: reviewData, error: reviewError } =
      await supabase
        .from('reviews')
        .select(`
          id,
          customer_id,
          rating,
          comment,
          created_at,
          updated_at
        `)
        .eq('product_id', id)
        .order('created_at', { ascending: false })

    if (reviewError) {
      console.error(reviewError)
    } else {
      setReviews(reviewData || [])
    }

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (user) {
      const { data: existingReview } =
        await supabase
          .from('reviews')
          .select('*')
          .eq('product_id', id)
          .eq('customer_id', user.id)
          .maybeSingle()

      if (existingReview) {
        setMyReview(existingReview)
        setRating(existingReview.rating)
        setComment(existingReview.comment)
      }
    }

    setLoading(false)
  }

  function formatPrice(price) {
    const value = String(price || '').trim()

    if (value.startsWith('₹')) {
      return value
    }

    return `₹${value}`
  }

  function getAverageRating() {
    if (reviews.length === 0) {
      return '—'
    }

    const total = reviews.reduce(
      (sum, review) => sum + review.rating,
      0
    )

    return (total / reviews.length).toFixed(1)
  }

  function selectRating(value) {
    setRating(value)
    setMessage('')
  }

  async function handleSubmitReview(e) {
    e.preventDefault()

    setError('')
    setMessage('')

    if (rating < 1 || rating > 5) {
      setError('Please select a rating from 1 to 5 stars.')
      return
    }

    if (!comment.trim()) {
      setError('Please write a review.')
      return
    }

    setSaving(true)

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        setError('Please login to write a review.')
        setSaving(false)
        return
      }

      if (myReview) {
        const { error: updateError } =
          await supabase
            .from('reviews')
            .update({
              rating,
              comment: comment.trim(),
              updated_at: new Date().toISOString(),
            })
            .eq('id', myReview.id)
            .eq('customer_id', user.id)

        if (updateError) {
          throw updateError
        }

        setMessage('Your review has been updated.')
      } else {
        const { data: newReview, error: insertError } =
          await supabase
            .from('reviews')
            .insert({
              product_id: Number(id),
              customer_id: user.id,
              rating,
              comment: comment.trim(),
            })
            .select()
            .single()

        if (insertError) {
          throw insertError
        }

        setMyReview(newReview)
        setMessage('Your review has been submitted.')
      }

      await loadProduct()
    } catch (err) {
      console.error(err)
      setError(err.message || 'Unable to save your review.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteReview() {
    if (!myReview) {
      return
    }

    const confirmed = window.confirm(
      'Are you sure you want to delete your review?'
    )

    if (!confirmed) {
      return
    }

    setError('')
    setMessage('')

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      setError('You must be logged in.')
      return
    }

    const { error: deleteError } =
      await supabase
        .from('reviews')
        .delete()
        .eq('id', myReview.id)
        .eq('customer_id', user.id)

    if (deleteError) {
      console.error(deleteError)
      setError(deleteError.message)
      return
    }

    setMyReview(null)
    setRating(0)
    setComment('')
    setMessage('Your review has been deleted.')

    await loadProduct()
  }

  if (loading) {
    return (
      <div className="product-details-page">
        <div className="product-details-loading">
          Loading product...
        </div>
      </div>
    )
  }

  if (error && !product) {
    return (
      <div className="product-details-page">
        <div className="product-details-error">
          {error}
        </div>
      </div>
    )
  }

  return (
    <div className="product-details-page">

      {/* Back */}

      <div className="product-back-row">
        <Link
          to={`/business/${product.business_id}`}
          className="back-dashboard-link"
        >
          ← Back to {business?.name || 'Business'}
        </Link>
      </div>

      {/* Product */}

      <section className="product-details-card">

        <div className="product-details-main">

          <span className="product-category">
            {product.category}
          </span>

          <h1>
            {product.name}
          </h1>

          <p className="product-details-description">
            {product.description ||
              'No description available.'}
          </p>

          <strong className="product-details-price">
            {formatPrice(product.price)}
          </strong>

        </div>

        <div className="product-details-rating-box">

          <div className="product-big-rating">
            {getAverageRating()}
          </div>

          <div className="stars">
            ★★★★★
          </div>

          <p>
            {reviews.length} reviews
          </p>

        </div>

      </section>

      {/* Review Form */}

      <section className="write-review-section">

        <div className="section-heading">

          <span className="section-label">
            CUSTOMER FEEDBACK
          </span>

          <h2>
            {myReview
              ? 'Edit Your Review'
              : 'Rate This Product'}
          </h2>

          <p>
            Share your experience with other
            LocalLift customers.
          </p>

        </div>

        {error && (
          <div className="review-error">
            {error}
          </div>
        )}

        {message && (
          <div className="review-success">
            {message}
          </div>
        )}

        <form
          className="review-form"
          onSubmit={handleSubmitReview}
        >

          <div className="rating-selector">

            <label>
              Your Rating
            </label>

            <div className="rating-stars">

              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  className={
                    star <= rating
                      ? 'rating-star active'
                      : 'rating-star'
                  }
                  onClick={() =>
                    selectRating(star)
                  }
                >
                  ★
                </button>
              ))}

            </div>

          </div>

          <div className="review-comment-group">

            <label htmlFor="review-comment">
              Your Review
            </label>

            <textarea
              id="review-comment"
              value={comment}
              onChange={(e) =>
                setComment(e.target.value)
              }
              placeholder="Tell other customers about your experience..."
              rows="5"
            />

          </div>

          <div className="review-form-actions">

            <button
              type="submit"
              className="primary-btn"
              disabled={saving}
            >
              {saving
                ? 'Saving...'
                : myReview
                ? 'Update Review'
                : 'Submit Review'}
            </button>

            {myReview && (
              <button
                type="button"
                className="delete-review-btn"
                onClick={handleDeleteReview}
              >
                Delete My Review
              </button>
            )}

          </div>

        </form>

      </section>

      {/* Existing Reviews */}

      <section className="existing-reviews-section">

        <div className="section-heading">

          <span className="section-label">
            REVIEWS
          </span>

          <h2>
            What Customers Say
          </h2>

        </div>

        {reviews.length === 0 ? (
          <div className="no-reviews-card">
            <div>
              ⭐
            </div>

            <h3>
              No reviews yet
            </h3>

            <p>
              Be the first customer to review
              this product.
            </p>
          </div>
        ) : (
          <div className="reviews-list">

            {reviews.map((review) => {

              const isMine =
                myReview?.id === review.id

              return (
                <div
                  className="review-card"
                  key={review.id}
                >

                  <div className="review-card-header">

                    <div>

                      <strong>
                        {isMine
                          ? 'You'
                          : 'Customer'}
                      </strong>

                      <div className="review-stars">
                        {'★'.repeat(review.rating)}
                        {'☆'.repeat(
                          5 - review.rating
                        )}
                      </div>

                    </div>

                    <span className="review-date">
                      {new Date(
                        review.created_at
                      ).toLocaleDateString()}
                    </span>

                  </div>

                  <p>
                    {review.comment}
                  </p>

                  {review.updated_at &&
                    review.updated_at !==
                      review.created_at && (
                      <small className="edited-label">
                        Edited
                      </small>
                    )}

                </div>
              )
            })}

          </div>
        )}

      </section>

    </div>
  )
}

export default ProductDetails