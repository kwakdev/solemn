import { NavLink } from "react-router-dom";

// Small fixed link in the bottom-left corner of the store and the
// early-access screen. The admin has no link on the site: open /admin directly.
export default function PoliciesCornerLink() {
  return (
    <NavLink
      to="/policies"
      className="fixed bottom-3 left-3 z-[180] text-sm leading-none text-[#0F4C81] no-underline opacity-80 transition-opacity duration-300 hover:opacity-100 sm:bottom-[4vh] sm:left-[5vw]"
    >
      Policies
    </NavLink>
  );
}
