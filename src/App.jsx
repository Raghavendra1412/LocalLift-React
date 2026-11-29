import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import Businesses from './pages/Businesses'
import Login from './pages/Login'
import Signup from './pages/Signup'
import Profile from './pages/Profile'
import BusinessRegister from './pages/BusinessRegister'
import BusinessDashboard from './pages/BusinessDashboard'
import BusinessManage from './pages/BusinessManage'
import BusinessDetails from './pages/BusinessDetails'
import ProductDetails from './pages/ProductDetails'
import { supabase } from './supabaseClient'
import BusinessPosts from './pages/BusinessPosts'
import Analytics from './pages/Analytics'
import './App.css'
import './HomeRedesign.css'

function Home() {
  const [role, setRole] = useState(null)

  useEffect(() => {
    loadUserRole()
  }, [])

  async function loadUserRole() {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      setRole(null)
      return
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (error) {
      console.error(error)
      setRole('customer')
      return
    }

    setRole(data?.role || 'customer')
  }

  return (
    <div className="app">

      <Navbar />

      <main>

        {/* Hero Section */}
        <section id="home" className="hero-section">

          <div className="hero-content">

            <span className="badge">
              LOCAL BUSINESS • CUSTOMER FEEDBACK
            </span>

            <h1>
              Discover Local.
              <br />
              <span>Support Local.</span>
            </h1>

            <p>
              LocalLift connects customers with local businesses and helps
              businesses improve through real customer feedback and product
              ratings.
            </p>

            <div className="hero-buttons">

              <a
                href="/businesses"
                className="primary-btn"
              >
                Explore Businesses
              </a>

              {(!role || role === 'business' || role === 'admin') && (
                <a
                  href="/register-business"
                  className="secondary-btn"
                >
                  Register Your Business
                </a>
              )}

              {role === 'customer' && (
                <a
                  href="/businesses"
                  className="secondary-btn"
                >
                  ⭐ Rate & Review
                </a>
              )}

            </div>

          </div>


          {/* Customer Feedback Card */}
          <div className="hero-card">

            <div className="rating-card">

              <div className="rating-icon">
                ★
              </div>

              <h2>
                Customer Feedback
              </h2>

              <p>
                Rate products, share your experience and help local
                businesses grow.
              </p>

              <div className="rating">
                <span>★★★★★</span>
                <strong>4.8</strong>
              </div>

              <small>
                Based on customer ratings
              </small>

            </div>

          </div>

        </section>


        {/* Features */}
        <section className="features">

          <div className="feature-card">

            <div className="feature-icon">
              🏪
            </div>

            <h3>
              Discover Businesses
            </h3>

            <p>
              Find local businesses and explore what they offer.
            </p>

          </div>


          <div className="feature-card">

            <div className="feature-icon">
              ⭐
            </div>

            <h3>
              Rate Products
            </h3>

            <p>
              Give products a 1–5 star rating and share your feedback.
            </p>

          </div>


          <div className="feature-card">

            <div className="feature-icon">
              📈
            </div>

            <h3>
              Grow with Feedback
            </h3>

            <p>
              Businesses can understand customers and improve their products.
            </p>

          </div>

        </section>


        {/* About */}
        <section id="about" className="about-section">

          <div>

            <span className="section-label">
              ABOUT LOCALLIFT
            </span>

            <h2>
              Local customers.
              <br />
              Better businesses.
            </h2>

          </div>

          <p>
            LocalLift creates a simple connection between local businesses
            and their customers. Customers can discover products and provide
            genuine ratings and feedback, while businesses can use that
            feedback to understand what customers like and where they can
            improve.
          </p>

        </section>

      </main>


      {/* Footer */}
      <footer>

        <div className="logo">
          <span className="logo-icon">
            L
          </span>

          <span>
            LocalLift
          </span>
        </div>

        <p>
          Supporting local businesses through customer feedback.
        </p>

        <p className="copyright">
          © 2026 LocalLift. All rights reserved.
        </p>

      </footer>

    </div>
  )
}


function App() {
  return (
    <BrowserRouter>

      <Routes>
        <Route
  path="/business/:id/analytics"
  element={<Analytics />}
/>
        <Route
  path="/business/:id/posts"
  element={
    <div className="app">
      <Navbar />
      <BusinessPosts />
    </div>
  }
/>

        <Route
          path="/product/:id"
          element={<ProductDetails />}
        />

        <Route
          path="/business/:id"
          element={<BusinessDetails />}
        />

        <Route
          path="/business/:id/manage"
          element={<BusinessManage />}
        />

        <Route
          path="/business-dashboard"
          element={<BusinessDashboard />}
        />

        <Route
          path="/register-business"
          element={
            <div className="app">
              <Navbar />
              <BusinessRegister />
            </div>
          }
        />

        <Route
  path="/profile"
  element={<Profile />}
/>

        <Route
          path="/signup"
          element={
            <div className="app">
              <Navbar />
              <Signup />
            </div>
          }
        />

        <Route
          path="/login"
          element={
            <div className="app">
              <Navbar />
              <Login />
            </div>
          }
        />

        {/* Home */}
        <Route
          path="/"
          element={<Home />}
        />

        {/* Businesses */}
        <Route
          path="/businesses"
          element={
            <div className="app">
              <Navbar />
              <Businesses />
            </div>
          }
        />

      </Routes>

    </BrowserRouter>
  )
}

export default App