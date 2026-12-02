import { LockKeyhole, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import { Link } from "react-router-dom";

function OrderSummary({ itemCount, subtotal, shipping }) {
  const grandTotal = subtotal + shipping;

  return (
    <aside className="h-fit rounded-[22px] border border-[#ead9ca] bg-[#fffaf6] p-5 shadow-[0_8px_24px_rgba(83,48,16,.06)] sm:p-6">
      <h2 className="font-display text-[23px] font-bold text-[#302319]">
        Order Summary
      </h2>

      <div className="mt-5 space-y-3 text-[14px]">
        <div className="flex justify-between gap-4 text-[#493727]">
          <span>Subtotal ({itemCount} items)</span>
          <span className="font-semibold">Rs. {subtotal.toLocaleString("en-PK")}</span>
        </div>
        <div className="flex justify-between gap-4 text-[#493727]">
          <span>Shipping</span>
          <span className="font-semibold">Rs. {shipping.toLocaleString("en-PK")}</span>
        </div>
      </div>

      <div className="my-4 border-t border-[#e8dac9]" />

      <div className="flex items-center justify-between gap-4">
        <span className="text-[16px] font-extrabold text-[#302319]">Total</span>
        <span className="text-[20px] font-extrabold text-[#302319]">
          Rs. {grandTotal.toLocaleString("en-PK")}
        </span>
      </div>

      <Link
        to="/checkout"
        className="mt-5 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#704316] px-4 text-[15px] font-extrabold text-white shadow-[0_8px_18px_rgba(112,67,22,.14)] transition hover:bg-[#89572a] hover:text-white"
      >
        <LockKeyhole size={20} aria-hidden="true" />
        Proceed to Checkout
        <span aria-hidden="true">→</span>
      </Link>

      <div className="mt-6 grid grid-cols-3 gap-2 text-center">
        {[
          { icon: ShieldCheck, label: "Secure Checkout" },
          { icon: Truck, label: "Fast Delivery" },
          { icon: RotateCcw, label: "Easy Returns" },
        ].map(({ icon: Icon, label }) => (
          <div key={label} className="flex flex-col items-center text-[#604a36]">
            <Icon size={24} strokeWidth={1.7} aria-hidden="true" />
            <span className="mt-1 text-[10px] font-semibold sm:text-[11px]">
              {label}
            </span>
          </div>
        ))}
      </div>
    </aside>
  );
}

export default OrderSummary;
