// The development database only listens on this Mac. A production build must
// explicitly supply the public Waline origin, never an administrator token.
const endpoint =
	(
		import.meta.env?.PUBLIC_WALINE_SERVER_URL ??
		(typeof process !== "undefined" ? process.env.PUBLIC_WALINE_SERVER_URL : "")
	)?.trim() || "";
export const guestbookLocal = import.meta.env?.DEV && !endpoint;
export const guestbookServer = guestbookLocal
	? "http://127.0.0.1:8364"
	: /^https:\/\/[a-z0-9.-]+\/?$/i.test(endpoint)
		? endpoint.replace(/\/$/, "")
		: "";
