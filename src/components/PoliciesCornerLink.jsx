import { NavLink } from "react-router-dom";

// Small fixed link in the bottom-right corner, mirroring the Admin link on
// the left. Used on the store and on the early-access screen.
export default function PoliciesCornerLink() {
  return (
    <NavLink
      to="/policies"
      className="fixed bottom-3 right-3 z-[180] text-sm leading-none text-[#0F4C81] no-underline opacity-80 transition-opacity duration-300 hover:opacity-100 sm:bottom-[4vh] sm:right-[5vw]"
    >
      Policies
    </NavLink>
  );
}
