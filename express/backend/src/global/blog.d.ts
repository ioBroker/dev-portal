/** The newest entry of the ioBroker blog, as /api/blog/latest returns it */
export interface BlogEntry {
	/** Like 2026.12.11 */
	date: string;
	/** The title by language code (en, de, ...) */
	title: Record<string, string>;
	/** Absolute URL of the picture of the entry */
	logo: string;
}
