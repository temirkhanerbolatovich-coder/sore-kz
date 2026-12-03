"use client";
import { useEffect, useRef } from "react";

/**
 * Сообщение об ошибке, которое забирает фокус один раз: когда появляется или меняется текст.
 * Раньше фокус ставил callback-ref `ref={(node) => node?.focus()}`: он новый при каждой перерисовке, поэтому
 * фокус уходил из поля на каждое нажатие клавиши, и ввод обрывался после первой буквы.
 */
export function FocusAlert({ message, className }: { message: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, [message]);
  return (
    <p role="alert" tabIndex={-1} ref={ref} className={className}>
      {message}
    </p>
  );
}
