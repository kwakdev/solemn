import { Link } from "react-router-dom";
import CountryPicker from "./CountryPicker";
import MarketingSignup from "./MarketingSignup";
import { useCurrency } from "../lib/currency-context";
import { STORE_CURRENCY } from "../lib/money";

export default function Footer() {
  const { isEstimate, currency } = useCurrency();

  return (
    <footer className="bg-white px-5 pb-12 pt-4">
      <div className="mx-auto flex max-w-xs flex-col items-center text-center">
        <MarketingSignup className="mb-8 w-full" />
        <CountryPicker className="w-full text-left" />
        {isEstimate && (
          <p className="mt-3 text-xs leading-5 text-[#0F4C81]/80">
            Prices in {currency} are estimates. Checkout is charged in {STORE_CURRENCY}.
          </p>
        )}
        <Link to="/policies#cookies" className="mt-5 text-sm text-[#0F4C81] underline underline-offset-4">
          Cookie choices
        </Link>
      </div>
    </footer>
  );
}
