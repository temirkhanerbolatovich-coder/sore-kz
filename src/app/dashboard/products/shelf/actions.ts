"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireShop } from "@/lib/shop";
import { ownedPhotoPath } from "@/lib/photos";
import { removeUnusedPhoto } from "@/lib/photo-cleanup";
import { invalidateShop } from "@/lib/shop-data";
import { MAX_SHELF_ITEMS } from "@/lib/ai-shelf";
import { productLimit } from "@/lib/types";
import { getUiLang, tr } from "@/lib/ui-lang";

export type ShelfState = { error?: string };

const unit = z.number().min(0).max(1);
const bbox = z
  .object({ x1: unit, y1: unit, x2: unit, y2: unit })
  .strict()
  .refine((b) => b.x1 < b.x2 && b.y1 < b.y2, "bad-box");

const item = z.object({
  photo_url: z.string().min(1).nullable(),
  title: z.string().trim().min(1, "title-required").max(120),
  title_kz: z.string().trim().max(120).default(""),
  description_ru: z.string().trim().max(1000).default(""),
  description_kz: z.string().trim().max(1000).default(""),
  category: z.string().trim().max(60).default(""),
  price_mode: z.enum(["fixed", "request"]),
  price: z.coerce.number().int().min(0).max(100_000_000),
  bbox,
  price_needs_review: z.boolean().default(false),
});

/** Карточка в черновике: то, что видит продавец в форме, в том числе не готовые к публикации. */
const draftItem = z.object({
  key: z.number().int().min(0).max(1000),
  photoUrl: z.string().min(1).max(2000).nullable(),
  title: z.string().max(120),
  titleKz: z.string().max(120),
  descRu: z.string().max(1000),
  descKz: z.string().max(1000),
  category: z.string().max(60),
  mode: z.enum(["fixed", "request"]),
  price: z.string().max(12),
  review: z.boolean(),
  bbox,
  selected: z.boolean(),
});
const draftPayload = z.object({
  source_photo_url: z.string().min(1).max(2000),
  items: z.array(draftItem).min(1).max(MAX_SHELF_ITEMS),
});
export type ShelfDraftPayload = z.infer<typeof draftPayload>;

const payload = z.object({
  source_photo_url: z.string().min(1),
  items: z.array(item).min(1, "pick-one").max(MAX_SHELF_ITEMS),
  discard: z.array(z.string()).max(MAX_SHELF_ITEMS).default([]),
  /** Выбранные, но не готовые карточки остаются в черновике. */
  remaining: draftPayload.nullable().default(null),
});

/** Черновик принимается, только если все файлы в папке этого продавца. */
async function writeDraft(draft: ShelfDraftPayload | null): Promise<boolean> {
  const { supabase, shop, user } = await requireShop();
  if (!draft) {
    await supabase.from("shelf_drafts").delete().eq("shop_id", shop.id);
    return true;
  }
  const urls = [draft.source_photo_url, ...draft.items.map((i) => i.photoUrl)];
  if (urls.some((url) => url !== null && !ownedPhotoPath(url, user.id))) return false;
  const { error } = await supabase.from("shelf_drafts").upsert({ shop_id: shop.id, payload: draft, updated_at: new Date().toISOString() });
  return !error;
}

/** Автосохранение черновика «Фото полки»: вызывается формой после каждой правки. */
export async function saveShelfDraft(raw: string): Promise<boolean> {
  const parsed = draftPayload.safeParse((() => { try { return JSON.parse(raw); } catch { return null; } })());
  if (!parsed.success) return false;
  return writeDraft(parsed.data);
}

/** Удаляет вырезки и снимок полки, которые не стали товарами. Ошибки уборки не мешают продавцу. */
async function discardFiles(urls: string[]) {
  const { supabase, user } = await requireShop();
  for (const url of new Set(urls)) {
    if (!ownedPhotoPath(url, user.id)) continue;
    await removeUnusedPhoto(supabase, url, user.id).catch(() => undefined);
  }
}

/** Публикует выбранные черновики с фото полки одной вставкой. Лимит тарифа дополнительно держит триггер в БД. */
export async function saveShelf(_prev: ShelfState, formData: FormData): Promise<ShelfState> {
  const lang = await getUiLang();
  const t = (ru: string, kz: string) => tr(lang, ru, kz);
  let data: z.infer<typeof payload>;
  try {
    data = payload.parse(JSON.parse(String(formData.get("payload") ?? "{}")));
  } catch (e) {
    const message = e instanceof z.ZodError ? e.issues[0]?.message : undefined;
    const known: Record<string, string> = {
      "bad-box": t("Неверная рамка товара", "Тауар жақтауы дұрыс емес"),
      "title-required": t("У каждого выбранного товара нужно название", "Әрбір таңдалған тауардың атауы болуы керек"),
      "pick-one": t("Выберите хотя бы один товар", "Кемінде бір тауарды таңдаңыз"),
    };
    return { error: (message && known[message]) || t("Не удалось прочитать список товаров. Обновите страницу и повторите.", "Тауарлар тізімін оқу мүмкін болмады. Бетті жаңартып, қайталаңыз.") };
  }
  if (data.items.some((i) => i.price_mode === "fixed" && i.price <= 0)) {
    return { error: t("У товаров с точной ценой укажите цену в тенге или выберите «По запросу».", "Нақты бағалы тауарларға теңгемен баға көрсетіңіз немесе «Сұраныс бойынша» таңдаңыз.") };
  }
  if (data.items.some((i) => i.price_mode === "fixed" && i.price_needs_review)) {
    return { error: t("Подтвердите цены, прочитанные с фото, перед публикацией.", "Жарияламас бұрын фотодан оқылған бағаларды растаңыз.") };
  }

  const { supabase, shop, user } = await requireShop();
  const source = data.source_photo_url;
  if (!ownedPhotoPath(source, user.id) || data.items.some((i) => i.photo_url !== null && !ownedPhotoPath(i.photo_url, user.id))) {
    return { error: t("Фото не найдено в вашем хранилище. Загрузите фото полки заново.", "Фото сіздің қоймаңыздан табылмады. Сөре фотосын қайта жүктеңіз.") };
  }

  const { count } = await supabase.from("products").select("id", { count: "exact", head: true }).eq("shop_id", shop.id);
  const have = count ?? 0;
  const limit = productLimit(shop.pro_until);
  const room = Math.max(0, limit - have);
  if (data.items.length > room) {
    return { error: t(`В вашем тарифе до ${limit} товаров. Сейчас ${have}, можно добавить ещё ${room}: снимите лишние галочки.`, `Сіздің тарифте ${limit} тауарға дейін. Қазір ${have}, тағы ${room} қосуға болады: артық белгілерді алып тастаңыз.`) };
  }

  const rows = data.items.map((i, idx) => ({
    shop_id: shop.id,
    title: i.title,
    title_kz: i.title_kz || null,
    description_ru: i.description_ru || null,
    description_kz: i.description_kz || null,
    category: i.category || null,
    price: i.price_mode === "request" ? 0 : i.price,
    price_mode: i.price_mode,
    // Нет своей вырезки — товар покажет весь снимок полки.
    photo_url: i.photo_url ?? source,
    source_photo_url: source,
    bbox: i.bbox,
    price_needs_review: i.price_mode === "fixed" && i.price_needs_review,
    in_stock: true,
    sort: have + idx,
  }));
  const { error } = await supabase.from("products").insert(rows);
  if (error) {
    return {
      error: error.message.includes("free product limit")
        ? t(`В вашем тарифе до ${limit} товаров. Обновите страницу: кто-то уже добавил товары.`, `Сіздің тарифте ${limit} тауарға дейін. Бетті жаңартыңыз: біреу тауар қосып қойған.`)
        : t("Не удалось сохранить товары. Попробуйте ещё раз.", "Тауарларды сақтау мүмкін болмады. Қайталап көріңіз."),
    };
  }

  invalidateShop(shop.slug);
  revalidatePath("/dashboard");
  await discardFiles(data.discard);
  // Не готовые карточки остаются в черновике, остальное из него убирается.
  const kept = await writeDraft(data.remaining);
  if (data.remaining && kept) redirect(`/dashboard/products/shelf?published=${rows.length}`);
  redirect(`/dashboard?saved=batch&n=${rows.length}`);
}

/** «Отмена» на экране полки: снимок и вырезки ещё не стали товарами — убираем их из хранилища. */
export async function discardShelf(urls: string[]): Promise<void> {
  const { supabase, shop } = await requireShop();
  await supabase.from("shelf_drafts").delete().eq("shop_id", shop.id);
  if (!Array.isArray(urls)) return;
  await discardFiles(urls.filter((u): u is string => typeof u === "string").slice(0, MAX_SHELF_ITEMS + 1));
}
