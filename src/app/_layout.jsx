import Navbar from "@/components/nav";
import { AuthProvider, useAuth } from "@/lib/auth";
import { colors } from "@/styles/colors";
import { useFonts } from "expo-font";
import { Redirect, usePathname } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";

SplashScreen.preventAutoHideAsync();

export default function AppLayout() {
	const [loaded] = useFonts({
		"Poppins-Regular": require("@/assets/fonts/Poppins-Regular.ttf"),
		"Poppins-Bold": require("@/assets/fonts/Poppins-Bold.ttf"),
		"Poppins-Black": require("@/assets/fonts/Poppins-Black.ttf"),
		"Reservation-Wide": require("@/assets/fonts/Reservation-Wide-Bold.ttf"),
	});

	useEffect(() => {
		if (loaded) {
			SplashScreen.hide();
		}
	}, [loaded]);

	if (!loaded) {
		return null;
	}

	return (
		<AuthProvider>
			<Routes />
		</AuthProvider>
	);
}

// Zonder token alleen de loginschermen, met token de rest.
function Routes() {
	const { token, loading } = useAuth();
	const pathname = usePathname();
	const onLogin = pathname.startsWith("/login");

	if (loading) {
		return null;
	}

	return (
		<>
			{!token && !onLogin && <Redirect href="/login" />}
			{token && pathname === "/login" && <Redirect href="/" />}
			<Tabs
				backBehavior="history"
				tabBar={() => <Navbar />}
				screenOptions={{
					sceneStyle: { backgroundColor: colors.background },
					headerShown: false,
				}}
			>
				<Tabs.Screen name="index" options={{ title: "Home" }} />
				<Tabs.Screen name="browse" options={{ title: "Browse" }} />
				<Tabs.Screen name="map" options={{ title: "Map" }} />
				<Tabs.Screen name="friends" options={{ title: "Friends" }} />
				<Tabs.Screen name="profile" options={{ title: "Profile" }} />
				<Tabs.Screen name="login" options={{ href: null }} />
				<Tabs.Screen name="login-code" options={{ href: null }} />
				<Tabs.Screen name="login-name" options={{ href: null }} />
				<Tabs.Screen name="friends-list" options={{ href: null }} />
				<Tabs.Screen name="add-friend" options={{ href: null }} />
				<Tabs.Screen name="category/[name]" options={{ href: null }} />
			</Tabs>
		</>
	);
}
