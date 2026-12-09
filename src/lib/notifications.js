import { api } from "@/lib/api";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { isRunningInExpoGo } from "expo";
import Constants from "expo-constants";
import * as Device from "expo-device";
import { Platform } from "react-native";

const EVENT_NOTIFICATIONS_KEY = "@uitx:event_notifications";

export async function getEventNotificationsPref(defaultValue = true) {
	try {
		const raw = await AsyncStorage.getItem(EVENT_NOTIFICATIONS_KEY);
		if (raw === null) return defaultValue;
		return JSON.parse(raw);
	} catch {
		return defaultValue;
	}
}

export async function setEventNotificationsPref(enabled) {
	try {
		await AsyncStorage.setItem(
			EVENT_NOTIFICATIONS_KEY,
			JSON.stringify(Boolean(enabled)),
		);
	} catch {
		// Ignore storage write errors in UI fallback
	}
}

function getProjectId() {
	return (
		Constants.expoConfig?.extra?.eas?.projectId ??
		Constants.easConfig?.projectId ??
		null
	);
}

// Expo Go ondersteunt geen push (sinds SDK 53) en de import zelf geeft daar een waarschuwing.
// Daarom laden we expo-notifications alleen in een development build.
async function loadNotificationsModule() {
	if (isRunningInExpoGo()) {
		return null;
	}

	try {
		const mod = await import("expo-notifications");
		const Notifications = mod?.default ?? mod;
		if (typeof Notifications?.getPermissionsAsync !== "function") {
			return null;
		}
		return Notifications;
	} catch (err) {
		console.warn("expo-notifications unavailable:", err?.message ?? err);
		return null;
	}
}

export async function hasNotificationPermission() {
	const Notifications = await loadNotificationsModule();
	if (!Notifications) return true;

	try {
		const { status } = await Notifications.getPermissionsAsync();
		return status === "granted";
	} catch {
		return true;
	}
}

export async function enableEventNotifications() {
	const Notifications = await loadNotificationsModule();

	if (Notifications) {
		try {
			// Android 13+: de vraag om toestemming verschijnt pas als er een kanaal bestaat.
			if (Platform.OS === "android") {
				await Notifications.setNotificationChannelAsync("default", {
					name: "default",
					importance: Notifications.AndroidImportance.DEFAULT,
				});
			}

			let { status, canAskAgain } = await Notifications.getPermissionsAsync();
			if (status !== "granted" && canAskAgain) {
				const req = await Notifications.requestPermissionsAsync();
				status = req.status;
				canAskAgain = req.canAskAgain;
			}

			if (status !== "granted") {
				await setEventNotificationsPref(false);
				return { ok: false, canAskAgain };
			}
		} catch (err) {
			console.warn("Notification permission check failed:", err?.message ?? err);
		}
	}

	// Zonder EAS projectId of op een emulator is er geen push-token: dan blijft het een lokale voorkeur.
	let pushToken = null;
	const projectId = getProjectId();
	if (Notifications && projectId && Device.isDevice) {
		try {
			const tokenResponse = await Notifications.getExpoPushTokenAsync({ projectId });
			pushToken = tokenResponse.data;
		} catch (err) {
			console.warn("Expo push token unavailable:", err?.message ?? err);
		}
	}

	if (pushToken) {
		try {
			await api("/me", {
				method: "PATCH",
				body: { expo_push_token: pushToken },
			});
		} catch (err) {
			console.warn("PATCH /me expo_push_token failed:", err?.message ?? err);
		}
	}

	await setEventNotificationsPref(true);
	return { ok: true, token: pushToken };
}

export async function disableEventNotifications() {
	try {
		await api("/me", {
			method: "PATCH",
			body: { expo_push_token: null },
		});
	} catch (err) {
		console.warn("PATCH /me clear expo_push_token failed:", err?.message ?? err);
	}

	await setEventNotificationsPref(false);
}