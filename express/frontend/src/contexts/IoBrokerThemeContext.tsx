import { Theme, type ThemeName } from "@iobroker/gui-components";
import {
	StyledEngineProvider,
	ThemeProvider,
	useMediaQuery,
} from "@mui/material";
import {
	createContext,
	ReactNode,
	useCallback,
	useContext,
	useMemo,
	useState,
} from "react";

/** The themes of Admin 8, in the order in which the theme button switches through them */
const THEME_NAMES: ThemeName[] = ["light", "dark", "modernLight", "modernDark"];
const THEME_STORAGE_KEY = "themeName";

export interface IIoBrokerThemeContext {
	readonly themeName: ThemeName;
	toggle(): void;
}

const IoBrokerThemeContext = createContext<IIoBrokerThemeContext>({
	themeName: "modernDark",
	toggle: () => {},
});

export function useIoBrokerThemeContext() {
	return useContext(IoBrokerThemeContext);
}

function getStoredThemeName(): ThemeName | undefined {
	try {
		const name = localStorage.getItem(THEME_STORAGE_KEY) as ThemeName;
		return THEME_NAMES.includes(name) ? name : undefined;
	} catch {
		return undefined;
	}
}

export function IoBrokerThemeProvider({ children }: { children: ReactNode }) {
	// like Admin 8: without a choice of the user, the modern theme that fits the system setting
	const prefersDarkMode = useMediaQuery("(prefers-color-scheme: dark)");
	const [storedThemeName, setStoredThemeName] = useState(getStoredThemeName);
	const themeName: ThemeName =
		storedThemeName ?? (prefersDarkMode ? "modernDark" : "modernLight");

	const toggle = useCallback(() => {
		const next =
			THEME_NAMES[
				(THEME_NAMES.indexOf(themeName) + 1) % THEME_NAMES.length
			];
		try {
			localStorage.setItem(THEME_STORAGE_KEY, next);
		} catch {
			// the choice is then only kept until the page is reloaded
		}
		setStoredThemeName(next);
	}, [themeName]);

	const theme = useMemo(() => Theme(themeName), [themeName]);

	return (
		<StyledEngineProvider injectFirst>
			<ThemeProvider theme={theme}>
				<IoBrokerThemeContext.Provider value={{ themeName, toggle }}>
					{children}
				</IoBrokerThemeContext.Provider>
			</ThemeProvider>
		</StyledEngineProvider>
	);
}
