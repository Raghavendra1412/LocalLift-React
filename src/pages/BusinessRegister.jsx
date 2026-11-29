import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'

function BusinessRegister() {
  const navigate = useNavigate()

  const [form, setForm] = useState({
    name: '',
    category: 'Food',
    address: '',
    phone: '',
    description: '',
  })

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    })
  }

  async function handleSubmit(e) {
    e.preventDefault()

    setError('')

    if (!form.name.trim()) {
      setError('Please enter your business name.')
      return
    }

    if (!form.address.trim()) {
      setError('Please enter your business address.')
      return
    }

    if (!form.phone.trim()) {
      setError('Please enter your phone number.')
      return
    }

    setLoading(true)

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user) {
        setError('You must be logged in to register a business.')
        setLoading(false)
        return
      }

      const {
        data: profile,
        error: profileError,
      } = await supabase
        .from('profiles')
        .select('id, name, email')
        .eq('id', user.id)
        .single()

      if (profileError || !profile) {
        setError('Your profile could not be found.')
        setLoading(false)
        return
      }

      const { error: businessError } = await supabase
        .from('businesses')
        .insert({
          owner_id: user.id,
          owner_name: profile.name,
          owner_email: profile.email || user.email,
          name: form.name.trim(),
          category: form.category,
          address: form.address.trim(),
          phone: form.phone.trim(),
          description: form.description.trim(),
        })

      if (businessError) {
        console.error(businessError)
        setError(businessError.message)
        setLoading(false)
        return
      }

      navigate('/business-dashboard')

    } catch (err) {
      console.error(err)
      setError('Unable to register business. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="business-register-page">

      <div className="business-register-card">

        {/* Header */}
        <div className="register-header">

          <span className="section-label">
            BUSINESS REGISTRATION
          </span>

          <h1>Register Your Business</h1>

          <p>
            Add your local business to LocalLift and connect
            with customers.
          </p>

        </div>

        {/* Form */}
        <form
          className="business-register-form"
          onSubmit={handleSubmit}
        >

          {/* Business Name */}
          <div className="register-form-group">

            <label htmlFor="business-name">
              Business Name
            </label>

            <input
              id="business-name"
              type="text"
              name="name"
              placeholder="Enter business name"
              value={form.name}
              onChange={handleChange}
              required
            />

          </div>

          {/* Category */}
          <div className="register-form-group">

            <label htmlFor="business-category">
              Category
            </label>

            <select
              id="business-category"
              name="category"
              value={form.category}
              onChange={handleChange}
            >
              <option>Electronics</option>
              <option>Food</option>
              <option>Restaurants</option>
              <option>Clothing</option>
              <option>Bakery</option>
              <option>Medical</option>
              <option>Services</option>
              <option>Other</option>
            </select>

          </div>

          {/* Address */}
          <div className="register-form-group">

            <label htmlFor="business-address">
              Business Address
            </label>

            <input
              id="business-address"
              type="text"
              name="address"
              placeholder="Enter business address"
              value={form.address}
              onChange={handleChange}
              required
            />

          </div>

          {/* Phone */}
          <div className="register-form-group">

            <label htmlFor="business-phone">
              Phone Number
            </label>

            <input
              id="business-phone"
              type="tel"
              name="phone"
              placeholder="Enter phone number"
              value={form.phone}
              onChange={handleChange}
              required
            />

          </div>

          {/* Description */}
          <div className="register-form-group">

            <label htmlFor="business-description">
              Business Description
            </label>

            <textarea
              id="business-description"
              name="description"
              placeholder="Tell customers about your business"
              rows="5"
              value={form.description}
              onChange={handleChange}
            />

          </div>

          {/* Error */}
          {error && (
            <div className="register-form-error">
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="register-form-actions">

            <button
              type="button"
              className="register-cancel-btn"
              onClick={() => navigate('/business-dashboard')}
              disabled={loading}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="register-submit-btn"
              disabled={loading}
            >
              {loading
                ? 'Registering...'
                : 'Register Business'}
            </button>

          </div>

        </form>

      </div>

    </div>
  )
}

export default BusinessRegister