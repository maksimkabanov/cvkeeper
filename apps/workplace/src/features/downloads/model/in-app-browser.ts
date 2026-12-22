/** Apps that open links in a browser of their own and name themselves in it. */
const KNOWN_APPS = /LinkedInApp|Instagram|FBAN\/|FBAV\/|FB_IAB\//;
/** Any other app of Android that shows pages in a WebView. */
const ANDROID_WEB_VIEW = /Android.*; wv\)/;
/** On iOS every real browser names Safari, a page inside an app does not. */
const IOS_WEB_VIEW = /\((?:iPhone|iPad|iPod)(?!.*Safari\/).*AppleWebKit/;

/**
 * Whether the page is open inside another app. Such browsers ignore a click on
 * a `blob:` link without an error, so nothing tells that a file was not saved.
 */
export function isInAppBrowser(userAgent: string): boolean {
  return [KNOWN_APPS, ANDROID_WEB_VIEW, IOS_WEB_VIEW].some((mark) => mark.test(userAgent));
}
