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

const DEFAULT_CITY_KEY = "uitx_default_city";

// centrum bij benadering. delta = hoe ver de kaart uitgezoomd is, een brusselse gemeente is kleiner dus dichter
// distance = straal voor de events op de kaart (coordinates + distance zoals publiq het noemt)
const cityZoom = 0.07;
const communeZoom = 0.03;

export const cities = [
	["Aalst", 50.9378, 4.0403],
	["Aarlen", 49.6833, 5.8167],
	["Antwerpen", 51.2194, 4.4025],
	["Bergen", 50.4542, 3.9523],
	["Brugge", 51.2093, 3.2247],
	["Charleroi", 50.4108, 4.4446],
	["Doornik", 50.6056, 3.3878],
	["Genk", 50.9650, 5.5008],
	["Gent", 51.0543, 3.7174],
	["Hasselt", 50.9307, 5.3325],
	["Kortrijk", 50.8279, 3.2649],
	["La Louvière", 50.4800, 4.1872],
	["Leuven", 50.8798, 4.7005],
	["Luik", 50.6326, 5.5797],
	["Mechelen", 51.0259, 4.4776],
	["Namen", 50.4669, 4.8675],
	["Oostende", 51.2300, 2.9190],
	["Roeselare", 50.9465, 3.1227],
	["Sint-Niklaas", 51.1656, 4.1395],
	["Turnhout", 51.3227, 4.9447],
	["Verviers", 50.5891, 5.8622],
	["Waver", 50.7171, 4.6014],
].map(([name, latitude, longitude]) => ({ name, latitude, longitude, delta: cityZoom, distance: "10km" }));

// de 19 gemeenten van brussel: wie brussel kiest, kiest een gemeente
export const communes = [
	["Anderlecht", 50.8365, 4.3075],
	["Brussel-Stad", 50.8467, 4.3525],
	["Elsene", 50.8275, 4.3721],
	["Etterbeek", 50.8361, 4.3868],
	["Evere", 50.8710, 4.4030],
	["Ganshoren", 50.8706, 4.3091],
	["Jette", 50.8777, 4.3254],
	["Koekelberg", 50.8622, 4.3254],
	["Oudergem", 50.8156, 4.4331],
	["Schaarbeek", 50.8676, 4.3737],
	["Sint-Agatha-Berchem", 50.8645, 4.2950],
	["Sint-Gillis", 50.8280, 4.3460],
	["Sint-Jans-Molenbeek", 50.8550, 4.3300],
	["Sint-Joost-ten-Node", 50.8530, 4.3720],
	["Sint-Lambrechts-Woluwe", 50.8436, 4.4294],
	["Sint-Pieters-Woluwe", 50.8318, 4.4325],
	["Ukkel", 50.8022, 4.3361],
	["Vorst", 50.8103, 4.3240],
	["Watermaal-Bosvoorde", 50.7990, 4.4134],
].map(([name, latitude, longitude]) => ({ name, latitude, longitude, delta: communeZoom, distance: "3km" }));

// null = geen stad gekozen
export async function getDefaultCity() {
	try {
		const name = await SecureStore.getItemAsync(DEFAULT_CITY_KEY);
		return [...cities, ...communes].find((place) => place.name === name) ?? null;
	} catch {
		return null;
	}
}

export async function setDefaultCityPref(name) {
	try {
		if (name) {
			await SecureStore.setItemAsync(DEFAULT_CITY_KEY, name);
		} else {
			await SecureStore.deleteItemAsync(DEFAULT_CITY_KEY);
		}
	} catch {
		// niet bewaard, dan blijft de oude keuze
	}
}
