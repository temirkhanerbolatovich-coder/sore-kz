import { requireShop } from "@/lib/shop";
import { productLimit } from "@/lib/types";
import { FormHeader } from "../product-form";
import { getUiLang, tr } from "@/lib/ui-lang";
import { ShelfForm } from "./shelf-form";
import { isDraftStale } from "@/lib/shelf-draft";
import type { ShelfDraftPayload } from "./actions";

export async function generateMetadata() {
  return { title: tr(await getUiLang(), "Фото полки — SÖRE", "Сөре фотосы — SÖRE") };
}

export default async function ShelfPage({ searchParams }: { searchParams: Promise<{ published?: string }> }) {
  const { published } = await searchParams;
  const { supabase, shop } = await requireShop();
  const lang = await getUiLang();
  const { count } = await supabase.from("products").select("id", { count: "exact", head: true }).eq("shop_id", shop.id);
  const slots = Math.max(0, productLimit(shop.pro_until) - (count ?? 0));

  let draft: { payload: ShelfDraftPayload; updatedAt: string } | null = null;
  const { data } = await supabase.from("shelf_drafts").select("payload,updated_at").eq("shop_id", shop.id).maybeSingle();
  if (data) {
    if (isDraftStale(data.updated_at)) await supabase.from("shelf_drafts").delete().eq("shop_id", shop.id);
    else draft = { payload: data.payload as ShelfDraftPayload, updatedAt: data.updated_at };
  }

  return (
    <main className="mx-auto flex w-full max-w-md md:max-w-2xl flex-1 flex-col">
      <FormHeader title={tr(lang, "Фото полки", "Сөре фотосы")} />
      <ShelfForm slots={slots} draft={draft} published={Number(published) || 0} />
    </main>
  );
}
