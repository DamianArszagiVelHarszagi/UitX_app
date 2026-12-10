import { AuthProvider, useAuth } from "@/lib/auth";
import {
	enableEventNotifications,
	getEventNotificationsPref,
	hasNotificationPermission,
	listenToNotificationTaps,
} from "@/lib/notifications";
import { useFonts } from "expo-font";
import { router, Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import LottieView from "lottie-react-native";
import { useEffect, useState } from "react";
import { Platform, StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useReducedMotion } from "react-native-reanimated";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
	const [loaded, error] = useFonts({
		"Poppins-Regular": require("@/assets/fonts/Poppins-Regular.ttf"),
		"Poppins-Bold": require("@/assets/fonts/Poppins-Bold.ttf"),
		"Reservation-Wide": require("@/assets/fonts/Reservation-Wide-Bold.ttf"),
		"ClashDisplay-Variable": require("@/assets/fonts/ClashDisplay-Variable.ttf"),
	});

	// faalt een font, dan toch verder (met het standaard font), anders blijft de app op de splash hangen
	if (!loaded && !error) {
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
	const reduceMotion = useReducedMotion();
	const [showSplash, setShowSplash] = useState(!reduceMotion);

	// splash pas weg als fonts en token klaar zijn, anders even een leeg scherm
	// op android wacht hij op onAnimationLoaded van de lottie, anders flitst de app er even door
	// ios stuurt dat event niet de 1e keer (komt te vroeg), maar daar staat de lottie toch direct klaar
	useEffect(() => {
		if (!loading && (!showSplash || Platform.OS !== "android")) {
			SplashScreen.hide();
		}
	}, [loading, showSplash]);

	// bij uitloggen wist de backend de push-token, dus na inloggen opnieuw sturen als meldingen aan staan
	// alleen met toestemming, anders komt er plots een vraag om meldingen
	useEffect(() => {
		if (!token) return;

		async function sendPushToken() {
			const notificationsOn = await getEventNotificationsPref();
			if (notificationsOn && (await hasNotificationPermission())) {
				await enableEventNotifications();
			}
		}

		sendPushToken().catch(() => null);
	}, [token]);

	// tik op een melding: naar het event. Bij check_in en rate stelt detail de vraag (ask)
	// pas met token, anders stuurt de guard je toch naar login. Na inloggen opent de melding alsnog
	useEffect(() => {
		if (!token) return;

		return listenToNotificationTaps((data) => {
			if (data.event_id) {
				router.push({ pathname: "/detail", params: { id: data.event_id, ask: data.type } });
			}
		});
	}, [token]);

	if (loading) {
		return null;
	}

	return (
		<>
			<Stack
				screenOptions={{
					headerShown: false,
					contentStyle: { backgroundColor: "#3B3B40" },
				}}
			>
				<Stack.Protected guard={!!token} redirectTo="/login">
					<Stack.Screen name="(tabs)" />
					<Stack.Screen name="detail" options={{ animation: "slide_from_right" }} />
					<Stack.Screen name="settings" options={{ animation: "slide_from_right" }} />
					<Stack.Screen name="friends-list" />
					<Stack.Screen name="add-friend" />
					<Stack.Screen name="friend-profile" />
					<Stack.Screen name="category/[name]" />
				</Stack.Protected>
				<Stack.Protected guard={!token}>
					<Stack.Screen name="login" />
				</Stack.Protected>
			</Stack>

			{/* lottie ligt over de app, op het einde fadet hij naar transparant en zie je login of home eronder */}
			{showSplash && (
				<LottieView
					source={require("@/assets/animations/splash.json")}
					style={StyleSheet.absoluteFill}
					resizeMode="cover"
					autoPlay
					loop={false}
					onAnimationLoaded={SplashScreen.hide}
					onAnimationFinish={() => setShowSplash(false)}
					onAnimationFailure={() => setShowSplash(false)}
				/>
			)}
		</>
	);
}
