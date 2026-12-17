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
	}
}

function getProjectId() {
	return (
		Constants.expoConfig?.extra?.eas?.projectId ??
		Constants.easConfig?.projectId ??
		null
	);
}

async function loadNotificationsModule() {
	if (isRunningInExpoGo()) return null;
	return import("expo-notifications");
}

export function listenToNotificationTaps(onTap) {
	let subscription = null;
	let stopped = false;

	loadNotificationsModule()
		.then((Notifications) => {
			if (!Notifications || stopped) return;

			function handleResponse(response) {
				// anders komt dezelfde melding terug na opnieuw inloggen
				Notifications.clearLastNotificationResponse();
				const action = response.actionIdentifier;
				// android laat de melding staan als je op een knop tikt, dus zelf wegdoen
				if (action !== Notifications.DEFAULT_ACTION_IDENTIFIER) {
					Notifications.dismissNotificationAsync(response.notification.request.identifier).catch(() => null);
				}
				onTap(response.notification.request.content.data ?? {}, action);
			}

			const last = Notifications.getLastNotificationResponse();
			if (last) {
				handleResponse(last);
			}

			subscription = Notifications.addNotificationResponseReceivedListener(handleResponse);
		})
		.catch(() => null);

	return () => {
		stopped = true;
		subscription?.remove();
	};
}

export async function hasNotificationPermission() {
	const Notifications = await loadNotificationsModule();
	if (!Notifications) return true;

	const { status } = await Notifications.getPermissionsAsync();
	return status === "granted";
}

export async function enableEventNotifications() {
	const Notifications = await loadNotificationsModule();

	if (Notifications) {
		if (Platform.OS === "android") {
			await Notifications.setNotificationChannelAsync("default", {
				name: "default",
				importance: Notifications.AndroidImportance.DEFAULT,
			});
		}

		// moet er al staan voor de melding binnenkomt, anders geen knoppen. naam zonder : of -
		await Notifications.setNotificationCategoryAsync("na_event", [
			{ identifier: "ik_was_er", buttonTitle: "Ik was er", options: { opensAppToForeground: true } },
			{ identifier: "score_geven", buttonTitle: "Score geven", options: { opensAppToForeground: true } },
		]);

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
	}

	let pushToken = null;
	const projectId = getProjectId();
	if (Notifications && projectId && Device.isDevice) {
		const tokenResponse = await Notifications.getExpoPushTokenAsync({ projectId });
		pushToken = tokenResponse.data;
	}

	if (pushToken) {
		await api("/me", {
			method: "PATCH",
			body: { expo_push_token: pushToken },
		});
	}

	await setEventNotificationsPref(true);
	return { ok: true, token: pushToken };
}

export async function disableEventNotifications() {
	await api("/me", {
		method: "PATCH",
		body: { expo_push_token: null },
	});

	await setEventNotificationsPref(false);
}