import {
	createContext,
	Fragment,
	ReactNode,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";
import de from "../i18n/de.json";

/** The languages of the interface, each with its name in its own language (for the language menu) */
export const LANGUAGES = {
	en: "English",
	de: "Deutsch",
} as const;
export type Language = keyof typeof LANGUAGES;

/**
 * As in the translations of the ioBroker adapters, the English text is the key,
 * so a text without a translation stays English and English needs no file.
 */
const TRANSLATIONS: Record<Language, Record<string, string>> = { en: {}, de };

const LANGUAGE_STORAGE_KEY = "language";

/** Translates an English text; every "%s" is replaced by the next argument */
export type TFunction = (text: string, ...args: (string | number)[]) => string;

const reportedMissing = new Set<string>();

function translate(
	language: Language,
	text: string,
	args: (string | number)[],
): string {
	let result = TRANSLATIONS[language][text];
	if (result === undefined) {
		if (import.meta.env.DEV && language !== "en") {
			const key = `${language}:${text}`;
			if (!reportedMissing.has(key)) {
				reportedMissing.add(key);
				console.warn(`Missing translation (${language}): ${text}`);
			}
		}
		result = text;
	}
	for (const arg of args) {
		// a function, so that "$" in the argument is not taken as a replacement pattern
		result = result.replace("%s", () => String(arg));
	}
	return result;
}

/**
 * Puts elements (e.g. links or code) into a translated text: every "%s" in it
 * is replaced by the next element. Pass it the result of t, called without arguments.
 */
export function interpolate(text: string, ...nodes: ReactNode[]): ReactNode[] {
	return text
		.split("%s")
		.flatMap((part, i) =>
			i < nodes.length
				? [part, <Fragment key={i}>{nodes[i]}</Fragment>]
				: [part],
		);
}

function isLanguage(value: unknown): value is Language {
	return typeof value === "string" && Object.hasOwn(LANGUAGES, value);
}

/** The language chosen before, otherwise the first supported language of the browser */
function getInitialLanguage(): Language {
	try {
		const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
		if (isLanguage(stored)) {
			return stored;
		}
	} catch {
		// no storage: go by the browser
	}
	const preferred = navigator.languages?.length
		? navigator.languages
		: [navigator.language];
	for (const tag of preferred) {
		const code = tag?.split("-")[0].toLowerCase();
		if (isLanguage(code)) {
			return code;
		}
	}
	return "en";
}

export interface ILanguageContext {
	readonly language: Language;
	setLanguage(language: Language): void;
	readonly t: TFunction;
}

const LanguageContext = createContext<ILanguageContext>({
	language: "en",
	setLanguage: () => {},
	t: (text, ...args) => translate("en", text, args),
});

export function useLanguage() {
	return useContext(LanguageContext);
}

/**
 * The translate function of the current language. A component that uses it
 * renders again when the language changes, and keeps its state.
 */
export function useTranslation() {
	return useContext(LanguageContext).t;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
	const [language, setLanguageState] = useState(getInitialLanguage);

	useEffect(() => {
		document.documentElement.lang = language;
	}, [language]);

	const setLanguage = useCallback((next: Language) => {
		try {
			localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
		} catch {
			// the choice is then only kept until the page is reloaded
		}
		setLanguageState(next);
	}, []);

	const t = useCallback<TFunction>(
		(text, ...args) => translate(language, text, args),
		[language],
	);

	const value = useMemo(
		() => ({ language, setLanguage, t }),
		[language, setLanguage, t],
	);

	return (
		<LanguageContext.Provider value={value}>
			{children}
		</LanguageContext.Provider>
	);
}
