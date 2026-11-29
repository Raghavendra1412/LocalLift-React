import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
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
  const [posts, setPosts] = useState([])
  const [postsLoading, setPostsLoading] = useState(true)

  useEffect(() => {
    loadUserRole()
    loadBusinessPosts()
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

  async function loadBusinessPosts() {
    setPostsLoading(true)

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
      .order('created_at', {
        ascending: false,
      })
      .limit(6)

    if (postError) {
      console.error('Unable to load business posts:', postError)
      setPosts([])
      setPostsLoading(false)
      return
    }

    if (!postData || postData.length === 0) {
      setPosts([])
      setPostsLoading(false)
      return
    }

    const businessIds = [
      ...new Set(
        postData
          .map((post) => post.business_id)
          .filter(Boolean)
      ),
    ]

    let businesses = []

    if (businessIds.length > 0) {
      const {
        data: businessData,
        error: businessError,
      } = await supabase
        .from('businesses')
        .select('id, name')
        .in('id', businessIds)

      if (businessError) {
        console.error(
          'Unable to load business names:',
          businessError
        )
      } else {
        businesses = businessData || []
      }
    }

    const businessMap = {}

    businesses.forEach((business) => {
      businessMap[business.id] = business.name
    })

    const postsWithBusiness = postData.map((post) => ({
      ...post,
      businessName:
        businessMap[post.business_id] || 'Local Business',
    }))

    setPosts(postsWithBusiness)
    setPostsLoading(false)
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

              <Link
                to="/businesses"
                className="primary-btn"
              >
                Explore Businesses
              </Link>

              {(!role || role === 'business' || role === 'admin') && (
                <Link
                  to="/register-business"
                  className="secondary-btn"
                >
                  Register Your Business
                </Link>
              )}

              {role === 'customer' && (
                <Link
                  to="/businesses"
                  className="secondary-btn"
                >
                  ⭐ Rate & Review
                </Link>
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


        {/* Latest Business Posters */}
        <section className="home-posters-section">

          <div className="home-posters-heading">

            <div>
              <span className="section-label">
                FROM LOCAL BUSINESSES
              </span>

              <h2>
                Latest From Local Businesses
              </h2>

              <p>
                Discover the latest offers, updates and posters
                shared by businesses on LocalLift.
              </p>
            </div>

            <Link
              to="/businesses"
              className="home-posters-view-all"
            >
              Explore Businesses →
            </Link>

          </div>


          {postsLoading ? (
            <div className="home-posters-loading">
              Loading latest posts...
            </div>
          ) : posts.length === 0 ? (
            <div className="home-posters-empty">
              <div className="home-posters-empty-icon">
                📢
              </div>

              <h3>
                Local businesses are getting ready
              </h3>

              <p>
                New offers and business posters will appear here.
              </p>
            </div>
          ) : (
            <div className="home-posters-grid">

              {posts.map((post) => (
                <Link
                  to={`/business/${post.business_id}`}
                  className="home-poster-card"
                  key={post.id}
                >

                  <div className="home-poster-image">

                    {post.image_url ? (
                      <img
                        src={post.image_url}
                        alt={
                          post.title ||
                          `${post.businessName} poster`
                        }
                      />
                    ) : (
                      <div className="home-poster-no-image">
                        📢
                      </div>
                    )}

                  </div>

                  <div className="home-poster-content">

                    <span className="home-poster-business">
                      🏪 {post.businessName}
                    </span>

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

                    <div className="home-poster-footer">

                      <span>
                        {new Date(
                          post.created_at
                        ).toLocaleDateString()}
                      </span>

                      <span className="home-poster-link">
                        View Business →
                      </span>

                    </div>

                  </div>

                </Link>
              ))}

            </div>
          )}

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

        <Route
          path="/"
          element={<Home />}
        />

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