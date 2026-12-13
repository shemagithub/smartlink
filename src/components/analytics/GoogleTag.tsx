import Script from "next/script";
import { DEFAULT_GTM_ID, getGtmId } from "@/lib/seo";

/**
 * Google tag / Tag Manager for smartlink.rw (GTM-56N2PFJC).
 * dataLayer is initialized before gtm.js so container tags fire reliably.
 */
export function GoogleTag() {
  const gtmId = getGtmId();
  if (!gtmId) return null;

  return (
    <>
      <Script id="google-tag-datalayer" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          window.gtag = window.gtag || gtag;
          gtag('js', new Date());
          dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
        `}
      </Script>
      <Script
        id="google-tag-gtm"
        src={`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`}
        strategy="afterInteractive"
      />
    </>
  );
}

/** GTM noscript fallback — place immediately after opening <body>. */
export function GoogleTagNoscript() {
  const gtmId = getGtmId() || DEFAULT_GTM_ID;
  if (!gtmId) return null;

  return (
    <noscript>
      <iframe
        src={`https://www.googletagmanager.com/ns.html?id=${encodeURIComponent(gtmId)}`}
        height="0"
        width="0"
        style={{ display: "none", visibility: "hidden" }}
        title="Google Tag Manager"
      />
    </noscript>
  );
}
