import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getShopBySlug } from "@/lib/shop-data";
import { createPublicClient } from "@/lib/supabase/public";
import ShopPage from "../../page";

type Props = {
  params: Promise<{ slug: string; code: string }>;
  searchParams: Promise<{ lang?: string; cat?: string }>;
};

const CODE_RE = /^[a-f0-9]{10}$/;

async function load(slug: string, code: string) {
  if (!CODE_RE.test(code)) return null;
  const data = await getShopBySlug(slug);
  if (!data) return null;
  const { data: row } = await createPublicClient().from("collections").select("code,title,product_ids").eq("code", code).eq("shop_id", data.shop.id).maybeSingle();
  if (!row) return null;
  return { shop: data.shop, collection: { code: row.code as string, title: row.title as string, ids: row.product_ids as string[] } };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, code } = await params;
  const found = await load(slug, code);
  if (!found) return {};
  const title = `${found.collection.title} — ${found.shop.name}`;
  // Подборка повторяет товары витрины: поисковикам отдаём только саму витрину.
  return { title, robots: { index: false }, openGraph: { title, type: "website" } };
}

export default async function CollectionPage({ params, searchParams }: Props) {
  const { slug, code } = await params;
  const found = await load(slug, code);
  if (!found) notFound();
  return <ShopPage params={Promise.resolve({ slug })} searchParams={searchParams} collection={found.collection} />;
}
