import { Banknote, CreditCard, ShieldCheck } from "lucide-react";
import AccountSidebar from "../../components/orders/AccountSidebar.jsx";

function PaymentMethodsPage() {
  return (
    <main className="w-full flex-1 bg-[linear-gradient(135deg,#fffaf3_0%,#f8ead9_100%)] text-[#21170f]">
      <div className="mx-auto grid w-full max-w-[1280px] gap-5 px-4 py-7 sm:px-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:px-8">
        <AccountSidebar activeItem="Payment Methods" />
        <section className="min-w-0">
          <header className="flex items-center gap-3">
            <span className="grid h-[58px] w-[58px] shrink-0 place-items-center rounded-full border border-[#ead8c0] bg-[#fff3e2] text-[#704316]">
              <CreditCard size={29} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-display text-[34px] font-bold leading-tight text-[#302319] sm:text-[40px]">
                Payment Methods
              </h1>
              <p className="mt-1 text-[12px] text-[#604a36] sm:text-[14px]">
                Review the payment options currently supported at checkout.
              </p>
            </div>
          </header>

          <section className="mt-6 rounded-[20px] border border-[#eadbc8] bg-[#fffaf6] p-5 shadow-[0_8px_24px_rgba(83,48,16,.05)] sm:p-6">
            <h2 className="font-display text-[22px] font-bold text-[#302319]">
              Saved Payment Methods
            </h2>
            <p className="mt-4 rounded-xl border border-dashed border-[#d9c6ad] bg-white/70 p-4 text-[13px] leading-relaxed text-[#604a36]">
              No payment details are saved to this account. The store does not
              collect or store card credentials.
            </p>
          </section>

          <section className="mt-5 rounded-[20px] border border-[#eadbc8] bg-[#fffaf6] p-5 shadow-[0_8px_24px_rgba(83,48,16,.05)] sm:p-6">
            <h2 className="font-display text-[22px] font-bold text-[#302319]">
              Available at Checkout
            </h2>
            <div className="mt-4 grid gap-3">
              <article className="flex items-start gap-3 rounded-xl border border-[#dfc9aa] bg-white p-4">
                <Banknote className="mt-0.5 shrink-0 text-[#704316]" size={21} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[14px] font-extrabold text-[#302319]">
                      Cash on Delivery
                    </h3>
                    <span className="rounded-full bg-[#edf3e5] px-2 py-1 text-[10px] font-bold text-[#55702d]">
                      Available
                    </span>
                  </div>
                  <p className="mt-1 text-[12px] leading-relaxed text-[#604a36]">
                    Pay when your order arrives.
                  </p>
                </div>
              </article>
              <article aria-disabled="true" className="flex items-start gap-3 rounded-xl border border-[#dfc9aa] bg-[#f7f1e9] p-4 opacity-75">
                <CreditCard className="mt-0.5 shrink-0 text-[#704316]" size={21} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[14px] font-extrabold text-[#302319]">
                      Safepay Payment — Coming Soon
                    </h3>
                    <span className="rounded-full bg-[#f3eee7] px-2 py-1 text-[10px] font-bold text-[#796754]">
                      Not available
                    </span>
                  </div>
                  <p className="mt-1 text-[12px] leading-relaxed text-[#604a36]">
                    Online payment is not available yet. No payment request will be made.
                  </p>
                </div>
              </article>
            </div>
            <p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-[#786655]">
              <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#704316]" aria-hidden="true" />
              Checkout currently supports Cash on Delivery only. Card details are not requested.
            </p>
          </section>
        </section>
      </div>
    </main>
  );
}

export default PaymentMethodsPage;
