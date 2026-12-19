import { ToggleThemeMenu } from "@iobroker/gui-components";
import { Flag } from "@mui/icons-material";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import MenuIcon from "@mui/icons-material/Menu";
import {
	Box,
	Button,
	CSSObject,
	Container,
	CssBaseline,
	Divider,
	IconButton,
	Link,
	AppBar as MuiAppBar,
	AppBarProps as MuiAppBarProps,
	Drawer as MuiDrawer,
	Theme,
	Toolbar,
	Typography,
	styled,
} from "@mui/material";
import { Outlet, Link as RouterLink } from "react-router";
import { GitHubIcon } from "./components/Icons";
import { LanguageMenu } from "./components/LanguageMenu";
import { NavList } from "./components/NavList";
import { ReloadPageSnackbar } from "./components/ReloadPageSnackbar";
import { UserMenu } from "./components/UserMenu";
import { useDrawerContext } from "./contexts/DrawerContext";
import { useIoBrokerThemeContext } from "./contexts/IoBrokerThemeContext";
import { useTranslation } from "./contexts/LanguageContext";
import { useUserContext } from "./contexts/UserContext";
import { GIT_BRANCH, GIT_COMMIT } from "./version";

const drawerWidth = 240;

const openedMixin = (theme: Theme): CSSObject => ({
	width: drawerWidth,
	transition: theme.transitions.create("width", {
		easing: theme.transitions.easing.sharp,
		duration: theme.transitions.duration.enteringScreen,
	}),
	overflowX: "hidden",
});

const closedMixin = (theme: Theme): CSSObject => ({
	transition: theme.transitions.create("width", {
		easing: theme.transitions.easing.sharp,
		duration: theme.transitions.duration.leavingScreen,
	}),
	overflowX: "hidden",
	width: `calc(${theme.spacing(7)} + 1px)`,
});

interface AppBarProps extends MuiAppBarProps {
	open?: boolean;
}

const AppBar = styled(MuiAppBar, {
	shouldForwardProp: (prop) => prop !== "open",
})<AppBarProps>(({ theme }) => ({
	zIndex: theme.zIndex.drawer + 1,
	transition: theme.transitions.create(["width", "margin"], {
		easing: theme.transitions.easing.sharp,
		duration: theme.transitions.duration.leavingScreen,
	}),
	variants: [
		{
			props: ({ open }) => open,
			style: {
				marginLeft: drawerWidth,
				width: `calc(100% - ${drawerWidth}px)`,
				transition: theme.transitions.create(["width", "margin"], {
					easing: theme.transitions.easing.sharp,
					duration: theme.transitions.duration.enteringScreen,
				}),
			},
		},
	],
}));

const Drawer = styled(MuiDrawer, {
	shouldForwardProp: (prop) => prop !== "open",
})(({ theme }) => ({
	width: drawerWidth,
	flexShrink: 0,
	whiteSpace: "nowrap",
	boxSizing: "border-box",
	variants: [
		{
			props: ({ open }) => open,
			style: {
				...openedMixin(theme),
				"& .MuiDrawer-paper": openedMixin(theme),
			},
		},
		{
			props: ({ open }) => !open,
			style: {
				...closedMixin(theme),
				"& .MuiDrawer-paper": closedMixin(theme),
			},
		},
	],
}));

export function Root() {
	const { user, isReady, login, logout } = useUserContext();
	const { isOpen, toggle } = useDrawerContext();
	const { themeName, toggle: toggleTheme } = useIoBrokerThemeContext();
	const t = useTranslation();

	return (
		<Box sx={{ display: "flex" }}>
			<CssBaseline />
			<ReloadPageSnackbar />
			<AppBar position="fixed" open={isOpen}>
				<Toolbar>
					<IconButton
						edge="start"
						color="inherit"
						aria-label={t("Open menu")}
						onClick={toggle}
						sx={{
							marginRight: 5,
							display: {
								xs: "none",
								sm: isOpen ? "none" : "block",
							},
						}}
					>
						<MenuIcon />
					</IconButton>
					<Typography
						variant="h6"
						color="inherit"
						component="div"
						sx={{
							flexGrow: 1,
							minWidth: 0,
							display: "flex",
							alignItems: "center",
						}}
					>
						<Link
							component={RouterLink}
							to="/"
							color="inherit"
							underline="hover"
							sx={{
								display: "inline-flex",
								alignItems: "center",
								gap: 1.5,
								minWidth: 0,
							}}
						>
							{/* on a white disc, so that the blue logo stays visible on the blue bar of the light theme */}
							<Box
								component="img"
								src="/logo192.png"
								alt=""
								sx={{
									width: 36,
									height: 36,
									flexShrink: 0,
									p: "3px",
									borderRadius: "50%",
									backgroundColor: "#fff",
								}}
							/>
							<Box
								component="span"
								sx={{
									overflow: "hidden",
									textOverflow: "ellipsis",
									whiteSpace: "nowrap",
								}}
							>
								ioBroker Developer Portal
							</Box>
						</Link>
					</Typography>
					<Button
						color="inherit"
						variant="outlined"
						size="small"
						startIcon={<Flag />}
						href="https://github.com/ioBroker/dev-portal/issues"
						target="_blank"
						style={{ opacity: 0.3 }}
						sx={{ display: { sm: "flex", xs: "none" } }}
					>
						{t("Report Issue")}
					</Button>
					<LanguageMenu />
					<ToggleThemeMenu
						themeName={themeName}
						toggleTheme={toggleTheme}
						t={() =>
							t("Change color theme (current: %s)", themeName)
						}
					/>
					{!user && (
						<Button
							color="inherit"
							startIcon={<GitHubIcon />}
							onClick={login}
						>
							{t("Login")}
						</Button>
					)}
					{user && <UserMenu user={user} onLogout={logout} />}
				</Toolbar>
			</AppBar>
			{isReady && (
				<>
					<Drawer
						variant="permanent"
						open={isOpen}
						slotProps={{
							paper: {
								sx: {
									scrollbarWidth: isOpen ? undefined : "none",
								},
							},
						}}
					>
						<Box
							sx={(theme) => ({
								display: "flex",
								alignItems: "center",
								justifyContent: "flex-end",
								padding: "0 8px",
								...theme.mixins.toolbar,
							})}
						>
							<IconButton
								onClick={toggle}
								aria-label={t("Close menu")}
							>
								<ChevronLeftIcon />
							</IconButton>
						</Box>
						<Divider />
						<NavList />
						{isOpen && (
							<Box
								sx={{
									position: "absolute",
									bottom: "0px",
									color: "#ccc",
									padding: (theme) => theme.spacing(1),
								}}
							>
								{GIT_COMMIT}@{GIT_BRANCH}
							</Box>
						)}
					</Drawer>
					<Box
						sx={{
							flexGrow: 1,
							height: "100vh",
							overflowY: "scroll",
						}}
					>
						<Box sx={(theme) => theme.mixins.toolbar} />
						<Container
							maxWidth="xl"
							sx={(theme) => ({
								paddingTop: theme.spacing(3),
								paddingBottom: theme.spacing(3),
							})}
						>
							<Outlet />
						</Container>
					</Box>
				</>
			)}
		</Box>
	);
}
