import { normalizePath, Notice, TFile, TFolder, type App } from "obsidian";
import { FEED_VIEW_TYPE } from "../constants";
import { buildFeedBase } from "../model/newFeed";
import { nextUntitledName } from "../model/untitled";

/**
 * Creates a new Base with a Feed view that shows the notes in `source` (and its
 * subfolders), saves it in `destinationPath`, and opens it in a new tab.
 * The Base is named after the source folder, or after the vault for the root.
 */
export async function createFeedForFolder(app: App, source: TFolder, destinationPath: string): Promise<TFile> {
	const destination = await ensureFolder(app, destinationPath);
	const taken = new Set(
		destination.children
			.filter((child): child is TFile => child instanceof TFile && child.extension === "base")
			.map((file) => file.basename.toLowerCase())
	);
	const baseName = source.isRoot() ? app.vault.getName() : source.name;
	const content = buildFeedBase(source.path, FEED_VIEW_TYPE);

	let lastError: unknown = null;
	for (let attempt = 0; attempt < 5; attempt++) {
		const name = nextUntitledName(taken, baseName);
		taken.add(name.toLowerCase());
		const path = normalizePath(destination.isRoot() ? `${name}.base` : `${destination.path}/${name}.base`);
		if (app.vault.getAbstractFileByPath(path)) continue;
		try {
			const file = await app.vault.create(path, content);
			await app.workspace.getLeaf("tab").openFile(file, { active: true });
			return file;
		} catch (error) {
			// another file took the name between the check and the create; try the next one
			lastError = error;
		}
	}
	throw lastError instanceof Error ? lastError : new Error("Could not find a free name for the feed.");
}

/** Returns the folder at `path`, creating it (and its parents) when missing. */
async function ensureFolder(app: App, path: string): Promise<TFolder> {
	if (path === "") return app.vault.getRoot();
	const normalized = normalizePath(path);
	const existing = app.vault.getAbstractFileByPath(normalized);
	if (existing instanceof TFolder) return existing;
	if (existing) {
		new Notice(`"${normalized}" is a file, so the feed was saved in the vault root.`);
		return app.vault.getRoot();
	}
	await app.vault.createFolder(normalized);
	const created = app.vault.getAbstractFileByPath(normalized);
	return created instanceof TFolder ? created : app.vault.getRoot();
}
