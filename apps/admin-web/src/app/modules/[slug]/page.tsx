import { notFound } from "next/navigation";
import { ModuleWorkspace } from "@/components/ModuleWorkspace";
import { DYNAMIC_MODULE_SLUGS, findAdminModuleBySlug } from "@/lib/admin-modules";

export function generateStaticParams() {
  return DYNAMIC_MODULE_SLUGS.map((slug) => ({ slug }));
}

export default async function DynamicAdminModulePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const mod = findAdminModuleBySlug(slug);
  if (!mod) notFound();
  return <ModuleWorkspace mod={mod} />;
}
