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

function PolicySection({ id, title, children }) {
  return (
    <section id={id} className="scroll-mt-40">
      <h2 className="mb-5 text-3xl sm:text-4xl">{title}</h2>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

const policyLinks = [
  { id: "refunds", label: "Refunds" },
  { id: "shipping", label: "Shipping" },
  { id: "privacy", label: "Privacy" },
  { id: "terms", label: "Terms" },
  { id: "contact", label: "Contact" },
];

function InstagramLink() {
  return (
    <a
      href={instagramUrl}
      target="_blank"
      rel="noreferrer"
      className="underline underline-offset-4"
    >
      {instagramHandle}
    </a>
  );
}

export function PoliciesPage() {
  return (
    <section className="min-h-screen bg-white px-5 pb-24 pt-28 sm:px-[8vw] sm:pt-[calc(3vh+7rem)] lg:px-[22vw]">
      <div className="mx-auto max-w-2xl space-y-16 text-center text-base leading-8 sm:text-lg">
        <h1 className="sr-only">Policies</h1>

        <nav aria-label="Policies" className="flex flex-wrap justify-center gap-x-6 gap-y-2">
          {policyLinks.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              className="text-[#0F4C81] no-underline transition-opacity duration-300 hover:opacity-40"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <PolicySection id="refunds" title="Refund policy">
          <p>
            All sales are final. No refunds or exchanges. Exceptions are defects that have
            been notified personally.
          </p>
        </PolicySection>

        <PolicySection id="shipping" title="Shipping policy">
          <p>Shipping and Delivery</p>
          <ShippingInformation />
        </PolicySection>

        <PolicySection id="privacy" title="Privacy policy">
          <p>
            We only collect what we need to run the store and get your order to you.
          </p>
          <p>
            Your cart is saved in your own browser so it is still there when you come back.
            It is not sent to us until you check out.
          </p>
          <p>
            To show prices in your local currency, our hosting provider tells the site which
            country you are visiting from, based on your IP address. We use it only to
            preselect your country and currency, and we don&apos;t store it. If you pick a
            country yourself, that choice is saved in your browser.
          </p>
          <p>
            Checkout and payment are handled by Shopify. When you place an order, Shopify
            collects your name, email, shipping address and payment details on our behalf
            to process and ship your order. We never see or store your full card details.
            Shopify&apos;s own privacy policy also applies at checkout.
          </p>
          <p>
            We use your order details only to fulfil your order and contact you about it. We
            do not sell your personal information or share it with anyone except the
            services needed to process payment and deliver your order.
          </p>
          <p>
            To ask what information we hold about you, or to have it corrected or deleted,
            contact us using the details below.
          </p>
        </PolicySection>

        <PolicySection id="terms" title="Terms of service">
          <p>
            By using this site or placing an order, you agree to these terms and to the
            policies on this page.
          </p>
          <p>
            Our prices are set in US dollars (USD), and every order is charged in USD at
            checkout. If you choose another country or region on this site, prices are shown
            in that currency as an estimate only, converted using recent published exchange
            rates. Your bank or card issuer may convert the USD charge at its own rate and may
            add fees, so the amount on your statement can differ slightly from the estimate.
          </p>
          <p>
            Taxes and shipping are calculated at checkout. Product photos are as accurate as we
            can make them, but colours may look slightly different on your screen.
          </p>
          <p>
            Items are limited and orders are subject to availability. We may cancel an order
            and fully refund it if an item turns out to be unavailable or a pricing error
            occurs.
          </p>
          <p>
            All designs, photos and text on this site belong to Solemn Memory and may not be
            copied or resold without permission.
          </p>
          <p>
            We may update these policies from time to time. The version on this page at the
            time of your order applies.
          </p>
        </PolicySection>

        <PolicySection id="contact" title="Contact Us">
          <p>
            Please feel free to contact us using the following information: We will try our
            best to respond to your question as soon as possible.
          </p>
          <p>
            Instagram: <InstagramLink />
          </p>
        </PolicySection>
      </div>
    </section>
  );
}
