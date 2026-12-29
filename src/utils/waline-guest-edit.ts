// A receipt authorizes a single guest message. Never put it on the comment
// object, in the URL, or in the DOM. Expiry is enforced by the gateway.
interface Receipt {
	key: string;
	expires: number;
}
const receiptName = (server: string, id: string) =>
	`waline:edit:${server.replace(/\/$/, "")}:${id}`;
const validId = /^[1-9]\d{0,9}$/;
const isReceipt = (r: Receipt) =>
	typeof r?.key === "string" &&
	/^[A-Za-z0-9_-]{43}$/.test(r.key) &&
	Number.isSafeInteger(r.expires) &&
	r.expires > Date.now();
export function storeReceipt(
	server: string,
	id: string,
	receipt: Receipt,
): void {
	try {
		if (validId.test(id) && isReceipt(receipt)) {
			localStorage.setItem(
				receiptName(server, id),
				JSON.stringify({ key: receipt.key, expires: receipt.expires }),
			);
		}
	} catch {
		/* Blocking local storage must not break publishing. */
	}
}

function readReceipt(name: string): Receipt | null {
	try {
		const entry = localStorage.getItem(name);
		if (entry) {
			const receipt = JSON.parse(entry);
			if (isReceipt(receipt)) return receipt;
			localStorage.removeItem(name);
		}
	} catch {
		/* Private browsing may restrict storage. */
	}
	return null;
}

export function editActions(
	host: HTMLElement,
	container: HTMLElement,
	server: string,
	signal: AbortSignal,
	reload: () => void,
) {
	const dialog = host.querySelector<HTMLDialogElement>("dialog.visitor-edit");
	if (!dialog || !server) return;
	const textarea = dialog.querySelector("textarea");
	const save = dialog.querySelector<HTMLButtonElement>(".save");
	const cancel = dialog.querySelector<HTMLButtonElement>(".dismiss");
	const status = dialog.querySelector<HTMLElement>('[role="status"]');
	const deadline = dialog.querySelector<HTMLElement>(".deadline");
	if (!textarea || !save || !cancel || !status || !deadline) return;
	const origin = server.replace(/\/$/, "");
	const prefix = receiptName(origin, "");
	try {
		for (const key of Object.keys(localStorage))
			if (key.startsWith(prefix)) readReceipt(key);
	} catch {
		return;
	}
	let timeout = 0;
	function sync() {
		clearTimeout(timeout);
		let next = Number.POSITIVE_INFINITY;
		for (const card of container.querySelectorAll<HTMLElement>(
			".wl-card-item[id]",
		)) {
			const bar = card.querySelector<HTMLElement>(
				":scope > .wl-card > .wl-head > .wl-comment-actions",
			);
			if (!bar || !validId.test(card.id)) continue;
			const receipt = readReceipt(receiptName(origin, card.id));
			const current = bar.querySelector<HTMLButtonElement>(".visitor-pencil");
			if (!receipt) {
				current?.remove();
				continue;
			}
			next = Math.min(next, receipt.expires);
			if (!current) {
				const button = document.createElement("button");
				button.type = "button";
				button.className = "visitor-pencil m3-state-layer";
				button.textContent = dialog?.getAttribute("aria-label") ?? "";
				button.onclick = () => void openEditor(card.id);
				bar.prepend(button);
			}
		}
		if (next !== Number.POSITIVE_INFINITY)
			timeout = window.setTimeout(sync, Math.max(1, next - Date.now() + 1));
	}
	const openEditor = async (id: string) => {
		const name = receiptName(origin, id);
		const receipt = readReceipt(name);
		if (!dialog || dialog.open || !receipt) {
			sync();
			return;
		}
		const controller = new AbortController();
		const request = async (change?: { comment: string; revision: number }) => {
			const response = await fetch(`${origin}/api/comment/${id}/edit`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				redirect: "error",
				credentials: "omit",
				body: JSON.stringify({ key: receipt.key, ...change }),
				signal: AbortSignal.any([
					signal,
					controller.signal,
					AbortSignal.timeout(12000),
				]),
			});
			if (response.status === 403) {
				localStorage.removeItem(name);
				sync();
			}
			if (!response.ok) throw new Error();
			const reply = await response.json();
			if (reply.errno !== 0 || !reply.data) throw new Error();
			return reply.data;
		};
		textarea.value = "";
		textarea.disabled = true;
		save.disabled = true;
		status.textContent = "";
		deadline.textContent =
			dialog.dataset.until?.replace(
				"{time}",
				new Date(receipt.expires).toLocaleString(
					document.documentElement.lang || undefined,
					{ dateStyle: "medium", timeStyle: "short" },
				),
			) ?? "";
		dialog.onclose = () => {
			controller.abort();
			textarea.value = "";
			save.onclick = null;
			textarea.oninput = null;
		};
		cancel.onclick = () => dialog.close();
		dialog.showModal();
		const error = () => {
			if (!controller.signal.aborted)
				status.textContent = dialog.dataset.error ?? "";
		};
		try {
			const initial = await request();
			if (controller.signal.aborted || signal.aborted) return;
			textarea.value = initial.comment;
			textarea.disabled = false;
			textarea.focus();
			textarea.oninput = () => {
				save.disabled =
					!textarea.value.trim() || textarea.value.trim() === initial.comment;
			};
			save.onclick = async () => {
				save.disabled = true;
				cancel.disabled = true;
				textarea.readOnly = true;
				status.textContent = "";
				dialog.oncancel = (event) => event.preventDefault();
				try {
					const result = await request({
						comment: textarea.value.trim(),
						revision: initial.revision,
					});
					if (signal.aborted) return;
					const draft = Array.from(
						container.querySelectorAll<HTMLTextAreaElement>("textarea"),
					).some((el) => el.value.trim());
					if (draft || result.status === "waiting") {
						status.textContent =
							(result.status === "waiting"
								? dialog.dataset.waiting
								: dialog.dataset.saved) ?? "";
						textarea.disabled = true;
						if (!draft)
							dialog.addEventListener("close", reload, { once: true, signal });
					} else {
						dialog.close();
						reload();
					}
				} catch {
					error();
					save.disabled = false;
				} finally {
					cancel.disabled = false;
					textarea.readOnly = false;
					dialog.oncancel = null;
				}
			};
		} catch {
			error();
		}
	};
	window.addEventListener("storage", sync, { signal });
	signal.addEventListener(
		"abort",
		() => {
			clearTimeout(timeout);
			dialog.close();
		},
		{ once: true },
	);
	return sync;
}
