import { useState } from "react";
import { Sparkles } from "lucide-react";
import AdminSidebar from "../../components/admin/AdminSidebar.jsx";
import AdminHeader from "../../components/admin/AdminHeader.jsx";
import AIFeatureCard from "../../components/admin/ai-stylist/AIFeatureCard.jsx";
import { adminAIFeatures } from "../../data/adminAIFeaturesData.js";

function AdminAIStylistPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeFeatureIds, setActiveFeatureIds] = useState(() =>
    new Set(adminAIFeatures.map((feature) => feature.id)),
  );
  const [feedback, setFeedback] = useState("");

  const activeFeatures = adminAIFeatures.filter((feature) =>
    activeFeatureIds.has(feature.id),
  );
  const availableFeatures = adminAIFeatures.filter(
    (feature) => !activeFeatureIds.has(feature.id),
  );

  const addFeature = (feature) => {
    setActiveFeatureIds((current) => {
      const next = new Set(current);
      next.add(feature.id);
      return next;
    });
    setFeedback(`${feature.name} is now active.`);
  };

  const removeFeature = (feature) => {
    if (!window.confirm(`Remove ${feature.name}?`)) return;

    setActiveFeatureIds((current) => {
      const next = new Set(current);
      next.delete(feature.id);
      return next;
    });
    setFeedback(`${feature.name} was removed from active features.`);
  };

  return (
    <div className="grid h-screen w-full grid-cols-1 overflow-hidden bg-[#f9f3eb] text-[#241a11] lg:grid-cols-[var(--admin-sidebar-width,224px)_minmax(0,1fr)]">
      <AdminSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeItem="AI Stylist"
      />

      <main className="min-w-0 flex-1 overflow-y-auto overscroll-contain lg:col-start-2">
        <AdminHeader
          onOpenSidebar={() => setSidebarOpen(true)}
          title="AI Stylist"
          subtitle="Manage the AI features available in your fashion store."
          showWelcome={false}
        />

        <div className="mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 lg:px-8" style={{ zoom: "var(--admin-content-zoom, 1)" }}>
          {feedback && (
            <div
              role="status"
              className="mb-4 flex items-center justify-between rounded-[10px] border border-[#dfc89e] bg-[#fff3dc] px-4 py-3 text-[12px] font-bold text-[#704316]"
            >
              <span>{feedback}</span>
              <button type="button" onClick={() => setFeedback("")}>
                Close
              </button>
            </div>
          )}

          <section>
            <div className="mb-4 flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-[#fff1d9] text-[#704316]">
                <Sparkles size={22} aria-hidden="true" />
              </span>
              <div>
                <h1 className="font-display text-[30px] font-bold leading-tight text-[#302319]">
                  AI Stylist
                </h1>
                <p className="text-[12px] text-[#604f40]">
                  Manage the AI features available in your fashion store.
                </p>
              </div>
            </div>

            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-[16px] font-extrabold text-[#302319]">
                Active AI Features
              </h2>
              <span className="rounded-full border border-[#eadbc7] bg-[#fffaf4] px-3 py-1.5 text-[11px] font-extrabold text-[#704316]">
                {activeFeatures.length} of 3 active
              </span>
            </div>

            {activeFeatures.length > 0 ? (
              <div className="grid gap-4 lg:grid-cols-3">
                {activeFeatures.map((feature) => (
                  <AIFeatureCard
                    key={feature.id}
                    feature={feature}
                    active
                    onRemove={removeFeature}
                    onAdd={addFeature}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-[16px] border border-[#eadbc8] bg-[#fffaf4] p-6 text-center text-[13px] font-bold text-[#604f40]">
                No AI features are currently active.
              </div>
            )}
          </section>

          <section className="mt-7">
            <div className="mb-3">
              <h2 className="text-[16px] font-extrabold text-[#302319]">
                Available AI Features
              </h2>
            </div>

            {availableFeatures.length > 0 ? (
              <div className="grid gap-4 lg:grid-cols-3">
                {availableFeatures.map((feature) => (
                  <AIFeatureCard
                    key={feature.id}
                    feature={feature}
                    active={false}
                    onRemove={removeFeature}
                    onAdd={addFeature}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-[16px] border border-[#eadbc8] bg-[#fffaf4] p-6 text-center text-[13px] font-bold text-[#604f40]">
                All AI features are currently active.
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default AdminAIStylistPage;
