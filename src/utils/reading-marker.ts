interface ReadingPosition {
	index: number;
	offset: number;
	progress: number;
}

export function registerReadingMarker(): void {
	if (customElements.get("reading-marker")) return;
	customElements.define(
		"reading-marker",
		class extends HTMLElement {
			private cleanup?: () => void;

			connectedCallback() {
				// A direct visit may still be parsing the following article body.
				if (document.readyState === "loading") {
					document.addEventListener("DOMContentLoaded", () => this.attach(), {
						once: true,
					});
				} else {
					queueMicrotask(() => this.attach());
				}
			}

			disconnectedCallback() {
				this.cleanup?.();
			}

			private attach() {
				if (!this.isConnected) return;
				const body =
					this.closest(".post-card")?.querySelector<HTMLElement>(
						".markdown-content",
					);
				if (!body) return;
				const key = `eitan:position:${this.dataset.post}`;
				const controller = new AbortController();
				const { signal } = controller;
				const clear = () => {
					this.hidden = true;
					try {
						localStorage.removeItem(key);
					} catch {
						/* storage may be blocked */
					}
				};
				let saved: ReadingPosition | null;
				try {
					saved = JSON.parse(localStorage.getItem(key) ?? "null");
				} catch {
					return;
				}

				if (
					saved &&
					saved.progress >= 5 &&
					saved.progress < 98 &&
					!location.hash
				) {
					const { index, offset, progress } = saved;
					const label = this.querySelector("[data-progress]");
					if (label) label.textContent = `${progress}%`;
					this.hidden = false;
					this.querySelector("[data-dismiss]")?.addEventListener(
						"click",
						clear,
						{ signal },
					);
					this.querySelector("[data-resume]")?.addEventListener(
						"click",
						() => {
							this.hidden = true;
							const rect = body.children[index]?.getBoundingClientRect();
							const y =
								rect && Number.isFinite(offset)
									? rect.top + offset * rect.height
									: body.getBoundingClientRect().top +
										(body.offsetHeight * progress) / 100;
							window.scrollBy({
								top: y - innerHeight * 0.3,
								behavior: "instant",
							});
						},
						{ signal },
					);
				}
				let timer = 0;
				let dirty = false;
				const save = () => {
					if (!dirty || !body.isConnected) return;
					dirty = false;
					const box = body.getBoundingClientRect();
					const line = innerHeight * 0.3;
					if (box.height < innerHeight || box.top > 0) return;
					if (box.bottom < innerHeight * 0.9) {
						clear();
						return;
					}
					const progress = Math.round((100 * (line - box.top)) / box.height);
					if (progress < 5) return;
					const index = Array.from(body.children).findIndex(
						(el) => el.getBoundingClientRect().bottom >= line,
					);
					const rect = body.children[index]?.getBoundingClientRect();
					if (!rect?.height) return;
					const offset = (line - rect.top) / rect.height;
					try {
						localStorage.setItem(
							key,
							JSON.stringify({ index, offset, progress }),
						);
					} catch {
						/* private browsing */
					}
				};
				window.addEventListener(
					"scroll",
					() => {
						dirty = true;
						clearTimeout(timer);
						timer = window.setTimeout(save, 240);
					},
					{ passive: true, signal },
				);
				window.addEventListener("pagehide", save, { signal });
				document.addEventListener("swup:visit:start", save, { signal });
				this.cleanup = () => {
					controller.abort();
					clearTimeout(timer);
				};
			}
		},
	);
}
