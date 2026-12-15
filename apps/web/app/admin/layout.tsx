import { notFound } from "next/navigation";

export default function HiddenAdminLayout() {
  // /admin is intentionally hidden; admin console is served only via ADMIN_SECRET_PATH
  notFound();
}
