import * as SecureStore from "expo-secure-store";

const USE_LOCATION_KEY = "uitx_use_my_location";

export async function getUseMyLocation(defaultValue = true) {
	try {
		const raw = await SecureStore.getItemAsync(USE_LOCATION_KEY);
		if (raw === null) return defaultValue;
		return JSON.parse(raw);
	} catch {
		return defaultValue;
	}
}

export async function setUseMyLocationPref(enabled) {
	try {
		await SecureStore.setItemAsync(USE_LOCATION_KEY, JSON.stringify(Boolean(enabled)));
	} catch {
		// Ignore storage write errors in UI fallback
	}
}