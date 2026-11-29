import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'

function BusinessManage() {
  const { id } = useParams()

  const [business, setBusiness] = useState(null)
  const [products, setProducts] = useState([])
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    loadBusiness()
  }, [id])

  async function loadBusiness() {
    setLoading(true)
    setError('')

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      setError('You must be logged in.')
      setLoading(false)
      return
    }

    const { data: businessData, error: businessError } =
      await supabase
        .from('businesses')
        .select('*')
        .eq('id', id)
        .eq('owner_id', user.id)
        .single()

    if (businessError || !businessData) {
      console.error(businessError)
      setError(
        'Business not found or you do not have access to it.'
      )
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
          description,
          created_at,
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
    } else {
      setProducts(productData || [])

      setRows(
        (productData || []).map((product) => ({
          id: product.id,
          name: product.name || '',
          category: product.category || '',
          price: product.price || '',
          description: product.description || '',
          isNew: false,
        }))
      )
    }

    setLoading(false)
  }

  function addRow() {
    setRows([
      ...rows,
      {
        id: `new-${Date.now()}`,
        name: '',
        category: '',
        price: '',
        description: '',
        isNew: true,
      },
    ])
  }

  function updateRow(id, field, value) {
    setRows(
      rows.map((row) =>
        row.id === id
          ? {
              ...row,
              [field]: value,
            }
          : row
      )
    )
  }

  function deleteRow(id) {
    setRows(
      rows.filter((row) => row.id !== id)
    )
  }

  async function saveAllProducts() {
    setError('')

    const validRows = rows.filter(
      (row) =>
        row.name.trim() &&
        row.category.trim() &&
        row.price.trim()
    )

    if (validRows.length !== rows.length) {
      setError(
        'Please fill Product Name, Category and Price for every row.'
      )
      return
    }

    setSaving(true)

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        setError('You must be logged in.')
        setSaving(false)
        return
      }

      const {
        data: ownerBusiness,
        error: ownerError,
      } = await supabase
        .from('businesses')
        .select(
          'id, name, owner_name, owner_email'
        )
        .eq('id', id)
        .eq('owner_id', user.id)
        .single()

      if (ownerError || !ownerBusiness) {
        setError(
          'You do not have permission to edit this business.'
        )
        setSaving(false)
        return
      }

      const existingIds = products.map(
        (product) => product.id
      )

      const currentIds = rows
        .filter((row) => !row.isNew)
        .map((row) => row.id)

      // Delete products removed from the sheet
      const deletedIds = existingIds.filter(
        (productId) =>
          !currentIds.includes(productId)
      )

      if (deletedIds.length > 0) {
        const { error: deleteError } =
          await supabase
            .from('products')
            .delete()
            .in('id', deletedIds)
            .eq('business_id', id)

        if (deleteError) {
          throw deleteError
        }
      }

      // Update existing products
      const existingRows = rows.filter(
        (row) => !row.isNew
      )

      for (const row of existingRows) {
        const { error: updateError } =
          await supabase
            .from('products')
            .update({
              name: row.name.trim(),
              category: row.category.trim(),
              price: row.price.trim(),
              description:
                row.description.trim(),
            })
            .eq('id', row.id)
            .eq('business_id', id)

        if (updateError) {
          throw updateError
        }
      }

      // Insert new products
      const newRows = rows.filter(
        (row) => row.isNew
      )

      if (newRows.length > 0) {
        const productsToInsert =
          newRows.map((row) => ({
            business_id: Number(id),
            business_name:
              ownerBusiness.name,
            owner_name:
              ownerBusiness.owner_name,
            owner_email:
              ownerBusiness.owner_email ||
              user.email,
            name: row.name.trim(),
            category:
              row.category.trim(),
            price: row.price.trim(),
            description:
              row.description.trim(),
          }))

        const { error: insertError } =
          await supabase
            .from('products')
            .insert(productsToInsert)

        if (insertError) {
          throw insertError
        }
      }

      await loadBusiness()

      alert(
        'Products saved successfully.'
      )
    } catch (err) {
      console.error(err)

      setError(
        err.message ||
          'Unable to save products.'
      )
    } finally {
      setSaving(false)
    }
  }

  function getProductRating(product) {
    const reviews =
      product.reviews || []

    if (reviews.length === 0) {
      return null
    }

    const total = reviews.reduce(
      (sum, review) =>
        sum + Number(review.rating),
      0
    )

    return (
      total / reviews.length
    ).toFixed(1)
  }

  const totalReviews =
    products.reduce(
      (sum, product) =>
        sum +
        (product.reviews?.length || 0),
      0
    )

  const allRatings =
    products.flatMap(
      (product) =>
        (product.reviews || []).map(
          (review) =>
            Number(review.rating)
        )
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

  const ratedProducts =
    products
      .map((product) => ({
        ...product,
        averageRating:
          getProductRating(product),
      }))
      .filter(
        (product) =>
          product.averageRating !== null
      )

  const bestProduct =
    ratedProducts.length > 0
      ? [...ratedProducts].sort(
          (a, b) =>
            Number(
              b.averageRating
            ) -
            Number(
              a.averageRating
            )
        )[0]
      : null

  return (
    <div className="business-manage-page">

      {/* HEADER */}

      <div className="manage-header">

        <div>

          <Link
            to="/business-dashboard"
            className="back-dashboard-link"
          >
            ← Back to My Businesses
          </Link>

          <span className="section-label">
            BUSINESS MANAGEMENT
          </span>

          <h1>
            {business?.name}
          </h1>

          <p>
            {business?.category} ·{' '}
            {business?.address}
          </p>

        </div>

        <div className="manage-header-actions">

          {/* NEW ANALYTICS BUTTON */}

          <Link
            to={`/business/${business?.id}/analytics`}
            className="primary-btn"
          >
            📊 Analytics
          </Link>

          <Link
            to={`/business/${business?.id}`}
            className="secondary-btn"
          >
            View Public Business
          </Link>

        </div>

      </div>

      {loading ? (
        <div className="manage-loading">
          Loading business...
        </div>
      ) : (
        <>

          {/* ERROR */}

          {error && (
            <div className="manage-form-error">
              {error}
            </div>
          )}

          {/* BUSINESS OVERVIEW */}

          <section className="analytics-section">

            <div className="section-heading">

              <div>

                <span className="section-label">
                  BUSINESS OVERVIEW
                </span>

                <h2>
                  Business Performance
                </h2>

                <p>
                  A quick overview of your
                  customer feedback and
                  products.
                </p>

              </div>

            </div>

            <div className="analytics-grid">

              <div className="analytics-card">

                <span>
                  Average Rating
                </span>

                <strong>
                  {overallRating}
                </strong>

                <small>
                  out of 5
                </small>

              </div>

              <div className="analytics-card">

                <span>
                  Total Reviews
                </span>

                <strong>
                  {totalReviews}
                </strong>

                <small>
                  customer reviews
                </small>

              </div>

              <div className="analytics-card">

                <span>
                  Total Products
                </span>

                <strong>
                  {products.length}
                </strong>

                <small>
                  listed products
                </small>

              </div>

              <div className="analytics-card">

                <span>
                  Rated Products
                </span>

                <strong>
                  {ratedProducts.length}
                </strong>

                <small>
                  with customer ratings
                </small>

              </div>

            </div>

            {bestProduct && (
              <div className="rating-highlights">

                <div className="rating-highlight-card">

                  <span>
                    ⭐ Best Rated Product
                  </span>

                  <strong>
                    {bestProduct.name}
                  </strong>

                  <p>
                    {bestProduct.averageRating}
                    {' '} / 5
                  </p>

                </div>

              </div>
            )}

          </section>

          {/* PRODUCT CATALOGUE */}

          <section className="product-management-section">

            <div className="section-heading">

              <span className="section-label">
                PRODUCTS
              </span>

              <h2>
                Product Catalogue
              </h2>

              <p>
                Add and manage all products
                for this business.
              </p>

            </div>

            <div className="catalogue-card">

              <div className="catalogue-wrapper">

                <table className="product-catalogue">

                  <thead>

                    <tr>

                      <th>
                        Product Name
                      </th>

                      <th>
                        Category
                      </th>

                      <th>
                        Price
                      </th>

                      <th>
                        Description
                      </th>

                      <th>
                        Action
                      </th>

                    </tr>

                  </thead>

                  <tbody>

                    {rows.length === 0 ? (

                      <tr>

                        <td
                          colSpan="5"
                          className="empty-catalogue"
                        >
                          No products yet.
                          Click{' '}
                          <strong>
                            + Add Row
                          </strong>{' '}
                          to add your
                          first product.
                        </td>

                      </tr>

                    ) : (

                      rows.map((row) => (

                        <tr key={row.id}>

                          <td>

                            <input
                              type="text"
                              placeholder="Product name"
                              value={row.name}
                              onChange={(e) =>
                                updateRow(
                                  row.id,
                                  'name',
                                  e.target.value
                                )
                              }
                            />

                          </td>

                          <td>

                            <input
                              type="text"
                              placeholder="Category"
                              value={row.category}
                              onChange={(e) =>
                                updateRow(
                                  row.id,
                                  'category',
                                  e.target.value
                                )
                              }
                            />

                          </td>

                          <td>

                            <input
                              type="text"
                              placeholder="₹ Price"
                              value={row.price}
                              onChange={(e) =>
                                updateRow(
                                  row.id,
                                  'price',
                                  e.target.value
                                )
                              }
                            />

                          </td>

                          <td>

                            <input
                              type="text"
                              placeholder="Description"
                              value={row.description}
                              onChange={(e) =>
                                updateRow(
                                  row.id,
                                  'description',
                                  e.target.value
                                )
                              }
                            />

                          </td>

                          <td>

                            <button
                              type="button"
                              className="delete-row-btn"
                              onClick={() =>
                                deleteRow(
                                  row.id
                                )
                              }
                              title="Delete product"
                            >
                              🗑️
                            </button>

                          </td>

                        </tr>

                      ))

                    )}

                  </tbody>

                </table>

              </div>

              <div className="catalogue-actions">

                <button
                  type="button"
                  className="secondary-btn"
                  onClick={addRow}
                  disabled={saving}
                >
                  + Add Row
                </button>

                <button
                  type="button"
                  className="primary-btn"
                  onClick={
                    saveAllProducts
                  }
                  disabled={saving}
                >
                  {saving
                    ? 'Saving...'
                    : 'Save All Products'}
                </button>

              </div>

            </div>

          </section>

          {/* PRODUCT RATINGS */}

          <section className="product-list-section">

            <div className="section-heading">

              <span className="section-label">
                CUSTOMER FEEDBACK
              </span>

              <h2>
                Product Ratings
              </h2>

              <p>
                See how customers are
                rating your products.
              </p>

            </div>

            {products.length === 0 ? (

              <div className="no-products-card">

                <div className="no-products-icon">
                  📦
                </div>

                <h3>
                  No products added yet
                </h3>

                <p>
                  Add products above to
                  see their customer
                  ratings.
                </p>

              </div>

            ) : (

              <div className="product-management-grid">

                {products.map((product) => {

                  const rating =
                    getProductRating(
                      product
                    )

                  const reviewCount =
                    product.reviews
                      ?.length || 0

                  return (

                    <div
                      className="managed-product-card"
                      key={product.id}
                    >

                      <div className="managed-product-top">

                        <div>

                          <span className="product-category">
                            {product.category}
                          </span>

                          <h3>
                            {product.name}
                          </h3>

                        </div>

                        <strong className="product-price">
                          {product.price}
                        </strong>

                      </div>

                      <p className="managed-product-description">
                        {product.description ||
                          'No description added.'}
                      </p>

                      <div className="managed-product-rating">

                        <span className="stars">
                          ★★★★★
                        </span>

                        <strong>
                          {rating || '—'}
                        </strong>

                        <span>
                          ({reviewCount}{' '}
                          reviews)
                        </span>

                      </div>

                    </div>

                  )

                })}

              </div>

            )}

          </section>

        </>
      )}

    </div>
  )
}

export default BusinessManage