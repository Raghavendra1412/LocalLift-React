import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'

function Signup() {
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('customer')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function handleSignup(e) {
    e.preventDefault()

    setError('')
    setSuccess('')
    setLoading(true)

    const { data, error } = await supabase.auth.signUp({
      email,
      password,

      options: {
        data: {
          name,
          role,
        },
      },
    })

    if (error) {
      setError(error.message)
      setLoading(false)
      return
    }

    if (!data.user) {
      setError('Account could not be created.')
      setLoading(false)
      return
    }

    setSuccess(
      'Account created successfully. You can now login.'
    )

    setLoading(false)

    setTimeout(() => {
      navigate('/login')
    }, 1500)
  }

  return (
    <div className="login-page">

      <div className="login-card">

        <Link to="/" className="login-logo">
          <span className="logo-icon">
            L
          </span>

          <span>
            LocalLift
          </span>
        </Link>


        <div className="login-header">

          <h1>
            Create Account
          </h1>

          <p>
            Join LocalLift and support local businesses
          </p>

        </div>


        <form onSubmit={handleSignup}>

          <div className="form-group">

            <label htmlFor="name">
              Full Name
            </label>

            <input
              id="name"
              type="text"
              placeholder="Enter your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

          </div>


          <div className="form-group">

            <label htmlFor="signup-email">
              Email
            </label>

            <input
              id="signup-email"
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

          </div>


          <div className="form-group">

            <label htmlFor="signup-password">
              Password
            </label>

            <input
              id="signup-password"
              type="password"
              placeholder="Create a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />

          </div>


          <div className="form-group">

            <label htmlFor="role">
              Account Type
            </label>

            <select
              id="role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="role-select"
            >

              <option value="customer">
                Customer
              </option>

              <option value="business">
                Business Owner
              </option>

            </select>

          </div>


          {error && (
            <div className="login-error">
              {error}
            </div>
          )}


          {success && (
            <div className="signup-success">
              {success}
            </div>
          )}


          <button
            type="submit"
            className="login-submit-btn"
            disabled={loading}
          >
            {loading
              ? 'Creating account...'
              : 'Create Account'}
          </button>

        </form>


        <div className="login-divider">
          <span>or</span>
        </div>


        <p className="login-register">

          Already have an account?

          <Link to="/login">
            Login
          </Link>

        </p>


        <Link to="/" className="back-home">
          ← Back to Home
        </Link>

      </div>

    </div>
  )
}

export default Signup