import { describe, expect, test } from "bun:test";
import { encodePngAsIco } from "../scripts/build-icons.ts";

describe("encodePngAsIco", () => {
	test("wraps PNG bytes in a valid single-entry 256x256 ICO container", () => {
		const fakePng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]);
		const ico = encodePngAsIco(fakePng);
		const view = new DataView(ico.buffer, ico.byteOffset, ico.byteLength);

		expect(ico.byteLength).toBe(22 + fakePng.byteLength);
		expect(view.getUint16(0, true)).toBe(0);
		expect(view.getUint16(2, true)).toBe(1);
		expect(view.getUint16(4, true)).toBe(1);
		expect(view.getUint32(14, true)).toBe(fakePng.byteLength);
		expect(view.getUint32(18, true)).toBe(22);
		expect(Array.from(ico.slice(22))).toEqual(Array.from(fakePng));
	});
});
