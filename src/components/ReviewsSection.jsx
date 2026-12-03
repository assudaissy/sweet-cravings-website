import { useState } from 'react';
import { CUSTOMER_REVIEWS } from '../data/reviews';
import { createReviewWhatsAppLink } from '../data/products';
import './ReviewsSection.css';

const PREVIEW_LIMIT = 3;

const ReviewsSection = () => {
  const [expanded, setExpanded] = useState(false);
  const hasReviews = Array.isArray(CUSTOMER_REVIEWS) && CUSTOMER_REVIEWS.length > 0;
  const visibleReviews = expanded
    ? CUSTOMER_REVIEWS
    : CUSTOMER_REVIEWS.slice(0, PREVIEW_LIMIT);
  const hasMore = CUSTOMER_REVIEWS.length > PREVIEW_LIMIT;

  return (
    <section id="reviews" className="section reviews-section">
      <div className="container">
        <div className="reviews-top-row">
          <div>
            <span className="section-tag">Customer Feedback</span>
            <h2 className="reviews-title">What Our Customers Say</h2>
            <p className="reviews-subtitle">
              Real feedback from customers who have ordered our fresh treats in Kano.
            </p>
          </div>
          <a
            href={createReviewWhatsAppLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp reviews-share-btn"
          >
            <span>Share Your Experience</span>
          </a>
        </div>

        {hasReviews ? (
          <>
            <div className="reviews-grid">
              {visibleReviews.map((review) => (
                <article key={review.id} className="review-card">
                  <div className="review-card-top">
                    <div className="review-author-info">
                      <div className="review-avatar" aria-hidden="true">
                        {review.name ? review.name.charAt(0).toUpperCase() : 'S'}
                      </div>
                      <div>
                        <h3 className="review-author-name">{review.name}</h3>
                        {review.item && <span className="review-item-tag">{review.item}</span>}
                      </div>
                    </div>
                    {typeof review.rating === 'number' && review.rating > 0 && (
                      <div className="review-stars" aria-label={`Rated ${review.rating} out of 5`}>
                        {'★'.repeat(Math.min(5, Math.round(review.rating)))}
                      </div>
                    )}
                  </div>
                  <p className="review-comment">&ldquo;{review.comment}&rdquo;</p>
                  {review.date && <span className="review-date">{review.date}</span>}
                </article>
              ))}
            </div>

            {hasMore && (
              <div className="reviews-expand-wrap">
                <button
                  type="button"
                  className="btn btn-outline reviews-expand-btn"
                  onClick={() => setExpanded((prev) => !prev)}
                >
                  {expanded
                    ? 'Show Fewer Reviews'
                    : `View All Reviews (${CUSTOMER_REVIEWS.length})`}
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="reviews-empty-card">
            <div className="reviews-empty-icon" aria-hidden="true">💬</div>
            <div className="reviews-empty-copy">
              <h3 className="reviews-empty-title">No Verified Reviews Published Yet</h3>
              <p className="reviews-empty-text">
                We never publish fake ratings or testimonials. Ordered our shawarma, doughnuts, cakes, or small chops recently? Tap <strong>Share Your Experience</strong> to send your real feedback on WhatsApp.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default ReviewsSection;
