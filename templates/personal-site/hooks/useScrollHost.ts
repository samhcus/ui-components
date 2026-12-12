"use client";

import { useEffect, useState } from "react";

/**
 * The element that currently owns the page's vertical scroll: the top-most open
 * full-page post overlay (`[data-overlay]`, which is `fixed inset-0 overflow-y-auto`),
 * or null when the document itself is the scroller. Post ink and ambient effects
 * use this host's content coordinates. Page ink and spawned page poop remain
 * attached to the document rather than to the viewport.
 */
export function useScrollHost() {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const read = () => {
      const all = document.querySelectorAll<HTMLElement>("[data-overlay]");
      setHost(all.length ? all[all.length - 1] : null);
    };
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, []);
  return host;
}
