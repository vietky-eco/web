// Tải component chung và chuẩn hóa URL theo gốc dự án.
import { initHeader } from "../components/header.js?v=2";
import { initScrollProgress } from "../components/scroll-progress.js";

const COMPONENTS_URL = new URL("../../components/", import.meta.url);
const PROJECT_URL = new URL("../../", import.meta.url);

async function loadComponent(hostId, fileName) {
  const host = document.getElementById(hostId);
  if (!host) return null;

  const url = new URL(fileName, COMPONENTS_URL);
  const response = await fetch(url, { cache: "no-store" });

  if (!response.ok) {
    throw new Error(`Không tải được ${fileName}: HTTP ${response.status}`);
  }

  host.innerHTML = await response.text();

  // Quy đổi link theo gốc dự án để hỗ trợ triển khai trong thư mục con.
  host.querySelectorAll("[href], [src], [action]").forEach((element) => {
    ["href", "src", "action"].forEach((attribute) => {
      const value = element.getAttribute(attribute);
      if (value?.startsWith("/") && !value.startsWith("//")) {
        element.setAttribute(attribute, new URL(value.slice(1), PROJECT_URL).href);
      }
    });
  });
  return host;
}

function normalizePagePath(pathname) {
  return pathname.replace(/\/+$/, "").replace(/\.html$/, "").replace(/\/index$/, "") || "/";
}

function markActivePage() {
  const currentPage = normalizePagePath(location.pathname);
  document
    .querySelectorAll(".site-header nav a, .site-footer nav a")
    .forEach((link) => {
      const target = new URL(link.href);

      if (target.origin === location.origin && normalizePagePath(target.pathname) === currentPage) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
}

function initComponents() {
  // Từng thành phần sẵn sàng độc lập; footer chậm không chặn điều hướng.
  const headerHost = document.getElementById("site-header");
  if (headerHost) {
    loadComponent("site-header", "header.html").then(host => {
      const header = host?.querySelector(".vk-header");
      if (!header) throw new Error("Header không hợp lệ.");
      initHeader(header);
      markActivePage();
      headerHost.dataset.searchReady = "ready";
      document.dispatchEvent(new CustomEvent("vk:header-ready", { detail: { ready: true } }));
    }).catch(error => {
      console.error("Không tải được Header:", error);
      headerHost.innerHTML = '<a href="/">Việt Ký</a>';
      headerHost.dataset.searchReady = "error";
      document.dispatchEvent(new CustomEvent("vk:header-ready", { detail: { ready: false } }));
    });
  }
  loadComponent("site-footer", "footer.html").then(markActivePage)
    .catch(error => console.error("Không tải được Footer:", error));
  loadComponent("site-scroll-progress", "scroll-progress.html").then(initScrollProgress)
    .catch(error => console.error("Không tải được thanh tiến độ:", error));
}

initComponents();
