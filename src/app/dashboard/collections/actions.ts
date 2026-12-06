"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireShop } from "@/lib/shop";

const schema = z.object({
  title: z.string().trim().min(1).max(60),
  ids: z.array(z.string().uuid()).min(1).max(50),
});

export type CollectionResult = { ok: true; code: string } | { ok: false; error: string };

/** Создаёт подборку из выбранных товаров магазина. Чужие и несуществующие товары отбрасываются. */
export async function createCollection(title: string, ids: string[]): Promise<CollectionResult> {
  const parsed = schema.safeParse({ title, ids: [...new Set(ids)] });
  if (!parsed.success) return { ok: false, error: "Введите название (до 60 символов) и выберите от 1 до 50 товаров." };
  const { supabase, shop } = await requireShop();
  const { data: own } = await supabase.from("products").select("id").eq("shop_id", shop.id).in("id", parsed.data.ids);
  const owned = new Set((own ?? []).map((row) => row.id as string));
  const productIds = parsed.data.ids.filter((id) => owned.has(id));
  if (productIds.length === 0) return { ok: false, error: "Выбранные товары не найдены." };
  const { data, error } = await supabase.from("collections").insert({ shop_id: shop.id, title: parsed.data.title, product_ids: productIds }).select("code").single();
  if (error || !data) {
    return { ok: false, error: error?.message.includes("collection limit") ? "Можно создать не больше 20 подборок. Удалите ненужные." : "Не удалось создать подборку. Попробуйте ещё раз." };
  }
  revalidatePath("/dashboard/collections");
  return { ok: true, code: data.code as string };
}

export async function deleteCollection(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const { supabase, shop } = await requireShop();
  const { error } = await supabase.from("collections").delete().eq("id", id).eq("shop_id", shop.id);
  if (error) throw new Error("Не удалось удалить подборку");
  revalidatePath("/dashboard/collections");
}
