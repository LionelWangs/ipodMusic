import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { MenuApp } from "./menu-app";
import "./styles/global.css";

const surface = new URLSearchParams(window.location.search).get("surface");

ReactDOM.createRoot(document.getElementById("root")!).render(
  surface === "menu" ? (
    <MenuApp />
  ) : (
    <React.StrictMode>
      <App />
    </React.StrictMode>
  ),
);

