import React, { Suspense, useEffect, useRef, useState } from 'react';

// Progressive rendering for the homepage. A below-the-fold section is mounted
// (and its code chunk and API calls started) only when it comes within about
// a screen of the viewport. Until then a placeholder of the same rough height
// holds its place, so the page does not jump when it arrives.
//
// Crawlers that do not run JavaScript get the static home page that
// marketing/build-static.js writes into index.html, so nothing is hidden from them.
export default function Deferred({ children, minHeight, rootMargin = '900px 0px' }) {
  const ref = useRef(null);
  const [show, setShow] = useState(() => typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    if (show) return undefined;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setShow(true); io.disconnect(); }
    }, { rootMargin });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [show, rootMargin]);

  const placeholder = <div ref={show ? undefined : ref} aria-hidden="true" style={{ minHeight }} />;
  return show ? <Suspense fallback={placeholder}>{children}</Suspense> : placeholder;
}
