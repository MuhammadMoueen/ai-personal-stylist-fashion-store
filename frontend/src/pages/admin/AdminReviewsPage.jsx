import { useEffect, useMemo, useState } from "react";
import { Check, Search, Star, Trash2, X } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import AdminHeader from "../../components/admin/AdminHeader.jsx";
import AdminSidebar from "../../components/admin/AdminSidebar.jsx";
import { apiRequest } from "../../lib/apiClient.js";

async function fetchAll(path, signal) {
  const results = [];
  const visited = new Set();
  let next = path;
  while (next && !visited.has(next)) {
    visited.add(next);
    const page = await apiRequest(next, { signal });
    if (Array.isArray(page)) {
      results.push(...page);
      break;
    }
    results.push(...(page.results || []));
    next = page.next;
  }
  return results;
}

function ProductReviewRow({ review, highlighted, busy, onApprove, onReject, onDelete }) {
  return (
    <article
      id={`review-${review.id}`}
      className={`grid min-w-0 gap-3 border-b border-[#f1e8da] p-4 last:border-0 lg:grid-cols-[minmax(150px,1fr)_minmax(145px,1fr)_minmax(220px,1.8fr)_100px_105px_150px] lg:items-start ${
        highlighted ? "bg-[#fff1d9]" : "bg-[#fffaf4]"
      }`}
    >
      <div className="min-w-0">
        <p className="text-[11px] font-extrabold text-[#302319]">
          {review.product_name}
        </p>
        <p className="mt-1 break-all text-[10px] text-[#796754]">
          {review.product_slug}
        </p>
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-bold text-[#302319]">
          {review.customer_name}
        </p>
        <p className="mt-1 break-all text-[10px] text-[#796754]">
          {review.customer_email}
        </p>
      </div>
      <div className="min-w-0">
        <span
          className="inline-flex items-center gap-0.5 text-[#c88915]"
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
          <p className="mt-1 break-words text-[11px] font-extrabold text-[#302319]">
            {review.title}
          </p>
        )}
        <p className="mt-1 whitespace-pre-wrap break-words text-[11px] leading-relaxed text-[#493727]">
          {review.text}
        </p>
        {review.verified_purchase && (
          <span className="mt-1 inline-block text-[10px] font-bold text-[#486a37]">
            Verified purchase
          </span>
        )}
      </div>
      <p className="text-[11px] font-bold text-[#604f40]">
        {review.status}
      </p>
      <time
        dateTime={review.created_at}
        className="text-[10px] text-[#796754]"
      >
        {new Date(review.created_at).toLocaleString()}
      </time>
      <div className="flex flex-wrap gap-2">
        {review.status !== "Approved" && (
          <button
            type="button"
            onClick={() => onApprove(review)}
            disabled={busy}
            aria-label={`Approve review for ${review.product_name}`}
            className="inline-flex min-h-8 items-center gap-1 rounded-full border border-[#c9d8bd] px-3 text-[10px] font-extrabold text-[#486a37] hover:bg-[#edf4e9] disabled:opacity-40"
          >
            <Check size={13} aria-hidden="true" />
            Approve
          </button>
        )}
        {review.status !== "Rejected" && (
          <button
            type="button"
            onClick={() => onReject(review)}
            disabled={busy}
            aria-label={`Reject review for ${review.product_name}`}
            className="inline-flex min-h-8 items-center gap-1 rounded-full border border-[#dfc89e] px-3 text-[10px] font-extrabold text-[#704316] hover:bg-[#fff3dc] disabled:opacity-40"
          >
            <X size={13} aria-hidden="true" />
            Reject
          </button>
        )}
        <button
          type="button"
          onClick={() => onDelete(review)}
          disabled={busy}
          aria-label={`Delete review for ${review.product_name}`}
          className="inline-flex min-h-8 items-center gap-1 rounded-full border border-[#dfb3a6] px-3 text-[10px] font-extrabold text-[#a24737] hover:bg-[#f8e8df] disabled:opacity-40"
        >
          <Trash2 size={13} aria-hidden="true" />
          Delete
        </button>
      </div>
    </article>
  );
}

function AdminReviewsPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [products, setProducts] = useState([]);
  const [filters, setFilters] = useState({
    search: "",
    product: "",
    rating: "",
    status: "",
  });
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [searchParams] = useSearchParams();
  const targetReview = searchParams.get("review");
  const filteredCount = useMemo(() => reviews.length, [reviews]);

  useEffect(() => {
    const controller = new AbortController();
    fetchAll("/products/", controller.signal)
      .then((loadedProducts) => {
        if (!controller.signal.aborted) setProducts(loadedProducts);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setLoadError(error.message);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(async () => {
      setIsLoading(true);
      setLoadError("");
      const query = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) query.set(key, value);
      });
      try {
        const loadedReviews = await fetchAll(
          `/reviews/?${query.toString()}`,
          controller.signal,
        );
        if (!controller.signal.aborted) setReviews(loadedReviews);
      } catch (error) {
        if (!controller.signal.aborted) setLoadError(error.message);
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }, 250);
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [filters]);

  useEffect(() => {
    if (isLoading || !targetReview) return;
    document.getElementById(`review-${targetReview}`)?.scrollIntoView({
      block: "center",
      behavior: "smooth",
    });
  }, [isLoading, targetReview, reviews]);

  const updateFilter = (event) => {
    setFilters((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const moderateReview = async (review, action) => {
    setBusyId(review.id);
    setActionMessage("");
    setActionError("");
    try {
      const updated = await apiRequest(
        `/reviews/${review.id}/${action}/`,
        { method: "POST" },
      );
      setReviews((current) =>
        current.map((item) => (item.id === review.id ? updated : item)),
      );
      setActionMessage(
        `Review ${action === "approve" ? "approved" : "rejected"}.`,
      );
    } catch (error) {
      setActionError(error.message);
    } finally {
      setBusyId(null);
    }
  };

  const deleteReview = async (review) => {
    const confirmed = window.confirm(
      `Delete this review for ${review.product_name}? The product, customer, and unrelated notifications will remain.`,
    );
    if (!confirmed) return;
    setBusyId(review.id);
    setActionMessage("");
    setActionError("");
    try {
      await apiRequest(`/reviews/${review.id}/`, { method: "DELETE" });
      setReviews((current) =>
        current.filter((item) => item.id !== review.id),
      );
      setActionMessage(
        "Review deleted. Product rating totals now reflect approved reviews.",
      );
    } catch (error) {
      setActionError(error.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="grid h-screen w-full grid-cols-1 overflow-hidden bg-[#f9f3eb] text-[#241a11] lg:grid-cols-[var(--admin-sidebar-width,224px)_minmax(0,1fr)]">
      <AdminSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeItem="Product Reviews"
      />
      <main className="min-w-0 flex-1 overflow-y-auto overscroll-contain lg:col-start-2">
        <AdminHeader
          onOpenSidebar={() => setSidebarOpen(true)}
          title="Product Reviews"
          subtitle="Review customer feedback and manage product ratings."
          showWelcome={false}
        />
        <div
          className="mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 lg:px-7"
          style={{ zoom: "var(--admin-content-zoom, 1)" }}
        >
          <section className="rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-extrabold text-[#302319]">
                  Customer reviews
                </h2>
                <p className="mt-1 text-[11px] text-[#604f40]">
                  {isLoading ? "Loading reviews…" : `${filteredCount} review(s)`}
                </p>
              </div>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1.5fr)_minmax(180px,1fr)_minmax(125px,.7fr)_minmax(140px,.8fr)]">
              <label className="relative">
                <span className="sr-only">Search reviews</span>
                <Search
                  size={16}
                  aria-hidden="true"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#796754]"
                />
                <input
                  name="search"
                  value={filters.search}
                  onChange={updateFilter}
                  placeholder="Search reviews"
                  className="h-10 w-full rounded-[9px] border border-[#eadbc7] bg-white pl-9 pr-3 text-[12px] outline-none focus:border-[#a66b24]"
                />
              </label>
              <label>
                <span className="sr-only">Filter by product</span>
                <select
                  name="product"
                  value={filters.product}
                  onChange={updateFilter}
                  className="h-10 w-full rounded-[9px] border border-[#eadbc7] bg-white px-3 text-[12px] text-[#302319] outline-none focus:border-[#a66b24]"
                >
                  <option value="">All products</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className="sr-only">Filter by rating</span>
                <select
                  name="rating"
                  value={filters.rating}
                  onChange={updateFilter}
                  className="h-10 w-full rounded-[9px] border border-[#eadbc7] bg-white px-3 text-[12px] text-[#302319] outline-none focus:border-[#a66b24]"
                >
                  <option value="">All ratings</option>
                  {[5, 4, 3, 2, 1].map((rating) => (
                    <option key={rating} value={rating}>
                      {rating} stars
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className="sr-only">Filter by moderation status</span>
                <select
                  name="status"
                  value={filters.status}
                  onChange={updateFilter}
                  className="h-10 w-full rounded-[9px] border border-[#eadbc7] bg-white px-3 text-[12px] text-[#302319] outline-none focus:border-[#a66b24]"
                >
                  <option value="">All statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </label>
            </div>
          </section>

          {(loadError || actionError || actionMessage) && (
            <p
              role={loadError || actionError ? "alert" : "status"}
              className={`mt-4 rounded-[10px] border px-4 py-3 text-[11px] font-bold ${
                loadError || actionError
                  ? "border-[#dfb3a6] bg-[#f8e8df] text-[#8a3d2e]"
                  : "border-[#c9d8bd] bg-[#edf4e9] text-[#486a37]"
              }`}
            >
              {loadError || actionError || actionMessage}
            </p>
          )}

          <section
            aria-label="Product review list"
            className="mt-4 overflow-hidden rounded-[16px] border border-[#eee5d7] bg-[#fffaf4]"
          >
            <div className="hidden border-b border-[#eee5d7] bg-[#f8f0e5] px-4 py-3 text-[10px] font-extrabold uppercase tracking-wide text-[#604f40] lg:grid lg:grid-cols-[minmax(150px,1fr)_minmax(145px,1fr)_minmax(220px,1.8fr)_100px_105px_150px] lg:gap-3">
              <span>Product</span>
              <span>Customer</span>
              <span>Rating & Review</span>
              <span>Status</span>
              <span>Submitted</span>
              <span>Actions</span>
            </div>
            {reviews.map((review) => (
              <ProductReviewRow
                key={review.id}
                review={review}
                highlighted={String(review.id) === targetReview}
                busy={busyId === review.id}
                onApprove={(selected) => moderateReview(selected, "approve")}
                onReject={(selected) => moderateReview(selected, "reject")}
                onDelete={deleteReview}
              />
            ))}
            {!isLoading && !loadError && reviews.length === 0 && (
              <p className="px-4 py-10 text-center text-[12px] text-[#604f40]">
                No reviews match these filters.
              </p>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default AdminReviewsPage;
