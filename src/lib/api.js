import * as SecureStore from "expo-secure-store";

const API_URL = process.env.EXPO_PUBLIC_API_URL;
const TOKEN_KEY = "token";

let token = null;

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
	const response = await fetch(`${API_URL}${path}`, {
		method,
		headers: {
			Accept: "application/json",
			"Content-Type": "application/json",
			...(token && { Authorization: `Bearer ${token}` }),
		},
		body: body && JSON.stringify(body),
	});
	const data = await response.json().catch(() => null);
	if (!response.ok) {
		const error = new Error(data?.message ?? "Request failed");
		error.status = response.status;
		error.errors = data?.errors;
		error.code = data?.error;
		throw error;
	}
	return data;
}
