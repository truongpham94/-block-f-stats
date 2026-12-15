"use client";

import { useRouter } from "next/navigation";
import { startTransition, useOptimistic } from "react";

type Props = {
  label: string;
  name: string;
  value: string;
  options: { value: string; label: string }[];
  path: string;
  params?: Record<string, string>;
  id?: string;
};

export function QuerySelect({ id, label, name, value, options, path, params = {} }: Props) {
  const router = useRouter();
  const [selection, select] = useOptimistic(value);

  return (
    <select
      aria-label={label}
      id={id}
      name={name}
      value={selection}
      onChange={(event) => {
        const selected = event.target.value;
        const query = new URLSearchParams(params);
        if (selected) query.set(name, selected);
        else query.delete(name);
        startTransition(() => {
          select(selected);
          router.push(query.size ? `${path}?${query}` : path, { scroll: false });
        });
      }}
    >
      {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
  );
}
