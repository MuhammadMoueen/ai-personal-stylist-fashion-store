import {
  ArrowRight,
  CalendarDays,
  Check,
  Package,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { orderConfirmationDemoData } from "../../data/orderConfirmationDemoData.js";

function SuccessMark() {
  return (
    <div className="relative mx-auto grid h-[122px] w-[122px] place-items-center sm:h-[134px] sm:w-[134px]">
      <span className="absolute left-[-38px] top-[32px] h-[4px] w-[24px] -rotate-[28deg] rounded-full bg-[#efa52e]" />
      <span className="absolute left-[-30px] top-[57px] h-[4px] w-[24px] rounded-full bg-[#efa52e]" />
      <span className="absolute left-[-22px] top-[82px] h-[4px] w-[20px] rotate-[28deg] rounded-full bg-[#efa52e]" />
      <span className="absolute right-[-38px] top-[32px] h-[4px] w-[24px] rotate-[28deg] rounded-full bg-[#efa52e]" />
      <span className="absolute right-[-30px] top-[57px] h-[4px] w-[24px] rounded-full bg-[#efa52e]" />
      <span className="absolute right-[-22px] top-[82px] h-[4px] w-[20px] -rotate-[28deg] rounded-full bg-[#efa52e]" />
      <span className="absolute inset-[8px] grid place-items-center rounded-full bg-[linear-gradient(145deg,#d89a3a,#87501c)] shadow-[0_10px_22px_rgba(143,96,35,.22)]">
        <Check
          size={70}
          strokeWidth={3.2}
          className="text-white"
          aria-hidden="true"
        />
      </span>
    </div>
  );
}

function OrderInfoItem({ icon: Icon, label, value }) {
  return (
    <div className="flex min-w-0 items-center gap-3 border-[#ead9c2] px-2 py-2 sm:border-l sm:px-6 first:sm:border-l-0">
      <span className="grid h-[58px] w-[58px] shrink-0 place-items-center rounded-[14px] bg-[#fff1dc] text-[#8a561f]">
        <Icon size={32} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-[13px] font-extrabold text-[#302319] sm:text-[15px]">
          {label}
        </p>
        <p className="mt-1 whitespace-nowrap text-[13px] font-bold text-[#302319] sm:text-[16px]">
          {value}
        </p>
      </div>
    </div>
  );
}

function OrderConfirmationContent() {
  const { state } = useLocation();
  const order = state?.order;
  const demo = orderConfirmationDemoData;
  const orderDate = order?.created_at
    ? new Date(order.created_at).toLocaleDateString("en-PK", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : demo.orderDate;
  const {
    customerName,
    customerEmail,
    orderNumber,
    estimatedDelivery,
  } = order
    ? {
        customerName: order.full_name,
        customerEmail: order.email,
        orderNumber: order.order_number,
        estimatedDelivery: order.shipping_method_name || "Standard shipping",
      }
    : demo;

  return (
    <main className="relative isolate w-full flex-1 overflow-hidden bg-[linear-gradient(135deg,#fff9ef_0%,#f9dfc1_52%,#fff8ec_100%)] text-[#21170f]">
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_78%_22%,rgba(255,255,255,.72),transparent_30%),radial-gradient(circle_at_18%_100%,rgba(210,151,91,.12),transparent_26%)]"
        aria-hidden="true"
      />

      <div className="mx-auto flex min-h-[calc(100vh-78px)] w-full max-w-[1000px] flex-col items-center px-5 pb-10 pt-8 text-center sm:px-8 sm:pt-10 lg:pt-9">
        <SuccessMark />

        <h1 className="mt-2 font-display text-[39px] font-bold leading-[1.05] tracking-[-1.2px] text-[#20150e] sm:text-[54px] lg:text-[58px]">
          Order Confirmed!
        </h1>

        <p className="mt-4 text-[20px] font-extrabold leading-tight text-[#302319] sm:text-[24px]">
          Thank you for your purchase, {customerName}!
        </p>

        <p className="mt-3 max-w-[690px] text-[15px] leading-[1.55] text-[#302319] sm:text-[19px]">
          {order
            ? "Your order has been placed successfully. You can review order updates in My Orders."
            : `Your order has been placed successfully. We've sent the order details to ${customerEmail} and will keep you updated on the delivery.`}
        </p>

        <section
          aria-label="Order confirmation information"
          className="mt-7 grid w-full max-w-[850px] grid-cols-1 overflow-hidden rounded-[24px] border border-[#eadbc5] bg-[rgba(255,255,255,.96)] px-4 py-3 shadow-[0_10px_30px_rgba(99,67,34,.07)] sm:grid-cols-3 sm:px-2 sm:py-4"
        >
          <OrderInfoItem
            icon={Truck}
            label="Order Number"
            value={`#${orderNumber}`}
          />
          <OrderInfoItem
            icon={CalendarDays}
            label="Order Date"
            value={orderDate}
          />
          <OrderInfoItem
            icon={Package}
            label={order ? "Shipping Method" : "Estimated Delivery"}
            value={estimatedDelivery}
          />
        </section>

        <div className="mt-8 grid w-full max-w-[450px] gap-4 sm:mt-8">
          <Link
            to="/orders"
            className="flex min-h-[58px] w-full items-center justify-center gap-4 rounded-full bg-[linear-gradient(90deg,#9a6a2a,#80501b)] px-6 text-[20px] font-extrabold text-white shadow-[0_10px_22px_rgba(112,67,22,.18)] transition hover:bg-[#89572a] hover:text-white"
          >
            Track Your Order
            <ArrowRight size={24} strokeWidth={2} aria-hidden="true" />
          </Link>

          <Link
            to="/products"
            className="flex min-h-[58px] w-full items-center justify-center gap-3 rounded-full border-2 border-[#9a6a2a] bg-[rgba(255,255,255,.12)] px-6 text-[20px] font-extrabold text-[#302319] transition hover:bg-[#fff5e7] hover:text-[#302319]"
          >
            <ShoppingBag size={25} strokeWidth={1.8} aria-hidden="true" />
            Continue Shopping
          </Link>
        </div>
      </div>
    </main>
  );
}

export default OrderConfirmationContent;
