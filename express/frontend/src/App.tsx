import { CookiesProvider } from "react-cookie";
import { AdapterListProvider } from "./contexts/AdapterListContext";
import { DrawerContextProvider } from "./contexts/DrawerContext";
import { IoBrokerThemeProvider } from "./contexts/IoBrokerThemeContext";
import { LanguageProvider } from "./contexts/LanguageContext";
import { UserProvider } from "./contexts/UserContext";
import { Root } from "./Root";

export function App() {
	return (
		<CookiesProvider>
			<LanguageProvider>
				<IoBrokerThemeProvider>
					<UserProvider>
						<AdapterListProvider>
							<DrawerContextProvider>
								<Root />
							</DrawerContextProvider>
						</AdapterListProvider>
					</UserProvider>
				</IoBrokerThemeProvider>
			</LanguageProvider>
		</CookiesProvider>
	);
}
