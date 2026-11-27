// Store-approved policy copy can be maintained here.
export const instagramHandle = "solemn.memory";
export const instagramUrl = `https://www.instagram.com/${instagramHandle}/`;

export function ShippingInformation() {
  return (
    <div className="space-y-4">
      <p>
        All items are pre-made, meaning it is currently on hand.
        <br />
        Orders require 2-3 days to be fulfilled.
      </p>
      <p>
        We thank you for your patience. We aim to ship your order as quickly as possible.
      </p>
      <p>
        Shipping costs and estimated delivery times are provided at checkout and may vary
        based on your location and the shipping method selected. Any customs duties or
        import taxes are the responsibility of the buyer.
      </p>
    </div>
  );
}

function PolicySection({ title, children }) {
  return (
    <section>
      <h2 className="mb-5 text-3xl sm:text-4xl">{title}</h2>
      {children}
    </section>
  );
}

export function PoliciesPage() {
  return (
    <section className="min-h-screen bg-white px-5 pb-24 pt-40 sm:px-[8vw] sm:pt-48 lg:pl-[22vw]">
      <div className="mx-auto max-w-2xl space-y-16 text-center text-base leading-8 sm:text-lg">
        <h1 className="sr-only">Policies</h1>

        <PolicySection title="Refund policy">
          <p>
            All sales are final. No refunds or exchanges. Exceptions are defects that have
            been notified personally.
          </p>
        </PolicySection>

        <PolicySection title="Shipping policy">
          <p className="mb-4">Shipping and Delivery</p>
          <ShippingInformation />
        </PolicySection>

        <PolicySection title="Contact Us">
          <p>
            Please feel free to contact us using the following information: We will try our
            best to respond to your question as soon as possible.
          </p>
          <p>
            Instagram:{" "}
            <a
              href={instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4"
            >
              {instagramHandle}
            </a>
          </p>
        </PolicySection>
      </div>
    </section>
  );
}
