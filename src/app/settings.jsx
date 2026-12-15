import SmallHeader from "@/components/smallheader";
import { BottomPanel } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import {
	cities,
	communes,
	getDefaultCity,
	getUseMyLocation,
	setDefaultCityPref,
	setUseMyLocationPref,
} from "@/lib/location-pref";
import {
	disableEventNotifications,
	enableEventNotifications,
	getEventNotificationsPref,
	hasNotificationPermission,
	setEventNotificationsPref,
} from "@/lib/notifications";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
	Alert,
	Linking,
	ScrollView,
	StyleSheet,
	Text,
	TextInput,
	TouchableOpacity,
	View,
	useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const openSettingsButtons = [
	{ text: "Annuleren", style: "cancel" },
	{ text: "Open instellingen", onPress: () => Linking.openSettings() },
];

function Switch({ value, onChange, disabled = false }) {
	return (
		<TouchableOpacity
			style={[styles.switch, value && styles.switchOn]}
			onPress={() => onChange(!value)}
			activeOpacity={0.8}
			disabled={disabled}
			accessibilityRole="switch"
			accessibilityState={{ checked: value }}
		>
			<View style={[styles.switchThumb, value && styles.switchThumbOn]} />
		</TouchableOpacity>
	);
}

export default function SettingsScreen() {
	const router = useRouter();
	const insets = useSafeAreaInsets();
	const { signOut } = useAuth();
	const [notifications, setNotifications] = useState(true);
	const [updatingNotifications, setUpdatingNotifications] = useState(false);
	const [useLocation, setUseLocation] = useState(true);
	const [updatingLocation, setUpdatingLocation] = useState(false);
	const [city, setCity] = useState(null);
	const [cityPanel, setCityPanel] = useState(false);
	const [search, setSearch] = useState("");
	const { height } = useWindowDimensions();

	useEffect(() => {
		let active = true;

		async function loadPrefs() {
			const [savedLocation, savedNotifications, savedCity] = await Promise.all([
				getUseMyLocation(true),
				getEventNotificationsPref(true),
				getDefaultCity(),
			]);
			if (active) setCity(savedCity);

			let locationAllowed = savedLocation;
			if (savedLocation) {
				const { status } = await Location.getForegroundPermissionsAsync();
				locationAllowed = status === "granted";
				if (status === "denied") {
					await setUseMyLocationPref(false);
				}
			}

			let notificationsAllowed = savedNotifications;
			if (savedNotifications) {
				notificationsAllowed = await hasNotificationPermission().catch(() => savedNotifications);
				if (!notificationsAllowed) {
					await setEventNotificationsPref(false);
				}
			}

			if (active) {
				setUseLocation(locationAllowed);
				setNotifications(notificationsAllowed);
			}
		}

		loadPrefs();
		return () => {
			active = false;
		};
	}, []);

	async function handleToggleNotifications(nextValue) {
		const previous = notifications;
		setUpdatingNotifications(true);

		try {
			if (!nextValue) {
				setNotifications(false);
				await disableEventNotifications();
				return;
			}

			const result = await enableEventNotifications();
			if (result.ok) {
				setNotifications(true);
			} else {
				setNotifications(false);
				Alert.alert(
					"Meldingen geweigerd",
					"Geef toestemming voor meldingen om herinneringen voor events te ontvangen.",
					result.canAskAgain ? [{ text: "OK" }] : openSettingsButtons,
				);
			}
		} catch {
			setNotifications(previous);
			Alert.alert(
				"Niet gelukt",
				"Je meldingsvoorkeur kon niet worden bijgewerkt. Probeer het opnieuw.",
			);
		} finally {
			setUpdatingNotifications(false);
		}
	}

	async function handleToggleLocation(nextValue) {
		if (!nextValue) {
			setUseLocation(false);
			await setUseMyLocationPref(false);
			return;
		}

		setUpdatingLocation(true);
		try {
			const { status, canAskAgain } =
				await Location.requestForegroundPermissionsAsync();

			if (status === "granted") {
				setUseLocation(true);
				await setUseMyLocationPref(true);
			} else {
				setUseLocation(false);
				await setUseMyLocationPref(false);
				Alert.alert(
					"Locatie geweigerd",
					"Geef toegang tot je locatie om activiteiten in de buurt te ontdekken.",
					canAskAgain ? [{ text: "OK" }] : openSettingsButtons,
				);
			}
		} catch {
			setUseLocation(false);
			await setUseMyLocationPref(false);
		} finally {
			setUpdatingLocation(false);
		}
	}

	async function chooseCity(place) {
		setCity(place);
		setCityPanel(false);
		setSearch("");
		await setDefaultCityPref(place?.name);
	}

	const query = search.trim().toLowerCase();
	const shownCities = cities.filter((place) => place.name.toLowerCase().includes(query));
	const shownCommunes = "brussel".includes(query)
		? communes
		: communes.filter((place) => place.name.toLowerCase().includes(query));

	function cityOption(place) {
		const chosen = city?.name === place.name;
		return (
			<TouchableOpacity
				key={place.name}
				style={styles.cityOption}
				onPress={() => chooseCity(place)}
				accessibilityRole="radio"
				accessibilityState={{ checked: chosen }}
			>
				<Text style={[styles.rowTitle, chosen && styles.cityChosen]}>{place.name}</Text>
				{chosen && <Ionicons name="checkmark" size={22} color="#1EFF00" />}
			</TouchableOpacity>
		);
	}

	async function handleLogout() {
		await api("/logout", { method: "POST" }).catch(() => null);
		await signOut();
	}

	async function deleteAccount() {
		try {
			await api("/me", { method: "DELETE" });
			await signOut();
		} catch {
			Alert.alert("Niet gelukt", "Je account kon niet worden verwijderd. Probeer het opnieuw.");
		}
	}

	function askDeleteAccount() {
		Alert.alert(
			"Account verwijderen?",
			"Je account, je vrienden en je events zijn dan voorgoed weg.",
			[
				{ text: "Annuleren", style: "cancel" },
				{ text: "Verwijderen", style: "destructive", onPress: deleteAccount },
			],
		);
	}

	return (
		<View style={styles.screen}>
			<SmallHeader
				title="Instellingen"
				titleSize={36}
				backButton
				onBack={() => router.back()}
			/>

			<ScrollView
				style={styles.scroll}
				contentContainerStyle={[styles.content, { paddingBottom: 196 + insets.bottom }]}
				showsVerticalScrollIndicator={false}
			>
				<Text style={styles.sectionTitle}>Notificaties</Text>
				<View style={[styles.card, styles.notificationCard, styles.row]}>
					<View style={styles.rowText}>
						<Text style={styles.rowTitle}>Meldingen voor events</Text>
						<Text style={styles.rowSubtitle}>Krijg een herinnering voor een event</Text>
					</View>
					<Switch
						value={notifications}
						onChange={handleToggleNotifications}
						disabled={updatingNotifications}
					/>
				</View>

				<Text style={styles.sectionTitle}>Locatie</Text>
				<View style={styles.card}>
					<View style={[styles.row, styles.locationRow]}>
						<View style={styles.rowText}>
							<Text style={styles.rowTitle}>Gebruik mijn locatie</Text>
							<Text style={styles.rowSubtitle}>Om events in de buurt te ontdekken</Text>
						</View>
						<Switch
							value={useLocation}
							onChange={handleToggleLocation}
							disabled={updatingLocation}
						/>
					</View>
					<TouchableOpacity
						style={[styles.row, styles.cityRow]}
						onPress={() => setCityPanel(true)}
						accessibilityRole="button"
					>
						<Text style={styles.rowTitle}>Standaardstad</Text>
						<View style={styles.cityValueRow}>
							<Text style={styles.cityValue}>{city?.name ?? "Kies een stad"}</Text>
							<Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
						</View>
					</TouchableOpacity>
				</View>
			</ScrollView>

			<BottomPanel
				visible={cityPanel}
				title="Standaardstad"
				onClose={() => setCityPanel(false)}
				clearLabel="Geen stad"
				onClear={() => chooseCity(null)}
				applyLabel="Klaar"
				onApply={() => setCityPanel(false)}
			>
				<View style={styles.search}>
					<Ionicons name="search" size={18} color="#1EFF00" />
					<TextInput
						value={search}
						onChangeText={setSearch}
						placeholder="Zoek een stad of gemeente"
						placeholderTextColor="#8E8E93"
						style={styles.searchInput}
					/>
				</View>
				<ScrollView style={{ maxHeight: height - 400 }} keyboardShouldPersistTaps="handled">
					{shownCities.length > 0 && <Text style={styles.cityGroup}>Steden</Text>}
					{shownCities.map(cityOption)}
					{shownCommunes.length > 0 && <Text style={styles.cityGroup}>Brussel</Text>}
					{shownCommunes.map(cityOption)}
					{shownCities.length === 0 && shownCommunes.length === 0 && (
						<Text style={styles.rowSubtitle}>Geen stad gevonden</Text>
					)}
				</ScrollView>
			</BottomPanel>

			<View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 16) }] }>
				<TouchableOpacity style={styles.logoutButton} onPress={handleLogout} activeOpacity={0.85}>
					<Text style={styles.logoutText}>Uitloggen</Text>
				</TouchableOpacity>
				<TouchableOpacity style={styles.linkButton} onPress={() => router.push("/voorwaarden")} accessibilityRole="link">
					<Text style={styles.linkText}>Voorwaarden en privacy</Text>
				</TouchableOpacity>
				<TouchableOpacity style={styles.linkButton} onPress={askDeleteAccount} accessibilityRole="button">
					<Text style={styles.linkText}>Account verwijderen</Text>
				</TouchableOpacity>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	screen: {
		flex: 1,
		backgroundColor: "#3B3B40",
	},
	scroll: {
		flex: 1,
	},
	content: {
		paddingHorizontal: 16,
	},
	sectionTitle: {
		fontFamily: "Reservation-Wide",
		fontWeight: "bold",
		fontSize: 20,
		color: "#FFFFFF",
		marginBottom: 13,
	},
	card: {
		backgroundColor: "#2E0F78",
		borderRadius: 17,
		marginHorizontal: 4,
		overflow: "hidden",
	},
	row: {
		minHeight: 72,
		paddingVertical: 14,
		paddingLeft: 17,
		paddingRight: 15,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		gap: 12,
	},
	rowText: {
		flex: 1,
		gap: 4,
	},
	rowTitle: {
		fontFamily: "Poppins-Regular",
		fontSize: 16,
		color: "#FFFFFF",
	},
	rowSubtitle: {
		fontFamily: "Poppins-Regular",
		fontSize: 14,
		color: "#FFFFFF",
	},
	notificationCard: {
		marginBottom: 51,
	},
	switch: {
		width: 52,
		height: 24,
		borderRadius: 12,
		backgroundColor: "#9A9A9A",
		padding: 4,
		justifyContent: "center",
	},
	switchOn: {
		backgroundColor: "#1EFF00",
	},
	switchThumb: {
		width: 16,
		height: 16,
		borderRadius: 8,
		backgroundColor: "#FFFFFF",
	},
	switchThumbOn: {
		alignSelf: "flex-end",
	},
	locationRow: {
		borderBottomWidth: 1,
		borderBottomColor: "#FFFFFF",
	},
	cityRow: {
		minHeight: 56,
		paddingRight: 14,
	},
	cityValueRow: {
		flexDirection: "row",
		alignItems: "center",
		gap: 10,
	},
	cityValue: {
		fontFamily: "Poppins-Regular",
		fontSize: 14,
		color: "#FFFFFF",
	},
	search: {
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
		height: 44,
		paddingHorizontal: 14,
		borderRadius: 22,
		borderWidth: 1,
		borderColor: "#1EFF00",
		backgroundColor: "#FFFFFF",
	},
	searchInput: {
		flex: 1,
		height: 44,
		padding: 0,
		fontFamily: "Poppins-Regular",
		fontSize: 16,
		color: "#1A1A1A",
	},
	cityGroup: {
		fontFamily: "Reservation-Wide",
		fontSize: 16,
		color: "#FFFFFF",
		marginTop: 12,
		marginBottom: 4,
	},
	cityOption: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		minHeight: 44,
	},
	cityChosen: {
		fontFamily: "Poppins-Bold",
		color: "#1EFF00",
	},
	bottomBar: {
		position: "absolute",
		bottom: 0,
		left: 0,
		right: 0,
		paddingTop: 12,
		paddingHorizontal: 20,
		backgroundColor: "#3B3B40",
	},
	logoutButton: {
		height: 54,
		borderRadius: 999,
		backgroundColor: "#1EFF00",
		alignItems: "center",
		justifyContent: "center",
	},
	logoutText: {
		fontFamily: "Reservation-Wide",
		fontWeight: "bold",
		fontSize: 20,
		color: "#FFFFFF",
	},
	linkButton: {
		minHeight: 44,
		alignItems: "center",
		justifyContent: "center",
	},
	linkText: {
		fontFamily: "Poppins-Regular",
		fontSize: 16,
		color: "#FFFFFF",
		textDecorationLine: "underline",
	},
});