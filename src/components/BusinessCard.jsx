import { Link } from 'react-router-dom'

function BusinessCard({ business }) {
  return (
    <div className="business-card">

      <div className="business-icon">
        {business.icon}
      </div>

      <div className="business-info">

        <span className="business-category">
          {business.category}
        </span>

        <h3>
          {business.name}
        </h3>

        <p className="business-description">
          {business.description}
        </p>

        <div className="business-rating">

          <span className="stars">
            ★★★★★
          </span>

          <strong>
            {business.rating}
          </strong>

          <small>
            ({business.reviews} reviews)
          </small>

        </div>

        <p className="business-location">
          📍 {business.location}
        </p>

        <Link
          to={`/business/${business.id}`}
          className="view-business-btn"
        >
          View Business →
        </Link>

      </div>

    </div>
  )
}

export default BusinessCard