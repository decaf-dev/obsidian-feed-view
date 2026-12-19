/**
 * The contents of a new `.base` file with one Feed view, filtered to the notes
 * in `folderPath` and its subfolders. The vault root (`""` or `"/"`) gets no
 * filter, so the feed shows every note.
 *
 * The filter is a top-level filter, so it applies to every view added to the
 * Base later, not only the Feed view.
 */
export function buildFeedBase(folderPath: string, viewType: string, viewName = "Feed"): string {
	const lines: string[] = [];
	if (!isRootPath(folderPath)) {
		// JSON quoting makes a valid string literal for the Bases expression,
		// and single-quoting the whole expression keeps it a plain YAML string
		const expression = `file.inFolder(${JSON.stringify(folderPath)})`;
		lines.push("filters:", "  and:", `    - ${yamlSingleQuoted(expression)}`);
	}
	lines.push("views:", `  - type: ${yamlSingleQuoted(viewType)}`, `    name: ${yamlSingleQuoted(viewName)}`);
	return `${lines.join("\n")}\n`;
}

/**
 * Normalizes the "Folder for new bases" setting: trims spaces and slashes, so the
 * vault root is always `""`.
 */
export function parseBaseFolder(raw: unknown): string {
	if (typeof raw !== "string") return "";
	return raw.trim().replace(/^\/+|\/+$/g, "");
}

function isRootPath(path: string): boolean {
	return path === "" || path === "/";
}

function yamlSingleQuoted(value: string): string {
	return `'${value.replace(/'/g, "''")}'`;
}
