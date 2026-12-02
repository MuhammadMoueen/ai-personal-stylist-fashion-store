import { Ban, Box, Hourglass, Layers, Tag } from "lucide-react";

const icons = {
  layers: Layers,
  box: Box,
  hourglass: Hourglass,
  blocked: Ban,
  tag: Tag,
};

function ProductSummaryCards({ products = [], categories = [] }) {
  const summary = [
    { label: "Total Products", value: products.length, icon: "layers" },
    { label: "In Stock", value: products.filter((product) => product.stock > 0).length, icon: "box" },
    { label: "Low Stock", value: products.filter((product) => product.stock > 0 && product.stock <= 30).length, icon: "hourglass" },
    { label: "Out of Stock", value: products.filter((product) => product.stock <= 0).length, icon: "blocked" },
    { label: "Categories", value: categories.length, icon: "tag" },
  ];

  return (
    <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5" aria-label="Product summary">
      {summary.map(({ label, value, icon }) => {
        const Icon = icons[icon];
        return (
          <article
            key={label}
            className="flex min-h-[84px] items-center gap-3 rounded-[15px] border border-[#eee5d7] bg-[#fffaf4] px-4 shadow-[0_3px_10px_rgba(73,45,20,.035)]"
          >
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#fff0d6] text-[#a66b24]">
              <Icon size={25} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-extrabold text-[#604f40]">{label}</p>
              <p className="mt-1 flex items-end gap-2 text-[22px] font-extrabold leading-none text-[#241a11]">
                {value}
              </p>
            </div>
          </article>
        );
      })}
    </section>
  );
}

export default ProductSummaryCards;
