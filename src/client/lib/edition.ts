/// <reference types="vite/client" />

const env = import.meta.env as Record<string, string | undefined>;

export const IS_CLOUD_EDITION = env.VITE_EDITION === "cloud";

export const CHECKOUT_URLS = {
  setup: env.VITE_CHECKOUT_SETUP_URL?.trim() || "",
  agency: env.VITE_CHECKOUT_LICENSE_URL?.trim() || "",
};

export const GITHUB_REPO_URL = "https://github.com/abdul712/DynamicQR";
export const CLOUDFLARE_DEPLOY_URL =
  "https://deploy.workers.cloudflare.com/?url=https://github.com/abdul712/DynamicQR";
