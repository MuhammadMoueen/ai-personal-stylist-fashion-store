import { useCallback, useEffect, useMemo, useState } from "react";
import { Mail, Search, UserRoundCheck, UserRoundX } from "lucide-react";
import AdminSidebar from "../../components/admin/AdminSidebar.jsx";
import AdminHeader from "../../components/admin/AdminHeader.jsx";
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

function AdminNewsletterPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [subscribers, setSubscribers] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const loadSubscribers = useCallback(async (signal) => {
    const results = await fetchAll("/admin/newsletter/subscribers/", signal);
    setSubscribers(results);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        await loadSubscribers(controller.signal);
        if (!controller.signal.aborted) setPageError("");
      } catch (error) {
        if (!controller.signal.aborted) setPageError(error.message);
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };
    void load();
    return () => controller.abort();
  }, [loadSubscribers]);

  const filteredSubscribers = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return subscribers.filter(
      (subscriber) =>
        (!query || subscriber.email.toLocaleLowerCase().includes(query)) &&
        (statusFilter === "" ||
          String(subscriber.is_active) === statusFilter),
    );
  }, [subscribers, search, statusFilter]);

  const activeCount = subscribers.filter((subscriber) => subscriber.is_active).length;
  const inactiveCount = subscribers.length - activeCount;

  const unsubscribe = async (subscriber) => {
    if (
      !window.confirm(
        `Unsubscribe ${subscriber.email} from the newsletter?`,
      )
    ) {
      return;
    }

    setUpdatingId(subscriber.id);
    setFeedback(null);
    try {
      await apiRequest(
        `/admin/newsletter/subscribers/${subscriber.id}/`,
        { method: "DELETE" },
      );
      await loadSubscribers();
      setFeedback({ type: "success", text: "Subscriber unsubscribed." });
    } catch (error) {
      setFeedback({ type: "error", text: error.message });
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="grid h-screen w-full grid-cols-1 overflow-hidden bg-[#f9f3eb] text-[#241a11] lg:grid-cols-[var(--admin-sidebar-width,224px)_minmax(0,1fr)]">
      <AdminSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeItem="Newsletter"
      />
      <main className="min-w-0 flex-1 overflow-y-auto overscroll-contain lg:col-start-2">
        <AdminHeader
          onOpenSidebar={() => setSidebarOpen(true)}
          title="Newsletter Subscribers"
          subtitle="View signups and manage active newsletter subscriptions."
          showWelcome={false}
        />
        <div
          className="mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 lg:px-7"
          style={{ zoom: "var(--admin-content-zoom, 1)" }}
        >
          {feedback && (
            <p
              role={feedback.type === "error" ? "alert" : "status"}
              className={`mb-4 rounded-[10px] border px-3 py-2 text-[12px] font-bold ${
                feedback.type === "error"
                  ? "border-[#dfb1a5] bg-[#fff0ec] text-[#9a3f35]"
                  : "border-[#b8d9bd] bg-[#eef8ef] text-[#2c7a43]"
              }`}
            >
              {feedback.text}
            </p>
          )}
          {pageError && (
            <p
              role="alert"
              className="mb-4 rounded-[10px] border border-[#dfb1a5] bg-[#fff0ec] px-3 py-2 text-[12px] font-bold text-[#9a3f35]"
            >
              {pageError}
            </p>
          )}

          <section className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { label: "Total Subscribers", value: subscribers.length, icon: Mail },
              { label: "Active", value: activeCount, icon: UserRoundCheck },
              { label: "Unsubscribed", value: inactiveCount, icon: UserRoundX },
            ].map(({ label, value, icon: Icon }) => (
              <article
                key={label}
                className="flex min-h-[84px] items-center gap-3 rounded-[15px] border border-[#eee5d7] bg-[#fffaf4] px-4"
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#fff0d6] text-[#704316]">
                  <Icon size={23} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] font-extrabold text-[#604f40]">{label}</p>
                  <p className="mt-1 text-[22px] font-extrabold leading-none text-[#241a11]">
                    {value}
                  </p>
                </div>
              </article>
            ))}
          </section>

          <section className="rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-3">
            <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <label className="flex h-[44px] w-full items-center gap-2 rounded-[9px] border border-[#eadbc7] bg-white px-3 sm:max-w-[430px]">
                <Search size={18} className="shrink-0 text-[#604f40]" aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  aria-label="Search subscribers by email"
                  placeholder="Search subscriber emails..."
                  className="min-w-0 flex-1 bg-transparent text-[12px] outline-none"
                />
              </label>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                aria-label="Filter subscribers by status"
                className="h-[44px] rounded-[9px] border border-[#eadbc7] bg-white px-3 text-[12px] font-bold text-[#604f40]"
              >
                <option value="">All statuses</option>
                <option value="true">Active</option>
                <option value="false">Unsubscribed</option>
              </select>
            </div>

            {isLoading ? (
              <p role="status" className="py-12 text-center text-sm text-[#786655]">
                Loading subscribers...
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#eee5d7] text-[11px] font-extrabold text-[#604f40]">
                      <th className="px-3 py-3">Email Address</th>
                      <th className="px-2 py-3">Status</th>
                      <th className="px-2 py-3">Subscribed</th>
                      <th className="px-3 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSubscribers.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-12 text-center">
                          <p className="text-[14px] font-extrabold text-[#302319]">
                            {subscribers.length
                              ? "No subscribers match your filters."
                              : "No newsletter subscribers yet."}
                          </p>
                        </td>
                      </tr>
                    ) : (
                      filteredSubscribers.map((subscriber) => (
                        <tr
                          key={subscriber.id}
                          className="border-b border-[#f1e8da] last:border-0 hover:bg-[#fffaf4]"
                        >
                          <td className="px-3 py-3 text-[12px] font-bold text-[#302319]">
                            {subscriber.email}
                          </td>
                          <td className="px-2 py-3">
                            <span
                              className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                                subscriber.is_active
                                  ? "bg-[#ddf3df] text-[#2c7a43]"
                                  : "bg-[#f0e9df] text-[#796754]"
                              }`}
                            >
                              {subscriber.is_active ? "Active" : "Unsubscribed"}
                            </span>
                          </td>
                          <td className="px-2 py-3 text-[11px] text-[#604f40]">
                            {new Date(subscriber.subscribed_at).toLocaleString()}
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex justify-end">
                              {subscriber.is_active && (
                                <button
                                  type="button"
                                  onClick={() => void unsubscribe(subscriber)}
                                  disabled={updatingId === subscriber.id}
                                  className="min-h-9 rounded-full border border-[#d6a49a] bg-white px-3 text-[10px] font-extrabold text-[#9a3f35] disabled:cursor-wait disabled:opacity-50"
                                >
                                  {updatingId === subscriber.id
                                    ? "Saving..."
                                    : "Unsubscribe"}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default AdminNewsletterPage;
