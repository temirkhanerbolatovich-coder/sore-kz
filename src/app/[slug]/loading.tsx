import { StoreSkeleton } from "@/components/ui/skeleton";

/** Пока открывается витрина, карточка товара или корзина, показываем каркас вместо пустого экрана. */
export default function Loading() {
  return <StoreSkeleton label="Загружаем…" />;
}
