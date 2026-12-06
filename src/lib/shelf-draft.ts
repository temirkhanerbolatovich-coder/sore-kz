/** Черновик «Фото полки» старше двух недель считается брошенным: его файлы убирает уборка фото (миграция 0031). */
const DRAFT_TTL_MS = 14 * 86_400_000;

export const isDraftStale = (updatedAt: string) => Date.now() - new Date(updatedAt).getTime() > DRAFT_TTL_MS;
