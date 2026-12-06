"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireShop } from "@/lib/shop";
import { removeUnusedPhoto } from "@/lib/photo-cleanup";
import { ownedPhotoPath } from "@/lib/photos";
import { invalidateShop } from "@/lib/shop-data";
import { productLimit } from "@/lib/types";
import { newVariantId, type Variant } from "@/lib/variants";
import { getUiLang, tr } from "@/lib/ui-lang";

export type ProductState = { error?: string };

const text = (max: number) => z.string().trim().max(max).optional();

const schema = z.object({
  title: z.string().trim().min(1, "title-empty").max(120, "title-long"),
  title_kz: text(120),
  description_ru: text(1000),
  description_kz: text(1000),
  category: text(60),
  price: z.string().trim(),
  photo_url: z.string().optional(),
});


export async function saveProduct(_prev: ProductState, formData: FormData): Promise<ProductState> {
  const lang = await getUiLang();
  const t = (ru: string, kz: string) => tr(lang, ru, kz);
  const parsed = schema.safeParse({
    title: formData.get("title") ?? "",
    title_kz: formData.get("title_kz") ?? "",
    description_ru: formData.get("description_ru") ?? "",
    description_kz: formData.get("description_kz") ?? "",
    category: formData.get("category") ?? "",
    price: formData.get("price") ?? "",
    photo_url: formData.get("photo_url") ?? "",
  });
  if (!parsed.success) {
    const code = parsed.error.issues[0].message;
    return { error: code === "title-empty" ? t("Введите название", "Атауын енгізіңіз") : code === "title-long" ? t("Название слишком длинное", "Атауы тым ұзын") : t("Проверьте поля формы.", "Форма өрістерін тексеріңіз.") };
  }

  const d = parsed.data;
  const rawMode = String(formData.get("price_mode") ?? "fixed");
  const priceMode = rawMode === "from" || rawMode === "request" ? rawMode : "fixed";
  // «По запросу»: цену не вводят (в базе 0). Для «точной» и «от» нужна положительная цена.
  // Варианты (вес, размер): у каждого своё название и цена; базовая цена товара = самая низкая.
  let variants: Variant[] = [];
  try {
    const parsedVariants = z
      .array(
        z.object({
          id: z.string().max(20).optional(),
          title: z.string().trim().min(1).max(40),
          price: z.coerce.number().int().min(1).max(100_000_000),
          in_stock: z.boolean().optional(),
        }),
      )
      .max(10)
      .parse(JSON.parse(String(formData.get("variants") || "[]")));
    variants = parsedVariants.map((v) => ({
      id: v.id && /^[a-zA-Z0-9_-]{1,20}$/.test(v.id) ? v.id : newVariantId(),
      title: v.title,
      price: v.price,
      ...(v.in_stock === false ? { in_stock: false } : {}),
    }));
  } catch {
    return { error: t("Проверьте варианты: у каждого нужны название и цена в тенге.", "Нұсқаларды тексеріңіз: әрқайсысының атауы мен теңгедегі бағасы болуы керек.") };
  }
  if (variants.length > 0 && priceMode !== "fixed") return { error: t("Варианты возможны только при точной цене.", "Нұсқалар тек нақты баға кезінде болады.") };
  if (new Set(variants.map((v) => v.id)).size !== variants.length) return { error: t("Проверьте варианты: названия не должны повторяться.", "Нұсқаларды тексеріңіз: атаулар қайталанбауы керек.") };

  let price = variants.length > 0 ? Math.min(...variants.map((v) => v.price)) : 0;
  if (priceMode !== "request" && variants.length === 0) {
    price = /^\d+$/.test(d.price) ? Number(d.price) : NaN;
    if (!Number.isInteger(price) || price <= 0 || price > 100_000_000) {
      return { error: t("Цена: целое число в тенге, например 12000", "Баға: теңгемен бүтін сан, мысалы 12000") };
    }
  }
  const { supabase, shop, user } = await requireShop();

  const row = {
    title: d.title,
    title_kz: d.title_kz || null,
    description_ru: d.description_ru || null,
    description_kz: d.description_kz || null,
    category: d.category || null,
    price,
    price_mode: priceMode,
    variants,
    photo_url: d.photo_url || null,
    in_stock: formData.get("in_stock") === "on",
  };

  const id = String(formData.get("id") ?? "");
  let replacedPhoto: string | null = null;
  if (id) {
    const { data: previous } = await supabase.from("products").select("photo_url").eq("id", id).eq("shop_id", shop.id).single();
    if (!previous) return { error: t("Товар не найден.", "Тауар табылмады.") };
    if (d.photo_url && d.photo_url !== previous.photo_url && !ownedPhotoPath(d.photo_url, user.id)) return { error: t("Загрузите своё фото товара.", "Тауардың өз фотосын жүктеңіз.") };
    const { error } = await supabase.from("products").update(row).eq("id", id).eq("shop_id", shop.id);
    if (error) return { error: t("Не удалось сохранить товар. Попробуйте ещё раз.", "Тауарды сақтау мүмкін болмады. Қайталап көріңіз.") };
    if (previous.photo_url !== row.photo_url) replacedPhoto = previous.photo_url;
  } else {
    if (d.photo_url && !ownedPhotoPath(d.photo_url, user.id)) return { error: t("Загрузите своё фото товара.", "Тауардың өз фотосын жүктеңіз.") };
    const { count } = await supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("shop_id", shop.id);
    const limit = productLimit(shop.pro_until);
    if ((count ?? 0) >= limit) {
      return { error: t(`В вашем тарифе до ${limit} товаров.`, `Сіздің тарифте ${limit} тауарға дейін.`) };
    }
    const { error } = await supabase.from("products").insert({ ...row, shop_id: shop.id, sort: count ?? 0 });
    if (error) return { error: t("Не удалось сохранить товар. Попробуйте ещё раз.", "Тауарды сақтау мүмкін болмады. Қайталап көріңіз.") };
  }

  invalidateShop(shop.slug);
  revalidatePath("/dashboard");
  if (replacedPhoto) {
    try { await removeUnusedPhoto(supabase, replacedPhoto, user.id); }
    catch { return { error: t("Товар сохранён, но старое фото не удалось удалить из Storage.", "Тауар сақталды, бірақ ескі фотоны Storage-тен жою мүмкін болмады.") }; }
  }
  redirect(id ? "/dashboard?saved=updated" : "/dashboard?saved=added");
}

export async function toggleStock(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const next = formData.get("next") === "true";
  const { supabase, shop } = await requireShop();
  const { error } = await supabase.from("products").update({ in_stock: next }).eq("id", id).eq("shop_id", shop.id);
  if (error) throw new Error("Не удалось изменить наличие");
  invalidateShop(shop.slug);
  revalidatePath("/dashboard");
}

export async function toggleHidden(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const next = formData.get("next") === "true";
  const { supabase, shop } = await requireShop();
  const { error } = await supabase.from("products").update({ is_hidden: next }).eq("id", id).eq("shop_id", shop.id);
  if (error) throw new Error("Не удалось изменить видимость");
  invalidateShop(shop.slug);
  revalidatePath("/dashboard");
}

export async function deleteProduct(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const { supabase, shop } = await requireShop();
  const { data: product } = await supabase.from("products").select("photo_url,source_photo_url").eq("id", id).eq("shop_id", shop.id).single();
  const { error } = await supabase.from("products").delete().eq("id", id).eq("shop_id", shop.id);
  if (error) throw new Error("Не удалось удалить товар");
  invalidateShop(shop.slug);
  revalidatePath("/dashboard");
  await removeUnusedPhoto(supabase, product?.photo_url, shop.owner_id);
  // Снимок полки общий для нескольких товаров: удаляется, только когда на него не ссылается ни один.
  if (product?.source_photo_url && product.source_photo_url !== product.photo_url) {
    await removeUnusedPhoto(supabase, product.source_photo_url, shop.owner_id);
  }
  redirect("/dashboard?saved=deleted");
}

export async function moveProduct(formData: FormData) {
  const { supabase, shop } = await requireShop();
  const { error } = await supabase.rpc("move_product", { p_shop: shop.id, p_product: String(formData.get("id")), p_direction: Number(formData.get("direction")) });
  if (error) throw new Error("Не удалось изменить порядок");
  invalidateShop(shop.slug);
  revalidatePath("/dashboard");
}

/** Быстрая правка цены в списке. Только для точной цены без вариантов: «от», «по запросу» и размеры правятся в карточке. */
export async function quickPrice(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const raw = String(formData.get("price") ?? "").replace(/\s/g, "");
  const price = /^\d{1,9}$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isInteger(price) || price < 1 || price > 100_000_000) throw new Error("Цена: целое число в тенге");
  const { supabase, shop } = await requireShop();
  const { data: product } = await supabase.from("products").select("price_mode,variants").eq("id", id).eq("shop_id", shop.id).single();
  if (!product || product.price_mode !== "fixed" || (Array.isArray(product.variants) && product.variants.length > 0)) throw new Error("Цену этого товара нужно править в карточке");
  const { error } = await supabase.from("products").update({ price, price_needs_review: false }).eq("id", id).eq("shop_id", shop.id);
  if (error) throw new Error("Не удалось изменить цену");
  invalidateShop(shop.slug);
  revalidatePath("/dashboard");
}

/** Копия товара как скрытый черновик: продавец меняет название и открывает его на витрине. Фото общее, удаляется только вместе с последней ссылкой. */
export async function duplicateProduct(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const { supabase, shop } = await requireShop();
  const { data: p } = await supabase.from("products").select("*").eq("id", id).eq("shop_id", shop.id).single();
  if (!p) throw new Error("Товар не найден");
  const { count } = await supabase.from("products").select("id", { count: "exact", head: true }).eq("shop_id", shop.id);
  if ((count ?? 0) >= productLimit(shop.pro_until)) throw new Error("Достигнут лимит товаров");
  const { data: copy, error } = await supabase.from("products").insert({
    shop_id: shop.id,
    title: `${p.title} (копия)`.slice(0, 120),
    title_kz: p.title_kz ? `${p.title_kz} (көшірме)`.slice(0, 120) : null,
    description_ru: p.description_ru,
    description_kz: p.description_kz,
    category: p.category,
    price: p.price,
    price_mode: p.price_mode,
    variants: p.variants,
    photo_url: p.photo_url,
    in_stock: p.in_stock,
    is_hidden: true,
    sort: count ?? 0,
  }).select("id").single();
  if (error || !copy) throw new Error("Не удалось создать копию");
  invalidateShop(shop.slug);
  revalidatePath("/dashboard");
  redirect(`/dashboard/products/${copy.id}/edit`);
}

const BULK = { hide: { is_hidden: true }, show: { is_hidden: false }, stock: { in_stock: true }, out: { in_stock: false } } as const;

/** Групповая правка: скрыть, показать, отметить наличие или отсутствие у выбранных товаров (до 100 за раз). */
export async function bulkUpdate(formData: FormData) {
  const op = String(formData.get("op") ?? "") as keyof typeof BULK;
  if (!(op in BULK)) throw new Error("Неизвестное действие");
  let ids: string[];
  try { ids = z.array(z.string().uuid()).min(1).max(100).parse(JSON.parse(String(formData.get("ids") ?? "[]"))); }
  catch { throw new Error("Выберите от 1 до 100 товаров"); }
  const { supabase, shop } = await requireShop();
  const { error } = await supabase.from("products").update(BULK[op]).in("id", ids).eq("shop_id", shop.id);
  if (error) throw new Error("Не удалось изменить товары");
  invalidateShop(shop.slug);
  revalidatePath("/dashboard");
}
