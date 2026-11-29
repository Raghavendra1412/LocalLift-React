import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'

function Navbar() {
  const navigate = useNavigate()

  const [user, setUser] = useState(null)

  useEffect(() => {
    // Get current logged-in user
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null)
    })

    // Listen for login/logout changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null)
      }
    )

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/')
  }

  return (
    <header className="navbar">

      <Link to="/" className="logo">
        <span className="logo-icon">L</span>
        <span>LocalLift</span>
      </Link>


      <nav>
  <Link to="/">Home</Link>
  <Link to="/businesses">Businesses</Link>
  <a href="/#about">About</a>
</nav>


      <div className="navbar-auth">

        {user ? (

  <>
    <Link
      to="/profile"
      className="profile-nav-link"
    >
      Profile
    </Link>

    <button
      className="login-btn"
      onClick={handleLogout}
    >
      Logout
    </button>
  </>

) : (

  <Link
    to="/login"
    className="login-btn"
  >
    Login
  </Link>

)}

      </div>

    </header>
  )
}

export default Navbar