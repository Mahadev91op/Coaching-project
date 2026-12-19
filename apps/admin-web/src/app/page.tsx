import { PLATFORM_NAME } from "@devsamp/config";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-start justify-center px-6 py-16">
      <p className="text-sm font-medium text-blue-600">{PLATFORM_NAME}</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
        Admin Web Foundation
      </h1>
      <p className="mt-3 text-sm text-slate-600">
        Project scaffold is initialized. Dashboards, RBAC layouts, and institute management
        features are not implemented yet.
      </p>
    </main>
  );
}
