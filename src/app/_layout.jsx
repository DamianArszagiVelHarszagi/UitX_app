import { AuthProvider, useAuth } from "@/lib/auth";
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
		<GestureHandlerRootView style={{ flex: 1 }}>
			<AuthProvider>
				<Routes />
			</AuthProvider>
		</GestureHandlerRootView>
	);
}

// Zonder token alleen het loginscherm, met token de rest.
// De tabs (met navbar) staan in (tabs)/_layout.jsx. De pagina's hier staan erboven, zonder navbar.
function Routes() {
	const { token, loading } = useAuth();

	if (loading) {
		return null;
	}

	return (
		<Stack
			screenOptions={{
				headerShown: false,
				contentStyle: { backgroundColor: "#3B3B40" },
			}}
		>
			<Stack.Protected guard={!!token} redirectTo="/login">
				<Stack.Screen name="(tabs)" />
				<Stack.Screen
					name="detail"
					options={{
						presentation: "transparentModal",
						animation: "none",
					}}
				/>
				<Stack.Screen
					name="settings"
					options={{
						presentation: "transparentModal",
						animation: "none",
					}}
				/>
				<Stack.Screen name="friends-list" />
				<Stack.Screen name="add-friend" />
				<Stack.Screen name="friend-profile" />
				<Stack.Screen name="category/[name]" />
			</Stack.Protected>
			<Stack.Protected guard={!token}>
				<Stack.Screen name="login" />
			</Stack.Protected>
		</Stack>
	);
}
