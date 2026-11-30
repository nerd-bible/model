/// Returns index
export function bsearch(
	haystack: number[],
	needle: number,
	seek?: "start" | "end",
): number {
	let low = 0;
	let high = haystack.length - 1;

	while (low <= high) {
		const mid = Math.floor((low + high) / 2);
		const val = haystack[mid];

		if (val === needle) {
			low = mid;
			break;
		} else if (val < needle) low = mid + 1;
		else high = mid - 1;
	}

	if (seek === "start") {
		while (low - 1 > 0 && haystack[low - 1] === needle) low--;
	} else if (seek === "end") {
		while (low + 1 < high && haystack[low + 1] === needle) low++;
	}

	return low;
}

export function findSpan(
	spans: { positions: number[], lengths: number[] },
	needle: number
): undefined | number {
	const index = bsearch(spans.positions, needle);
	const pos = spans.positions[index];
	const length = spans.lengths[index];
	if (needle > pos + length) return;
	return index;
};
