import { PRO_PRICE_TENGE } from "@/lib/types";
import { whatsappUrl } from "@/lib/order";

/** WhatsApp владельца сервиса: сюда клиенты пишут, чтобы оплатить Pro. Задаётся NEXT_PUBLIC_SUPPORT_WHATSAPP (только цифры, например 77010000000). */
export const supportWhatsapp = () => process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP?.replace(/\D/g, "") || "";

function supportEmailLink(message: string): string | null {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return email && /^[^\s@?&#]+@[^\s@?&#]+$/.test(email) ? `mailto:${email}?subject=${encodeURIComponent("SÖRE Pro")}&body=${encodeURIComponent(message)}` : null;
}

/** Ссылка «Написать в WhatsApp» на главной: общий вопрос про Pro, без магазина. null, если номер не задан. */
export function proContactUrl(): string | null {
  const phone = supportWhatsapp();
  const text = "Здравствуйте! Хочу подключить Pro в SÖRE.";
  return phone ? whatsappUrl(phone, text) : supportEmailLink(text);
}

/** Ссылка «Снять ограничения»: открывает чат с готовым текстом (на русском: его читает владелец). null, если номер не задан. */
export function proRequestUrl(slug: string, renew = false): string | null {
  const phone = supportWhatsapp();
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const price = new Intl.NumberFormat("ru-RU").format(PRO_PRICE_TENGE).replace(/[\u00a0\u202f]/g, " ");
  const text = `Здравствуйте! Хочу ${renew ? "продлить" : "подключить"} Pro в SÖRE (${price} ₸ в месяц). Мой магазин: ${site}/${slug}`;
  return phone ? whatsappUrl(phone, text) : supportEmailLink(text);
}
