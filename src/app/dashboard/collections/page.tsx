import Link from "next/link";
import { requireShop } from "@/lib/shop";
import { getUiLang, tr } from "@/lib/ui-lang";
import { FormHeader } from "../products/product-form";
import { ActionForm } from "@/components/action-form";
import { ShareLinks } from "./share-links";
import { deleteCollection } from "./actions";

export async function generateMetadata() {
  return { title: tr(await getUiLang(), "Подборки — SÖRE", "Топтамалар — SÖRE") };
}

export default async function CollectionsPage() {
  const { supabase, shop } = await requireShop();
  const lang = await getUiLang();
  const { data } = await supabase.from("collections").select("id,code,title,product_ids").eq("shop_id", shop.id).order("created_at", { ascending: false });
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const lines = (data ?? []) as { id: string; code: string; title: string; product_ids: string[] }[];

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col md:max-w-2xl">
      <FormHeader title={tr(lang, "Подборки", "Топтамалар")} />
      <div id="main-content" tabIndex={-1} className="flex flex-col gap-4 p-5">
        <p className="text-body text-muted">{tr(lang, "Подборка — короткая ссылка на выбранные товары, например «Новинки» или «Подарки до 10 000 ₸». Отправьте её в Stories или в WhatsApp. Цены и наличие всегда актуальные.", "Топтама — таңдалған тауарларға қысқа сілтеме, мысалы «Жаңалықтар» немесе «10 000 ₸-ге дейінгі сыйлықтар». Оны Stories-ке немесе WhatsApp-қа жіберіңіз. Бағалар мен қолжетімділік әрқашан өзекті.")}</p>
        <p className="text-sm text-muted">{tr(lang, "Как создать: в списке товаров нажмите «Выбрать несколько», отметьте товары и выберите «Создать подборку».", "Қалай жасау керек: тауарлар тізімінде «Бірнешеуін таңдау» түймесін басып, тауарларды белгілеп, «Топтама жасау» таңдаңыз.")}</p>
        {lines.length === 0 && <p className="card p-5 text-muted">{tr(lang, "Подборок пока нет.", "Топтамалар әзірге жоқ.")}</p>}
        <ul className="flex flex-col gap-3">
          {lines.map((c) => {
            const url = `${site}/${shop.slug}/c/${c.code}${lang === "kz" ? "?lang=kz" : ""}`;
            return (
              <li key={c.id} className="card flex flex-col gap-2 p-4">
                <div className="font-bold">{c.title}</div>
                <div className="text-sm text-muted">{tr(lang, "Товаров", "Тауар саны")}: {c.product_ids.length}</div>
                <a href={url} target="_blank" rel="noopener noreferrer" className="break-all text-sm underline">{url.replace(/^https?:\/\//, "")}</a>
                <ShareLinks url={url} title={c.title} />
                <ActionForm action={deleteCollection} confirm={{ title: tr(lang, `Удалить подборку «${c.title}»? Товары останутся.`, `«${c.title}» топтамасын жою керек пе? Тауарлар қалады.`), confirmLabel: tr(lang, "Удалить", "Жою"), cancelLabel: tr(lang, "Отмена", "Бас тарту") }}>
                  <input type="hidden" name="id" value={c.id} />
                  <button type="submit" className="min-h-11 text-left text-sm font-semibold text-muted underline">{tr(lang, "Удалить подборку", "Топтаманы жою")}</button>
                </ActionForm>
              </li>
            );
          })}
        </ul>
        <Link href="/dashboard" className="btn-outline h-12 w-full">{tr(lang, "К товарам", "Тауарларға")}</Link>
      </div>
    </main>
  );
}
