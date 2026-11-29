import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'

function Profile() {
  const navigate = useNavigate()

  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [businesses, setBusinesses] = useState([])
  const [posts, setPosts] = useState([])

  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [posting, setPosting] = useState(false)

  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [selectedBusiness, setSelectedBusiness] = useState('')
  const [postTitle, setPostTitle] = useState('')
  const [postDescription, setPostDescription] = useState('')
  const [postImage, setPostImage] = useState(null)

  useEffect(() => {
    loadProfile()
  }, [])

  async function loadProfile() {
    setLoading(true)
    setError('')

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      navigate('/login')
      return
    }

    setUser(user)

    const { data: profileData, error: profileError } =
      await supabase
        .from('profiles')
        .select('name, email, role, created_at')
        .eq('id', user.id)
        .single()

    if (profileError) {
      console.error(profileError)
      setError(profileError.message)
      setLoading(false)
      return
    }

    setProfile(profileData)
    setName(profileData?.name || '')

    if (profileData?.role === 'business') {
      await loadBusinesses(user.id)
      await loadPosts(user.id)
    }

    setLoading(false)
  }

  async function loadBusinesses(userId) {
    const { data, error } = await supabase
      .from('businesses')
      .select('id, name, category')
      .eq('owner_id', userId)
      .order('created_at', {
        ascending: false,
      })

    if (error) {
      console.error(error)
      setError(error.message)
      return
    }

    setBusinesses(data || [])

    if (data && data.length > 0) {
      setSelectedBusiness(String(data[0].id))
    }
  }

  async function loadPosts(userId) {
    const { data, error } = await supabase
      .from('business_posts')
      .select(`
        id,
        business_id,
        title,
        description,
        image_url,
        created_at,
        businesses (
          id,
          name
        )
      `)
      .eq('owner_id', userId)
      .order('created_at', {
        ascending: false,
      })

    if (error) {
      console.error(error)
      setError(error.message)
      return
    }

    setPosts(data || [])
  }

  function startEditing() {
    setName(profile?.name || '')
    setMessage('')
    setError('')
    setEditing(true)
  }

  function cancelEditing() {
    setName(profile?.name || '')
    setMessage('')
    setError('')
    setEditing(false)
  }

  async function saveProfile(e) {
    e.preventDefault()

    setMessage('')
    setError('')

    const trimmedName = name.trim()

    if (!trimmedName) {
      setError('Please enter your name.')
      return
    }

    setSaving(true)

    const { error } = await supabase
      .from('profiles')
      .update({
        name: trimmedName,
      })
      .eq('id', user.id)

    if (error) {
      console.error(error)
      setError(error.message)
      setSaving(false)
      return
    }

    setProfile({
      ...profile,
      name: trimmedName,
    })

    setName(trimmedName)
    setEditing(false)
    setMessage('Profile updated successfully.')

    setSaving(false)
  }

  async function createPost(e) {
    e.preventDefault()

    setMessage('')
    setError('')

    if (!selectedBusiness) {
      setError('Please select a business.')
      return
    }

    if (!postImage) {
      setError('Please select a poster image.')
      return
    }

    if (!postTitle.trim() && !postDescription.trim()) {
      setError('Please add a title or caption.')
      return
    }

    setPosting(true)

    try {
      const extension =
        postImage.name.split('.').pop()

      const fileName =
        `${user.id}/${selectedBusiness}/${Date.now()}.${extension}`

      const { error: uploadError } =
        await supabase.storage
          .from('business-posts')
          .upload(fileName, postImage)

      if (uploadError) {
        throw uploadError
      }

      const { data: publicUrlData } =
        supabase.storage
          .from('business-posts')
          .getPublicUrl(fileName)

      const imageUrl =
        publicUrlData.publicUrl

      const { error: postError } =
        await supabase
          .from('business_posts')
          .insert({
            business_id: Number(selectedBusiness),
            owner_id: user.id,
            title: postTitle.trim() || null,
            description:
              postDescription.trim() || null,
            image_url: imageUrl,
          })

      if (postError) {
        await supabase.storage
          .from('business-posts')
          .remove([fileName])

        throw postError
      }

      setPostTitle('')
      setPostDescription('')
      setPostImage(null)

      const input =
        document.getElementById(
          'profile-post-image'
        )

      if (input) {
        input.value = ''
      }

      setMessage('Post published successfully.')

      await loadPosts(user.id)

    } catch (err) {
      console.error(err)

      setError(
        err.message ||
        'Unable to publish post.'
      )
    }

    setPosting(false)
  }

  async function deletePost(post) {
    const confirmed =
      window.confirm(
        'Are you sure you want to delete this post?'
      )

    if (!confirmed) {
      return
    }

    setMessage('')
    setError('')

    try {
      const { error: deleteError } =
        await supabase
          .from('business_posts')
          .delete()
          .eq('id', post.id)
          .eq('owner_id', user.id)

      if (deleteError) {
        throw deleteError
      }

      if (post.image_url) {
        const marker = '/business-posts/'
        const index =
          post.image_url.indexOf(marker)

        if (index !== -1) {
          const path =
            decodeURIComponent(
              post.image_url.substring(
                index + marker.length
              )
            )

          await supabase.storage
            .from('business-posts')
            .remove([path])
        }
      }

      setPosts((current) =>
        current.filter(
          (item) => item.id !== post.id
        )
      )

      setMessage('Post deleted successfully.')

    } catch (err) {
      console.error(err)

      setError(
        err.message ||
        'Unable to delete post.'
      )
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/')
  }

  if (loading) {
    return (
      <div className="profile-loading">
        Loading profile...
      </div>
    )
  }

  const isBusiness =
    profile?.role === 'business'

  return (
    <div className="dashboard-page">

      {/* SIDEBAR */}

      <aside className="dashboard-sidebar">

        <div className="sidebar-logo">
          <span className="sidebar-logo-icon">
            L
          </span>

          <div>
            <strong>LocalLift</strong>
            <small>
              Your Local Community Platform
            </small>
          </div>
        </div>

        <nav className="sidebar-nav">

          <Link to="/">
            <span>⌂</span>
            Home
          </Link>

          <Link to="/businesses">
            <span>▣</span>
            Businesses
          </Link>

          {isBusiness && (
            <Link to="/business-dashboard">
              <span>▤</span>
              My Businesses
            </Link>
          )}

          {isBusiness && (
            <a href="#your-posts">
              <span>▧</span>
              My Posts
            </a>
          )}

          <Link
            to="/profile"
            className="active"
          >
            <span>●</span>
            Profile
          </Link>

          <a href="#">
            <span>⚙</span>
            Settings
          </a>

        </nav>

        <div className="sidebar-bottom">

          <button
            onClick={handleLogout}
            className="sidebar-logout"
          >
            <span>⇥</span>
            Logout
          </button>

        </div>

      </aside>

      {/* MAIN AREA */}

      <main className="dashboard-main">

        {/* TOP BAR */}

        <header className="dashboard-topbar">

          <div className="dashboard-search">
            🔍
            <span>
              Search for businesses, products, or services...
            </span>
          </div>

          <div className="dashboard-account">

            <button className="notification-btn">
              🔔
              <span></span>
            </button>

            <div className="account-avatar">
              {profile?.name
                ?.charAt(0)
                ?.toUpperCase() || 'U'}
            </div>

            <strong>
              {profile?.name || 'User'}
            </strong>

            <span className="account-arrow">
              ▾
            </span>

          </div>

        </header>

        {/* PROFILE HERO */}

        <section className="profile-hero">

          <div className="hero-city-art">

            <div className="hero-building building-one"></div>
            <div className="hero-building building-two"></div>
            <div className="hero-building building-three"></div>

            <div className="hero-store">
              <div className="store-roof"></div>

              <div className="store-body">
                <div className="store-window"></div>
                <div className="store-window"></div>
                <div className="store-door"></div>
              </div>
            </div>

            <div className="hero-pin">
              ●
            </div>

          </div>

          <div className="profile-hero-content">

            <div className="profile-big-avatar">
              {profile?.name
                ?.charAt(0)
                ?.toUpperCase() || 'U'}

              <button>
                📷
              </button>
            </div>

            <div className="profile-identity">

              {!editing ? (
                <>
                  <h1>
                    {profile?.name || 'User'}
                  </h1>

                  <p>
                    {profile?.email || user?.email}
                  </p>

                  <span className="business-owner-badge">
                    🏪 Business Owner
                  </span>
                </>
              ) : (
                <form
                  className="hero-edit-form"
                  onSubmit={saveProfile}
                >

                  <input
                    value={name}
                    onChange={(e) =>
                      setName(e.target.value)
                    }
                  />

                  <div>
                    <button
                      type="submit"
                      disabled={saving}
                    >
                      {saving
                        ? 'Saving...'
                        : 'Save'}
                    </button>

                    <button
                      type="button"
                      onClick={cancelEditing}
                    >
                      Cancel
                    </button>
                  </div>

                </form>
              )}

              <small>
                📅 Member since{' '}
                {profile?.created_at
                  ? new Date(
                      profile.created_at
                    ).toLocaleDateString(
                      'en-US',
                      {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      }
                    )
                  : '—'}
              </small>

            </div>

          </div>

          {!editing && (
            <button
              className="hero-edit-button"
              onClick={startEditing}
            >
              ✏️ Edit Profile
            </button>
          )}

          <div className="hero-category-icons">

            <span>🛒</span>
            <span>💻</span>
            <span>🛠️</span>
            <span>🏥</span>
            <span>📚</span>

          </div>

        </section>

        {/* CONTENT */}

        <div className="profile-dashboard-content">

          {/* STATS */}

          <section className="dashboard-stats">

            <div className="stat-item">
              <div className="stat-icon">
                ▧
              </div>

              <div>
                <strong>
                  {posts.length}
                </strong>

                <span>
                  Posts
                </span>
              </div>
            </div>

            <div className="stat-divider"></div>

            <div className="stat-item">
              <div className="stat-icon">
                🏪
              </div>

              <div>
                <strong>
                  {businesses.length}
                </strong>

                <span>
                  Businesses
                </span>
              </div>
            </div>

          </section>

          {message && (
            <div className="profile-message success">
              ✓ {message}
            </div>
          )}

          {error && (
            <div className="profile-message error">
              {error}
            </div>
          )}

          {/* BUSINESS CONTENT */}

          {isBusiness && (

            <div className="profile-workspace">

              {/* CREATE POST */}

              <section className="create-post-card">

                <div className="card-title">
                  <div className="card-title-icon">
                    ✎
                  </div>

                  <div>
                    <h2>
                      Create Post
                    </h2>

                    <p>
                      Share an update with your customers
                    </p>
                  </div>
                </div>

                <form onSubmit={createPost}>

                  <label>
                    Select Business <span>*</span>
                  </label>

                  <select
                    value={selectedBusiness}
                    onChange={(e) =>
                      setSelectedBusiness(
                        e.target.value
                      )
                    }
                  >
                    {businesses.map(
                      (business) => (
                        <option
                          key={business.id}
                          value={business.id}
                        >
                          {business.name}
                        </option>
                      )
                    )}
                  </select>

                  <label>
                    Post Title <span>*</span>
                  </label>

                  <input
                    type="text"
                    value={postTitle}
                    onChange={(e) =>
                      setPostTitle(
                        e.target.value
                      )
                    }
                    placeholder="Enter a title for your post"
                  />

                  <label>
                    Caption
                  </label>

                  <textarea
                    rows="3"
                    value={postDescription}
                    onChange={(e) =>
                      setPostDescription(
                        e.target.value
                      )
                    }
                    placeholder="Write a caption (optional)..."
                  />

                  <label>
                    Upload Poster <span>*</span>
                  </label>

                  <div className="upload-box">

                    <input
                      id="profile-post-image"
                      type="file"
                      accept="image/png,image/jpeg,image/jpg,image/webp"
                      onChange={(e) =>
                        setPostImage(
                          e.target.files[0] ||
                          null
                        )
                      }
                    />

                    <div>
                      <div className="upload-icon">
                        ☁
                      </div>

                      <strong>
                        Click to upload
                      </strong>

                      <small>
                        PNG, JPG or JPEG
                      </small>
                    </div>

                  </div>

                  <button
                    type="submit"
                    className="publish-button"
                    disabled={posting}
                  >
                    {posting
                      ? 'Publishing...'
                      : '➤ Post / Publish'}
                  </button>

                </form>

              </section>

              {/* POSTS */}

              <section
                className="your-posts-card"
                id="your-posts"
              >

                <div className="posts-header">

                  <div className="card-title">

                    <div className="card-title-icon">
                      ▧
                    </div>

                    <div>
                      <h2>
                        Your Posts
                      </h2>

                      <p>
                        Your published business updates
                      </p>
                    </div>

                  </div>

                  <span className="post-count">
                    {posts.length} Post
                    {posts.length !== 1
                      ? 's'
                      : ''}
                  </span>

                </div>

                {posts.length === 0 ? (

                  <div className="empty-posts">
                    <div>
                      📷
                    </div>

                    <h3>
                      No posts yet
                    </h3>

                    <p>
                      Publish your first update
                      to reach your customers.
                    </p>
                  </div>

                ) : (

                  <div className="dashboard-post-grid">

                    {posts.map((post) => (

                      <article
                        className="dashboard-post"
                        key={post.id}
                      >

                        <img
                          src={post.image_url}
                          alt={
                            post.title ||
                            'Business post'
                          }
                        />

                        <div className="dashboard-post-overlay">

                          <div>

                            {post.title && (
                              <strong>
                                {post.title}
                              </strong>
                            )}

                            {post.description && (
                              <p>
                                {post.description}
                              </p>
                            )}

                            <small>
                              {post.businesses?.name}
                            </small>

                          </div>

                          <button
                            onClick={() =>
                              deletePost(post)
                            }
                          >
                            🗑
                          </button>

                        </div>

                      </article>

                    ))}

                  </div>

                )}

              </section>

            </div>

          )}

          {/* CUSTOMER */}

          {!isBusiness && (

            <section className="customer-dashboard-card">

              <div className="customer-icon">
                🏪
              </div>

              <h2>
                Discover Local Businesses
              </h2>

              <p>
                Explore businesses, discover products,
                and share your experience through
                ratings and reviews.
              </p>

              <Link
                to="/businesses"
                className="explore-button"
              >
                Explore Businesses →
              </Link>

            </section>

          )}

          {/* MANAGEMENT */}

          {isBusiness && (
            <section className="profile-management">

              <h2>
                Business Management
              </h2>

              <p>
                Manage your businesses, products
                and customer feedback.
              </p>

              <div className="management-buttons">

                <Link
                  to="/business-dashboard"
                  className="management-primary"
                >
                  My Business Dashboard →
                </Link>

                <Link
                  to="/register-business"
                  className="management-secondary"
                >
                  + Register Another Business
                </Link>

              </div>

            </section>
          )}

        </div>

      </main>

    </div>
  )
}

export default Profile