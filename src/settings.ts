import { PluginSettingTab, type SettingDefinitionItem } from "obsidian";
import { DEFAULT_MODE, type FeedMode } from "./constants";
import type FeedViewPlugin from "./main";
import { parseFeedMode } from "./model/mode";
import { parseBaseFolder } from "./model/newFeed";
import {
	CUSTOM_WIDTH_STEP,
	MAX_CUSTOM_WIDTH,
	MIN_CUSTOM_WIDTH,
	parseCustomWidth,
	parseWidthMode,
	type WidthMode,
} from "./model/width";

/**
 * Plugin-wide settings, stored in the plugin's data.json. Anything that
 * differs per Base or per view belongs in local storage instead
 * (like src/obsidian/foldStore.ts), never in the .base file.
 */
export interface FeedViewSettings {
	/**
	 * The mode every feed opens in. Switching modes in a feed lasts only
	 * until that feed is closed; it isn't saved.
	 */
	defaultMode: FeedMode;
	/** The column width: readable line length, the full view, or `customWidth`. */
	width: WidthMode;
	/** The column width in percent of the view, used when `width` is "custom". */
	customWidth: number;
	/** Group cards under a heading for each day (TODAY, YESTERDAY, …). */
	dayHeadings: boolean;
	/** Show reply notes under the note they reply to. Off hides them from the feed. */
	showReplies: boolean;
	/** Offer Reply on cards and in the ⋯ menu. Only applies while replies are shown. */
	replyButtons: boolean;
	/** Show the time each note was created on its card. */
	showTimestamp: boolean;
	/**
	 * Show the note's properties on its card. Only the properties enabled in
	 * the Base's Properties menu are shown either way.
	 */
	showFrontmatter: boolean;
	/** Where "New base with feed view" (folder right-click menu) saves new Bases. `""` is the vault root. */
	newBaseFolder: string;
}

export const DEFAULT_SETTINGS: FeedViewSettings = {
	defaultMode: DEFAULT_MODE,
	width: "default",
	customWidth: MAX_CUSTOM_WIDTH,
	dayHeadings: true,
	showReplies: true,
	replyButtons: true,
	showTimestamp: true,
	showFrontmatter: true,
	newBaseFolder: "",
};

/** Fills in defaults and corrects stored values that are out of range or unknown. */
export function parseSettings(raw: unknown): FeedViewSettings {
	const stored = (typeof raw === "object" && raw !== null ? raw : {}) as Partial<FeedViewSettings>;
	const settings = { ...DEFAULT_SETTINGS, ...stored };
	settings.defaultMode = parseFeedMode(stored.defaultMode);
	settings.width = parseWidthMode(stored.width);
	settings.customWidth = parseCustomWidth(stored.customWidth);
	settings.newBaseFolder = parseBaseFolder(stored.newBaseFolder);
	return settings;
}

export class FeedViewSettingTab extends PluginSettingTab {
	constructor(private readonly plugin: FeedViewPlugin) {
		super(plugin.app, plugin);
	}

	getSettingDefinitions(): SettingDefinitionItem<keyof FeedViewSettings>[] {
		return [
			{
				type: "group",
				heading: "Features",
				items: [
					{
						name: "Default mode",
						desc: "The mode a feed opens in. Switching modes in a feed lasts until you close it.",
						control: {
							type: "dropdown",
							key: "defaultMode",
							defaultValue: DEFAULT_SETTINGS.defaultMode,
							options: { live: "Live preview", reading: "Reading" },
						},
					},
					{
						name: "Day headings",
						desc: "Group cards under a heading for each day, such as Today and Yesterday.",
						control: { type: "toggle", key: "dayHeadings", defaultValue: DEFAULT_SETTINGS.dayHeadings },
					},
					{
						name: "Show replies on threads",
						desc: "Show reply notes under the note they reply to. When off, replies are hidden from the feed.",
						control: { type: "toggle", key: "showReplies", defaultValue: DEFAULT_SETTINGS.showReplies },
					},
					{
						name: "Reply buttons",
						desc: "Show Reply on cards and in the card menu.",
						// a new reply would never appear while replies are hidden
						visible: () => this.plugin.settings.showReplies,
						control: { type: "toggle", key: "replyButtons", defaultValue: DEFAULT_SETTINGS.replyButtons },
					},
					{
						name: "Show timestamp",
						desc: "Show the time each note was created on its card.",
						control: { type: "toggle", key: "showTimestamp", defaultValue: DEFAULT_SETTINGS.showTimestamp },
					},
					{
						name: "Show frontmatter",
						desc: "Show each note's properties on its card. You still need to turn on the properties you want in the Base's Properties menu.",
						control: { type: "toggle", key: "showFrontmatter", defaultValue: DEFAULT_SETTINGS.showFrontmatter },
					},
					{
						name: "Folder for new bases",
						desc: "Where New base with feed view, in a folder's right-click menu, saves the new Base. Leave empty for the vault root.",
						control: {
							type: "folder",
							key: "newBaseFolder",
							defaultValue: DEFAULT_SETTINGS.newBaseFolder,
							placeholder: "Vault root",
						},
					},
				],
			},
			{
				type: "group",
				heading: "Styling",
				items: [
					{
						name: "Width",
						desc: "Default follows Obsidian's readable line length. Full width spans the view.",
						control: {
							type: "dropdown",
							key: "width",
							defaultValue: DEFAULT_SETTINGS.width,
							options: { default: "Default", full: "Full width", custom: "Custom width" },
						},
					},
					{
						name: "Custom width",
						desc: "How much of the view's width the feed uses.",
						visible: () => this.plugin.settings.width === "custom",
						control: {
							type: "slider",
							key: "customWidth",
							defaultValue: DEFAULT_SETTINGS.customWidth,
							min: MIN_CUSTOM_WIDTH,
							max: MAX_CUSTOM_WIDTH,
							step: CUSTOM_WIDTH_STEP,
							displayFormat: (value) => `${value}%`,
						},
					},
				],
			},
		];
	}

	async setControlValue(key: string, value: unknown): Promise<void> {
		// the default write path saves the settings; then open feeds pick up the change
		await super.setControlValue(key, value);
		this.plugin.applySettings();
		// re-evaluate `visible`: Reply buttons follows Show replies, the slider follows Width
		if (key === "showReplies" || key === "width") this.update();
	}
}
