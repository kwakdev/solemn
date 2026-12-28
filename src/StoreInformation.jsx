import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import CookieChoice from "./components/CookieChoice";

// Store-approved policy copy can be maintained here.
// These policies are plain-language templates, not legal advice.
export const POLICIES_LAST_UPDATED = "December 28, 2026";
export const instagramHandle = "solemn__memory";
export const instagramUrl = `https://www.instagram.com/${instagramHandle}/`;

// Business details shown under "Contact" on /policies. Fill these in with the
// owner's real details: blank fields are simply not shown. BC consumer law
// expects an online store to show its legal name, a business address, a phone
// number and an email address before a customer orders.
const businessDetails = {
  tradeName: "Solemn Memory",
  legalName: "",
  address: "",
  email: "",
  phone: "",
};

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

function PolicySubheading({ children }) {
  return <h3 className="pt-4 text-xl sm:text-2xl">{children}</h3>;
}

const policyLinks = [
  { id: "refunds", label: "Refunds" },
  { id: "shipping", label: "Shipping" },
  { id: "privacy", label: "Privacy" },
  { id: "cookies", label: "Cookies" },
  { id: "terms", label: "Terms" },
  { id: "marketing", label: "Emails & texts" },
  { id: "contact", label: "Contact" },
];

function ExternalLink({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="underline underline-offset-4">
      {children}
    </a>
  );
}

function InstagramLink() {
  return <ExternalLink href={instagramUrl}>{instagramHandle}</ExternalLink>;
}

function BusinessDetails() {
  const { tradeName, legalName, address, email, phone } = businessDetails;
  return (
    <dl className="space-y-1">
      <div>
        <dt className="inline">Business name: </dt>
        <dd className="inline">{tradeName}</dd>
      </div>
      {legalName && (
        <div>
          <dt className="inline">Operated by: </dt>
          <dd className="inline">{legalName}</dd>
        </div>
      )}
      {address && (
        <div>
          <dt className="inline">Address: </dt>
          <dd className="inline">{address}</dd>
        </div>
      )}
      {email && (
        <div>
          <dt className="inline">Email: </dt>
          <dd className="inline">
            <a href={`mailto:${email}`} className="underline underline-offset-4">{email}</a>
          </dd>
        </div>
      )}
      {phone && (
        <div>
          <dt className="inline">Phone: </dt>
          <dd className="inline">
            <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="underline underline-offset-4">{phone}</a>
          </dd>
        </div>
      )}
      <div>
        <dt className="inline">Instagram: </dt>
        <dd className="inline"><InstagramLink /></dd>
      </div>
    </dl>
  );
}

function ContactLink() {
  return <a href="#contact" className="underline underline-offset-4">contact us</a>;
}

// Short notice shown next to the checkout button so buyers see the refund
// policy and terms before they pay.
export function CheckoutPolicyNotice({ className = "" }) {
  return (
    <p className={className}>
      All sales are final, except for defective or incorrect items. By checking out you agree
      to our <Link to="/policies#terms" className="underline underline-offset-4">terms</Link>,{" "}
      <Link to="/policies#refunds" className="underline underline-offset-4">refund policy</Link>{" "}
      and <Link to="/policies#privacy" className="underline underline-offset-4">privacy policy</Link>.
    </p>
  );
}

export function PoliciesPage() {
  const { hash } = useLocation();

  // Links such as /policies#refunds open the page at that section.
  useEffect(() => {
    if (!hash) return;
    const target = document.getElementById(decodeURIComponent(hash.slice(1)));
    target?.scrollIntoView();
  }, [hash]);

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

        <p className="text-sm">Last updated {POLICIES_LAST_UPDATED}</p>

        <PolicySection id="refunds" title="Refund policy">
          <p>
            All sales are final. We don&apos;t offer refunds or exchanges for change of mind or
            sizing, so please check the size details before you order.
          </p>
          <p>
            If your item arrives defective, damaged or different from what you ordered, please{" "}
            <ContactLink /> as soon as you notice, with your order number and photos. Once we
            confirm the problem, we will repair, replace or refund the item.
          </p>
          <p>
            If your order doesn&apos;t arrive, contact us and we will help track it down. If it
            can&apos;t be delivered, we will refund it.
          </p>
          <p>
            This policy doesn&apos;t limit any rights you have under the consumer protection
            laws where you live.
          </p>
        </PolicySection>

        <PolicySection id="shipping" title="Shipping policy">
          <p>Shipping and Delivery</p>
          <ShippingInformation />
        </PolicySection>

        <PolicySection id="privacy" title="Privacy policy">
          <p>
            This policy explains what personal information {businessDetails.tradeName} (&quot;we&quot;)
            collects through this site, why, and the choices you have. We only collect what we
            need to run the store and get your order to you.
          </p>

          <PolicySubheading>What we collect and why</PolicySubheading>
          <p>
            <span className="italic">Your cart.</span> Your
            cart is saved in your own browser so it is still there when you come back. It is not
            sent to us until you check out.
          </p>
          <p>
            <span className="italic">Your country.</span> To
            show prices in your local currency, our hosting provider tells the site which country
            you are visiting from, based on your IP address. We use it only to preselect your
            country and currency, and we don&apos;t store it. If you pick a country yourself, that
            choice is saved in your browser.
          </p>
          <p>
            <span className="italic">Technical data.</span> Like
            every website, when your browser loads this site and our product list, our hosting
            provider (Vercel) and our catalog database (Google Firebase) receive your IP address
            and basic browser information. They use it to deliver the site and keep it secure,
            and keep it only briefly in their logs. We don&apos;t use it to identify you.
          </p>
          <p>
            <span className="italic">Visit statistics.</span> We
            use Vercel Web Analytics to count page views and see which pages are popular. It
            doesn&apos;t use cookies or store anything in your browser, and it doesn&apos;t
            identify you or follow you across other websites. Visits are counted anonymously
            and the data is kept in aggregate only.
          </p>
          <p>
            <span className="italic">Advertising.</span> If
            you accept advertising cookies, we use the Meta Pixel to measure our Facebook and
            Instagram ads and show ads to people who may like our items. It tells Meta which
            pages and products you view, what you add to your cart and when you start checkout,
            along with your IP address, browser information and a cookie ID. Meta can link this
            to your Facebook or Instagram account and uses it under its own{" "}
            <ExternalLink href="https://www.facebook.com/privacy/policy/">privacy policy</ExternalLink>.
            If you decline, the pixel never loads. You can change your mind at any time under{" "}
            <a href="#cookies" className="underline underline-offset-4">cookies</a>.
          </p>
          <p>
            <span className="italic">Orders.</span> Checkout
            and payment are handled by Shopify. When you place an order, Shopify collects your
            name, email, shipping address and payment details on our behalf to process and ship
            your order. We never see or store your full card details. Shopify&apos;s own{" "}
            <ExternalLink href="https://www.shopify.com/legal/privacy">privacy policy</ExternalLink>{" "}
            also applies at checkout. Depending on your privacy choices at checkout, Shopify may
            also tell Meta about your purchase for us, including contact details in scrambled
            (hashed) form, so we can measure our ads.
          </p>
          <p>
            <span className="italic">Marketing emails and texts.</span> If
            you sign up on this site or tick the box at checkout, we collect your email address
            and/or mobile number and a record of your consent: what you agreed to, when, where
            you signed up and the wording you saw. We use them only to send you the news and
            offers you asked for (new drops, restocks and offers) and to honour your requests to
            stop. Shopify stores this in our store&apos;s customer list and sends the emails and
            texts for us through Shopify Messaging. Signing up is optional and is never needed
            to buy from us.
          </p>
          <p>
            <span className="italic">Messages.</span> If you
            message us on Instagram or by email, we receive what you send and use it only to
            answer you. Instagram messages are also covered by Meta&apos;s privacy policy.
          </p>

          <PolicySubheading>What we don&apos;t do</PolicySubheading>
          <p>
            We don&apos;t load the Meta Pixel or set advertising cookies on this site unless you
            accept them, and we don&apos;t use any other advertising trackers. We don&apos;t send
            marketing emails or texts unless you choose to sign up. We do not sell your personal
            information for money, or rent or share your email address or phone number with
            anyone for their own marketing.
          </p>

          <PolicySubheading>Who we share it with</PolicySubheading>
          <p>
            We share personal information only with the services needed to run the store:
            Shopify (checkout, payment, orders, and marketing emails and texts if you sign up),
            Vercel (website hosting), Google Firebase (product catalog) and the shipping carrier
            that delivers your order. We also share the advertising information described above
            with Meta. These companies may store or process information outside
            your country, including in the United States, where it may be accessible to courts
            and authorities under local law. We may also disclose information if the law
            requires it.
          </p>

          <PolicySubheading>How long we keep it</PolicySubheading>
          <p>
            We keep order records for as long as we need them to fulfil your order and handle
            any issues, and then for as long as tax and accounting law requires (in Canada,
            generally six years). Messages are kept only as long as needed to help you. If you
            sign up for emails or texts, we keep your details while you are subscribed. After
            you unsubscribe, we keep your email or number and consent record for up to three
            years, only so we can show we had your permission and make sure we don&apos;t contact
            you again.
          </p>

          <PolicySubheading>Your choices and rights</PolicySubheading>
          <p>
            You can ask to see the personal information we hold about you, have it corrected or
            deleted, or withdraw your consent, subject to what the law requires us to keep.{" "}
            <ContactLink /> and we will reply within 30 days. Depending on where you live (for
            example the European Union, the United Kingdom or California), you may have extra
            rights, such as getting a copy of your data or objecting to how it is used. Where EU
            or UK law applies, we rely on the need to fulfil your order, on our legitimate
            interest in running a secure store, and on your consent for advertising cookies.
          </p>
          <p>
            You can stop marketing emails at any time with the unsubscribe link in any email,
            and marketing texts by replying STOP to any text. You can also ask us to unsubscribe
            you. We will stop within 10 business days, and usually
            right away.
          </p>
          <p>
            If you have a concern we haven&apos;t resolved, you can complain to the{" "}
            <ExternalLink href="https://www.oipc.bc.ca/">Office of the Information and Privacy Commissioner for British Columbia</ExternalLink>,{" "}
            the{" "}
            <ExternalLink href="https://www.priv.gc.ca/">Office of the Privacy Commissioner of Canada</ExternalLink>{" "}
            or your local data protection authority.
          </p>

          <PolicySubheading>Children</PolicySubheading>
          <p>
            This site is not directed at children under 13, and we don&apos;t knowingly collect
            their personal information.
          </p>

          <PolicySubheading>Do Not Track</PolicySubheading>
          <p>
            If your browser sends a Do Not Track or Global Privacy Control signal, we treat it as
            declining advertising cookies, unless you turn them on yourself.
          </p>
        </PolicySection>

        <PolicySection id="cookies" title="Cookie policy">
          <p>
            This site sets advertising cookies only if you accept them. They come from the Meta
            Pixel and are used to measure our Facebook and Instagram ads:
          </p>
          <ul className="space-y-1">
            <li>&quot;_fbp&quot; recognizes your browser (kept for up to 90 days)</li>
            <li>&quot;_fbc&quot; remembers that you arrived from a Meta ad (kept for up to 90 days)</li>
          </ul>
          <p>
            Meta may also read or set its own cookies on facebook.com. Turning advertising cookies
            off here stops the pixel and removes the two cookies above.
          </p>
          <CookieChoice />
          <p>
            Our visit statistics (Vercel Web Analytics) are cookieless and store nothing on your
            device. The site also uses your browser&apos;s local storage to work and to remember
            your choices:
          </p>
          <ul className="space-y-1">
            <li>Your cart (stored as &quot;solemn-cart&quot;)</li>
            <li>Your country or region choice (&quot;solemn-country&quot;)</li>
            <li>Recent exchange rates for estimated prices (&quot;solemn-rates-cad&quot;)</li>
            <li>Early access and the latest announcement (names starting &quot;solemn-early-access&quot; and &quot;solemn-announcement&quot;)</li>
            <li>Your answer about cookies (&quot;solemn-ad-consent&quot;)</li>
          </ul>
          <p>
            These stay on your device and you can remove them at any time by clearing this
            site&apos;s data in your browser settings. The cart will then be empty.
          </p>
          <p>
            Shopify&apos;s checkout pages set their own cookies to process your order, and
            Shopify manages consent for them. See Shopify&apos;s{" "}
            <ExternalLink href="https://www.shopify.com/legal/cookies">cookie policy</ExternalLink>.
          </p>
        </PolicySection>

        <PolicySection id="terms" title="Terms of service">
          <p>
            These terms apply to this site and to every order placed through it. By using this
            site or placing an order, you agree to these terms and to the policies on this page.
          </p>

          <PolicySubheading>Orders</PolicySubheading>
          <p>
            Items are limited and orders are subject to availability. Your order is confirmed when
            you receive an order confirmation email. We may cancel an order and fully refund it if
            an item turns out to be unavailable, a pricing error occurs, or we suspect fraud. You
            must be the age of majority where you live, or have a parent&apos;s or
            guardian&apos;s permission, to place an order.
          </p>

          <PolicySubheading>Prices and payment</PolicySubheading>
          <p>
            Our prices are set in Canadian dollars (CAD), and every order is charged in CAD at
            checkout. If you choose another country or region on this site, prices are shown
            in that currency as an estimate only, converted using recent published exchange
            rates. Your bank or card issuer may convert the CAD charge at its own rate and may
            add fees, so the amount on your statement can differ slightly from the estimate.
          </p>
          <p>
            Taxes and shipping are calculated at checkout. Product photos are as accurate as we
            can make them, but colours may look slightly different on your screen.
          </p>

          <PolicySubheading>Our content</PolicySubheading>
          <p>
            All designs, photos and text on this site belong to {businessDetails.tradeName} and
            may not be copied or resold without permission. Please don&apos;t misuse the site,
            for example by trying to disrupt it, access the admin area or copy the catalog with
            automated tools.
          </p>

          <PolicySubheading>Liability</PolicySubheading>
          <p>
            We do our best to keep the site accurate and available, but we can&apos;t promise
            it will always be error free. To the extent the law allows, our liability for any
            order is limited to the amount you paid for it. Nothing in these terms limits rights
            you have as a consumer that can&apos;t be waived by agreement.
          </p>

          <PolicySubheading>Governing law</PolicySubheading>
          <p>
            These terms are governed by the laws of British Columbia and the federal laws of Canada that
            apply there. If you are a consumer living elsewhere, you also keep any protections
            the laws of your home country or province give you.
          </p>

          <PolicySubheading>Changes</PolicySubheading>
          <p>
            We may update these policies from time to time. The version on this page at the
            time of your order applies to that order.
          </p>
        </PolicySection>

        <PolicySection id="marketing" title="Email and text message terms">
          <p>
            {businessDetails.tradeName} sends optional marketing emails and texts with news about
            new drops, restocks and offers. You join only by entering your email or mobile
            number on this site and ticking the box for that channel, or by ticking the marketing
            box at checkout. Signing up is never a condition of purchase.
          </p>
          <ul className="space-y-1">
            <li>Who sends them: {businessDetails.tradeName}, Vancouver, British Columbia, Canada.</li>
            <li>How often: message frequency varies.</li>
            <li>How texts are sent: they may be sent using automated technology, from a toll-free number.</li>
            <li>Cost: message and data rates may apply to texts, depending on your mobile plan.</li>
            <li>To stop emails: use the unsubscribe link in any email.</li>
            <li>To stop texts: reply STOP to any text. You will get one text confirming you are unsubscribed, and no more marketing texts after that.</li>
            <li>For help: <ContactLink />. Our texting number can&apos;t receive other replies.</li>
            <li>Where: texts are available for Canadian and US mobile numbers.</li>
          </ul>
          <p>
            Mobile carriers are not responsible for delayed or undelivered messages. How we
            handle your details is explained in our{" "}
            <a href="#privacy" className="underline underline-offset-4">privacy policy</a>.
          </p>
        </PolicySection>

        <PolicySection id="contact" title="Contact Us">
          <p>
            For questions about an order or these policies, or to make a privacy request,
            contact us using the details below. We will try our best to respond as soon as
            possible.
          </p>
          <BusinessDetails />
        </PolicySection>
      </div>
    </section>
  );
}
