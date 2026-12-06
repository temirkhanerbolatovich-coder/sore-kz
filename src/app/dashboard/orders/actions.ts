"use server";

import { revalidatePath } from "next/cache";
import { requireShop } from "@/lib/shop";

const STATUSES = ["new", "confirmed", "done", "cancelled"] as const;
/** Из каких статусов разрешён переход (в new можно вернуться из любого другого). */
const ALLOWED_FROM: Record<(typeof STATUSES)[number], string[]> = {
  new: ["confirmed", "done", "cancelled"],
  confirmed: ["new"],
  done: ["new", "confirmed"],
  cancelled: ["new", "confirmed"],
};

export async function setOrderStatus(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!STATUSES.includes(status as (typeof STATUSES)[number])) return;

  const { supabase, shop } = await requireShop();
  const { error } = await supabase.from("orders").update({ status }).eq("id", id).eq("shop_id", shop.id).in("status", ALLOWED_FROM[status as (typeof STATUSES)[number]]);
  if (error) throw new Error("Не удалось изменить статус");
  revalidatePath("/dashboard/orders");
  revalidatePath("/dashboard");
}
