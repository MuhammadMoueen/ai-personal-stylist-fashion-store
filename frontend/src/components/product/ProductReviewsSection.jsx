import { useState } from "react";
import { BadgeCheck, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { apiRequest } from "../../lib/apiClient.js";
import { formatFixedNumber } from "../../lib/numberFormat.js";

function ProductReviewsSection({
  productId,
  reviews,
  summary,
  mine,
  isLoading,
  error,
  user,
  onReviewSubmitted,
}) {
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState("");

  const submitReview = async (event) => {
    event.preventDefault();
    setFormError("");
    setMessage("");
    if (!rating) {
      setFormError("Select a star rating before submitting.");
      return;
    }
    if (!text.trim()) {
      setFormError("Write a few words about your experience.");
      return;
    }
    setIsSubmitting(true);
    try {
      await apiRequest("/reviews/", {
        method: "POST",
        body: {
          product: productId,
          rating,
          title: title.trim(),
          text: text.trim(),
        },
      });
      setMessage("Thank you. Your review was submitted for admin approval.");
      setRating(0);
      setTitle("");
      setText("");
      onReviewSubmitted();
    } catch (submitError) {
      setFormError(submitError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid gap-5">
      <div className="grid gap-4 sm:grid-cols-[180px_minmax(0,1fr)]">
        <div className="rounded-xl bg-[#fbf0e2] p-4 text-center">
          <p className="text-4xl font-bold text-[#302319]">
            {formatFixedNumber(summary.average_rating, 1)}
          </p>
          <p className="mt-1 text-[11px] font-semibold text-[#604a36]">
            {summary.approved_review_count} approved review
            {summary.approved_review_count === 1 ? "" : "s"}
          </p>
          <div className="mt-3 grid gap-1">
            {[5, 4, 3, 2, 1].map((stars) => (
              <div
                key={stars}
                className="grid grid-cols-[16px_1fr_24px] items-center gap-2 text-[10px] text-[#604a36]"
              >
                <span>{stars}</span>
                <span className="h-1.5 overflow-hidden rounded-full bg-[#ead9ca]">
                  <span
                    className="block h-full rounded-full bg-[#c88915]"
                    style={{
                      width: `${
                        summary.approved_review_count
                          ? (summary.rating_distribution?.[String(stars)] /
                              summary.approved_review_count) *
                            100
                          : 0
                      }%`,
                    }}
                  />
                </span>
                <span>{summary.rating_distribution?.[String(stars)] || 0}</span>
              </div>
            ))}
          </div>
        </div>

        <section aria-labelledby="customer-reviews-heading" className="min-w-0">
          <h2
            id="customer-reviews-heading"
            className="font-display text-lg font-bold text-[#2d1c11]"
          >
            Customer Reviews
          </h2>
          {error && (
            <p role="alert" className="mt-2 text-[12px] text-[#a24737]">
              Reviews could not be loaded: {error}
            </p>
          )}
          {isLoading ? (
            <p className="mt-2 text-[12px] text-[#604a36]">Loading reviews…</p>
          ) : reviews.length ? (
            <ul className="mt-2 divide-y divide-[#ecdfd1]">
              {reviews.map((review) => (
                <li key={review.id} className="py-3 first:pt-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[12px] font-extrabold text-[#302319]">
                      {review.customer_name}
                    </span>
                    <time
                      dateTime={review.created_at}
                      className="text-[10px] text-[#796754]"
                    >
                      {new Date(review.created_at).toLocaleDateString()}
                    </time>
                  </div>
                  <span
                    className="mt-1 inline-flex items-center gap-0.5 text-[#c88915]"
                    aria-label={`${review.rating} out of 5 stars`}
                  >
                    {Array.from({ length: 5 }, (_, index) => (
                      <Star
                        key={index}
                        size={13}
                        fill={index < review.rating ? "currentColor" : "none"}
                        aria-hidden="true"
                      />
                    ))}
                  </span>
                  {review.title && (
                    <p className="mt-1 text-[12px] font-bold text-[#302319]">
                      {review.title}
                    </p>
                  )}
                  <p className="mt-1 whitespace-pre-wrap break-words text-[12px] leading-relaxed text-[#493727]">
                    {review.text}
                  </p>
                  {review.verified_purchase && (
                    <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-[#486a37]">
                      <BadgeCheck size={13} aria-hidden="true" />
                      Verified purchase
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-[12px] leading-relaxed text-[#604a36]">
              No approved customer reviews yet. Be the first to share your
              experience.
            </p>
          )}
        </section>
      </div>

      <section className="rounded-xl border border-[#ead9ca] bg-[#fffaf6] p-4 sm:p-5">
        <h2 className="font-display text-lg font-bold text-[#2d1c11]">
          Write a Review
        </h2>
        {!user ? (
          <p className="mt-2 text-[12px] text-[#604a36]">
            <Link
              to="/login"
              className="font-bold text-[#704316] underline underline-offset-2"
            >
              Sign in
            </Link>{" "}
            to rate this product and write a review.
          </p>
        ) : mine ? (
          <p role="status" className="mt-2 text-[12px] text-[#604a36]">
            You already submitted a review for this product. Its status is{" "}
            <strong>{mine.status.toLowerCase()}</strong>.
          </p>
        ) : (
          <form onSubmit={submitReview} className="mt-3 grid gap-3">
            <fieldset>
              <legend className="text-[12px] font-bold text-[#302319]">
                Your rating
              </legend>
              <div className="mt-1 flex gap-1">
                {Array.from({ length: 5 }, (_, index) => {
                  const value = index + 1;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      aria-label={`Rate ${value} out of 5 stars`}
                      aria-pressed={rating === value}
                      className="rounded p-1 text-[#c88915] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a66b24]"
                    >
                      <Star
                        size={25}
                        fill={value <= rating ? "currentColor" : "none"}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <label className="grid gap-1 text-[12px] font-bold text-[#302319]">
              Review title (optional)
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={150}
                className="min-h-10 rounded-lg border border-[#e5d5c1] bg-white px-3 text-[12px] font-normal outline-none focus:border-[#a66b24]"
              />
            </label>
            <label className="grid gap-1 text-[12px] font-bold text-[#302319]">
              Your review
              <textarea
                value={text}
                onChange={(event) => setText(event.target.value)}
                required
                maxLength={4000}
                rows={4}
                className="resize-y rounded-lg border border-[#e5d5c1] bg-white px-3 py-2 text-[12px] font-normal outline-none focus:border-[#a66b24]"
              />
            </label>
            {formError && (
              <p role="alert" className="text-[11px] font-bold text-[#a24737]">
                {formError}
              </p>
            )}
            {message && (
              <p role="status" className="text-[11px] font-bold text-[#486a37]">
                {message}
              </p>
            )}
            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-10 w-full rounded-full bg-[#704316] px-5 text-[12px] font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-50 sm:w-fit"
            >
              {isSubmitting ? "Submitting…" : "Submit Review"}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}

export default ProductReviewsSection;
