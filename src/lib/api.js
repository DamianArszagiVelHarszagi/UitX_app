import * as SecureStore from "expo-secure-store";

const API_URL = process.env.EXPO_PUBLIC_API_URL;
const TOKEN_KEY = "token";

// token staat ook in SecureStore (blijft na herstart) en in auth.jsx (voor de schermen), hier zodat api() ni elke keer securestore moet lezen
let token = null;
// auth.jsx vult dit in: bij een ongeldige token (401) gaat de app terug naar het loginscherm.
let onLoggedOut = null;

export function setOnLoggedOut(callback) {
	onLoggedOut = callback;
}

export async function loadToken() {
	token = await SecureStore.getItemAsync(TOKEN_KEY);
	return token;
}

export async function saveToken(newToken) {
	token = newToken;
	await SecureStore.setItemAsync(TOKEN_KEY, newToken);
}

export async function clearToken() {
	token = null;
	await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export async function api(path, { method = "GET", body } = {}) {
	// zonder timeout blijft fetch hangen als de server ni bereikbaar is (bv. uitloggen offline)
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), 10000);
	const response = await fetch(`${API_URL}${path}`, {
		signal: controller.signal,
		method,
		headers: {
			Accept: "application/json",
			"Content-Type": "application/json",
			...(token && { Authorization: `Bearer ${token}` }),
		},
		body: body && JSON.stringify(body),
	}).finally(() => clearTimeout(timer));
	const data = await response.json().catch(() => null);
	if (response.status === 401 && token) {
		await clearToken();
		onLoggedOut?.();
	}
	if (!response.ok) {
		const error = new Error(data?.message ?? "Request failed");
		error.status = response.status;
		error.errors = data?.errors;
		error.code = data?.error;
		throw error;
	}
	return data;
}
