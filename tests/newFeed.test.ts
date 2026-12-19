import { describe, expect, test } from "bun:test";
import { buildFeedBase, parseBaseFolder } from "../src/model/newFeed";

describe("buildFeedBase", () => {
	test("filters every view to the folder", () => {
		expect(buildFeedBase("Journal/Daily", "feed-view")).toBe(
			[
				"filters:",
				"  and:",
				`    - 'file.inFolder("Journal/Daily")'`,
				"views:",
				"  - type: 'feed-view'",
				"    name: 'Feed'",
				"",
			].join("\n")
		);
	});

	test("no filter for the vault root", () => {
		const expected = "views:\n  - type: 'feed-view'\n    name: 'Feed'\n";
		expect(buildFeedBase("/", "feed-view")).toBe(expected);
		expect(buildFeedBase("", "feed-view")).toBe(expected);
	});

	test("escapes quotes in folder names", () => {
		expect(buildFeedBase(`Bob's "notes"`, "feed-view")).toContain(`    - 'file.inFolder("Bob''s \\"notes\\"")'`);
	});
});

describe("parseBaseFolder", () => {
	test("vault root is empty", () => {
		expect(parseBaseFolder(undefined)).toBe("");
		expect(parseBaseFolder("/")).toBe("");
		expect(parseBaseFolder(42)).toBe("");
	});

	test("trims spaces and slashes", () => {
		expect(parseBaseFolder(" /Feeds/Daily/ ")).toBe("Feeds/Daily");
	});
});
