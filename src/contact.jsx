import { createRoot } from "react-dom/client";
import "./styles.css";
import ContactMessage from "./components/ContactMessage/ContactMessage";
import PortfolioNavigation from "./components/SakugaUI/PortfolioNavigation";

createRoot(document.getElementById("root")).render(
  <>
    <PortfolioNavigation />
    <ContactMessage />
  </>,
);
