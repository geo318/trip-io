/**
 * The origin this app is served from (APP_URL), or undefined when it is unset
 * or not a web address: then a page goes without the links that must be
 * absolute, rather than carrying wrong ones.
 */
export function appUrl(
  value: string | undefined = process.env.APP_URL,
): URL | undefined {
  if (!value || !URL.canParse(value)) return undefined;
  const url = new URL(value);
  return url.protocol === "https:" || url.protocol === "http:"
    ? url
    : undefined;
}
