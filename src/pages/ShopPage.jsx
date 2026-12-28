import { NavLink } from "react-router-dom";
import ProductPrice from "../components/ProductPrice";

export default function ShopPage({ loading = false, products, title, twoColumns = false }) {
  return (
    <section className="min-h-screen bg-white px-4 pb-24 pt-24 sm:px-[6vw] sm:pb-32 sm:pt-[calc(3vh+7rem)]">
      <h1 className="sr-only">{title}</h1>

      {products.length === 0 && (
        <p className="py-40 text-center text-xl" role="status">
          {loading ? "Loading…" : "No products in this section yet."}
        </p>
      )}

      <div
        className={
          twoColumns
            ? "mx-auto grid max-w-5xl grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-12 sm:gap-y-20"
            : "mx-auto max-w-2xl space-y-20 sm:space-y-28"
        }
      >
        {products.map((product) => (
          <article key={product.id}>
            <NavLink
              to={`/products/${product.slug}`}
              className="group block text-[#0F4C81] no-underline"
            >
              <div className="mx-auto flex aspect-[4/5] max-h-[620px] w-full items-center justify-center overflow-hidden bg-white">
                <img
                  src={product.image}
                  alt=""
                  className="h-full w-full object-contain"
                />
              </div>

              <div className="mt-5 text-center">
                <h2 className={twoColumns ? "text-base leading-snug sm:text-lg sm:leading-relaxed" : "text-lg leading-relaxed"}>
                  {product.name}
                </h2>

                {product.soldOut ? (
                  <p className="mt-1 text-base">Sold out</p>
                ) : (
                  <>
                    <ProductPrice product={product} className="mt-1 justify-center text-base" />

                    {product.stock <= 3 && (
                      <p className="mt-2 text-sm uppercase tracking-[0.14em]">
                        Only {product.stock} left
                      </p>
                    )}
                  </>
                )}
              </div>
            </NavLink>
          </article>
        ))}
      </div>
    </section>
  );
}
