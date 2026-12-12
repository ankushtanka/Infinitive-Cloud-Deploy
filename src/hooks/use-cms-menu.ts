import { useEffect, useState } from "react";
import { API_BASE, CMSMenu } from "@/lib/api";

const cache: Record<string, CMSMenu | null> = {};

export function useCmsMenu(location: "header" | "footer" | "mega") {
  const [menu, setMenu] = useState<CMSMenu | null>(cache[location] ?? null);

  useEffect(() => {
    if (cache[location] !== undefined) {
      setMenu(cache[location]);
      return;
    }
    fetch(`${API_BASE}/api/menus/location/${location}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: CMSMenu | null) => {
        cache[location] = data;
        setMenu(data);
      })
      .catch(() => {
        cache[location] = null;
      });
  }, [location]);

  return menu;
}
