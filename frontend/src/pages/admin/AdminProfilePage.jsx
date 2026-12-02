import { useState } from "react";
import { Camera, Mail, Phone, Save, UserRound } from "lucide-react";
import AdminSidebar from "../../components/admin/AdminSidebar.jsx";
import AdminHeader from "../../components/admin/AdminHeader.jsx";
import adminAvatar from "../../assets/profile/1.webp";

function AdminProfilePage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profile, setProfile] = useState({
    name: "Admin",
    role: "Super Admin",
    email: "admin@aifashion.com",
    phone: "+92 321 4776717",
  });
  const [message, setMessage] = useState("");

  const update = (event) => {
    setProfile((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const save = (event) => {
    event.preventDefault();
    if (!profile.name.trim() || !profile.email.trim()) {
      setMessage("Name and email are required.");
      return;
    }
    setMessage("Admin profile changes saved in demo frontend state.");
  };

  return (
    <div className="grid h-screen w-full grid-cols-1 overflow-hidden bg-[#f9f3eb] text-[#241a11] lg:grid-cols-[var(--admin-sidebar-width,224px)_minmax(0,1fr)]">
      <AdminSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} activeItem="Dashboard" />
      <main className="min-w-0 flex-1 overflow-y-auto overscroll-contain lg:col-start-2">
        <AdminHeader onOpenSidebar={() => setSidebarOpen(true)} title="Admin Profile" subtitle="Manage your administrator profile." showWelcome={false} />
        <div className="mx-auto w-full max-w-[900px] px-4 py-7 sm:px-6" style={{ zoom: "var(--admin-content-zoom, 1)" }}>
          {message && (
            <p role="status" className="mb-4 rounded-[10px] border border-[#dfc89e] bg-[#fff3dc] px-4 py-3 text-[12px] font-bold text-[#704316]">
              {message}
            </p>
          )}
          <form onSubmit={save} className="rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-5 sm:p-7">
            <div className="flex items-center gap-4">
              <div className="relative">
                <img src={adminAvatar} alt="Admin" className="h-[96px] w-[96px] rounded-full object-cover" />
                <span className="absolute bottom-0 right-0 grid h-9 w-9 place-items-center rounded-full border-2 border-white bg-[#704316] text-white">
                  <Camera size={17} aria-hidden="true" />
                </span>
              </div>
              <div>
                <h1 className="font-display text-[24px] font-bold text-[#302319]">{profile.name}</h1>
                <p className="text-[12px] text-[#604f40]">{profile.role}</p>
              </div>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="text-[12px] font-extrabold text-[#302319]">
                Full Name
                <span className="mt-1 flex h-11 items-center rounded-[10px] border border-[#e5d5c1] bg-white px-3">
                  <UserRound size={17} className="mr-2 text-[#604f40]" />
                  <input name="name" value={profile.name} onChange={update} className="min-w-0 flex-1 bg-transparent text-[13px] outline-none" />
                </span>
              </label>
              <label className="text-[12px] font-extrabold text-[#302319]">
                Role
                <input name="role" value={profile.role} onChange={update} className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] bg-white px-3 text-[13px] outline-none" />
              </label>
              <label className="text-[12px] font-extrabold text-[#302319]">
                Email
                <span className="mt-1 flex h-11 items-center rounded-[10px] border border-[#e5d5c1] bg-white px-3">
                  <Mail size={17} className="mr-2 text-[#604f40]" />
                  <input name="email" type="email" value={profile.email} onChange={update} className="min-w-0 flex-1 bg-transparent text-[13px] outline-none" />
                </span>
              </label>
              <label className="text-[12px] font-extrabold text-[#302319]">
                Phone
                <span className="mt-1 flex h-11 items-center rounded-[10px] border border-[#e5d5c1] bg-white px-3">
                  <Phone size={17} className="mr-2 text-[#604f40]" />
                  <input name="phone" value={profile.phone} onChange={update} className="min-w-0 flex-1 bg-transparent text-[13px] outline-none" />
                </span>
              </label>
            </div>
            <button type="submit" className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#704316] text-[13px] font-extrabold text-white sm:w-auto sm:px-6">
              <Save size={17} /> Save Profile
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

export default AdminProfilePage;
