import Image from "next/image";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-start justify-center px-6 py-16">
      <Image
        src="/brand/logo-horizontal.png"
        alt="DevSamp"
        width={220}
        height={50}
        priority
        className="mb-6 h-12 w-auto transition-transform duration-200 hover:scale-[1.02]"
      />
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
        Student Web Portal
      </h1>
      <p className="mt-3 text-sm text-slate-600">
        Project scaffold is initialized with the official DevSamp brand identity and favicons.
      </p>
    </main>
  );
}
