import Navbar from "@/components/nav";
import { AuthProvider, useAuth } from "@/lib/auth";
import { colors } from "@/styles/colors";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
	const [loaded] = useFonts({
		"Poppins-Regular": require("@/assets/fonts/Poppins-Regular.ttf"),
		"Poppins-Bold": require("@/assets/fonts/Poppins-Bold.ttf"),
		"Poppins-Black": require("@/assets/fonts/Poppins-Black.ttf"),
		"Reservation-Wide": require("@/assets/fonts/Reservation-Wide-Bold.ttf"),
		"ClashDisplay-Variable": require("@/assets/fonts/ClashDisplay-Variable.ttf"),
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
		<Stack
			screenOptions={{
		<GestureHandlerRootView style={{ flex: 1 }}>
			<AuthProvider>
				<Routes />
			</AuthProvider>
		</GestureHandlerRootView>
	);
}

// Zonder token alleen de loginschermen, met token de rest.
function Routes() {
	const { token, loading } = useAuth();

	if (loading) {
		return null;
	}

	return (
		<Tabs
			backBehavior="history"
			tabBar={() => <Navbar />}
			screenOptions={{
				sceneStyle: { backgroundColor: colors.background },
				headerShown: false,
				contentStyle: { backgroundColor: "#3B3B40" },
			}}
		>
			<Stack.Screen name="(tabs)" options={{ headerShown: false }} />
			<Stack.Screen
				name="detail"
				options={{
					headerShown: false,
					presentation: "transparentModal",
					animation: "none",
				}}
			/>
		</Stack>
			<Tabs.Protected guard={!!token} redirectTo="/login">
				<Tabs.Screen name="index" options={{ title: "Home" }} />
				<Tabs.Screen name="browse" options={{ title: "Browse" }} />
				<Tabs.Screen name="map" options={{ title: "Map" }} />
				<Tabs.Screen name="friends" options={{ title: "Friends" }} />
				<Tabs.Screen name="profile" options={{ title: "Profile" }} />
				<Tabs.Screen name="friends-list" />
				<Tabs.Screen name="add-friend" />
				<Tabs.Screen name="category/[name]" />
			</Tabs.Protected>
			<Tabs.Protected guard={!token}>
				<Tabs.Screen name="login" />
			</Tabs.Protected>
		</Tabs>
	);
}