import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";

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
	);
}