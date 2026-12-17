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
import * as SystemUI from "expo-system-ui";
import LottieView from "lottie-react-native";
import { useEffect, useState } from "react";
import { Platform, StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useReducedMotion } from "react-native-reanimated";

SplashScreen.preventAutoHideAsync();
SystemUI.setBackgroundColorAsync("#40404A");

export default function RootLayout() {
	const [loaded, error] = useFonts({
		"Poppins-Regular": require("@/assets/fonts/Poppins-Regular.ttf"),
		"Poppins-Bold": require("@/assets/fonts/Poppins-Bold.ttf"),
		"Reservation-Wide": require("@/assets/fonts/Reservation-Wide-Bold.ttf"),
		"Reservation-Wide-Regular": require("@/assets/fonts/Reservation-Wide-Regular.ttf"),
		"ClashDisplay-Variable": require("@/assets/fonts/ClashDisplay-Variable.ttf"),
	});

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

// check_in en rate zijn de oude types, die opent ook het check-in paneel
function askFromNotification(type, action) {
	if (type === "na_event" && action === "ik_was_er") return "was_er";
	if (type === "na_event" || type === "check_in" || type === "rate") return "check_in";
	return null;
}

function Routes() {
	const { token, loading } = useAuth();
	const reduceMotion = useReducedMotion();
	const [showSplash, setShowSplash] = useState(!reduceMotion);

	useEffect(() => {
		if (!loading && (!showSplash || Platform.OS !== "android")) {
			SplashScreen.hide();
		}
	}, [loading, showSplash]);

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

	useEffect(() => {
		if (!token) return;

		return listenToNotificationTaps((data, action) => {
			if (!data.event_id) return;

			const ask = askFromNotification(data.type, action);
			const params = ask ? { id: data.event_id, ask } : { id: data.event_id };
			router.push({ pathname: "/detail", params });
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
					contentStyle: { backgroundColor: "#40404A" },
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
				<Stack.Screen name="voorwaarden" options={{ animation: "slide_from_right" }} />
			</Stack>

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
