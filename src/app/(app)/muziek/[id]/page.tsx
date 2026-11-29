import { notFound } from "next/navigation";

import { Page, PageHeader } from "@/components/ui";
import { VertaalBlad } from "@/components/VertaalBlad";
import { vindLiedje } from "@/lib/muziek";

export const dynamic = "force-dynamic";

export default async function LiedjePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const liedje = /^\d{1,9}$/.test(id) ? vindLiedje(Number(id)) : undefined;
  if (!liedje) notFound();

  return (
    <Page>
      <PageHeader title={liedje.titel} intro={liedje.artiest || undefined} />
      <VertaalBlad liedje={liedje} />
    </Page>
  );
}
