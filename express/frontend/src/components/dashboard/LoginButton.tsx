import { useTranslation } from "../../contexts/LanguageContext";
import { useUserContext } from "../../contexts/UserContext";
import { CardButton } from "../CardButton";

export function LoginButton({ variant }: { variant?: string }) {
	const { login } = useUserContext();
	const t = useTranslation();
	return <CardButton text={t("Login")} onClick={login} variant={variant} />;
}
