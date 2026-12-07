import { useId } from "react";
import { COUNTRIES, countryLabel } from "../lib/currency";
import { useCurrency } from "../lib/currency-context";

export default function CountryPicker({ className = "" }) {
  const id = useId();
  const { country, setCountryCode } = useCurrency();

  return (
    <div className={`text-[#0F4C81] ${className}`}>
      <label htmlFor={id} className="mb-2 block text-sm">
        Country/region
      </label>
      <div className="relative">
        <select
          id={id}
          value={country.code}
          onChange={(event) => setCountryCode(event.target.value)}
          className="w-full cursor-pointer appearance-none border border-[#0F4C81] bg-white py-3 pl-4 pr-10 text-base text-[#0F4C81] outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F4C81]"
        >
          {COUNTRIES.map((entry) => (
            <option key={entry.code} value={entry.code}>
              {countryLabel(entry)}
            </option>
          ))}
        </select>
        <svg
          aria-hidden="true"
          viewBox="0 0 12 8"
          className="pointer-events-none absolute right-4 top-1/2 h-2 w-3 -translate-y-1/2"
        >
          <path d="M1 1.5 6 6.5 11 1.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      </div>
    </div>
  );
}
