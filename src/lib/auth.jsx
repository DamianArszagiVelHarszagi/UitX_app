import { createContext, useContext, useEffect, useState } from "react";
import { clearToken, loadToken, saveToken, setOnLoggedOut } from "@/lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
	const [token, setToken] = useState(null);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		setOnLoggedOut(() => setToken(null));
		// Lukt het lezen van de token niet, dan gewoon naar het loginscherm.
		loadToken()
			.catch(() => null)
			.then((saved) => {
				setToken(saved);
				setLoading(false);
			});
	}, []);

	async function signIn(newToken) {
		await saveToken(newToken);
		setToken(newToken);
	}

	async function signOut() {
		await clearToken();
		setToken(null);
	}

	return (
		<AuthContext value={{ token, loading, signIn, signOut }}>
			{children}
		</AuthContext>
	);
}

export function useAuth() {
	return useContext(AuthContext);
}
