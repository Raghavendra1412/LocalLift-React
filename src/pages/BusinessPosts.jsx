import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'

function BusinessPosts() {
  const { id } = useParams()

  const [user, setUser] = useState(null)
  const [business, setBusiness] = useState(null)
  const [posts, setPosts] = useState([])

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [image, setImage] = useState(null)

  const [loading, setLoading] = useState(true)
  const [posting, setPosting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    loadPage()
  }, [id])

  async function loadPage() {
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

    setUser(user)

    const { data: businessData, error: businessError } =
      await supabase
        .from('businesses')
        .select('*')
        .eq('id', id)
        .eq('owner_id', user.id)
        .single()

    if (businessError) {
      console.error(businessError)
      setError('Business not found or you do not own this business.')
      setLoading(false)
      return
    }

    setBusiness(businessData)

    await loadPosts()

    setLoading(false)
  }

  async function loadPosts() {
    const { data, error } = await supabase
      .from('business_posts')
      .select('*')
      .eq('business_id', id)
      .order('created_at', { ascending: false })

    if (error) {
      console.error(error)
      setError(error.message)
      return
    }

    setPosts(data || [])
  }

  async function createPost(e) {
    e.preventDefault()

    setError('')
    setSuccess('')

    if (!image) {
      setError('Please select a poster image.')
      return
    }

    if (!title.trim() && !description.trim()) {
      setError('Please add a title or description.')
      return
    }

    setPosting(true)

    try {
      const fileExt = image.name.split('.').pop()
      const fileName = `${user.id}/${id}/${Date.now()}.${fileExt}`

      const { error: uploadError } = await supabase.storage
        .from('business-posts')
        .upload(fileName, image)

      if (uploadError) {
        throw uploadError
      }

      const { data: publicUrlData } = supabase.storage
        .from('business-posts')
        .getPublicUrl(fileName)

      const imageUrl = publicUrlData.publicUrl

      const { error: postError } = await supabase
        .from('business_posts')
        .insert({
          business_id: Number(id),
          owner_id: user.id,
          title: title.trim() || null,
          description: description.trim() || null,
          image_url: imageUrl,
        })

      if (postError) {
        await supabase.storage
          .from('business-posts')
          .remove([fileName])

        throw postError
      }

      setTitle('')
      setDescription('')
      setImage(null)

      document.getElementById('post-image-input').value = ''

      setSuccess('Post published successfully.')

      await loadPosts()
    } catch (err) {
      console.error(err)
      setError(err.message || 'Failed to publish post.')
    }

    setPosting(false)
  }

  async function deletePost(post) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this post?'
    )

    if (!confirmed) return

    setError('')
    setSuccess('')

    try {
      const imagePath = post.image_url.split(
        '/business-posts/'
      )[1]

      if (imagePath) {
        const { error: storageError } = await supabase.storage
          .from('business-posts')
          .remove([decodeURIComponent(imagePath)])

        if (storageError) {
          console.error(storageError)
        }
      }

      const { error: deleteError } = await supabase
        .from('business_posts')
        .delete()
        .eq('id', post.id)
        .eq('owner_id', user.id)

      if (deleteError) {
        throw deleteError
      }

      setPosts((current) =>
        current.filter((item) => item.id !== post.id)
      )

      setSuccess('Post deleted successfully.')
    } catch (err) {
      console.error(err)
      setError(err.message || 'Failed to delete post.')
    }
  }

  if (loading) {
    return (
      <div className="business-posts-page">
        <div className="business-posts-container">
          <p>Loading posts...</p>
        </div>
      </div>
    )
  }

  if (!business) {
    return (
      <div className="business-posts-page">
        <div className="business-posts-container">
          <p className="form-error">
            {error || 'Business not found.'}
          </p>

          <Link to="/business-dashboard">
            ← Back to Business Dashboard
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="business-posts-page">

      <div className="business-posts-container">

        {/* Header */}
        <div className="business-posts-header">

          <div>
            <span className="section-label">
              BUSINESS POSTS
            </span>

            <h1>{business.name}</h1>

            <p>
              Create posters and offers for your customers.
            </p>
          </div>

          <Link
            to={`/business/${business.id}/manage`}
            className="secondary-btn"
          >
            ← Back to Manage
          </Link>

        </div>

        {/* Create Post */}
        <div className="create-post-card">

          <h2>Create New Post</h2>

          <form onSubmit={createPost}>

            <div className="post-form-group">
              <label>Poster Image</label>

              <input
                id="post-image-input"
                type="file"
                accept="image/png,image/jpeg,image/jpg,image/webp"
                onChange={(e) => setImage(e.target.files[0])}
              />

              <small>
                Upload a poster, offer, announcement or product image.
              </small>
            </div>

            <div className="post-form-group">
              <label>Title</label>

              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Example: Diwali Special Offer"
                maxLength={100}
              />
            </div>

            <div className="post-form-group">
              <label>Description</label>

              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tell customers about this offer..."
                rows="4"
                maxLength={500}
              />
            </div>

            {error && (
              <p className="form-error">
                {error}
              </p>
            )}

            {success && (
              <p className="profile-success">
                {success}
              </p>
            )}

            <button
              type="submit"
              className="primary-btn"
              disabled={posting}
            >
              {posting ? 'Publishing...' : 'Publish Post'}
            </button>

          </form>

        </div>

        {/* Existing Posts */}
        <div className="business-posts-section">

          <div className="posts-section-header">
            <h2>Your Posts</h2>

            <span>
              {posts.length} post{posts.length !== 1 ? 's' : ''}
            </span>
          </div>

          {posts.length === 0 ? (
            <div className="no-posts">
              <div>📸</div>

              <h3>No posts yet</h3>

              <p>
                Create your first poster or offer to show it
                to your customers.
              </p>
            </div>
          ) : (
            <div className="business-posts-grid">

              {posts.map((post) => (
                <div
                  className="business-post-card"
                  key={post.id}
                >

                  <img
                    src={post.image_url}
                    alt={post.title || 'Business post'}
                    className="business-post-image"
                  />

                  <div className="business-post-content">

                    {post.title && (
                      <h3>{post.title}</h3>
                    )}

                    {post.description && (
                      <p>
                        {post.description}
                      </p>
                    )}

                    <small>
                      {new Date(
                        post.created_at
                      ).toLocaleDateString()}
                    </small>

                    <button
                      type="button"
                      className="post-delete-btn"
                      onClick={() => deletePost(post)}
                    >
                      🗑 Delete
                    </button>

                  </div>

                </div>
              ))}

            </div>
          )}

        </div>

      </div>

    </div>
  )
}

export default BusinessPosts