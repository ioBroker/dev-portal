import { useState } from "react";
import { useNavigate } from "react-router";
import { CardButton } from "../../components/CardButton";
import { CardGrid } from "../../components/dashboard/CardGrid";
import {
	DashboardCard,
	DashboardCardProps,
} from "../../components/dashboard/DashboardCard";
import { useTranslation } from "../../contexts/LanguageContext";
import { AnswersWithoutTarget, STORAGE_KEY_CURRENT_ANSWERS } from "./common";

/** The adapter of the answers kept from the last time the creator was used */
function getSavedAdapter(): { name: string; icon?: string } | undefined {
	try {
		const currentAnswers = window.localStorage.getItem(
			STORAGE_KEY_CURRENT_ANSWERS,
		);
		if (!currentAnswers) {
			return undefined;
		}
		const answers = JSON.parse(currentAnswers) as AnswersWithoutTarget;
		if (!answers.adapterName) {
			return undefined;
		}
		const icon = answers.icon?.data;
		return {
			name: answers.adapterName,
			icon: typeof icon === "string" ? icon : undefined,
		};
	} catch (e) {
		console.error(e);
		return undefined;
	}
}

export function StartCreateAdapter() {
	const navigate = useNavigate();
	const t = useTranslation();
	const [savedAdapter, setSavedAdapter] = useState(getSavedAdapter);

	const onClickWizard = () => {
		window.localStorage.removeItem(STORAGE_KEY_CURRENT_ANSWERS);
		navigate(`./wizard`);
	};

	const cards: DashboardCardProps[] = [];
	if (savedAdapter) {
		cards.push({
			title: t("Continue with ioBroker.%s", savedAdapter.name),
			img: savedAdapter.icon ?? "images/adapter-creator.png",
			text: t(
				"Continue the online wizard for ioBroker.%s with all your answers from the last time you used the creator.",
				savedAdapter.name,
			),
			to: `./wizard`,
			buttons: [<CardButton text={t("Continue")} to={`./wizard`} />],
			onClose: () => {
				window.localStorage.removeItem(STORAGE_KEY_CURRENT_ANSWERS);
				setSavedAdapter(undefined);
			},
		});
	}
	cards.push(
		{
			title: t("Create New Adapter Online"),
			img: "images/adapter-creator.png",
			text: t(
				"This web tool allows you to generate adapter code and either download it as a zip file or upload it to a new GitHub repository.",
			),
			onClick: onClickWizard,
			buttons: [
				<CardButton
					text={t("Let's get started")}
					onClick={onClickWizard}
				/>,
			],
		},
		{
			title: t("Local Command Line"),
			img: "images/command-line.svg",
			text: t(
				"You can create a new adapter locally by running\n'npx @iobroker/create-adapter'\nin your terminal or cmd.",
			),
			url: "https://github.com/ioBroker/create-adapter#readme",
			buttons: [
				<CardButton
					text={t("Learn more")}
					url="https://github.com/ioBroker/create-adapter#readme"
				/>,
			],
		},
	);

	return (
		<CardGrid>
			{cards.map((card) => (
				<DashboardCard key={card.title} {...card} />
			))}
		</CardGrid>
	);
}
