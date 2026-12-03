import { select } from "d3-selection";
import {
	zoom,
	zoomIdentity,
	type D3ZoomEvent,
	type ZoomTransform,
} from "d3-zoom";
import type { PlotNode } from "./post-graph-layout";

export const minZoom = 0.2;
export const maxZoom = 6;

interface GraphControls {
	node(id: string): PlotNode | undefined;
	move(node: PlotNode, x: number, y: number): void;
	release(node: PlotNode): void;
	camera(transform: ZoomTransform): void;
}

export function bindGraphGestures(
	svg: SVGSVGElement,
	controls: GraphControls,
): {
	scaleTo(value: number): void;
	frame(transform: ZoomTransform): void;
	pan(x: number, y: number): void;
	destroy(): void;
} {
	const selection = select(svg);
	let camera = zoomIdentity;
	let previous = camera;
	let held: PlotNode | undefined;
	let moved = false;
	let travel = 0;
	let synchronizing = false;

	function release() {
		if (held && moved) controls.release(held);
		held = undefined;
	}
	function render(transform: ZoomTransform) {
		camera = transform;
		controls.camera(camera);
	}
	const behavior = zoom<SVGSVGElement, unknown>()
		.scaleExtent([minZoom, maxZoom])
		.clickDistance(4)
		.touchable(true)
		.duration(0)
		.on("start", (event: D3ZoomEvent<SVGSVGElement, unknown>) => {
			if (synchronizing) return;
			previous = event.transform;
			moved = false;
			travel = 0;
			const input = event.sourceEvent;
			if (input?.type !== "mousedown" && input?.type !== "touchstart") return;
			const id = input.target
				.closest?.("[data-node]")
				?.getAttribute("data-node");
			held = id ? controls.node(id) : undefined;
		})
		.on("zoom", (event: D3ZoomEvent<SVGSVGElement, unknown>) => {
			if (synchronizing) return;
			const next = event.transform;
			const ratio = next.k / previous.k;
			const dx = next.x - previous.x * ratio;
			const dy = next.y - previous.y * ratio;
			previous = next;
			const input = event.sourceEvent;
			if (input?.touches?.length > 1 || input?.type === "wheel") release();
			if (held) {
				travel += Math.hypot(dx, dy);
				if (travel > 3) moved = true;
				if (moved)
					controls.move(held, held.x + dx / camera.k, held.y + dy / camera.k);
			} else {
				render(
					zoomIdentity
						.translate(camera.x * ratio + dx, camera.y * ratio + dy)
						.scale(next.k),
				);
			}
		})
		.on("end", () => {
			if (synchronizing) return;
			release();
			// A single finger can switch from dragging a node to a pinch. D3's
			// gesture transform moves throughout; rebase it to the displayed camera.
			synchronizing = true;
			selection.call(behavior.transform, camera);
			synchronizing = false;
		});
	selection.call(behavior);
	function preventNativeDrag(event: Event) {
		event.preventDefault();
	}
	svg.addEventListener("dragstart", preventNativeDrag);
	return {
		scaleTo(value: number) {
			selection.call(behavior.scaleTo, value);
		},
		frame(transform: ZoomTransform) {
			selection.call(behavior.transform, transform);
		},
		pan(x: number, y: number) {
			selection.call(behavior.translateBy, x / camera.k, y / camera.k);
		},
		destroy() {
			release();
			selection.on(".zoom", null);
			svg.removeEventListener("dragstart", preventNativeDrag);
		},
	};
}
