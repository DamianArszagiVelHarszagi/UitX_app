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

// error.message is altijd nederlands, zo kunnen de schermen het gewoon tonen. Laravel zelf stuurt engels (bv. "Too Many Attempts.")
function errorText(status, data) {
	// throttle in bootstrap/app.php van de backend
	if (status === 429) return "Te veel aanvragen na elkaar. Wacht een minuutje en probeer opnieuw.";
	// 422 met errors = validatie van laravel: de filters van /events (registreren vangt login.jsx zelf op)
	if (status === 422 && data?.errors) return "Deze filters kloppen niet. Pas ze aan en probeer opnieuw.";
	if (status >= 500) return "Er ging iets mis op de server. Probeer het later opnieuw.";
	// onze eigen meldingen in de backend zijn al nederlands (bv. "Event niet gevonden.")
	return data?.message ?? "Er ging iets mis. Probeer het opnieuw.";
}

export async function api(path, { method = "GET", body } = {}) {
	// zonder timeout blijft fetch hangen als de server ni bereikbaar is (bv. uitloggen offline)
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), 10000);
	// een foto gaat als FormData: geen Content-Type zetten, fetch doet da zelf (met de boundary erbij)
	const isForm = body instanceof FormData;
	const response = await fetch(`${API_URL}${path}`, {
		signal: controller.signal,
		method,
		headers: {
			Accept: "application/json",
			...(!isForm && { "Content-Type": "application/json" }),
			...(token && { Authorization: `Bearer ${token}` }),
		},
		body: isForm ? body : body && JSON.stringify(body),
	})
		.finally(() => clearTimeout(timer))
		.catch((error) => {
			// de echte fout tonen in de terminal van expo, anders lijkt elke crash in fetch op "geen verbinding"
			if (__DEV__) console.warn("fetch mislukt:", path, error);
			throw new Error("Geen verbinding met de server. Kijk je internet na.");
		});
	const data = await response.json().catch(() => null);
	if (response.status === 401 && token) {
		await clearToken();
		onLoggedOut?.();
	}
	if (!response.ok) {
		const error = new Error(errorText(response.status, data));
		error.status = response.status;
		error.errors = data?.errors;
		error.code = data?.error;
		throw error;
	}
	return data;
}
