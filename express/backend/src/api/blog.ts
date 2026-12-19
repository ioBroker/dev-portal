import axios from "axios";
import { Router } from "express";
import NodeCache from "node-cache";
import { BlogEntry } from "../global/blog";

const router = Router();

// www.iobroker.com sends no CORS headers, so the browser cannot read the list itself
const SITE_URL = "https://www.iobroker.com/";
const BLOG_URL = `${SITE_URL}blog.json`;

const cache = new NodeCache({
	stdTTL: 3600,
	checkperiod: 600,
	useClones: true,
});
const LATEST_KEY = "latest";

router.get("/api/blog/latest", async function (_req, res) {
	let latest = cache.get<BlogEntry>(LATEST_KEY);
	if (latest) {
		res.send(latest);
		return;
	}
	try {
		const { data } = await axios.get<{
			// the logo is relative to the site here
			pages?: Record<string, BlogEntry>;
		}>(BLOG_URL, { timeout: 10000 });
		const pages = data.pages ?? {};
		// the keys are dates like 2026_12_11, so the largest is the newest entry
		const newest = Object.keys(pages).sort().pop();
		if (!newest) {
			res.status(404).send("No blog entries found");
			return;
		}
		const { date, title, logo } = pages[newest];
		latest = { date, title, logo: new URL(logo, SITE_URL).href };
		cache.set(LATEST_KEY, latest);
		res.send(latest);
	} catch (error: any) {
		console.error("Failed to fetch latest blog entry", error);
		res.status(502).send("Failed to fetch latest blog entry");
	}
});

export default router;
