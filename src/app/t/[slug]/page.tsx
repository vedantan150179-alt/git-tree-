import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TreeExperience } from "@/components/TreeExperience";
import { formatDateLong } from "@/lib/format";
import { getTreeDetailBySlug } from "@/lib/store";
import { StoreNotConfiguredError } from "@/lib/supabase/config";
import { slugSchema } from "@/lib/validation";

// Critical: never cache locked/unlocked tree payloads across requests.
export const dynamic = "force-dynamic";
export const revalidate = 0;

interface TreePageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ welcome?: string }>;
}

export async function generateMetadata({
  params,
}: TreePageProps): Promise<Metadata> {
  const { slug: rawSlug } = await params;
  const parsed = slugSchema.safeParse(rawSlug);
  if (!parsed.success) {
    return { title: "Tree not found" };
  }
  try {
    const detail = await getTreeDetailBySlug(parsed.data);
    if (!detail) {
      return { title: "Tree not found" };
    }
    const description = detail.isUnlocked
      ? `${detail.giftCount} gifts are unlocked on ${detail.tree.title}.`
      : `Leave a secret gift under ${detail.tree.title}. Opens ${formatDateLong(detail.tree.unlockAt, "UTC")}.`;
    return {
      title: detail.tree.title,
      description,
      openGraph: {
        title: `${detail.tree.title} · Gift Tree`,
        description,
        type: "website",
      },
      twitter: {
        card: "summary_large_image",
        title: `${detail.tree.title} · Gift Tree`,
        description,
      },
    };
  } catch {
    return { title: "Gift Tree" };
  }
}

export default async function TreePage({
  params,
  searchParams,
}: TreePageProps) {
  const { slug: rawSlug } = await params;
  const { welcome } = await searchParams;

  const parsedSlug = slugSchema.safeParse(rawSlug);
  if (!parsedSlug.success) {
    notFound();
  }

  let detail;
  try {
    detail = await getTreeDetailBySlug(parsedSlug.data);
  } catch (error) {
    if (error instanceof StoreNotConfiguredError) {
      return (
        <main className="bg-twilight-stage flex min-h-[100dvh] items-center justify-center p-6">
          <div className="max-w-md rounded-3xl border border-[#faf5ec]/15 bg-[#121a2d]/85 p-7 text-center text-[#faf5ec] shadow-2xl backdrop-blur-md">
            <h1 className="font-serif text-3xl italic">Database not connected</h1>
            <p className="mt-3 text-sm leading-relaxed text-[#b8c4d9]">
              Add your Supabase credentials (
              <code className="text-[#f0dba6]">NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
              <code className="text-[#f0dba6]">
                NEXT_PUBLIC_SUPABASE_ANON_KEY
              </code>
              , and{" "}
              <code className="text-[#f0dba6]">SUPABASE_SERVICE_ROLE_KEY</code>)
              and run <code className="text-[#f0dba6]">supabase/schema.sql</code>{" "}
              to load trees.
            </p>
          </div>
        </main>
      );
    }
    throw error;
  }

  if (!detail) {
    notFound();
  }

  return (
    <TreeExperience
      initialData={detail}
      showWelcomeShare={welcome === "1"}
    />
  );
}
